import dotenv from 'dotenv';
dotenv.config();

import {logger} from "@/logger";
import {IsoBuilder} from "@/services/iso-builder";
import {getHypervisor} from "@/hypervisors";
import {NodeSSH} from "node-ssh";
import fs from "fs-extra";
import * as process from "node:process";

IsoBuilder.build({
  'meta-data': fs.readFileSync('mocks/ubuntu-22.04/meta-data.yml').toString(),
  'network-data': fs.readFileSync('mocks/ubuntu-22.04/network-data.yml').toString(),
  'user-data': fs.readFileSync('mocks/ubuntu-22.04/user-data.yml').toString(),
}, 'tmp/seed.iso');

async function createVm() {
  const hypervisor = getHypervisor('kvm', {
    host: process.env.KVM_HOST as string,
    port: process.env.KVM_PORT as unknown as number,
    username: process.env.KVM_USERNAME as string,
    password: process.env.KVM_PASSWORD as string,
  });

  for (const vm of await hypervisor.list()) {
    try {
      await hypervisor.forceStop(vm);
      // await hypervisor.delete(vm);
    } catch (e) {
      logger.error(e);
    }
  }

  const ssh = new NodeSSH();
  await ssh.connect({
    host: process.env.KVM_HOST as string,
    port: process.env.KVM_PORT as unknown as number,
    username: process.env.KVM_USERNAME as string,
    password: process.env.KVM_PASSWORD as string,
  });
  await ssh.putFile('tmp/seed.iso', '/tmp/seed.iso');
  await ssh.execCommand('sudo mv /tmp/seed.iso /var/lib/libvirt/iso/seed.iso');

  await hypervisor.create({
    id: new Date().getTime().toString(),
    cpu: {
      vcpus: 16,
      max_vcpus: 16,
      sockets: 2,
      cores: 2,
      threads: 4,
    },
    memory: {
      size: 2048,
    },
    disks: [
      {
        size: 20,
      }
    ],
    install_image: '/var/lib/libvirt/iso/ubuntu-24.04.2-live-server-amd64.iso',
    seed_image: '/var/lib/libvirt/iso/seed.iso',
    os: {
      type: 'linux',
      variant: 'ubuntu24.04',
    },
    network: [
    ],
  });

  for (const vm of await hypervisor.list()) {
    console.log(vm, await hypervisor.state(vm));
  }
}

async function test() {
  const hypervisor = getHypervisor('kvm', {
    host: process.env.KVM_HOST as string,
    port: process.env.KVM_PORT as unknown as number,
    username: process.env.KVM_USERNAME as string,
    password: process.env.KVM_PASSWORD as string,
  });

  const vms = await hypervisor.list();
  const vm = vms[0];

  // const size =  1;
  // await hypervisor.extendDisk(vm, 0, size);

  console.log(await hypervisor.state(vm));

  const base64 = await hypervisor.screenshot(vm);
  await fs.writeFile('tmp/ss.png', Buffer.from(base64, 'base64'));

  console.log(await hypervisor.exposeVnc(vm, {
    timeout: 30_000 * 15,
  }));
}

createVm();

