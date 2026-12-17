/* Помощь сисадмину — мастер решения демоэкзамена 09.02.06
   Рендер двух версий из одного источника данных (data.js):
   с пояснениями (index.html) и без пояснений (short.html). */
(function () {
  'use strict';

  var VARS = window.DX_VARS || [];
  var TASKS = window.DX_TASKS || [];
  var ADDR = window.DX_ADDR || [];

  var LS_V = 'demoexam.vars.v1';
  var LS_NET = 'demoexam.net.v1';
  var body = document.body;
  var MODE = body.getAttribute('data-mode') || 'full';

  /* ---------------- переменные варианта ---------------- */

  var defaults = {};
  VARS.forEach(function (v) { defaults[v.k] = v.def; });

  var vars = {};
  try { vars = JSON.parse(localStorage.getItem(LS_V) || '{}') || {}; } catch (e) { vars = {}; }
  VARS.forEach(function (v) { if (vars[v.k] === undefined) vars[v.k] = v.def; });

  var netMethod = localStorage.getItem(LS_NET) || 'alt';
  var fwOn = localStorage.getItem('demoexam.brfw') !== 'off';
  var FWRE = /BR-FW/;
  var scriptWired = false;

  function isFw(text) { return !fwOn && text && FWRE.test(String(text)); }

  function saveVars() {
    try { localStorage.setItem(LS_V, JSON.stringify(vars)); } catch (e) {}
  }

  function ipToLong(ip) {
    var p = String(ip).split('.');
    if (p.length !== 4) return null;
    for (var i = 0; i < 4; i++) { var n = +p[i]; if (isNaN(n) || n < 0 || n > 255) return null; }
    return ((+p[0] * 256 + +p[1]) * 256 + +p[2]) * 256 + +p[3];
  }
  function longToIp(n) {
    return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
  }
  function maskFromPfx(p) {
    p = +p;
    if (isNaN(p) || p < 0 || p > 32) return null;
    return longToIp(p === 0 ? 0 : ((0xFFFFFFFF << (32 - p)) >>> 0));
  }

  /* "1.2.3.4/24" -> ip / net / mask / pfx; "1.2.3.4" -> ip */
  function parts(key) {
    var raw = vars[key];
    if (raw === undefined) raw = defaults[key] || '';
    raw = String(raw).trim();
    var slash = raw.indexOf('/');
    var ip = slash === -1 ? raw : raw.slice(0, slash);
    var pfx = slash === -1 ? null : raw.slice(slash + 1);
    var mask = pfx === null ? null : maskFromPfx(pfx);
    var num = ipToLong(ip);
    var net = (num !== null && mask !== null) ? longToIp((num & ipToLong(mask)) >>> 0) : null;
    return { raw: raw, ip: ip, pfx: pfx, mask: mask, net: net };
  }

  function resolve(expr) {
    if (expr === 'BR_SRV_GW') return fwOn ? parts('BR_FW_LAN').ip : parts('BR_RTR_FW').ip;
    var key = expr, part = null, dot = expr.indexOf('.');
    if (dot !== -1) { key = expr.slice(0, dot); part = expr.slice(dot + 1); }
    var p = parts(key);
    if (!part) return p.raw;
    if (part === 'ip') return p.ip;
    if (part === 'mask') return p.mask || '';
    if (part === 'net') return p.net || p.ip;
    if (part === 'pfx') return p.pfx || '';
    if (part === 'rev') {
      var base = p.net || p.ip;
      var o = String(base).split('.');
      if (o.length !== 4) return base;
      var r = [o[3], o[2], o[1], o[0]];
      while (r.length > 1 && r[0] === '0') r.shift();
      return r.join('.');
    }
    return '';
  }

  function subst(text) {
    if (text === undefined || text === null) return '';
    return String(text).replace(/\{\{([A-Za-z0-9_]+(?:\.[a-z]+)?)\}\}/g, function (m, expr) {
      var v = resolve(expr);
      return (v === '' || v === null) ? m : v;
    });
  }

  function validValue(def, val) {
    if (def.type === 'cidr') return /^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/.test(val);
    if (def.type === 'ip') return /^\d{1,3}(\.\d{1,3}){3}$/.test(val);
    if (def.type === 'int') return /^\d+$/.test(val);
    return val.length > 0;
  }

  /* ---------------- блоки кода ---------------- */

  function codeEl(rawText, tag) {
    var box = document.createElement('div');
    box.className = 'code';
    if (tag) {
      var t = document.createElement('span');
      t.className = 'tag';
      t.textContent = tag;
      box.appendChild(t);
    }
    var pre = document.createElement('pre');
    pre.setAttribute('data-raw', rawText);
    pre.textContent = subst(rawText);
    box.appendChild(pre);
    var btn = document.createElement('button');
    btn.className = 'copy';
    btn.type = 'button';
    btn.textContent = 'Копировать';
    btn.addEventListener('click', function () { copyText(pre.textContent, btn); });
    box.appendChild(btn);
    return box;
  }

  function copyText(text, btn) {
    function done() {
      var old = btn.textContent;
      btn.textContent = 'Скопировано';
      btn.classList.add('done');
      setTimeout(function () { btn.textContent = old; btn.classList.remove('done'); }, 1800);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { legacy(text, done); });
    } else { legacy(text, done); }
  }
  function legacy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    done();
  }

  function devBadge(dev) {
    var s = document.createElement('span');
    var cls = /SRV/.test(dev) ? 'srv' : /CLI/.test(dev) ? 'cli' : /FW/.test(dev) ? 'fw' : /RTR|ISP/.test(dev) ? 'net' : '';
    s.className = 'dev ' + cls;
    s.textContent = dev;
    return s;
  }

  function blocksOf(step) {
    var out = [];
    var c = step.cmd;
    if (typeof c === 'string') out.push({ tag: null, raw: c });
    else if (c && (c.alt || c.nm)) {
      out.push({
        tag: netMethod === 'alt' ? 'ALT Linux: файлы /etc/net/ifaces' : 'ALT Linux: nmcli (NetworkManager)',
        raw: netMethod === 'alt' ? c.alt : c.nm
      });
    }
    if (step.file) out.push({ tag: 'файл ' + subst(step.file.path), raw: step.file.body });
    return out;
  }

  /* ---------------- карточка задания ---------------- */

  function renderTask(task) {
    var det = document.createElement('details');
    det.className = 'task';
    det.setAttribute('data-search', searchBlob(task));
    det.setAttribute('data-mod', task.module);
    det.setAttribute('data-devs', (task.devices || []).join(','));

    var sum = document.createElement('summary');
    var num = document.createElement('span');
    num.className = 'tnum';
    num.textContent = task.module + '.' + task.num;
    var nm = document.createElement('span');
    nm.className = 'tname';
    nm.textContent = task.title;
    var meta = document.createElement('span');
    meta.className = 'tmeta';
    (task.devices || []).filter(function (d) { return fwOn || !FWRE.test(d); }).forEach(function (d) { meta.appendChild(devBadge(d)); });
    if (MODE === 'full' && task.time) {
      var tm = document.createElement('span');
      tm.textContent = task.time;
      meta.appendChild(tm);
    }
    sum.appendChild(num); sum.appendChild(nm); sum.appendChild(meta);
    det.appendChild(sum);

    var bd = document.createElement('div');
    bd.className = 'tbody';

    if (MODE === 'full' && task.why) {
      var w = document.createElement('div');
      w.className = 'why';
      var wb = document.createElement('b');
      wb.textContent = 'Пояснение. ';
      var wt = document.createElement('span');
      wt.setAttribute('data-raw', task.why);
      wt.textContent = subst(task.why);
      w.appendChild(wb); w.appendChild(wt);
      bd.appendChild(w);
    }

    (task.steps || []).forEach(function (step) {
      if (isFw(step.dev)) return;
      var d = document.createElement('div');
      d.className = 'step';
      var h = document.createElement('div');
      h.className = 'stephead';
      if (step.dev) h.appendChild(devBadge(step.dev));
      if (MODE === 'full' && step.text) {
        var sp = document.createElement('span');
        sp.className = 'steptext';
        sp.setAttribute('data-raw', step.text);
        sp.textContent = subst(step.text);
        h.appendChild(sp);
      }
      if (h.childNodes.length) d.appendChild(h);
      blocksOf(step).forEach(function (b) { d.appendChild(codeEl(b.raw, b.tag)); });
      if (MODE === 'full' && step.note) {
        var n = document.createElement('div');
        n.className = 'note';
        n.setAttribute('data-raw', step.note);
        n.textContent = subst(step.note);
        d.appendChild(n);
      }
      bd.appendChild(d);
    });

    if (task.check && task.check.length) {
      var lb = document.createElement('div');
      lb.className = 'blocklabel';
      lb.textContent = 'Проверка';
      bd.appendChild(lb);
      var ul = document.createElement('ul');
      ul.className = 'checklist';
      task.check.forEach(function (c) {
        if (isFw(c.dev)) return;
        var li = document.createElement('li');
        if (c.dev) li.appendChild(devBadge(c.dev));
        var code = document.createElement('code');
        code.className = 'inl';
        code.setAttribute('data-raw', c.cmd);
        code.textContent = subst(c.cmd);
        li.appendChild(code);
        ul.appendChild(li);
        if (MODE === 'full' && c.expect) {
          var ex = document.createElement('div');
          ex.className = 'expect';
          ex.setAttribute('data-raw', c.expect);
          ex.textContent = subst(c.expect);
          bd.appendChild(ex);
        }
      });
      bd.appendChild(ul);
    }

    if (task.report && task.report.length) {
      var lb2 = document.createElement('div');
      lb2.className = 'blocklabel';
      lb2.textContent = 'Скриншоты в отчёт';
      bd.appendChild(lb2);
      task.report.forEach(function (r) {
        if (MODE === 'full' && (r.req || r.text)) {
          var t = document.createElement('div');
          t.className = 'note';
          if (r.req) t.appendChild(document.createTextNode(r.req + ' — '));
          var s = document.createElement('span');
          s.setAttribute('data-raw', r.text || '');
          s.textContent = subst(r.text || '');
          t.appendChild(s);
          bd.appendChild(t);
        }
        bd.appendChild(codeEl(r.cmd, 'скриншот'));
      });
    }

    if (MODE === 'full' && task.pitfall) {
      var p = document.createElement('div');
      p.className = 'pitfall';
      var pb = document.createElement('b');
      pb.textContent = 'Частая ошибка. ';
      var ps = document.createElement('span');
      ps.setAttribute('data-raw', task.pitfall);
      ps.textContent = subst(task.pitfall);
      p.appendChild(pb); p.appendChild(ps);
      bd.appendChild(p);
    }

    det.appendChild(bd);
    return det;
  }

  function searchBlob(task) {
    var s = [task.module, task.num, task.title, task.why, task.pitfall, (task.devices || []).join(' ')];
    (task.steps || []).forEach(function (st) {
      s.push(st.text, st.note, st.dev);
      var c = st.cmd;
      if (typeof c === 'string') s.push(c);
      else if (c) { s.push(c.alt); s.push(c.nm); }
      if (st.file) s.push(st.file.path, st.file.body);
    });
    (task.check || []).forEach(function (c) { s.push(c.cmd, c.dev, c.expect); });
    (task.report || []).forEach(function (r) { s.push(r.cmd, r.text, r.req); });
    return s.filter(Boolean).join(' \u0001 ').toLowerCase();
  }

  /* ---------------- таблицы из КИМа ---------------- */

  function renderTable(hostId, headers, rows) {
    var host = document.getElementById(hostId);
    if (!host || !rows || !rows.length) return;
    host.innerHTML = '';
    var table = document.createElement('table');
    table.className = 'addr';
    var thead = document.createElement('thead');
    var htr = document.createElement('tr');
    (headers || []).forEach(function (h) {
      var th = document.createElement('th');
      th.textContent = h;
      htr.appendChild(th);
    });
    thead.appendChild(htr);
    var tb = document.createElement('tbody');
    rows.forEach(function (row) {
      if (!fwOn && FWRE.test(row.join(' '))) return;
      var tr = document.createElement('tr');
      row.forEach(function (cell) {
        var td = document.createElement('td');
        td.setAttribute('data-raw', cell);
        td.textContent = subst(cell);
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    table.appendChild(thead);
    table.appendChild(tb);
    host.appendChild(table);
  }

  function renderAddr() {
    renderTable('addrTable', window.DX_ADDR_HEADERS, window.DX_ADDR);
    renderTable('ifaceTable', window.DX_IFACE_HEADERS, window.DX_IFACE);
    renderTable('dnsTable', window.DX_DNS_HEADERS, window.DX_DNS);
  }

  /* ---------------- редактор варианта ---------------- */

  function renderVarPanel() {
    var host = document.getElementById('varFields');
    if (!host) return;
    host.innerHTML = '';
    var groups = [];
    VARS.forEach(function (v) {
      var g = null;
      for (var i = 0; i < groups.length; i++) if (groups[i].name === v.group) g = groups[i];
      if (!g) { g = { name: v.group, items: [] }; groups.push(g); }
      g.items.push(v);
    });
    groups.forEach(function (g) {
      var box = document.createElement('div');
      box.className = 'vgroup';
      var h = document.createElement('h3');
      h.textContent = g.name;
      box.appendChild(h);
      g.items.forEach(function (v) {
        var row = document.createElement('div');
        row.className = 'vrow';
        var lab = document.createElement('label');
        lab.setAttribute('for', 'var_' + v.k);
        lab.textContent = v.label;
        var inp = document.createElement('input');
        inp.id = 'var_' + v.k;
        inp.type = 'text';
        inp.value = vars[v.k];
        inp.setAttribute('data-key', v.k);
        inp.spellcheck = false;
        inp.addEventListener('input', function () { onVarInput(v, inp); });
        row.appendChild(lab);
        row.appendChild(inp);
        if (v.type === 'cidr') {
          var d = document.createElement('div');
          d.className = 'derived';
          d.setAttribute('data-derive', v.k);
          d.style.gridColumn = '2';
          row.appendChild(d);
        }
        box.appendChild(row);
      });
      host.appendChild(box);
    });
    refreshDerived();
  }

  function refreshDerived() {
    VARS.forEach(function (v) {
      if (v.type !== 'cidr') return;
      var el = document.querySelector('[data-derive="' + v.k + '"]');
      if (!el) return;
      var p = parts(v.k);
      if (!p.mask) { el.textContent = 'нужен формат адрес/маска, например 10.0.0.1/30'; return; }
      var hosts = p.pfx >= 31 ? 2 : Math.pow(2, 32 - p.pfx) - 2;
      el.textContent = 'сеть ' + p.net + '/' + p.pfx + ' · маска ' + p.mask + ' · хостов ' + hosts;
    });
  }

  function onVarInput(v, inp) {
    var val = inp.value.trim();
    var ok = validValue(v, val);
    inp.classList.toggle('bad', !ok);
    if (!ok) return;
    vars[v.k] = val;
    saveVars();
    refreshAll();
  }

  function refreshAll() {
    var nodes = document.querySelectorAll('[data-raw]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = subst(nodes[i].getAttribute('data-raw'));
    }
    renderAddr();
    refreshDerived();
    if (window.DX_REFRESH_SCRIPT) window.DX_REFRESH_SCRIPT();
  }

  /* ---------------- фильтры и поиск ---------------- */

  var activeMods = {};
  var activeDevs = {};

  /* Разговорные термины -> чем они называются в заданиях. Ищется по любому
     из вариантов, поэтому «файрвол» находит «межсетевой экран». */
  var SYNONYMS = {
    'файрвол': 'межсетевой экран',
    'файервол': 'межсетевой экран',
    'файрвоол': 'межсетевой экран',
    'брандмауэр': 'межсетевой экран',
    'firewall': 'межсетевой экран',
    'iptables': 'межсетевой экран',
    'бэкап': 'резервное копирование kiber',
    'backup': 'резервное копирование kiber',
    'домен': 'samba realm kerberos',
    'ад': 'samba realm kerberos домен',
    'принтер': 'cups lpadmin печать',
    'печать': 'cups lpadmin принтер',
    'тоннель': 'туннель wireguard ipsec',
    'туннель': 'wireguard ipsec gre',
    'vpn': 'wireguard ipsec туннель',
    'шифрование': 'wireguard ipsec message-digest',
    'веб': 'nginx apache httpd',
    'прокси': 'nginx reverse proxy_pass',
    'база': 'mariadb mysql webdb',
    'мониторинг': 'zabbix',
    'zabbix': 'мониторинг',
    'логи': 'rsyslog logrotate',
    'время': 'chrony ntp timedatectl',
    'образ': 'docker load',
    'контейнер': 'docker compose',
    'ansible': 'playbook inventory',
    'raid': 'mdadm массив',
    'шаринг': 'nfs autofs',
    'нфс': 'nfs autofs',
    'vlan': 'тег транк 802.1q',
    'ssh': 'openssh баннер maxauthtries',
    'fail2ban': 'бан попыток',
    'пользователь': 'useradd wheel sudo',
    'сертификат': 'ca openssl'
  };

  function matchQuery(blob, q) {
    var words = q.split(/\s+/).filter(Boolean);
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (blob.indexOf(w) !== -1) continue;
      var syn = SYNONYMS[w];
      if (!syn) return false;
      var ok = false;
      var alts = syn.split(' ');
      for (var j = 0; j < alts.length; j++) {
        if (alts[j] && blob.indexOf(alts[j]) !== -1) { ok = true; break; }
      }
      if (!ok) return false;
    }
    return true;
  }

  function applyFilter() {
    var el = document.getElementById('searchInput');
    var q = el ? el.value.toLowerCase().trim() : '';
    var mods = Object.keys(activeMods).filter(function (k) { return activeMods[k]; });
    var devs = Object.keys(activeDevs).filter(function (k) { return activeDevs[k]; });
    var tasks = document.querySelectorAll('.task');
    var shown = 0;
    for (var i = 0; i < tasks.length; i++) {
      var t = tasks[i];
      var ok = true;
      if (q && !matchQuery(t.getAttribute('data-search'), q)) ok = false;
      if (mods.length && mods.indexOf(t.getAttribute('data-mod')) === -1) ok = false;
      if (devs.length) {
        var tl = (t.getAttribute('data-devs') || '').split(',');
        var hit = false;
        for (var j = 0; j < devs.length; j++) if (tl.indexOf(devs[j]) !== -1) hit = true;
        if (!hit) ok = false;
      }
      t.classList.toggle('hidden', !ok);
      if (ok) shown++;
      if (q && ok) t.open = true;
    }
    var secs = document.querySelectorAll('.module');
    for (var k = 0; k < secs.length; k++) {
      secs[k].classList.toggle('hidden', !secs[k].querySelector('.task:not(.hidden)'));
    }
    var hc = document.getElementById('hitCount');
    if (hc) hc.textContent = 'Заданий показано: ' + shown + ' из ' + tasks.length;
  }

  function makeChips(hostId, items, store) {
    var host = document.getElementById(hostId);
    if (!host) return;
    var stale = host.querySelectorAll('.chip');
    for (var s = 0; s < stale.length; s++) stale[s].parentNode.removeChild(stale[s]);
    items.forEach(function (it) {
      var b = document.createElement('button');
      b.className = 'chip';
      b.type = 'button';
      b.textContent = it.label;
      b.addEventListener('click', function () {
        store[it.value] = !store[it.value];
        b.classList.toggle('on', !!store[it.value]);
        applyFilter();
      });
      host.appendChild(b);
    });
  }

  function setAll(open) {
    var tasks = document.querySelectorAll('.task');
    for (var i = 0; i < tasks.length; i++) tasks[i].open = open;
  }

  function renderContent() {
    var host = document.getElementById('content');
    if (!host) return;
    host.innerHTML = '';
    var mods = {};
    var order = [];
    TASKS.forEach(function (t) {
      if (!mods[t.module]) { mods[t.module] = []; order.push(t.module); }
      mods[t.module].push(t);
    });
    order.forEach(function (m) {
      var info = (window.DX_MODULES || {})[m] || {};
      var sec = document.createElement('section');
      sec.className = 'module';
      var h = document.createElement('div');
      h.className = 'mtitle';
      h.appendChild(document.createTextNode(info.title || ('Модуль ' + m)));
      if (info.meta) {
        var s = document.createElement('small');
        s.textContent = info.meta;
        h.appendChild(s);
      }
      var b = document.createElement('div');
      b.className = 'mbody';
      mods[m].forEach(function (t) { b.appendChild(renderTask(t)); });
      sec.appendChild(h);
      sec.appendChild(b);
      host.appendChild(sec);
    });
  }

  /* ---------------- генератор скрипта на узел ---------------- */

  var CYR = /[А-Яа-яЁё]/;

  function appliesTo(step, task, device) {
    var t = (step.dev || '').toUpperCase();
    var D = device.toUpperCase();
    if (t.indexOf(D) !== -1) return true;
    if (/ЛЮБОЙ|ВСЕ УЗЛ|КАЖДЫЙ|ХОСТ/.test(t)) return true;
    if (/СЕРВЕР/.test(t)) return /SRV/.test(D);
    if (/РОУТЕР|МАРШРУТИЗАТОР/.test(t)) return /RTR/.test(D);
    if (t.indexOf('IPSEC') !== -1) return /RTR/.test(D);
    if (/ОСТАЛЬН|ПРОЧИЕ/.test(t)) {
      if ((task.devices || []).indexOf(device) === -1) return false;
      var named = (task.steps || []).some(function (s) {
        return s !== step && (s.dev || '').toUpperCase().indexOf(D) !== -1;
      });
      return !named;
    }
    return false;
  }

  function toShellLines(cmdText) {
    var raw = subst(cmdText).split('\n');
    var out = [];
    var buf = '';
    for (var i = 0; i < raw.length; i++) {
      var line = raw[i].replace(/\s+$/, '');
      if (!line.trim()) { if (buf) { out.push(buf); buf = ''; } continue; }
      if (buf) line = buf + ' ' + line.trim();
      if (/\\$/.test(line)) { buf = line.replace(/\\$/, ''); continue; }
      buf = '';
      out.push(line);
    }
    if (buf) out.push(buf);
    return out.map(function (l) {
      var s = l.trim();
      if (!s) return null;
      if (s.charAt(0) === '#') return s;
      if (CYR.test(s) || s.indexOf('\u2192') !== -1) return '# ' + s + '   (выполнить вручную)';
      return s;
    }).filter(function (l) { return l !== null; });
  }

  function fileBlockToShell(file) {
    var path = subst(file.path).trim();
    var body = subst(file.body);
    if (/vtysh/i.test(path)) {
      return ["cat > /tmp/dx-vtysh.conf <<'DXEOF'", body, 'DXEOF', 'vtysh -f /tmp/dx-vtysh.conf'];
    }
    if (path.charAt(0) === '/' && !CYR.test(path)) {
      return ["cat > " + path + " <<'DXEOF'", body, 'DXEOF'];
    }
    var pre = toShellLines(path);
    return pre.concat(body.split('\n').map(function (l) { return '# ' + l; }));
  }

  function buildScript(device) {
    var out = [];
    var seen = {};
    function emit(lines, key) {
      var sig = lines.join('\n');
      if (seen[sig]) return;
      seen[sig] = 1;
      out = out.concat(lines);
    }
    out.push('#!/bin/bash');
    out.push('# Демоэкзамен 09.02.06 — все команды для узла ' + device);
    out.push('# Сгенерировано страницей «Помощь сисадмину» (способ настройки сети: ' + (netMethod === 'alt' ? '/etc/net/ifaces' : 'nmcli') + ').');
    out.push('# Адреса и пароли подставлены из редактора «Мой вариант» на этой странице.');
    out.push('# Строки с пометкой «выполнить вручную» — интерактивные: пароли, vtysh-консоль, веб-интерфейс, действия в гипервизоре.');
    out.push('if [ "$(id -u)" != 0 ]; then echo "Запусти от root на узле ' + device + '"; exit 1; fi');
    out.push('echo "=== ' + device + ': $(hostname -f) ==="');
    var mods = {};
    TASKS.forEach(function (t) { (mods[t.module] = mods[t.module] || []).push(t); });
    Object.keys(mods).forEach(function (m) {
      var info = (window.DX_MODULES || {})[m] || {};
      out.push('');
      out.push('############################################################################');
      out.push('# ' + (info.title || ('Модуль ' + m)));
      out.push('############################################################################');
      mods[m].forEach(function (task) {
        var lines = [];
        var head = [];
        (task.steps || []).forEach(function (step) {
          if (!appliesTo(step, task, device)) return;
          if (isFw(step.dev)) return;
          if (step.manual) {
            var raw = step.cmd;
            var text = typeof raw === 'string' ? raw : (raw && (netMethod === 'alt' ? raw.alt : raw.nm));
            head.push('# [НАМЕРЕННО НЕ ВЫПОЛНЯЕТСЯ] ' + (step.manualReason || 'опасный шаг'));
            String(text || '').split('\n').forEach(function (l) { if (l.trim()) head.push('#   ' + l.trim()); });
            return;
          }
          var c = step.cmd;
          var raws = [];
          if (typeof c === 'string') raws.push(c);
          else if (c) raws.push(netMethod === 'alt' ? c.alt : c.nm);
          raws.forEach(function (r) { head = head.concat(toShellLines(r)); });
          if (step.file) head = head.concat(fileBlockToShell(step.file));
          if (step.file) {
            head = head.filter(function (l) {
              if (l.charAt(0) === '#') return true;
              var t = l.trim();
              return !(t === 'vtysh' || /^(vim|vi|nano)\s/.test(t));
            });
          }
        });
        if (!head.length) return;
        out.push('');
        out.push('# ---- ' + task.module + '.' + task.num + ' ' + task.title + ' ----');
        out = out.concat(head);
      });
    });
    out.push('');
    out.push('echo "=== готово: ' + device + ' ==="');
    return out.join('\n');
  }

  function renderScriptPanel() {
    var sel = document.getElementById('scriptDevice');
    if (!sel) return;
    var devs = {};
    TASKS.forEach(function (t) { (t.devices || []).forEach(function (d) { devs[d] = 1; }); });
    var list = Object.keys(devs).sort().filter(function (d) { return fwOn || !FWRE.test(d); });
    sel.innerHTML = '';
    list.forEach(function (d) {
      var o = document.createElement('option');
      o.value = d;
      o.textContent = d;
      sel.appendChild(o);
    });
    if (list.indexOf('HQ-RTR') !== -1) sel.value = 'HQ-RTR';
    var box = document.getElementById('scriptOut');
    function refresh() {
      var s = buildScript(sel.value);
      box.textContent = s;
      box.setAttribute('data-raw', '');
      var ln = s.split('\n').length;
      var info = document.getElementById('scriptInfo');
      if (info) info.textContent = 'Узел ' + sel.value + ' · строк: ' + ln + ' · команд без повторов. Проверь вариант в редакторе выше — скрипт пересобирается автоматически.';
    }
    sel.addEventListener('change', refresh);
    window.DX_REFRESH_SCRIPT = refresh;
    if (!scriptWired) {
      scriptWired = true;
      var cp = document.getElementById('btnScriptCopy');
      if (cp) cp.addEventListener('click', function () { copyText(box.textContent, cp); });
      var dl = document.getElementById('btnScriptDl');
      if (dl) dl.addEventListener('click', function () {
        var blob = new Blob([box.textContent], { type: 'text/x-shellscript;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = sel.value.toLowerCase() + '.sh';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      });
    }
    refresh();
  }

  /* ---------------- запуск ---------------- */

  function buildChips() {
    var mods = {};
    TASKS.forEach(function (t) { mods[t.module] = 1; });
    makeChips('modChips', Object.keys(mods).map(function (m) {
      var info = (window.DX_MODULES || {})[m] || {};
      return { value: m, label: info.short || ('Задание ' + m) };
    }), activeMods);

    var allDevs = {};
    TASKS.forEach(function (t) { (t.devices || []).forEach(function (d) { if (fwOn || !FWRE.test(d)) allDevs[d] = 1; }); });
    makeChips('devChips', Object.keys(allDevs).sort().map(function (d) {
      return { value: d, label: d };
    }), activeDevs);
    Object.keys(activeDevs).forEach(function (k) {
      if (!activeDevs[k] || !fwOn) delete activeDevs[k];
    });
  }

  function rebuild() {
    buildChips();
    renderContent();
    renderAddr();
    renderScriptPanel();
    applyFilter();
    updateFwHint();
  }

  function updateFwHint() {
    var el = document.getElementById('fwHint');
    if (!el) return;
    el.textContent = fwOn
      ? 'BR-FW показан: узел между BR-RTR и BR-SRV (FW-NET с маской /30, BR-NET /28), участник OSPF со стороны BR-RTR.'
      : 'BR-FW скрыт: его шаги, проверки и строки таблиц убраны, BR-SRV получает шлюзом адрес интерфейса BR-RTR. Тогда этот интерфейс должен вести BR-NET целиком — поменяй в «Моём варианте» поле «BR-RTR, интерфейс к BR-FW» на сеть /28, иначе 14 адресов в /30 не влезут.';
  }

  function boot() {
    renderContent();
    buildChips();

    renderVarPanel();
    renderAddr();
    renderScriptPanel();
    updateFwHint();

    var search = document.getElementById('searchInput');
    if (search) search.addEventListener('input', applyFilter);

    var netBtns = document.querySelectorAll('[data-net]');
    for (var i = 0; i < netBtns.length; i++) {
      (function (btn) {
        btn.classList.toggle('on', btn.getAttribute('data-net') === netMethod);
        btn.addEventListener('click', function () {
          netMethod = btn.getAttribute('data-net');
          localStorage.setItem(LS_NET, netMethod);
          for (var k = 0; k < netBtns.length; k++) netBtns[k].classList.toggle('on', netBtns[k] === btn);
          rebuild();
        });
      })(netBtns[i]);
    }

    var fwBtns = document.querySelectorAll('[data-fw]');
    for (var f = 0; f < fwBtns.length; f++) {
      (function (btn) {
        btn.classList.toggle('on', (btn.getAttribute('data-fw') === 'on') === fwOn);
        btn.addEventListener('click', function () {
          fwOn = btn.getAttribute('data-fw') === 'on';
          localStorage.setItem('demoexam.brfw', fwOn ? 'on' : 'off');
          for (var k = 0; k < fwBtns.length; k++) {
            fwBtns[k].classList.toggle('on', (fwBtns[k].getAttribute('data-fw') === 'on') === fwOn);
          }
          rebuild();
        });
      })(fwBtns[f]);
    }

    var reset = document.getElementById('btnReset');
    if (reset) reset.addEventListener('click', function () {
      VARS.forEach(function (v) { vars[v.k] = v.def; });
      saveVars();
      renderVarPanel();
      refreshAll();
    });

    var dump = document.getElementById('btnDump');
    if (dump) dump.addEventListener('click', function () {
      copyText(VARS.map(function (v) { return v.k + ' = ' + vars[v.k]; }).join('\n'), dump);
    });

    var openAll = document.getElementById('btnOpenAll');
    var closeAll = document.getElementById('btnCloseAll');
    if (openAll) openAll.addEventListener('click', function () { setAll(true); });
    if (closeAll) closeAll.addEventListener('click', function () { setAll(false); });

    applyFilter();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
