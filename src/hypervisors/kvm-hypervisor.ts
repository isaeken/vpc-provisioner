import {Hypervisor} from "@/hypervisors/hypervisor";
import {Hypervisor_CreateVm, Hypervisor_ExposeVnc, VmState} from "@/types/hypervisor";
import {NodeSSH} from "node-ssh";
import fs from "fs-extra";
import {getRandomPort} from "@/utils/net";
import * as net from "node:net";
import {logger} from "@/logger";

export class KvmHypervisor extends Hypervisor<'kvm'> {
  private imagesPath = '/var/lib/libvirt/images';

  private command(command: string): Promise<string> {
    return new Promise(async (resolve, reject) => {
      const ssh = new NodeSSH();

      try {
        await ssh.connect(this.credentials);
        const result = await ssh.execCommand(command);

        if (result.code === 0) {
          resolve(result.stdout);
        } else {
          reject(JSON.stringify(result, null, 2));
        }
      } finally {
        ssh.dispose();
      }
    });
  }

  async create(config: Hypervisor_CreateVm): Promise<void> {
    for (const [key, disk] of Object.entries(config.disks)) {
      await this.command(`sudo qemu-img create -f qcow2 ${this.imagesPath}/${config.id}-${key}.qcow2 ${disk.size}G`);
    }

    let command = `sudo virt-install \\`;
    command += `--autostart --virt-type=kvm --machine=q35 \\`;
    command += `--name=${config.id} \\`;

    command += `--vcpus=${((): string => {
      let line = `${config.cpu.vcpus}`;

      if (config.cpu.max_vcpus) {
        line += `,maxvcpus=${config.cpu.max_vcpus}`;
      }

      if (config.cpu.sockets) {
        line += `,sockets=${config.cpu.sockets}`;
      }

      if (config.cpu.cores) {
        line += `,cores=${config.cpu.cores}`;
      }

      if (config.cpu.threads) {
        line += `,threads=${config.cpu.threads}`;
      }

      return line;
    })()} \\`;

    for (const [key, disk] of Object.entries(config.disks)) {
      command += `--disk ${((): string => {
        let line = `path=${this.imagesPath}/${config.id}-${key}.qcow2`;

        if (disk.size) {
          line += `,size=${disk.size}`;
        }

        if (disk.allocated) {
          line += `,sparse=true`;
        }

        if (disk.format) {
          line += `,format=${disk.format}`;
        }

        return line;
      })()} \\`;
    }

    command += `--memory=${config.memory.size} \\`;

    command += `--disk path="${config.seed_image}",device=cdrom \\`;
    command += `--location ${config.install_image},kernel=/casper/vmlinuz,initrd=/casper/initrd \\`;
    command += `--extra-args "auto=true priority=critical ds=nocloud seedfrom=/dev/sr1 autoinstall" \\`;
    command += `--os-variant ${config.os.variant} \\`;
    command += `--boot menu=on,cdrom,hd,network \\`

    for (const network of config.network) {
      command += `--network bridge=${network.bridge}${network.mac ? `,mac=${network.mac}` : ''}${network.model ? `,model=${network.model}` : ''} \\`;
    }

    command += `--graphics vnc`;

    await this.command(command);
  }

  async start(id: string): Promise<void> {
    await this.command(`sudo virsh start ${id}`);
  }

  async stop(id: string): Promise<void> {
    await this.command(`sudo virsh shutdown ${id}`);
  }

  async forceStop(id: string): Promise<void> {
    await this.command(`sudo virsh destroy ${id}`);
  }

  async reboot(id: string): Promise<void> {
    await this.command(`sudo virsh reboot ${id}`);
  }

  async pause(id: string): Promise<void> {
    await this.command(`sudo virsh suspend ${id}`);
  }

  async delete(id: string): Promise<void> {
    await this.command(`sudo virsh undefine ${id} --remove-all-storage`);
  }

  async list(): Promise<string[]> {
    return (await this.command(`sudo virsh list --all | awk 'NR>2 && $2 {print $2}'`))
      .split('\n')
      .filter(Boolean);
  }

  async state(id: string): Promise<VmState> {
    const state = (await this.command(`sudo virsh domstate ${id}`)).toLowerCase().trim();

    switch (state) {
      case 'running':
      case 'blocked':
        return 'running';

      case 'paused':
      case 'pmsuspended':
        return 'paused';

      case 'shut off':
      case 'shutdown':
      case 'crashed':
        return 'stopped';

      default:
        return 'unknown';
    }
  }

  async screenshot(id: string): Promise<string> {
    const remoteFilePath = `/tmp/${id}.png`;
    const localFilePath = `/tmp/${id}.png`;

    const ssh = new NodeSSH();
    await ssh.connect(this.credentials);
    await ssh.execCommand(`sudo virsh screenshot ${id} ${remoteFilePath}`);
    await ssh.getFile(localFilePath, remoteFilePath);
    const buffer = await fs.readFile(localFilePath);

    return buffer.toString('base64');
  }

  async exposeVnc(id: string, config: Hypervisor_ExposeVnc): Promise<string> {
    const ssh = new NodeSSH();
    await ssh.connect(this.credentials);
    const listen = await ssh.execCommand(`sudo virsh vncdisplay ${id}`);
    const [host, portSuffix] = listen.stdout.split(':');
    const safeHost = host.trim() || '127.0.0.1';

    if (!portSuffix) {
      throw new Error('Invalid vnc display');
    }

    const vncPort = 5900 + parseInt(portSuffix, 10);
    const localPort = config.port || await getRandomPort();

    const server = net.createServer((socket) => {
      ssh.forwardOut(config.host || '127.0.0.1', localPort, safeHost, vncPort)
        .then((stream) => {
          socket.pipe(stream).pipe(socket);
        })
        .catch((err) => {
          logger.error(err);
          socket.end();
        });
    });

    (async () => {
      server.listen(localPort, config.host || '127.0.0.1');
    })()
      .then(_ => logger.debug(`VNC server is listening on ${localPort}`))
      .catch(logger.error);

    const timer = setTimeout(() => {
      server.close();
      ssh.dispose();
      clearTimeout(timer);
      logger.debug('VNC server is closed');
    }, config.timeout || 60_000 * 15);

    return `127.0.0.1:${localPort}`;
  }

  async extendDisk(id: string, index: number, size: number) {
    const raw = await this.command(`sudo virsh domblklist ${id} --details | awk '/disk/{print $4}'`);
    const disks = raw.split('\n').filter(Boolean);
    if (disks.length <= index) {
      throw new Error(`Disk index ${index} is out of range`);
    }
    const disk = disks[index];

    await this.forceStop(id);
    await this.command(`sudo qemu-img resize ${disk} +${size}G`);
    await this.start(id);
  }
}
