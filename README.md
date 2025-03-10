# isaeken/vpc-provisioner

sanal makine provision islemlerini kolaylastirma amaci ile hazirlanmis bir node paketi.

## temel ozellikler

- hypervisor uzerinde yeni sanal makine kurulumunu cloud configleri ile otomatik saglama
- cloud config iso image olusturma
- basit temel vm yonetim ozellikleri (start, stop, force-stop, reboot, hibernate etc)
- vm ekraninin ss'ini alma
- vm kontrolu icin vnc sunucusunu local'e tunnelleme
- vm diskini genisletme

## roadmap

- mem, network gibi vm donanimini guncelleme ozellikleri eklenecek
- daha fazla hypervisor destegi eklenecek (vmware, openstack, proxmox etc) su anda sadece kvm destekleniyor
- kodun baska projelere import edilebilmesi icin refactor islemleri yapilacak
- unit testler yazilacak
- cli tool eklenecek
- dokumantasyon hazirlanacak

## License

[MIT License](./LICENSE.md)
