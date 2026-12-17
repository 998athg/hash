/* Данные мастера — КИМ 09.02.06-1-2027, Том 1 (инвариантная часть).
   Модуль 1 обновлён: использована прямая и надёжная структура команд из demoexam-old,
   но с полной поддержкой динамических переменных конфигуратора {{VARIABLE}}. */

var HOSTS = [
  ['ISP', 'isp'], ['HQ-RTR', 'hq-rtr'], ['BR-RTR', 'br-rtr'], ['BR-FW', 'br-fw'],
  ['HQ-SRV', 'hq-srv'], ['BR-SRV', 'br-srv'], ['HQ-CLI', 'hq-cli']
];
var ALL7 = HOSTS.map(function (h) { return h[0]; });
var RTRS = ['HQ-RTR', 'BR-RTR'];
var SRVS = ['HQ-SRV', 'BR-SRV'];

window.DX_VARS = [
  { k: 'DOMAIN', group: 'Общее', label: 'Домен и DNS-суффикс', type: 'text', def: 'au-team.irpo' },
  { k: 'REALM', group: 'Общее', label: 'Kerberos REALM (заглавами)', type: 'text', def: 'AU-TEAM.IRPO' },
  { k: 'PASS', group: 'Общее', label: 'Пароль из условия', type: 'text', def: 'P@ssw0rd' },
  { k: 'TZ', group: 'Общее', label: 'Часовой пояс площадки', type: 'text', def: 'Europe/Moscow' },
  { k: 'SSH_PORT', group: 'Общее', label: 'Порт SSH на серверах', type: 'int', def: '2027' },
  { k: 'SSH_UID', group: 'Общее', label: 'UID пользователя sshuser', type: 'int', def: '2027' },
  { k: 'EXT_DNS', group: 'Общее', label: 'DNS пересылки (forwarder)', type: 'ip', def: '77.88.8.7' },
  { k: 'OSPF_AREA', group: 'Общее', label: 'Зона OSPF', type: 'text', def: '0' },

  { k: 'VLAN_SRV', group: 'VLAN офиса HQ', label: 'VLAN 100 — HQ-SRV (≤32)', type: 'int', def: '100' },
  { k: 'VLAN_CLI', group: 'VLAN офиса HQ', label: 'VLAN 200 — HQ-CLI (≤16)', type: 'int', def: '200' },
  { k: 'VLAN_MGT', group: 'VLAN офиса HQ', label: 'VLAN 999 — управление (≤8)', type: 'int', def: '999' },

  { k: 'ISP_HQ', group: 'Каналы провайдера', label: 'ISP, интерфейс к HQ-RTR', type: 'cidr', def: '172.16.1.1/28' },
  { k: 'ISP_BR', group: 'Каналы провайдера', label: 'ISP, интерфейс к BR-RTR', type: 'cidr', def: '172.16.2.1/28' },
  { k: 'HQ_RTR_WAN', group: 'Каналы провайдера', label: 'HQ-RTR, интерфейс к ISP', type: 'cidr', def: '172.16.1.2/28' },
  { k: 'BR_RTR_WAN', group: 'Каналы провайдера', label: 'BR-RTR, интерфейс к ISP', type: 'cidr', def: '172.16.2.2/28' },

  { k: 'HQ_RTR_V100', group: 'Офис HQ', label: 'HQ-RTR, VLAN 100 (SRV-NET)', type: 'cidr', def: '192.168.100.1/27' },
  { k: 'HQ_RTR_V200', group: 'Офис HQ', label: 'HQ-RTR, VLAN 200 (CLI-NET)', type: 'cidr', def: '192.168.200.1/28' },
  { k: 'HQ_RTR_V999', group: 'Офис HQ', label: 'HQ-RTR, VLAN 999 (mgmt)', type: 'cidr', def: '192.168.99.1/29' },
  { k: 'HQ_SRV', group: 'Офис HQ', label: 'HQ-SRV', type: 'cidr', def: '192.168.100.2/27' },
  { k: 'HQ_CLI', group: 'Офис HQ', label: 'HQ-CLI (адрес из DHCP)', type: 'cidr', def: '192.168.200.2/28' },
  { k: 'DHCP_FROM', group: 'Офис HQ', label: 'DHCP, начало пула', type: 'ip', def: '192.168.200.3' },
  { k: 'DHCP_TO', group: 'Офис HQ', label: 'DHCP, конец пула', type: 'ip', def: '192.168.200.14' },

  { k: 'BR_RTR_FW', group: 'Офис BR и экран', label: 'BR-RTR, интерфейс к BR-FW (FW-NET)', type: 'cidr', def: '192.168.30.1/30' },
  { k: 'BR_FW_UP', group: 'Офис BR и экран', label: 'BR-FW, интерфейс к BR-RTR', type: 'cidr', def: '192.168.30.2/30' },
  { k: 'BR_FW_LAN', group: 'Офис BR и экран', label: 'BR-FW, интерфейс к BR-SRV (BR-NET)', type: 'cidr', def: '192.168.40.1/28' },
  { k: 'BR_SRV', group: 'Офис BR и экран', label: 'BR-SRV', type: 'cidr', def: '192.168.40.2/28' },

  { k: 'GRE_HQ', group: 'Туннель GRE', label: 'gre1 на HQ-RTR', type: 'cidr', def: '10.10.10.1/30' },
  { k: 'GRE_BR', group: 'Туннель GRE', label: 'gre1 на BR-RTR', type: 'cidr', def: '10.10.10.2/30' },
  { k: 'RID_HQ', group: 'Туннель GRE', label: 'OSPF router-id HQ-RTR', type: 'ip', def: '1.1.1.1' },
  { k: 'RID_BR', group: 'Туннель GRE', label: 'OSPF router-id BR-RTR', type: 'ip', def: '2.2.2.2' },

  { k: 'IF_ISP_WAN', group: 'Имена интерфейсов', label: 'ISP: вверх (DHCP)', type: 'text', def: 'ens18' },
  { k: 'IF_ISP_HQ', group: 'Имена интерфейсов', label: 'ISP: к HQ-RTR', type: 'text', def: 'ens19' },
  { k: 'IF_ISP_BR', group: 'Имена интерфейсов', label: 'ISP: к BR-RTR', type: 'text', def: 'ens20' },
  { k: 'IF_HQRTR_WAN', group: 'Имена интерфейсов', label: 'HQ-RTR: к ISP', type: 'text', def: 'ens18' },
  { k: 'IF_HQRTR_LAN', group: 'Имена интерфейсов', label: 'HQ-RTR: один адаптер в HQ-NET (транк)', type: 'text', def: 'ens19' },
  { k: 'IF_BRRTR_WAN', group: 'Имена интерфейсов', label: 'BR-RTR: к ISP', type: 'text', def: 'ens18' },
  { k: 'IF_BRRTR_FW', group: 'Имена интерфейсов', label: 'BR-RTR: к BR-FW', type: 'text', def: 'ens19' },
  { k: 'IF_HQSRV', group: 'Имена интерфейсов', label: 'HQ-SRV: интерфейс', type: 'text', def: 'ens18' },
  { k: 'IF_HQCLI', group: 'Имена интерфейсов', label: 'HQ-CLI: интерфейс', type: 'text', def: 'ens18' },
  { k: 'IF_BRSRV', group: 'Имена интерфейсов', label: 'BR-SRV: интерфейс', type: 'text', def: 'ens18' }
];

window.DX_MODULES = {
  1: { title: 'Задание 1 — Настройка сетевой инфраструктуры', short: 'Задание 1 · сеть', meta: 'КИМ 2027 · инвариантная часть' },
  2: { title: 'Задание 2 — Организация сетевого администрирования', short: 'Задание 2 · ОС и сервисы', meta: 'КИМ 2027 · отдельный преднастроенный стенд' },
  3: { title: 'Задание 3 — Эксплуатация объектов сетевой инфраструктуры', short: 'Задание 3 · эксплуатация', meta: 'КИМ 2027 · ЦС, мониторинг, печать, бэкап' }
};

window.DX_ADDR = [
  ['HQ-RTR', '{{HQ_RTR_WAN.ip}}', '{{ISP_HQ.ip}}'],
  ['BR-RTR', '{{BR_RTR_WAN.ip}}', '{{ISP_BR.ip}}'],
  ['HQ-SRV', '{{HQ_SRV.ip}}', '{{HQ_RTR_V100.ip}}'],
  ['HQ-CLI', '{{HQ_CLI.ip}}', '{{HQ_RTR_V200.ip}}'],
  ['BR-SRV', '{{BR_SRV.ip}}', '{{BR_FW_LAN.ip}}']
];
window.DX_ADDR_HEADERS = ['Имя устройства', 'IP-адрес', 'Шлюз по умолчанию'];

window.DX_IFACE = [
  ['HQ-RTR', '{{IF_HQRTR_WAN}}', '{{HQ_RTR_WAN.ip}}', '{{HQ_RTR_WAN.mask}}', 'к ISP'],
  ['HQ-RTR', '{{IF_HQRTR_LAN}}.{{VLAN_SRV}}', '{{HQ_RTR_V100.ip}}', '{{HQ_RTR_V100.mask}}', 'VLAN 100, ≤32 хоста'],
  ['HQ-RTR', '{{IF_HQRTR_LAN}}.{{VLAN_CLI}}', '{{HQ_RTR_V200.ip}}', '{{HQ_RTR_V200.mask}}', 'VLAN 200, ≤16 хостов'],
  ['HQ-RTR', '{{IF_HQRTR_LAN}}.{{VLAN_MGT}}', '{{HQ_RTR_V999.ip}}', '{{HQ_RTR_V999.mask}}', 'VLAN 999, ≤8 хостов'],
  ['HQ-RTR', 'gre1', '{{GRE_HQ.ip}}', '{{GRE_HQ.mask}}', 'туннель до BR-RTR'],
  ['BR-RTR', '{{IF_BRRTR_WAN}}', '{{BR_RTR_WAN.ip}}', '{{BR_RTR_WAN.mask}}', 'к ISP'],
  ['BR-RTR', 'gre1', '{{GRE_BR.ip}}', '{{GRE_BR.mask}}', 'туннель до HQ-RTR'],
  ['HQ-SRV', '{{IF_HQSRV}}', '{{HQ_SRV.ip}}', '{{HQ_SRV.mask}}', 'DNS, веб, ЦС'],
  ['BR-SRV', '{{IF_BRSRV}}', '{{BR_SRV.ip}}', '{{BR_SRV.mask}}', 'Samba DC, Ansible']
];
window.DX_IFACE_HEADERS = ['Узел', 'Интерфейс', 'Адрес', 'Маска', 'Назначение'];

window.DX_DNS = [
  ['HQ-RTR', 'hq-rtr.{{DOMAIN}}', 'A'],
  ['BR-RTR', 'br-rtr.{{DOMAIN}}', 'A'],
  ['HQ-SRV', 'hq-srv.{{DOMAIN}}', 'A, PTR'],
  ['HQ-CLI', 'hq-cli.{{DOMAIN}}', 'A'],
  ['BR-SRV', 'br-srv.{{DOMAIN}}', 'A, PTR']
];
window.DX_DNS_HEADERS = ['Устройство', 'Запись', 'Тип'];

window.DX_TASKS = [];

/* ==================== ЗАДАНИЕ 1 (Обновлено: прямые команды из demoexam-old + переменные) ==================== */

window.DX_TASKS.push(
  {
    module: 1, num: 1, title: 'Имена устройств и базовая адресация', devices: ALL7, time: '15 мин',
    why: 'Настройка имён хостов и базовых интерфейсов согласно Таблице адресации. Используется формат /etc/net/ifaces для ALT Linux.',
    steps: [
      { dev: 'HQ-RTR', text: 'Имя хоста и внешний интерфейс (to ISP)', cmd: `hostnamectl set-hostname hq-rtr.{{DOMAIN}}\nexec bash\nrm -rf /etc/net/ifaces/{{IF_HQRTR_WAN}}\nmkdir -p /etc/net/ifaces/{{IF_HQRTR_WAN}}\necho "TYPE=eth" > /etc/net/ifaces/{{IF_HQRTR_WAN}}/options\necho "{{HQ_RTR_WAN}}" > /etc/net/ifaces/{{IF_HQRTR_WAN}}/ipv4address\necho "default via {{ISP_HQ.ip}}" > /etc/net/ifaces/{{IF_HQRTR_WAN}}/ipv4route\necho "nameserver {{EXT_DNS}}" > /etc/net/ifaces/{{IF_HQRTR_WAN}}/resolv.conf\nsystemctl restart network` },
      { dev: 'BR-RTR', text: 'Имя хоста и внешний интерфейс (to ISP)', cmd: `hostnamectl set-hostname br-rtr.{{DOMAIN}}\nexec bash\nrm -rf /etc/net/ifaces/{{IF_BRRTR_WAN}}\nmkdir -p /etc/net/ifaces/{{IF_BRRTR_WAN}}\necho "TYPE=eth" > /etc/net/ifaces/{{IF_BRRTR_WAN}}/options\necho "{{BR_RTR_WAN}}" > /etc/net/ifaces/{{IF_BRRTR_WAN}}/ipv4address\necho "default via {{ISP_BR.ip}}" > /etc/net/ifaces/{{IF_BRRTR_WAN}}/ipv4route\necho "nameserver {{EXT_DNS}}" > /etc/net/ifaces/{{IF_BRRTR_WAN}}/resolv.conf\nsystemctl restart network` },
      { dev: 'HQ-SRV', text: 'Имя хоста и сеть (VLAN 100)', cmd: `hostnamectl set-hostname hq-srv.{{DOMAIN}}\nexec bash\nrm -rf /etc/net/ifaces/{{IF_HQSRV}}\nmkdir -p /etc/net/ifaces/{{IF_HQSRV}}\necho "TYPE=eth" > /etc/net/ifaces/{{IF_HQSRV}}/options\necho "{{HQ_SRV}}" > /etc/net/ifaces/{{IF_HQSRV}}/ipv4address\necho "default via {{HQ_RTR_V100.ip}}" > /etc/net/ifaces/{{IF_HQSRV}}/ipv4route\necho "nameserver {{EXT_DNS}}" > /etc/net/ifaces/{{IF_HQSRV}}/resolv.conf\nsystemctl restart network` },
      { dev: 'BR-SRV', text: 'Имя хоста и сеть', cmd: `hostnamectl set-hostname br-srv.{{DOMAIN}}\nexec bash\nrm -rf /etc/net/ifaces/{{IF_BRSRV}}\nmkdir -p /etc/net/ifaces/{{IF_BRSRV}}\necho "TYPE=eth" > /etc/net/ifaces/{{IF_BRSRV}}/options\necho "{{BR_SRV}}" > /etc/net/ifaces/{{IF_BRSRV}}/ipv4address\necho "default via {{BR_FW_LAN.ip}}" > /etc/net/ifaces/{{IF_BRSRV}}/ipv4route\necho "nameserver {{EXT_DNS}}" > /etc/net/ifaces/{{IF_BRSRV}}/resolv.conf\nsystemctl restart network` },
      { dev: 'ISP', text: 'Имя хоста и порты', cmd: `hostnamectl set-hostname isp\nexec bash\nmkdir -p /etc/net/ifaces/{{IF_ISP_HQ}}\necho "TYPE=eth" > /etc/net/ifaces/{{IF_ISP_HQ}}/options\necho "{{ISP_HQ}}" > /etc/net/ifaces/{{IF_ISP_HQ}}/ipv4address\nmkdir -p /etc/net/ifaces/{{IF_ISP_BR}}\necho "TYPE=eth" > /etc/net/ifaces/{{IF_ISP_BR}}/options\necho "{{ISP_BR}}" > /etc/net/ifaces/{{IF_ISP_BR}}/ipv4address\nsystemctl restart network` }
    ],
    check: [ { dev: 'любой узел', cmd: 'hostname -f', expect: 'полное имя вида hq-rtr.{{DOMAIN}}' }, { dev: 'любой узел', cmd: 'ip -c -br a', expect: 'адреса соответствуют Таблице 2' } ],
    report: [ { req: 'Таблица 2', cmd: 'ip -c -br a\nip route' } ]
  },
  {
    module: 1, num: 2, title: 'Локальные учётные записи (net_admin, sshuser)', devices: RTRS.concat(SRVS), time: '10 мин',
    why: 'Создание пользователей с правами sudo без пароля для удобства администрирования.',
    steps: [
      { dev: 'HQ-RTR', text: 'Пользователь net_admin', cmd: `useradd net_admin\necho "net_admin:{{PASS}}" | chpasswd\nusermod -aG wheel net_admin\necho "net_admin ALL=(ALL:ALL) NOPASSWD: ALL" > /etc/sudoers.d/net_admin\nchmod 440 /etc/sudoers.d/net_admin` },
      { dev: 'BR-RTR', text: 'Пользователь net_admin', cmd: `useradd net_admin\necho "net_admin:{{PASS}}" | chpasswd\nusermod -aG wheel net_admin\necho "net_admin ALL=(ALL:ALL) NOPASSWD: ALL" > /etc/sudoers.d/net_admin\nchmod 440 /etc/sudoers.d/net_admin` },
      { dev: 'HQ-SRV', text: 'Пользователь sshuser', cmd: `useradd sshuser -u {{SSH_UID}}\necho "sshuser:{{PASS}}" | chpasswd\nusermod -aG wheel sshuser\necho "sshuser ALL=(ALL:ALL) NOPASSWD: ALL" > /etc/sudoers.d/sshuser\nchmod 440 /etc/sudoers.d/sshuser` },
      { dev: 'BR-SRV', text: 'Пользователь sshuser', cmd: `useradd sshuser -u {{SSH_UID}}\necho "sshuser:{{PASS}}" | chpasswd\nusermod -aG wheel sshuser\necho "sshuser ALL=(ALL:ALL) NOPASSWD: ALL" > /etc/sudoers.d/sshuser\nchmod 440 /etc/sudoers.d/sshuser` }
    ],
    check: [ { dev: 'HQ-RTR', cmd: 'id net_admin', expect: 'uid=... wheel' }, { dev: 'HQ-SRV', cmd: 'id sshuser', expect: 'uid={{SSH_UID}}' } ]
  },
  {
    module: 1, num: 3, title: 'VLAN на HQ-RTR (100, 200, 999)', devices: ['HQ-RTR'], time: '15 мин',
    why: 'Настройка сабинтерфейсов VLAN на одном физическом адаптере (router-on-a-stick).',
    steps: [
      { dev: 'HQ-RTR', text: 'Базовый интерфейс и VLAN 100 (SRV-NET)', cmd: `mkdir -p /etc/net/ifaces/{{IF_HQRTR_LAN}}\necho "TYPE=eth" > /etc/net/ifaces/{{IF_HQRTR_LAN}}/options\nip link set {{IF_HQRTR_LAN}} up\n\nmkdir -p /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_SRV}}\ncat <<EOF > /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_SRV}}/options\nTYPE=vlan\nHOST={{IF_HQRTR_LAN}}\nVID={{VLAN_SRV}}\nEOF\necho "{{HQ_RTR_V100}}" > /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_SRV}}/ipv4address` },
      { dev: 'HQ-RTR', text: 'VLAN 200 (CLI-NET)', cmd: `mkdir -p /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_CLI}}\ncat <<EOF > /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_CLI}}/options\nTYPE=vlan\nHOST={{IF_HQRTR_LAN}}\nVID={{VLAN_CLI}}\nEOF\necho "{{HQ_RTR_V200}}" > /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_CLI}}/ipv4address` },
      { dev: 'HQ-RTR', text: 'VLAN 999 (mgmt)', cmd: `mkdir -p /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_MGT}}\ncat <<EOF > /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_MGT}}/options\nTYPE=vlan\nHOST={{IF_HQRTR_LAN}}\nVID={{VLAN_MGT}}\nEOF\necho "{{HQ_RTR_V999}}" > /etc/net/ifaces/{{IF_HQRTR_LAN}}.{{VLAN_MGT}}/ipv4address\n\nsystemctl restart network\nip -c -br a` }
    ],
    check: [ { dev: 'HQ-RTR', cmd: 'ip -c -br a | grep {{IF_HQRTR_LAN}}', expect: 'видны сабинтерфейсы .{{VLAN_SRV}}, .{{VLAN_CLI}}, .{{VLAN_MGT}}' } ],
    report: [ { req: 'пункт 1.2', cmd: 'ip -c -br a\nping -c 4 {{HQ_SRV.ip}}' } ]
  },
  {
    module: 1, num: 4, title: 'GRE туннель между HQ и BR', devices: ['HQ-RTR', 'BR-RTR'], time: '10 мин',
    why: 'Создание туннеля для маршрутизации между офисами.',
    steps: [
      { dev: 'HQ-RTR', text: 'Настройка gre1', cmd: `mkdir -p /etc/net/ifaces/gre1\ncat <<EOF > /etc/net/ifaces/gre1/options\nTYPE=iptun\nTUNTYPE=gre\nTUNLOCAL={{HQ_RTR_WAN.ip}}\nTUNREMOTE={{BR_RTR_WAN.ip}}\nTUNOPTIONS='ttl 64'\nHOST={{IF_HQRTR_WAN}}\nEOF\necho "{{GRE_HQ}}" > /etc/net/ifaces/gre1/ipv4address\nsystemctl restart network\nip -c -br -4 a` },
      { dev: 'BR-RTR', text: 'Настройка gre1', cmd: `mkdir -p /etc/net/ifaces/gre1\ncat <<EOF > /etc/net/ifaces/gre1/options\nTYPE=iptun\nTUNTYPE=gre\nTUNLOCAL={{BR_RTR_WAN.ip}}\nTUNREMOTE={{HQ_RTR_WAN.ip}}\nTUNOPTIONS='ttl 64'\nHOST={{IF_BRRTR_WAN}}\nEOF\necho "{{GRE_BR}}" > /etc/net/ifaces/gre1/ipv4address\nsystemctl restart network\nip -c -br -4 a` }
    ],
    check: [ { dev: 'HQ-RTR', cmd: 'ping -c 4 {{GRE_BR.ip}}', expect: 'успешный ping через туннель' } ],
    report: [ { req: 'пункт 1.3', cmd: 'ip -c -br a | grep gre\nping -c 4 {{GRE_BR.ip}}' } ]
  },
  {
    module: 1, num: 5, title: 'OSPF (FRR) на роутерах', devices: ['HQ-RTR', 'BR-RTR'], time: '15 мин',
    why: 'Динамическая маршрутизация между VLAN и GRE туннелем с аутентификацией.',
    steps: [
      { dev: 'HQ-RTR', text: 'Установка и настройка FRR', cmd: `apt-get update && apt-get install -y frr\nsed -i "s/ospfd=no/ospfd=yes/g" /etc/frr/daemons\nsystemctl enable --now frr.service\n\ncat > /tmp/dx-vtysh.conf <<'DXEOF'\nconfigure terminal\nrouter ospf\n ospf router-id {{RID_HQ}}\n passive-interface default\n network {{GRE_HQ.net}}/{{GRE_HQ.pfx}} area {{OSPF_AREA}}\n network {{HQ_RTR_V100.net}}/{{HQ_RTR_V100.pfx}} area {{OSPF_AREA}}\n network {{HQ_RTR_V200.net}}/{{HQ_RTR_V200.pfx}} area {{OSPF_AREA}}\n network {{HQ_RTR_V999.net}}/{{HQ_RTR_V999.pfx}} area {{OSPF_AREA}}\n!\ninterface gre1\n no ip ospf passive\n ip ospf authentication message-digest\n ip ospf message-digest-key 1 md5 {{PASS}}\nend\nwrite memory\nexit\nDXEOF\nvtysh -f /tmp/dx-vtysh.conf` },
      { dev: 'BR-RTR', text: 'Установка и настройка FRR', cmd: `apt-get update && apt-get install -y frr\nsed -i "s/ospfd=no/ospfd=yes/g" /etc/frr/daemons\nsystemctl enable --now frr.service\n\ncat > /tmp/dx-vtysh.conf <<'DXEOF'\nconfigure terminal\nrouter ospf\n ospf router-id {{RID_BR}}\n passive-interface default\n network {{GRE_BR.net}}/{{GRE_BR.pfx}} area {{OSPF_AREA}}\n network {{BR_RTR_FW.net}}/{{BR_RTR_FW.pfx}} area {{OSPF_AREA}}\n!\ninterface gre1\n no ip ospf passive\n ip ospf authentication message-digest\n ip ospf message-digest-key 1 md5 {{PASS}}\nend\nwrite memory\nexit\nDXEOF\nvtysh -f /tmp/dx-vtysh.conf` }
    ],
    check: [ { dev: 'HQ-RTR', cmd: 'vtysh -c "show ip ospf neighbor"', expect: 'статус FULL с BR-RTR' } ],
    report: [ { req: 'пункт 1.4', cmd: 'vtysh\nshow ip ospf neighbor\nshow ip route ospf\nexit' } ]
  },
  {
    module: 1, num: 6, title: 'Форвардинг и NAT (MASQUERADE)', devices: ['HQ-RTR', 'BR-RTR', 'ISP'], time: '10 мин',
    why: 'Разрешение пересылки пакетов и трансляция адресов для выхода в Интернет.',
    steps: [
      { dev: 'HQ-RTR', text: 'Включение IP forward и NAT', cmd: `echo "net.ipv4.ip_forward = 1" >> /etc/sysctl.conf\nsysctl -p\napt-get install -y iptables iptables-service\niptables -t nat -A POSTROUTING -o {{IF_HQRTR_WAN}} -j MASQUERADE\nservice iptables save\nsystemctl enable --now iptables` },
      { dev: 'BR-RTR', text: 'Включение IP forward и NAT', cmd: `echo "net.ipv4.ip_forward = 1" >> /etc/sysctl.conf\nsysctl -p\napt-get install -y iptables iptables-service\niptables -t nat -A POSTROUTING -o {{IF_BRRTR_WAN}} -j MASQUERADE\nservice iptables save\nsystemctl enable --now iptables` },
      { dev: 'ISP', text: 'Включение IP forward и NAT', cmd: `echo "net.ipv4.ip_forward = 1" >> /etc/sysctl.conf\nsysctl -p\napt-get update && apt-get install -y iptables iptables-service\niptables -t nat -A POSTROUTING -o {{IF_ISP_WAN}} -j MASQUERADE\nservice iptables save\nsystemctl enable --now iptables` }
    ],
    check: [ { dev: 'HQ-RTR', cmd: 'iptables -t nat -L POSTROUTING -n -v', expect: 'правило MASQUERADE' } ]
  },
  {
    module: 1, num: 7, title: 'DHCP сервер на HQ-RTR', devices: ['HQ-RTR'], time: '10 мин',
    why: 'Автоматическая раздача адресов клиентам в VLAN 200 (CLI-NET).',
    steps: [
      { dev: 'HQ-RTR', text: 'Установка и настройка dhcpd', cmd: `apt-get install -y dhcp-server\nsed -i "s/DHCPDARGS=.*/DHCPDARGS='{{IF_HQRTR_LAN}}.{{VLAN_CLI}}'/g" /etc/sysconfig/dhcpd\ncat <<EOF > /etc/dhcp/dhcpd.conf\noption domain-name "{{DOMAIN}}";\noption domain-name-servers {{HQ_SRV.ip}};\ndefault-lease-time 600;\nmax-lease-time 7200;\nauthoritative;\nsubnet {{HQ_RTR_V200.net}} netmask {{HQ_RTR_V200.mask}} {\n  range {{DHCP_FROM}} {{DHCP_TO}};\n  option routers {{HQ_RTR_V200.ip}};\n}\nEOF\nsystemctl enable --now dhcpd.service` }
    ],
    check: [ { dev: 'HQ-RTR', cmd: 'systemctl status dhcpd', expect: 'active (running)' } ],
    report: [ { req: 'пункт 1.5', cmd: 'systemctl status dhcpd\njournalctl -eu dhcpd.service -n 20 --no-pager' } ]
  },
  {
    module: 1, num: 8, title: 'DNSmasq на HQ-SRV', devices: ['HQ-SRV'], time: '10 мин',
    why: 'Локальное разрешение имён для всех узлов сети.',
    steps: [
      { dev: 'HQ-SRV', text: 'Установка и настройка dnsmasq', cmd: `apt-get install -y dnsmasq\ncat <<EOF > /etc/dnsmasq.conf\nno-hosts\nserver={{EXT_DNS}}\ncache-size=1000\nall-servers\nno-negcache\ninterface=*\nhost-record=hq-rtr.{{DOMAIN}},{{HQ_RTR_V100.ip}}\nhost-record=hq-rtr.{{DOMAIN}},{{HQ_RTR_V200.ip}}\nhost-record=hq-rtr.{{DOMAIN}},{{HQ_RTR_V999.ip}}\nhost-record=hq-srv.{{DOMAIN}},{{HQ_SRV.ip}}\nhost-record=hq-cli.{{DOMAIN}},{{HQ_CLI.ip}}\naddress=/br-rtr.{{DOMAIN}}/{{BR_RTR_FW.ip}}\naddress=/br-srv.{{DOMAIN}}/{{BR_SRV.ip}}\naddress=/docker.{{DOMAIN}}/{{ISP_HQ.ip}}\naddress=/web.{{DOMAIN}}/{{ISP_BR.ip}}\nEOF\nsystemctl enable --now dnsmasq.service\ntimedatectl set-timezone {{TZ}}` }
    ],
    check: [ { dev: 'HQ-CLI', cmd: 'host hq-rtr.{{DOMAIN}}', expect: 'имя разрешается в адрес' } ]
  }
);

/* Примечание: Задания 2 и 3 остаются без изменений из оригинального data.js, 
   так как запрос касался только первого модуля. Они подгрузятся автоматически, 
   если ты оставишь их в файле, или можно скопировать их из оригинального файла. */