export type Platform = 'linux' | 'windows';

/// meta-data

export type LinuxMetaData = {
  platform: 'linux';
};

export type WindowsMetaData = {
  platform: 'windows';
  password: string;
}

export type MetaData = {
  platform: Platform;
  instanceId: string;
  hostname: string;
  availabilityZone?: string;
  region?: string;
  publicKeys?: string[];
  customData?: Record<string, string>;
} & (LinuxMetaData | WindowsMetaData);

/// network-data

export type NetworkConfig = {
  dhcp4?: boolean;
  addresses?: string[];
  gateway4?: string;
  nameservers?: {
    addresses: string[];
    search?: string[];
  };
};

export type RouteConfig = {
  to: string;
  via: string;
  metric?: number;
};

export type NetworkData = {
  interfaces: Record<string, NetworkConfig>;
  routes?: RouteConfig[];
};

/// user-data

export type LinuxUser = {
  platform: 'linux';
  username: string;
  password: string;
  sshAuthorizedKeys?: string[];
  sudo?: string | false;
  groups?: string[];
  shell?: string;
};

export type WindowsUser = {
  platform: 'windows';
  name: string;
  password: string;
  groups?: string[];
};

export type User<T extends Platform> = T extends 'linux' ? LinuxUser : WindowsUser;

export type FileData = {
  path: string;
  content: string;
  permissions?: string;
};

export type UserData<T extends Platform> = {
  platform: T;
  hostname: string;
  users: User<T>[];
  packages?: string[];
  commands?: string[];
  files?: FileData[];
};

/// config-drive

export type ConfigDrive = {
  meta_data: MetaData;
  network_data: NetworkData;
  user_data: UserData<Platform>;
};
