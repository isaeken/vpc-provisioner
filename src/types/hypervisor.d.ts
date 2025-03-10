/// hypervisor

export type HypervisorType = 'kvm' | 'virtualbox' | 'vmware';

export type KvmCredentials = {
  type: 'kvm';
  host: string;
  port: number;
  username: string;
  password?: string;
  privateKey?: string;
};

export type VirtualBoxCredentials = {
  type: 'virtualbox';
};

export type VmwareCredentials = {
  type: 'vmware';
};

export type HypervisorCredentialsMap = {
  kvm: KvmCredentials;
  virtualbox: VirtualBoxCredentials;
  vmware: VmwareCredentials;
};

export type HypervisorCredentials<T extends HypervisorType> = HypervisorCredentialsMap[T];

export type Hypervisor_CreateVm = {
  id: string;
  cpu: {
    vcpus: number;
    max_vcpus?: number;
    sockets?: number;
    cores?: number;
    threads?: number;
  };
  disks: [
    {
      size: number; // GB
      allocated?: boolean;
      format?: string;
    }
  ];
  memory: {
    size: number; // GB
    allocated?: boolean;
  };
  os: {
    type: string;
    variant: string;
  };
  network: {
    bridge: string;
    model?: string;
    mac?: string;
  }[];
  install_image: string;
  seed_image: string;
};

export type Hypervisor_ExposeVnc = {
  host?: string;
  port?: number|null;
  timeout: number;
};

/// vm

export type VmState = 'running' | 'paused' | 'stopped' | 'unknown';
