import {
  Hypervisor_CreateVm, Hypervisor_ExposeVnc,
  HypervisorCredentials,
  HypervisorType,
  VmState
} from "@/types/hypervisor";

export abstract class Hypervisor<T extends HypervisorType> {
  public constructor(public readonly credentials: HypervisorCredentials<T>) {}

  abstract create(config: Hypervisor_CreateVm): Promise<void>;

  abstract start(id: string): Promise<void>;

  abstract stop(id: string): Promise<void>;

  abstract forceStop(id: string): Promise<void>;

  abstract reboot(id: string): Promise<void>;

  abstract pause(id: string): Promise<void>;

  abstract delete(id: string): Promise<void>;

  abstract list(): Promise<string[]>;

  abstract state(id: string): Promise<VmState>;

  abstract screenshot(id: string): Promise<string>;

  abstract exposeVnc(id: string, config: Hypervisor_ExposeVnc): Promise<string>;

  abstract extendDisk(id: string, index: number, size: number): Promise<void>;
}
