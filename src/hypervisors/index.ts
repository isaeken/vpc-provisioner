import {HypervisorCredentials, HypervisorType, KvmCredentials} from "@/types/hypervisor";
import {Hypervisor} from "@/hypervisors/hypervisor";
import {KvmHypervisor} from "@/hypervisors/kvm-hypervisor";

export function getHypervisor<T extends HypervisorType>(type: T, credentials: Omit<HypervisorCredentials<T>, 'type'>): Hypervisor<T> {
  switch (type) {
    case 'kvm':
      return (new KvmHypervisor({type, ...credentials} as unknown as KvmCredentials)) as unknown as Hypervisor<T>;
    default:
      throw new Error(`Hypervisor type ${type} is not supported`);
  }
}
