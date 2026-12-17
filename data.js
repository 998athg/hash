/* Помощь сисадмину — только Задание 1 (КИМ 09.02.06-1-2027, Том 1).
   Стенд БЕЗ BR-FW: BR-RTR напрямую ведёт BR-NET к BR-SRV.
   NAT сохраняется через iptables-save >> /etc/sysconfig/iptables. */

var HOSTS = [
  ['ISP', 'isp'], ['HQ-RTR', 'hq-rtr'], ['BR-RTR', 'br-rtr'],
  ['HQ-SRV', 'hq-srv'], ['BR-SRV', 'br-srv'], ['HQ-CLI', 'hq-cli']
];
var ALL6 = HOSTS.map(function (h) { return h[0]; });
var RTRS = ['HQ-RTR', 'BR-RTR'];
var SRVS = ['HQ-SRV', 'BR-SRV'];

var IPT_SAVE = 'iptables-save >> /etc/sysconfig/iptables\nsystemctl enable --now iptables.service';
var IPT_INSTALL = 'apt-get update && apt-get install iptables';
var FWD_ON = 'sed -i "s/net.ipv4.ip_forward = 0/net.ipv4.ip_forward = 1/g" /etc/net/sysctl.conf\nsystemctl restart network';

window.DX_VARS = [
  { k: 'DOMAIN', group: 'Общее', label: 'Домен и DNS-суффикс', type: 'text', def: 'au-team.irpo' },
  { k: 'REALM', group: 'Общее', label: 'Kerberos REALM (заглавами)', type: 'text', def: 'AU-TEAM.IRPO' },
  { k: 'NETBIOS', group: 'Общее', label: 'NetBIOS-имя домена', type: 'text', def: 'AU-TEAM' },
  { k: 'PASS', group: 'Общее', label: 'Пароль из условия', type: 'text', def: 'P@ssw0rd' },
  { k: 'TZ', group: 'Общее', label: 'Часовой пояс площадки', type: 'text', def: 'Europe/Moscow' },
  { k: 'SSH_PORT', group: 'Общее', label: 'Порт SSH на серверах', type: 'int', def: '4058' },
  { k: 'SSH_UID', group: 'Общее', label: 'UID пользователя sshuser', type: 'int', def: '2026' },
  { k: 'EXT_DNS', group: 'Общее', label: 'DNS пересылки (forwarder)', type: 'ip', def: '77.88.8.8' },
  { k: 'NTP_POOL', group: 'Общее', label: 'Вышестоящий NTP (на выбор)', type: 'text', def: 'ntp.ru' },
  { k: 'OSPF_AREA', group: 'Общее', label: 'Зона OSPF', type: 'text', def: '0' },

  { k: 'VLAN_SRV', group: 'VLAN офиса HQ', label: 'VLAN 100 — HQ-SRV (≤32)', type: 'int', def: '100' },
  { k: 'VLAN_CLI', group: 'VLAN офиса HQ', label: 'VLAN 200 — HQ-CLI (≤16)', type: 'int', def: '200' },
  { k: 'VLAN_MGT', group: 'VLAN офиса HQ', label: 'VLAN 999 — управление (≤8)', type: 'int', def: '999' },

  { k: 'ISP_HQ', group: 'Каналы провайдера', label: 'ISP, интерфейс к HQ-RTR', type: 'cidr', def: '172.24.100.1/27' },
  { k: 'ISP_BR', group: 'Каналы провайдера', label: 'ISP, интерфейс к BR-RTR', type: 'cidr', def: '172.24.200.1/27' },
  { k: 'HQ_RTR_WAN', group: 'Каналы провайдера', label: 'HQ-RTR, интерфейс к ISP', type: 'cidr', def: '172.24.100.2/27' },
  { k: 'BR_RTR_WAN', group: 'Каналы провайдера', label: 'BR-RTR, интерфейс к ISP', type: 'cidr', def: '172.24.200.2/27' },

  { k: 'HQ_RTR_V100', group: 'Офис HQ', label: 'HQ-RTR, VLAN 100 (SRV-NET)', type: 'cidr', def: '192.168.111.1/27' },
  { k: 'HQ_RTR_V200', group: 'Офис HQ', label: 'HQ-RTR, VLAN 200 (CLI-NET)', type: 'cidr', def: '192.168.112.1/28' },
  { k: 'HQ_RTR_V999', group: 'Офис HQ', label: 'HQ-RTR, VLAN 999 (mgmt)', type: 'cidr', def: '192.168.99.1/29' },
  { k: 'HQ_SRV', group: 'Офис HQ', label: 'HQ-SRV', type: 'cidr', def: '192.168.111.2/27' },
  { k: 'HQ_CLI', group: 'Офис HQ', label: 'HQ-CLI (адрес из DHCP)', type: 'cidr', def: '192.168.112.2/28' },
  { k: 'DHCP_FROM', group: 'Офис HQ', label: 'DHCP, начало пула', type: 'ip', def: '192.168.112.3' },
  { k: 'DHCP_TO', group: 'Офис HQ', label: 'DHCP, конец пула', type: 'ip', def: '192.168.112.14' },

  { k: 'BR_RTR_LAN', group: 'Офис BR', label: 'BR-RTR, интерфейс к BR-SRV (BR-NET, ≤16 → /28)', type: 'cidr', def: '192.168.40.1/28' },
  { k: 'BR_SRV', group: 'Офис BR', label: 'BR-SRV', type: 'cidr', def: '192.168.40.2/28' },

  { k: 'GRE_HQ', group: 'Туннель GRE', label: 'gre1 на HQ-RTR', type: 'cidr', def: '10.10.10.1/30' },
  { k: 'GRE_BR', group: 'Туннель GRE', label: 'gre1 на BR-RTR', type: 'cidr', def: '10.10.10.2/30' },
  { k: 'RID_HQ', group: 'Туннель GRE', label: 'OSPF router-id HQ-RTR', type: 'ip', def: '1.1.1.1' },
  { k: 'RID_BR', group: 'Туннель GRE', label: 'OSPF router-id BR-RTR', type: 'ip', def: '2.2.2.2' },

  { k: 'IF_ISP_WAN', group: 'Имена интерфейсов', label: 'ISP: вверх (DHCP)', type: 'text', def: 'enp7s1' },
  { k: 'IF_ISP_HQ', group: 'Имена интерфейсов', label: 'ISP: к HQ-RTR', type: 'text', def: 'enp7s2' },
  { k: 'IF_ISP_BR', group: 'Имена интерфейсов', label: 'ISP: к BR-RTR', type: 'text', def: 'enp7s3' },
  { k: 'IF_HQRTR_WAN', group: 'Имена интерфейсов', label: 'HQ-RTR: к ISP', type: 'text', def: 'enp7s1' },
  { k: 'IF_HQRTR_LAN', group: 'Имена интерфейсов', label: 'HQ-RTR: один адаптер в HQ-NET (транк)', type: 'text', def: 'enp7s2' },
  { k: 'IF_BRRTR_WAN', group: 'Имена интерфейсов', label: 'BR-RTR: к ISP', type: 'text', def: 'enp7s1' },
  { k: 'IF_BRRTR_LAN', group: 'Имена интерфейсов', label: 'BR-RTR: к BR-SRV', type: 'text', def: 'enp7s2' },
  { k: 'IF_HQSRV', group: 'Имена интерфейсов', label: 'HQ-SRV: интерфейс', type: 'text', def: 'enp7s1' },
  { k: 'IF_HQCLI', group: 'Имена интерфейсов', label: 'HQ-CLI: интерфейс', type: 'text', def: 'enp7s1' },
  { k: 'IF_BRSRV', group: 'Имена интерфейсов', label: 'BR-SRV: интерфейс', type: 'text', def: 'enp7s1' }
];

window.DX_MODULES = {
  1: { title: 'Задание 1 — Настройка сетевой инфраструктуры', short: 'Задание 1 · сеть', meta: 'КИМ 2027 · 11 пунктов' }
};

window.DX_ADDR = [
  ['HQ-RTR', '{{HQ_RTR_WAN.ip}}', '{{ISP_HQ.ip}}'],
  ['BR-RTR', '{{BR_RTR_WAN.ip}}', '{{ISP_BR.ip}}'],
  ['HQ-SRV', '{{HQ_SRV.ip}}', '{{HQ_RTR_V100.ip}}'],
  ['HQ-CLI', '{{HQ_CLI.ip}}', '{{HQ_RTR_V200.ip}}'],
  ['BR-SRV', '{{BR_SRV.ip}}', '{{BR_SRV_GW}}']
];
window.DX_ADDR_HEADERS = ['Имя устройства', 'IP-адрес', 'Шлюз по умолчанию'];

window.DX_IFACE = [
  ['ISP', '{{IF_ISP_WAN}}', 'DHCP', '—', 'выход в Internet'],
  ['ISP', '{{IF_ISP_HQ}}', '{{ISP_HQ.ip}}', '{{ISP_HQ.mask}}', 'канал к HQ-RTR'],
  ['ISP', '{{IF_ISP_BR}}', '{{ISP_BR.ip}}', '{{ISP_BR.mask}}', 'канал к BR-RTR'],
  ['HQ-RTR', '{{IF_HQRTR_WAN}}', '{{HQ_RTR_WAN.ip}}', '{{HQ_RTR_WAN.mask}}', 'к ISP'],
  ['HQ-RTR', '{{IF_HQRTR_LAN}}.{{VLAN_SRV}}', '{{HQ_RTR_V100.ip}}', '{{HQ_RTR_V100.mask}}', 'VLAN {{VLAN_SRV}}, ≤32 хоста'],
  ['HQ-RTR', '{{IF_HQRTR_LAN}}.{{VLAN_CLI}}', '{{HQ_RTR_V200.ip}}', '{{HQ_RTR_V200.mask}}', 'VLAN {{VLAN_CLI}}, ≤16 хостов'],
  ['HQ-RTR', '{{IF_HQRTR_LAN}}.{{VLAN_MGT}}', '{{HQ_RTR_V999.ip}}', '{{HQ_RTR_V999.mask}}', 'VLAN {{VLAN_MGT}}, ≤8 хостов'],
  ['HQ-RTR', 'gre1', '{{GRE_HQ.ip}}', '{{GRE_HQ.mask}}', 'туннель до BR-RTR'],
  ['BR-RTR', '{{IF_BRRTR_WAN}}', '{{BR_RTR_WAN.ip}}', '{{BR_RTR_WAN.mask}}', 'к ISP'],
  ['BR-RTR', '{{IF_BRRTR_LAN}}', '{{BR_RTR_LAN.ip}}', '{{BR_RTR_LAN.mask}}', 'BR-NET к BR-SRV'],
  ['BR-RTR', 'gre1', '{{GRE_BR.ip}}', '{{GRE_BR.mask}}', 'туннель до HQ-RTR'],
  ['HQ-SRV', '{{IF_HQSRV}}', '{{HQ_SRV.ip}}', '{{HQ_SRV.mask}}', 'DNS, веб, RAID, NFS, ЦС, atop'],
  ['BR-SRV', '{{IF_BRSRV}}', '{{BR_SRV.ip}}', '{{BR_SRV.mask}}', 'Samba DC, Ansible, Docker'],
  ['HQ-CLI', '{{IF_HQCLI}}', '{{HQ_CLI.ip}}', '{{HQ_CLI.mask}}', 'DHCP-клиент, доменный']
];
window.DX_IFACE_HEADERS = ['Узел', 'Интерфейс', 'Адрес', 'Маска', 'Назначение'];

window.DX_DNS = [
  ['HQ-RTR', 'hq-rtr.{{DOMAIN}}', 'A'],
  ['BR-RTR', 'br-rtr.{{DOMAIN}}', 'A'],
  ['HQ-SRV', 'hq-srv.{{DOMAIN}}', 'A, PTR'],
  ['HQ-CLI', 'hq-cli.{{DOMAIN}}', 'A'],
  ['BR-SRV', 'br-srv.{{DOMAIN}}', 'A, PTR'],
  ['ISP (в сторону HQ-RTR)', 'docker.{{DOMAIN}}', 'A'],
  ['ISP (в сторону BR-RTR)', 'web.{{DOMAIN}}', 'A']
];
window.DX_DNS_HEADERS = ['Устройство', 'Запись', 'Тип'];

window.DX_TASKS = [];

window.DX_TASKS.push(
  {
    module: 1, num: 1, title: 'Имена устройств и расчёт IPv4-адресации (VLSM)', devices: ALL6, time: '20 мин',
    why: 'FQDN на каждом узле плюс адресация по VLSM с жёсткими рамками ёмкости. Маску считают по 2^n − 2: ≤32 → /27, ≤16 → /28, ≤8 → /29. Сети — из приватного диапазона RFC 1918. Сведения заносят в Таблицу 2, имена — в Таблицу 3.',
    steps: [
      { dev: 'ISP', text: 'Имя узла', cmd: 'hostnamectl set-hostname isp\nexec bash' },
      { dev: 'HQ-RTR', text: 'Имя узла', cmd: 'hostnamectl set-hostname hq-rtr.{{DOMAIN}}\nexec bash' },
      { dev: 'BR-RTR', text: 'Имя узла', cmd: 'hostnamectl set-hostname br-rtr.{{DOMAIN}}\nexec bash' },
      { dev: 'HQ-SRV', text: 'Имя узла', cmd: 'hostnamectl set-hostname hq-srv.{{DOMAIN}}\nexec bash' },
      { dev: 'BR-SRV', text: 'Имя узла', cmd: 'hostnamectl set-hostname br-srv.{{DOMAIN}}\nexec bash' },
      { dev: 'HQ-CLI', text: 'Имя узла', cmd: 'hostnamectl set-hostname hq-cli.{{DOMAIN}}\nexec bash' },
      {
        dev: 'HQ-RTR', text: 'Внешний интерфейс к ISP + шлюз',
        cmd: {
          alt: 'rm -rf /etc/net/ifaces/{{IF_HQRTR_WAN}}\nmkdir /etc/net/ifaces/{{IF_HQRTR_WAN}}\necho "TYPE=eth" > /etc/net/ifaces/{{IF_HQRTR_WAN}}/options\necho "{{HQ_RTR_WAN}}" > /etc/net/ifaces/{{IF_HQRTR_WAN}}/ipv4address\necho "default via {{ISP_HQ.ip}}" > /etc/net/ifaces/{{IF_HQRTR_WAN}}/ipv4route\necho "nameserver {{EXT_DNS}}" > /etc/net/ifaces/{{IF_HQRTR_WAN}}/resolv.conf',
          nm: 'nmcli con mod "{{IF_HQRTR_WAN}}" ipv4.addresses {{HQ_RTR_WAN}} ipv4.gateway {{ISP_HQ.ip}} ipv4.dns "{{EXT_DNS}}" ipv4.method manual\nnmcli con up "{{IF_HQRTR_WAN}}"'
        }
      },
      {
        dev: 'HQ-RTR', text: 'VLAN 100 (SRV-NET, ≤32 → /27)',
        cmd: {
          alt: 'mkdir /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_SRV}}\ncat <<EOF > /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_SRV}}/options\nTYPE=vlan\nHOST={{IF_HQRTR_LAN}}\nVID={{VLAN_SRV}}\nEOF\necho "{{HQ_RTR_V100}}" > /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_SRV}}/ipv4address',
          nm: 'nmcli con add type vlan con-name vlan{{VLAN_SRV}} dev {{IF_HQRTR_LAN}} id {{VLAN_SRV}} ipv4.addresses {{HQ_RTR_V100}} ipv4.method manual\nnmcli con up vlan{{VLAN_SRV}}'
        }
      },
      {
        dev: 'HQ-RTR', text: 'VLAN 200 (CLI-NET, ≤16 → /28)',
        cmd: {
          alt: 'mkdir /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_CLI}}\ncat <<EOF > /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_CLI}}/options\nTYPE=vlan\nHOST={{IF_HQRTR_LAN}}\nVID={{VLAN_CLI}}\nEOF\necho "{{HQ_RTR_V200}}" > /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_CLI}}/ipv4address',
          nm: 'nmcli con add type vlan con-name vlan{{VLAN_CLI}} dev {{IF_HQRTR_LAN}} id {{VLAN_CLI}} ipv4.addresses {{HQ_RTR_V200}} ipv4.method manual\nnmcli con up vlan{{VLAN_CLI}}'
        }
      },
      {
        dev: 'HQ-RTR', text: 'VLAN 999 (управление, ≤8 → /29) и перезапуск сети',
        cmd: {
          alt: 'mkdir /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_MGT}}\ncat <<EOF > /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_MGT}}/options\nTYPE=vlan\nHOST={{IF_HQRTR_LAN}}\nVID={{VLAN_MGT}}\nEOF\necho "{{HQ_RTR_V999}}" > /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_MGT}}/ipv4address\nsystemctl restart network\nip -c -br a',
          nm: 'nmcli con add type vlan con-name vlan{{VLAN_MGT}} dev {{IF_HQRTR_LAN}} id {{VLAN_MGT}} ipv4.addresses {{HQ_RTR_V999}} ipv4.method manual\nnmcli con up vlan{{VLAN_MGT}}'
        }
      },
      {
        dev: 'BR-RTR', text: 'Интерфейс к ISP + шлюз',
        cmd: {
          alt: 'rm -rf /etc/net/ifaces/{{IF_BRRTR_WAN}}\nmkdir /etc/net/ifaces/{{IF_BRRTR_WAN}}\necho "TYPE=eth" > /etc/net/ifaces/{{IF_BRRTR_WAN}}/options\necho "{{BR_RTR_WAN}}" > /etc/net/ifaces/{{IF_BRRTR_WAN}}/ipv4address\necho "default via {{ISP_BR.ip}}" > /etc/net/ifaces/{{IF_BRRTR_WAN}}/ipv4route\necho "nameserver {{EXT_DNS}}" > /etc/net/ifaces/{{IF_BRRTR_WAN}}/resolv.conf',
          nm: 'nmcli con mod "{{IF_BRRTR_WAN}}" ipv4.addresses {{BR_RTR_WAN}} ipv4.gateway {{ISP_BR.ip}} ipv4.dns "{{EXT_DNS}}" ipv4.method manual\nnmcli con up "{{IF_BRRTR_WAN}}"'
        }
      },
      {
        dev: 'BR-RTR', text: 'Интерфейс к BR-SRV: сеть BR-NET (≤16 → /28)',
        cmd: {
          alt: 'mkdir /etc/net/ifaces/{{IF_BRRTR_LAN}}\necho "TYPE=eth" > /etc/net/ifaces/{{IF_BRRTR_LAN}}/options\necho "{{BR_RTR_LAN}}" > /etc/net/ifaces/{{IF_BRRTR_LAN}}/ipv4address\nsystemctl restart network\nip -c -br a',
          nm: 'nmcli con mod "{{IF_BRRTR_LAN}}" ipv4.addresses {{BR_RTR_LAN}} ipv4.method manual\nnmcli con up "{{IF_BRRTR_LAN}}"'
        },
        note: 'Шлюз BR-SRV = {{BR_SRV_GW}} — это интерфейс BR-RTR в BR-NET. BR-FW в стенде нет, BR-RTR напрямую ведёт сеть BR-SRV.'
      },
      {
        dev: 'HQ-SRV', text: 'Адрес в VLAN 100, шлюз на HQ-RTR',
        cmd: {
          alt: 'rm -rf /etc/net/ifaces/{{IF_HQSRV}}\nmkdir /etc/net/ifaces/{{IF_HQSRV}}\necho "TYPE=eth" > /etc/net/ifaces/{{IF_HQSRV}}/options\necho "{{HQ_SRV}}" > /etc/net/ifaces/{{IF_HQSRV}}/ipv4address\necho "default via {{HQ_RTR_V100.ip}}" > /etc/net/ifaces/{{IF_HQSRV}}/ipv4route\necho "nameserver {{EXT_DNS}}" > /etc/net/ifaces/{{IF_HQSRV}}/resolv.conf\nsystemctl restart network',
          nm: 'nmcli con mod "{{IF_HQSRV}}" ipv4.addresses {{HQ_SRV}} ipv4.gateway {{HQ_RTR_V100.ip}} ipv4.dns "{{EXT_DNS}}" ipv4.method manual\nnmcli con up "{{IF_HQSRV}}"'
        }
      },
      {
        dev: 'BR-SRV', text: 'Адрес в BR-NET, шлюз на BR-RTR',
        cmd: {
          alt: 'rm -rf /etc/net/ifaces/{{IF_BRSRV}}\nmkdir /etc/net/ifaces/{{IF_BRSRV}}\necho "TYPE=eth" > /etc/net/ifaces/{{IF_BRSRV}}/options\necho "{{BR_SRV}}" > /etc/net/ifaces/{{IF_BRSRV}}/ipv4address\necho "default via {{BR_SRV_GW}}" > /etc/net/ifaces/{{IF_BRSRV}}/ipv4route\necho "nameserver {{EXT_DNS}}" > /etc/net/ifaces/{{IF_BRSRV}}/resolv.conf\nsystemctl restart network',
          nm: 'nmcli con mod "{{IF_BRSRV}}" ipv4.addresses {{BR_SRV}} ipv4.gateway {{BR_SRV_GW}} ipv4.dns "{{EXT_DNS}}" ipv4.method manual\nnmcli con up "{{IF_BRSRV}}"'
        }
      },
      {
        dev: 'HQ-CLI', text: 'Пока DHCP, адрес придёт в пункте 9',
        cmd: {
          alt: 'echo "dhcp" > /etc/net/ifaces/{{IF_HQCLI}}/ipv4address\nsystemctl restart network',
          nm: 'nmcli con mod "{{IF_HQCLI}}" ipv4.method auto\nnmcli con up "{{IF_HQCLI}}"'
        }
      }
    ],
    check: [
      { dev: 'любой узел', cmd: 'hostname -f', expect: 'полное имя вида hq-rtr.{{DOMAIN}}' },
      { dev: 'любой узел', cmd: 'ip -c -br a', expect: 'адрес и маска соответствуют Таблице 2' },
      { dev: 'HQ-RTR', cmd: 'ip -c r', expect: 'есть default via {{ISP_HQ.ip}}' }
    ],
    report: [{ req: 'Таблица 2', cmd: 'ip -c -br a\nip route', text: 'сведения об адресах заносят в Таблицу 2 бланка' }],
    pitfall: 'Маска «на глаз»: VLAN 200 с /27 даёт 30 адресов, а требуется ≤16 — минус за VLSM. Вторая ошибка: три VLAN-подынтерфейса на ОДНОМ адаптере, отдельный порт на каждый VLAN делать нельзя.'
  },
  {
    module: 1, num: 2, title: 'ISP: доступ в Интернет, адресация каналов и MASQUERADE', devices: ['ISP'], time: '10 мин',
    why: 'ISP вверх получает адрес по DHCP, вниз смотрит в две фиксированные сети (к HQ-RTR и к BR-RTR) и выполняет динамическую трансляцию портов, чтобы оба офиса вышли в Интернет.',
    steps: [
      {
        dev: 'ISP', text: 'WAN — адрес по DHCP',
        cmd: {
          alt: 'rm -rf /etc/net/ifaces/{{IF_ISP_WAN}}\nmkdir /etc/net/ifaces/{{IF_ISP_WAN}}\necho "TYPE=eth" > /etc/net/ifaces/{{IF_ISP_WAN}}/options\necho "dhcp" > /etc/net/ifaces/{{IF_ISP_WAN}}/ipv4address\nsystemctl restart network',
          nm: 'nmcli con mod "{{IF_ISP_WAN}}" ipv4.method auto\nnmcli con up "{{IF_ISP_WAN}}"'
        }
      },
      {
        dev: 'ISP', text: 'Канал в сторону HQ-RTR',
        cmd: {
          alt: 'mkdir /etc/net/ifaces/{{IF_ISP_HQ}}\necho "TYPE=eth" > /etc/net/ifaces/{{IF_ISP_HQ}}/options\necho "{{ISP_HQ}}" > /etc/net/ifaces/{{IF_ISP_HQ}}/ipv4address',
          nm: 'nmcli con mod "{{IF_ISP_HQ}}" ipv4.addresses {{ISP_HQ}} ipv4.method manual\nnmcli con up "{{IF_ISP_HQ}}"'
        }
      },
      {
        dev: 'ISP', text: 'Канал в сторону BR-RTR',
        cmd: {
          alt: 'mkdir /etc/net/ifaces/{{IF_ISP_BR}}\necho "TYPE=eth" > /etc/net/ifaces/{{IF_ISP_BR}}/options\necho "{{ISP_BR}}" > /etc/net/ifaces/{{IF_ISP_BR}}/ipv4address\nsystemctl restart network',
          nm: 'nmcli con mod "{{IF_ISP_BR}}" ipv4.addresses {{ISP_BR}} ipv4.method manual\nnmcli con up "{{IF_ISP_BR}}"'
        }
      },
      {
        dev: 'ISP', text: 'Форвардинг и NAT (MASQUERADE)',
        cmd: FWD_ON + '\n' + IPT_INSTALL + '\niptables -t nat -A POSTROUTING -o {{IF_ISP_WAN}} -j MASQUERADE\n' + IPT_SAVE
      },
      { dev: 'HQ-RTR', text: 'Проверка канала до ISP', cmd: 'ping -c3 {{ISP_HQ.ip}}' },
      { dev: 'BR-RTR', text: 'Проверка канала до ISP', cmd: 'ping -c3 {{ISP_BR.ip}}' }
    ],
    check: [
      { dev: 'ISP', cmd: 'iptables -t nat -L POSTROUTING -n -v', expect: 'правило MASQUERADE на WAN-интерфейс' },
      { dev: 'HQ-RTR', cmd: 'ping -c3 8.8.8.8', expect: 'Интернет есть' },
      { dev: 'BR-RTR', cmd: 'ping -c3 8.8.8.8', expect: 'и со стороны BR' }
    ],
    report: [{ req: 'пункт 2', cmd: 'ip -c -br a\niptables -t nat -L POSTROUTING -n -v\nping -c4 8.8.8.8' }],
    pitfall: 'Забывают ip_forward на ISP — офисы пингуют провайдера, но в Интернет не выходят. И ставят MASQUERADE на -i вместо -o: адрес не подменяется.'
  },
  {
    module: 1, num: 3, title: 'Локальные учётные записи sshuser и net_admin', devices: RTRS.concat(SRVS), time: '8 мин',
    why: 'sshuser — на серверах HQ-SRV и BR-SRV с UID {{SSH_UID}} и sudo без пароля; net_admin — на маршрутизаторах HQ-RTR и BR-RTR.',
    steps: SRVS.map(function (d) {
      return {
        dev: d, text: 'Пользователь sshuser, UID {{SSH_UID}}',
        cmd: 'useradd -u {{SSH_UID}} -m -s /bin/bash sshuser\necho "sshuser:{{PASS}}" | chpasswd\nusermod -aG wheel sshuser\necho "sshuser ALL=(ALL:ALL) NOPASSWD: ALL" > /etc/sudoers.d/sshuser\nchmod 440 /etc/sudoers.d/sshuser'
      };
    }).concat(RTRS.map(function (d) {
      return {
        dev: d, text: 'Пользователь net_admin',
        cmd: 'useradd -m -s /bin/bash net_admin\necho "net_admin:{{PASS}}" | chpasswd\nusermod -aG wheel net_admin\necho "net_admin ALL=(ALL:ALL) NOPASSWD: ALL" > /etc/sudoers.d/net_admin\nchmod 440 /etc/sudoers.d/net_admin'
      };
    })),
    check: [
      { dev: 'HQ-SRV', cmd: 'id sshuser', expect: 'uid={{SSH_UID}}(sshuser) ... wheel' },
      { dev: 'HQ-RTR', cmd: 'sudo -l -U net_admin', expect: '(ALL) NOPASSWD: ALL' }
    ],
    report: [{ req: 'пункт 3', cmd: 'id sshuser\nid net_admin\nsudo -l -U net_admin' }],
    pitfall: 'UID берут 2027 по привычке — на твоей площадке {{SSH_UID}}. Файл в /etc/sudoers.d/ без chmod 440 sudo не читает.'
  },
  {
    module: 1, num: 4, title: 'Коммутация в сегменте HQ: VLAN 100 / 200 / 999 с одного адаптера', devices: ['HQ-RTR', 'HQ-SRV', 'HQ-CLI', 'HQ-SW'], time: '12 мин',
    why: 'Маршрутизация между тремя VLAN идёт через ОДИН адаптер HQ-RTR (router-on-a-stick). HQ-SW пропускает тегированный трафик 802.1Q и отдаёт портам сервера и клиента свои VLAN.',
    steps: [
      {
        dev: 'HQ-RTR', text: 'Поднять транк-адаптер без адреса',
        cmd: {
          alt: 'mkdir /etc/net/ifaces/{{IF_HQRTR_LAN}}\necho "TYPE=eth" > /etc/net/ifaces/{{IF_HQRTR_LAN}}/options\nip link set {{IF_HQRTR_LAN}} up',
          nm: 'nmcli con mod "{{IF_HQRTR_LAN}}" ipv4.method disabled\nnmcli con up "{{IF_HQRTR_LAN}}"'
        },
        note: 'Адреса подынтерфейсов VLAN уже проставлены в пункте 1 — на базовом {{IF_HQRTR_LAN}} своего IPv4 нет.'
      },
      {
        dev: 'HQ-SW', text: 'Пропустить VLAN (виртуальный коммутатор)',
        cmd: 'настройка в Proxmox / на коммутаторе',
        note: 'В Proxmox роль HQ-SW — linux bridge с vlan-aware=1 (Node → System → Network → Bridge → VLAN aware). Теги: HQ-SRV → {{VLAN_SRV}}, HQ-CLI → {{VLAN_CLI}}, адаптер HQ-RTR — без тега (транк).'
      },
      { dev: 'HQ-SRV', text: 'Сервер — без VLAN в ОС', cmd: 'ip -c -br a', note: 'Разтегирование делает bridge. На HQ-SRV обычный {{IF_HQSRV}} с адресом {{HQ_SRV}}.' },
      { dev: 'HQ-CLI', text: 'Клиент — тоже без VLAN в ОС', cmd: 'ip -c -br a', note: 'HQ-CLI попадает в VLAN {{VLAN_CLI}} на порту коммутатора, адрес получит по DHCP в пункте 9.' }
    ],
    check: [
      { dev: 'HQ-RTR', cmd: 'ip -c -br a', expect: 'три подынтерфейса .{{VLAN_SRV}} / .{{VLAN_CLI}} / .{{VLAN_MGT}} на одном базовом {{IF_HQRTR_LAN}}' },
      { dev: 'HQ-RTR', cmd: 'ping -c3 {{HQ_SRV.ip}}', expect: 'VLAN {{VLAN_SRV}} доступен' },
      { dev: 'HQ-SRV', cmd: 'ping -c3 {{HQ_RTR_V200.ip}}', expect: 'маршрутизация между VLAN работает' }
    ],
    report: [{ req: 'пункт 4', cmd: 'ip -c -br a\ncat /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_SRV}}/options' }],
    pitfall: 'Отдельный адаптер ВМ на каждый VLAN — требование «один адаптер» не выполнено. Второй промах: рисуют VLAN-интерфейс в ОС сервера, тогда как тег снимает bridge.'
  },
  {
    module: 1, num: 5, title: 'Безопасный удалённый доступ: SSH на порт {{SSH_PORT}}', devices: SRVS, time: '8 мин',
    why: 'Три требования: нестандартный порт {{SSH_PORT}}, доступ только для sshuser, не более двух попыток и баннер «Authorized access only». В ALT конфиг — /etc/openssh/sshd_config.',
    steps: SRVS.map(function (d) {
      return {
        dev: d, text: 'Настроить sshd',
        cmd: 'printf "Port {{SSH_PORT}}\\nAllowUsers sshuser\\nMaxAuthTries 2\\nBanner /etc/openssh/banner\\n" >> /etc/openssh/sshd_config\necho "Authorized access only" > /etc/openssh/banner\nsshd -t\nsystemctl enable --now sshd\nsystemctl restart sshd',
        note: 'Перед restart — обязательно sshd -t. Держи открытой консоль ВМ: при битом конфиге SSH-доступ пропадёт.'
      };
    }),
    check: [
      { dev: 'HQ-SRV', cmd: 'ss -tlnp | grep {{SSH_PORT}}', expect: 'sshd слушает {{SSH_PORT}}' },
      { dev: 'HQ-RTR', cmd: 'ssh -p {{SSH_PORT}} sshuser@{{HQ_SRV.ip}}', expect: 'запрашивает пароль и показывает баннер' }
    ],
    report: [{ req: 'пункт 5', cmd: 'ss -tlnp | grep sshd\nssh -p {{SSH_PORT}} sshuser@{{HQ_SRV.ip}}' }],
    pitfall: 'Banner и MaxAuthTries должны быть активны, а не закомментированы. И firewall позже должен пропускать {{SSH_PORT}}, а не 22.'
  },
  {
    module: 1, num: 6, title: 'IP-туннель GRE между HQ и BR', devices: RTRS, time: '10 мин',
    why: 'Между офисами на HQ-RTR и BR-RTR — туннель GRE. Внутри диапазона 10.10.10.0/24 берут минимальную маску под два адреса — /30.',
    steps: [
      {
        dev: 'HQ-RTR', text: 'Создать gre1',
        cmd: {
          alt: 'mkdir /etc/net/ifaces/gre1\ncat <<EOF > /etc/net/ifaces/gre1/options\nTYPE=iptun\nTUNTYPE=gre\nTUNLOCAL={{HQ_RTR_WAN.ip}}\nTUNREMOTE={{BR_RTR_WAN.ip}}\nTUNOPTIONS="ttl 64"\nHOST={{IF_HQRTR_WAN}}\nEOF\necho "{{GRE_HQ}}" > /etc/net/ifaces/gre1/ipv4address\nsystemctl restart network\nip -c -br -4 a',
          nm: 'nmcli con add type ip-tunnel con-name gre1 ifname gre1 mode gre local {{HQ_RTR_WAN.ip}} remote {{BR_RTR_WAN.ip}}\nnmcli con mod gre1 ipv4.addresses {{GRE_HQ}} ipv4.method manual\nnmcli con up gre1'
        }
      },
      {
        dev: 'BR-RTR', text: 'Зеркальный gre1',
        cmd: {
          alt: 'mkdir /etc/net/ifaces/gre1\ncat <<EOF > /etc/net/ifaces/gre1/options\nTYPE=iptun\nTUNTYPE=gre\nTUNLOCAL={{BR_RTR_WAN.ip}}\nTUNREMOTE={{HQ_RTR_WAN.ip}}\nTUNOPTIONS="ttl 64"\nHOST={{IF_BRRTR_WAN}}\nEOF\necho "{{GRE_BR}}" > /etc/net/ifaces/gre1/ipv4address\nsystemctl restart network\nip -c -br -4 a',
          nm: 'nmcli con add type ip-tunnel con-name gre1 ifname gre1 mode gre local {{BR_RTR_WAN.ip}} remote {{HQ_RTR_WAN.ip}}\nnmcli con mod gre1 ipv4.addresses {{GRE_BR}} ipv4.method manual\nnmcli con up gre1'
        }
      }
    ],
    check: [
      { dev: 'HQ-RTR', cmd: 'ip -c -br a show gre1', expect: 'gre1 UP, адрес {{GRE_HQ}}' },
      { dev: 'HQ-RTR', cmd: 'ping -c3 {{GRE_BR.ip}}', expect: 'туннель работает' },
      { dev: 'BR-RTR', cmd: 'ping -c3 {{GRE_HQ.ip}}', expect: 'и в обратную сторону' }
    ],
    report: [{ req: 'пункт 6', cmd: 'ip -c -br -4 a | grep gre\ncat /etc/net/ifaces/gre1/options\nping -c4 {{GRE_BR.ip}}' }],
    pitfall: 'Берут /31 или /29 — «минимально возможная маска» для двух узлов трактуется как /30. И путают local/remote: туннель поднят, ping не идёт.'
  },
  {
    module: 1, num: 7, title: 'Динамическая маршрутизация OSPF: HQ-RTR и BR-RTR', devices: RTRS, time: '15 мин',
    why: 'Сети одного офиса должны быть доступны из другого. Протокол OSPF активен на интерфейсах туннеля, аутентификация MD5 с паролем из условия. BR-FW в стенде нет — соседство только HQ-RTR ↔ BR-RTR через gre1.',
    steps: [
      { dev: 'HQ-RTR', text: 'Установить и включить FRR', cmd: 'apt-get update\napt-get install -y frr\nsed -i "s/ospfd=no/ospfd=yes/" /etc/frr/daemons\nsystemctl enable --now frr' },
      {
        dev: 'HQ-RTR', text: 'Конфигурация OSPF (vtysh)',
        cmd: 'vtysh',
        file: {
          path: 'режим vtysh (config terminal)',
          body: 'configure terminal\nrouter ospf\n ospf router-id {{RID_HQ}}\n network {{GRE_HQ.net}}/{{GRE_HQ.pfx}} area {{OSPF_AREA}}\n network {{HQ_RTR_V100.net}}/{{HQ_RTR_V100.pfx}} area {{OSPF_AREA}}\n network {{HQ_RTR_V200.net}}/{{HQ_RTR_V200.pfx}} area {{OSPF_AREA}}\n network {{HQ_RTR_V999.net}}/{{HQ_RTR_V999.pfx}} area {{OSPF_AREA}}\n passive-interface default\n no passive-interface gre1\n!\ninterface gre1\n ip ospf authentication message-digest\n ip ospf message-digest-key 1 md5 {{PASS}}\nend\nwrite memory\nexit'
        }
      },
      { dev: 'BR-RTR', text: 'FRR на BR-RTR', cmd: 'apt-get install -y frr\nsed -i "s/ospfd=no/ospfd=yes/" /etc/frr/daemons\nsystemctl enable --now frr' },
      {
        dev: 'BR-RTR', text: 'Конфигурация OSPF (vtysh)',
        cmd: 'vtysh',
        file: {
          path: 'режим vtysh (config terminal)',
          body: 'configure terminal\nrouter ospf\n ospf router-id {{RID_BR}}\n network {{GRE_BR.net}}/{{GRE_BR.pfx}} area {{OSPF_AREA}}\n network {{BR_RTR_LAN.net}}/{{BR_RTR_LAN.pfx}} area {{OSPF_AREA}}\n passive-interface default\n no passive-interface gre1\n!\ninterface gre1\n ip ospf authentication message-digest\n ip ospf message-digest-key 1 md5 {{PASS}}\nend\nwrite memory\nexit'
        },
        note: 'Активным делают gre1 — сосед с HQ-RTR. Сеть BR-NET ({{IF_BRRTR_LAN}}) попадает в OSPF через network-строку и раздаётся как connected.'
      }
    ],
    check: [
      { dev: 'HQ-RTR', cmd: 'vtysh -c "show ip ospf neighbor"', expect: 'FULL с BR-RTR через 30–40 секунд' },
      { dev: 'BR-RTR', cmd: 'vtysh -c "show ip route ospf"', expect: 'сети HQ и туннеля' },
      { dev: 'HQ-RTR', cmd: 'ping -c3 {{BR_SRV.ip}}', expect: 'сквозная доступность через туннель' }
    ],
    report: [{ req: 'пункт 7', cmd: 'vtysh -c "show ip ospf neighbor"\nvtysh -c "show ip route ospf"\nvtysh -c "show running-config"' }],
    pitfall: 'Забывают write memory — после перезагрузки FRR пустой. Не снимают passive с gre1 — соседство висит в Init/2-Way. Router-id одинаковый у двух узлов — соседство не поднимется.'
  },
  {
    module: 1, num: 8, title: 'Форвардинг и NAT на HQ-RTR и BR-RTR', devices: RTRS, time: '8 мин',
    why: 'Оба офиса выходят в Интернет через свои маршрутизаторы: MASQUERADE наружу с WAN-интерфейса, трафик из внутренних сетей пропускается в FORWARD.',
    steps: RTRS.map(function (d) {
      var wan = d === 'HQ-RTR' ? '{{IF_HQRTR_WAN}}' : '{{IF_BRRTR_WAN}}';
      var lan = d === 'HQ-RTR' ? '{{IF_HQRTR_LAN}}.{{VLAN_CLI}}' : '{{IF_BRRTR_LAN}}';
      var tpl = FWD_ON + '\n' + IPT_INSTALL + '\niptables -t nat -A POSTROUTING -o @WAN@ -j MASQUERADE\niptables -A FORWARD -i @LAN@ -o @WAN@ -j ACCEPT\n' + IPT_SAVE;
      return { dev: d, text: 'Форвардинг + NAT в сторону ISP', cmd: tpl.replace(/@WAN@/g, wan).replace(/@LAN@/g, lan) };
    }),
    check: [
      { dev: 'HQ-RTR', cmd: 'cat /proc/sys/net/ipv4/ip_forward', expect: '1' },
      { dev: 'HQ-SRV', cmd: 'ping -c3 8.8.8.8', expect: 'Интернет из HQ' },
      { dev: 'BR-SRV', cmd: 'ping -c3 8.8.8.8', expect: 'Интернет из BR — путь через BR-RTR' }
    ],
    report: [{ req: 'пункт 8', cmd: 'iptables -t nat -L POSTROUTING -n -v' }],
    pitfall: 'Сохраняют через `service iptables save` или ставят пакет `iptables-service` — в ALT их нет. Правильно: `iptables-save >> /etc/sysconfig/iptables` и `systemctl enable --now iptables.service`.'
  },
  {
    module: 1, num: 9, title: 'DHCP для сети HQ-CLI', devices: ['HQ-RTR', 'HQ-CLI'], time: '10 мин',
    why: 'Сервер DHCP — HQ-RTR, клиент — HQ-CLI. Пул НЕ включает адрес маршрутизатора, шлюз — HQ-RTR, DNS — HQ-SRV, суффикс {{DOMAIN}}.',
    steps: [
      { dev: 'HQ-RTR', text: 'Установить пакет', cmd: 'apt-get install -y dhcp-server' },
      {
        dev: 'HQ-RTR', text: 'Описать подсеть и параметры',
        cmd: 'vim /etc/dhcp/dhcpd.conf',
        file: {
          path: '/etc/dhcp/dhcpd.conf',
          body: 'option domain-name "{{DOMAIN}}";\noption domain-name-servers {{HQ_SRV.ip}};\ndefault-lease-time 600;\nmax-lease-time 7200;\nauthoritative;\nsubnet {{HQ_RTR_V200.net}} netmask {{HQ_RTR_V200.mask}} {\n  range {{DHCP_FROM}} {{DHCP_TO}};\n  option routers {{HQ_RTR_V200.ip}};\n}'
        },
        note: 'Пул {{DHCP_FROM}}–{{DHCP_TO}} намеренно НЕ включает {{HQ_RTR_V200.ip}} — адрес маршрутизатора исключён из выдачи.'
      },
      {
        dev: 'HQ-RTR', text: 'Привязать к интерфейсу VLAN 200 и запустить',
        cmd: 'sed -i "s/DHCPDARGS=.*/DHCPDARGS=\\"{{IF_HQRTR_LAN}}.{{VLAN_CLI}}\\"/g" /etc/sysconfig/dhcpd\nsystemctl enable --now dhcpd.service\nsystemctl status dhcpd --no-pager',
        note: 'В ALT переменная может называться DHCPD_ARGS — сначала посмотри содержимое /etc/sysconfig/dhcpd.'
      },
      {
        dev: 'HQ-CLI', text: 'Получить адрес',
        cmd: {
          alt: 'echo "dhcp" > /etc/net/ifaces/{{IF_HQCLI}}/ipv4address\nsystemctl restart network\nip -c -br a',
          nm: 'nmcli con mod "{{IF_HQCLI}}" ipv4.method auto\nnmcli con up "{{IF_HQCLI}}"\nip -c -br a'
        }
      }
    ],
    check: [
      { dev: 'HQ-RTR', cmd: 'journalctl -eu dhcpd -n 20 --no-pager', expect: 'active (running), ошибок нет' },
      { dev: 'HQ-CLI', cmd: 'ip -c -br a', expect: 'адрес из {{DHCP_FROM}}–{{DHCP_TO}}, не {{HQ_RTR_V200.ip}}' },
      { dev: 'HQ-CLI', cmd: 'cat /etc/resolv.conf', expect: 'nameserver {{HQ_SRV.ip}} и суффикс {{DOMAIN}}' }
    ],
    report: [{ req: 'пункт 9', cmd: 'systemctl status dhcpd --no-pager\njournalctl -eu dhcpd -n 20 --no-pager' }, { req: 'на клиенте', cmd: 'ip -c -br a\ncat /etc/resolv.conf' }],
    pitfall: 'Пул, включающий адрес маршрутизатора — прямой минус. И пул вне подсети /28 — dhcpd стартует и молчит.'
  },
  {
    module: 1, num: 10, title: 'DNS: основной сервер на HQ-SRV, Таблица 3 записей', devices: ['HQ-SRV', 'HQ-CLI'], time: '15 мин',
    why: 'HQ-SRV разрешает имена по Таблице 3. PTR требуются только для hq-srv и br-srv. Пересылка — на {{EXT_DNS}}.',
    steps: [
      { dev: 'HQ-SRV', text: 'Установить BIND', cmd: 'apt-get install -y bind\nsystemctl enable named' },
      {
        dev: 'HQ-SRV', text: 'Главный конфигурационный файл',
        cmd: 'vim /etc/bind/named.conf',
        file: {
          path: '/etc/bind/named.conf',
          body: 'options {\n    directory "/var/bind";\n    listen-on { any; };\n    allow-query { any; };\n    recursion yes;\n    forwarders { {{EXT_DNS}}; 77.88.8.3; };\n    forward first;\n};\nzone "{{DOMAIN}}" IN {\n    type master;\n    file "/etc/bind/{{DOMAIN}}.zone";\n};\nzone "{{HQ_RTR_V100.rev}}.in-addr.arpa" IN {\n    type master;\n    file "/etc/bind/{{HQ_RTR_V100.rev}}.rev";\n};'
        }
      },
      {
        dev: 'HQ-SRV', text: 'Прямая зона — по Таблице 3',
        cmd: 'vim /etc/bind/{{DOMAIN}}.zone',
        file: {
          path: '/etc/bind/{{DOMAIN}}.zone',
          body: '$TTL 86400\n@   IN SOA hq-srv.{{DOMAIN}}. admin.{{DOMAIN}}. (\n        2027010101 ; serial\n        3600 ; refresh\n        1800 ; retry\n        604800 ; expire\n        86400 ) ; minimum\n@       IN  NS  hq-srv.{{DOMAIN}}.\nhq-rtr  IN  A   {{HQ_RTR_V100.ip}}\nbr-rtr  IN  A   {{BR_RTR_WAN.ip}}\nhq-srv  IN  A   {{HQ_SRV.ip}}\nhq-cli  IN  A   {{HQ_CLI.ip}}\nbr-srv  IN  A   {{BR_SRV.ip}}\ndocker  IN  A   {{ISP_HQ.ip}}\nweb     IN  A   {{ISP_BR.ip}}'
        },
        note: 'PTR живут в отдельной обратной зоне.'
      },
      {
        dev: 'HQ-SRV', text: 'Обратная зона — только для серверов',
        cmd: 'vim /etc/bind/{{HQ_RTR_V100.rev}}.rev',
        file: { path: '/etc/bind/{{HQ_RTR_V100.rev}}.rev', body: '$TTL 86400\n@   IN SOA  hq-srv.{{DOMAIN}}. admin.{{DOMAIN}}. (\n        2027010101 3600 1800 604800 86400 )\n@   IN  NS   hq-srv.{{DOMAIN}}.\n2   IN  PTR  hq-srv.{{DOMAIN}}.' },
        note: 'PTR для br-srv ({{BR_SRV.ip}}) — в другой сети {{BR_RTR_LAN.net}}; если эксперт требует, добавь отдельную зону {{BR_SRV.rev}}.in-addr.arpa с 2 IN PTR br-srv.{{DOMAIN}}.'
      },
      { dev: 'HQ-SRV', text: 'Проверить и перезапустить', cmd: 'named-checkconf /etc/bind/named.conf\nnamed-checkzone {{DOMAIN}} /etc/bind/{{DOMAIN}}.zone\nsystemctl restart named' },
      {
        dev: 'HQ-CLI', text: 'Указать DNS и проверить',
        cmd: {
          alt: 'echo "nameserver {{HQ_SRV.ip}}" > /etc/resolv.conf\nhost hq-srv.{{DOMAIN}}',
          nm: 'nmcli con mod "{{IF_HQCLI}}" ipv4.dns "{{HQ_SRV.ip}}"\nnmcli con up "{{IF_HQCLI}}"\nhost hq-srv.{{DOMAIN}}'
        }
      }
    ],
    check: [
      { dev: 'HQ-SRV', cmd: 'nslookup hq-srv.{{DOMAIN}} 127.0.0.1', expect: '{{HQ_SRV.ip}}' },
      { dev: 'HQ-SRV', cmd: 'dig -x {{HQ_SRV.ip}} @127.0.0.1 +short', expect: 'hq-srv.{{DOMAIN}} (PTR есть)' },
      { dev: 'HQ-CLI', cmd: 'host web.{{DOMAIN}}', expect: '{{ISP_BR.ip}} — интерфейс ISP в сторону BR-RTR' }
    ],
    report: [{ req: 'пункт 10', cmd: 'nslookup hq-srv.{{DOMAIN}}\ndig -x {{HQ_SRV.ip}} +short' }],
    pitfall: 'Забывают точку в конце имён в NS/SOA/PTR — BIND падает. Не поднимают serial после правки — кэш отдаёт старые ответы.'
  },
  {
    module: 1, num: 11, title: 'Часовой пояс на всех устройствах, кроме HQ-SW', devices: ALL6, time: '3 мин',
    why: 'Пояс ставят по месту проведения экзамена. HQ-SW настраивать не нужно. Время влияет на Kerberos и валидность сертификатов.',
    steps: HOSTS.map(function (h) {
      return { dev: h[0], text: 'Пояс площадки', cmd: 'timedatectl set-timezone {{TZ}}\ntimedatectl | head -4' };
    }),
    check: [{ dev: 'любой узел', cmd: 'timedatectl', expect: 'Time zone: {{TZ}}' }],
    report: [{ req: 'пункт 11', cmd: 'timedatectl' }],
    pitfall: 'HQ-SW не настраиваем — это прямо сказано в задании.'
  },
  {
    module: 1, num: 0, title: 'Итоговая проверка задания 1', devices: ['HQ-CLI', 'BR-SRV'], time: '5 мин',
    why: 'Сквозной прогон с двух концов: клиент HQ получает адрес, ходит в свой и чужой офис, в Интернет, разбирает имена.',
    steps: [
      { dev: 'HQ-CLI', text: 'Проверки с клиента HQ', cmd: 'ip -c -br a\nping -c2 {{HQ_RTR_V100.ip}}\nping -c2 {{HQ_SRV.ip}}\nping -c2 {{BR_SRV.ip}}\nping -c2 8.8.8.8\nnslookup hq-srv.{{DOMAIN}}\nssh -p {{SSH_PORT}} sshuser@{{HQ_SRV.ip}}' },
      { dev: 'BR-SRV', text: 'Проверки из BR-NET', cmd: 'ip -c -br a\nping -c2 {{BR_SRV_GW}}\nping -c2 {{HQ_SRV.ip}}\nping -c2 8.8.8.8' }
    ],
    report: [{ req: 'финал задания 1', cmd: 'ping -c4 {{BR_SRV.ip}}\nnslookup hq-srv.{{DOMAIN}}' }]
  }
);
