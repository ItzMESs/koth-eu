// koth-plus admin panel (F11). Uses the helpers from app.js ($, esc, fmt, post, TEAM, teamTag, roman, hours, showPanel, closePanel).
// Every action is checked again on the server (koth-main/server/admin.lua).

const Admin = { d: null, tab: 'overview', sel: null, info: null, search: '', bans: [], logs: [], now: 0, confirm: null, timer: null };

const ADMIN_TABS = [
    ['overview', 'fa-th-large', 'Overview'],
    ['players', 'fa-users', 'Players'],
    ['self', 'fa-user-shield', 'Self'],
    ['vehicle', 'fa-car', 'Vehicle'],
    ['weapons', 'fa-crosshairs', 'Weapons'],
    ['match', 'fa-flag', 'Match'],
    ['bans', 'fa-ban', 'Bans'],
    ['tools', 'fa-tools', 'Tools'],
    ['log', 'fa-list', 'Log'],
];
const TEAM_COLOR = { 1: ['red', '#ef4444', 'Red'], 2: ['blue', '#3b82f6', 'Blue'], 3: ['green', '#22c55e', 'Green'] };

const ADMIN_VEHICLES = [
    ['insurgent2', 'Insurgent'], ['kuruma2', 'Kuruma (armored)'], ['sanchez', 'Sanchez'], ['barracks', 'Barracks'],
    ['buzzard2', 'Buzzard'], ['savage', 'Savage'], ['hydra', 'Hydra'], ['rhino', 'Rhino'], ['adder', 'Adder'], ['rcbandito', 'RC Bandito'],
];
const ADMIN_WEAPONS = [
    ['WEAPON_CARBINERIFLE', 'Carbine rifle'], ['WEAPON_ASSAULTRIFLE', 'Assault rifle'], ['WEAPON_SPECIALCARBINE', 'Special carbine'], ['WEAPON_BULLPUPRIFLE', 'Bullpup rifle'],
    ['WEAPON_ADVANCEDRIFLE', 'Advanced rifle'], ['WEAPON_SMG', 'SMG'], ['WEAPON_COMBATPDW', 'Combat PDW'], ['WEAPON_ASSAULTSMG', 'Assault SMG'],
    ['WEAPON_COMBATMG', 'Combat MG'], ['WEAPON_MG', 'MG'], ['WEAPON_PUMPSHOTGUN', 'Pump shotgun'], ['WEAPON_HEAVYSHOTGUN', 'Heavy shotgun'],
    ['WEAPON_SNIPERRIFLE', 'Sniper rifle'], ['WEAPON_HEAVYSNIPER', 'Heavy sniper'], ['WEAPON_MARKSMANRIFLE', 'Marksman rifle'], ['WEAPON_PISTOL50', 'Pistol .50'],
    ['WEAPON_HEAVYPISTOL', 'Heavy pistol'], ['WEAPON_REVOLVER', 'Revolver'], ['WEAPON_RPG', 'RPG'], ['WEAPON_HOMINGLAUNCHER', 'Homing launcher'],
    ['WEAPON_GRENADELAUNCHER', 'Grenade launcher'], ['WEAPON_MINIGUN', 'Minigun'], ['WEAPON_GRENADE', 'Grenade'], ['WEAPON_STICKYBOMB', 'Sticky bomb'],
    ['WEAPON_MOLOTOV', 'Molotov'], ['WEAPON_SMOKEGRENADE', 'Smoke grenade'], ['WEAPON_KNIFE', 'Knife'],
];

const can = (a) => !!(Admin.d && Admin.d.perms && Admin.d.perms[a]);
const abtn = (perm, attrs, icon, label, cls = '') => `<span class="btn ${cls} ${can(perm) ? '' : 'off'}" ${attrs}>${icon ? `<i class="fas ${icon}"></i>` : ''}${label}</span>`;

function copyText(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
}

/* ---------- open / messages ---------- */
function adminOpen(d) {
    Admin.d = d; Admin.info = null; Admin.confirm = null;
    if (!ADMIN_TABS.some(t => t[0] === Admin.tab)) Admin.tab = 'overview';
    if (!Admin.sel && d.players.length) Admin.sel = d.players[0].id;
    showPanel('admin');
    adminRender();
    if (Admin.sel) post('admin', { action: 'info', target: Admin.sel });
    clearInterval(Admin.timer);
    Admin.timer = setInterval(() => post('admin', { action: 'refresh' }), 5000);
}

function adminMessage(action, d) {
    if (action === 'open') return adminOpen(d);
    if (!Admin.d) return;
    const visible = !$('admin').classList.contains('hidden');
    if (action === 'players') {
        Admin.d.players = d.players; Admin.d.reports = d.reports;
        if (d.match) Admin.d.match = d.match;
        if (d.staffOnline !== undefined) Admin.d.staffOnline = d.staffOnline;
        if (!visible) return;
        adminHeader();
        const typing = document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName);
        if (!typing && ['overview', 'players', 'match'].includes(Admin.tab)) adminPage();
    } else if (action === 'info') { Admin.info = d; adminDetail(); }
    else if (action === 'bans') { Admin.bans = d.list || []; Admin.now = d.now; if (Admin.tab === 'bans') adminPage(); }
    else if (action === 'log') { Admin.logs = d.list || []; Admin.now = d.now; if (Admin.tab === 'log') adminPage(); }
    else if (action === 'staffmode') { Admin.d.staffMode = d.on; if (d.self) Admin.d.self = d.self; if (visible) adminRender(); }
    else if (action === 'self') { Admin.d.self = d; if (visible && Admin.tab === 'self') adminPage(); }
}

function adminAct(action, target, args) {
    return post('admin', { action, target, args }).then(r => {
        if (r && r.self) Admin.d.self = r.self;
        if (r && r.staffMode !== undefined) Admin.d.staffMode = r.staffMode;
        return r;
    });
}

function adminTab(id) {
    Admin.tab = id; Admin.confirm = null;
    if (id === 'bans') post('admin', { action: 'bans' });
    if (id === 'log') post('admin', { action: 'log' });
    adminRender();
}

// 1-9 switch pages (not while typing)
document.addEventListener('keydown', (e) => {
    if ($('admin').classList.contains('hidden')) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const n = Number(e.key);
    if (n >= 1 && n <= ADMIN_TABS.length) adminTab(ADMIN_TABS[n - 1][0]);
});

/* ---------- frame ---------- */
function adminRender() {
    const root = $('admin');
    const open = (Admin.d.reports || []).filter(r => r.status !== 'closed').length;
    root.innerHTML = `
        <div class="ahdr" id="ahdr"></div>
        <div class="body">
            <div class="side">${ADMIN_TABS.map(([id, ic, l], i) =>
                `<div data-tab="${id}" class="${Admin.tab === id ? 'on' : ''}">${l}
                 ${id === 'overview' && open ? `<span class="n">${open}</span>` : ''}<span class="k">${i + 1}</span></div>`).join('')}
                <div class="sfoot">F11 or Esc to close</div>
            </div>
            <div id="adminMain" class="amain"></div>
        </div>`;
    root.querySelectorAll('[data-tab]').forEach(t => t.onclick = () => adminTab(t.dataset.tab));
    adminHeader();
    adminPage();
}

function adminHeader() {
    const d = Admin.d, el = $('ahdr'); if (!el) return;
    const teams = (d.match && d.match.teams) || [];
    // same order and look as the HUD: blue, red, green
    el.innerHTML = `
        <div class="abrand"><h1>MN KOTH</h1><div class="s">${esc(d.rankLabel)}</div></div>
        <div class="ascores">${[2, 1, 3].map(t => {
            const tm = teams[t - 1] || {};
            return `<span class="sc"><span class="z">${tm.zone ?? 0} <i class="fas fa-flag"></i></span>
                <b style="background:${TEAM_COLOR[t][1]}">${tm.points ?? 0}</b><span class="z">${tm.count ?? 0} <i class="fas fa-user"></i></span></span>`;
        }).join('')}</div>
        <div class="amode ${d.staffMode ? 'on' : ''}" id="amode"><i class="${d.staffMode ? 'fas fa-check-circle' : 'far fa-circle'}"></i>Admin mode is ${d.staffMode ? 'on' : 'off'}</div>
        <div class="ax" data-close><i class="fas fa-times"></i></div>`;
    $('amode').onclick = () => adminAct('staffmode');
    el.querySelector('[data-close]').onclick = closePanel;
}

function adminPage() {
    ({
        overview: adminOverview, players: adminPlayers, self: adminSelf, vehicle: adminVehicle, weapons: adminWeapons,
        match: adminMatch, bans: adminBans, tools: adminTools, log: adminLog,
    })[Admin.tab]();
}

const page = (title, sub, body) => `<div class="pdet scroll"><h2 class="ptitle">${title}</h2>${sub ? `<div class="psub">${sub}</div>` : ''}${body}</div>`;
const needMode = () => Admin.d.staffMode ? '' : `<div class="warn"><i class="fas fa-exclamation-triangle"></i> Admin mode is off. Turn it on (top right) to use these.</div>`;

/* ---------- 1 overview ---------- */
function reportCards(list) {
    return list.map(r => `<div class="rcard ${r.status}">
        <div class="top"><b>#${r.id}</b><span class="muted">${new Date(r.time * 1000).toLocaleTimeString()}</span>
        <span class="pill" style="background:rgba(249,115,22,.15);color:var(--orange)">${esc(r.reason)}</span>
        ${r.claimedBy ? `<span class="pill" style="background:rgba(59,130,246,.15);color:#60a5fa">${esc(r.claimedBy)}</span>` : ''}</div>
        <p><b>${esc(r.reporter)}</b> [${r.reporterId}] reported <b class="t-r">${esc(r.target)}</b> [${r.targetId}]<br>${esc(r.details) || '<span class="muted">No details</span>'}</p>
        <div class="acts2"><span class="btn" data-r="${r.id}" data-w="goto"><i class="fas fa-location-arrow"></i>Goto player</span>
        <span class="btn" data-r="${r.id}" data-w="view"><i class="fas fa-user"></i>Open player</span>
        ${r.status === 'open' ? `<span class="btn blue" data-r="${r.id}" data-w="claim"><i class="fas fa-hand-paper"></i>Claim</span>` : ''}
        <span class="btn green" data-r="${r.id}" data-w="close"><i class="fas fa-check"></i>Close</span></div></div>`).join('');
}
function bindReports(root) {
    root.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
        const id = Number(b.dataset.r), w = b.dataset.w;
        if (w === 'view') {
            const r = Admin.d.reports.find(x => x.id === id);
            Admin.sel = r.targetId; Admin.info = null; adminTab('players');
            post('admin', { action: 'info', target: r.targetId });
            return;
        }
        post('admin', { action: 'report', id, what: w });
    });
}
function adminOverview() {
    const d = Admin.d, m = d.match || {}, teams = m.teams || [];
    const reports = (d.reports || []).filter(r => r.status !== 'closed').sort((a, b) => b.time - a.time);
    $('adminMain').innerHTML = page('Overview', `Map: <b style="color:#fff">${esc(m.map || '?')}</b>`, `
        <div class="kv">
            <div><small>PLAYERS ONLINE</small><b>${d.players.length} <span class="muted" style="font-size:12px">/ ${d.maxPlayers}</span></b></div>
            <div><small>STAFF ONLINE</small><b>${d.staffOnline ?? '—'}</b></div>
            <div><small>OPEN REPORTS</small><b class="${reports.length ? 't-r' : ''}">${reports.length}</b></div>
            <div><small>YOUR RANK</small><b>${esc(d.rankLabel)}</b></div>
        </div>
        <div class="tcards">${[1, 2, 3].map(t => {
            const tm = teams[t - 1] || {};
            return `<div class="tcard" style="--c:${TEAM_COLOR[t][1]}"><div class="tn">${TEAM_COLOR[t][2]} team<span>${tm.count ?? 0} players</span></div>
                <b>${tm.points ?? 0}<small> / 100</small></b><div class="bar"><span style="width:${Math.min(100, tm.points || 0)}%"></span></div></div>`;
        }).join('')}</div>
        <div class="sec">Open reports</div>
        ${reportCards(reports) || '<div class="empty" style="padding:24px">No open reports</div>'}`);
    bindReports($('adminMain'));
}

/* ---------- 2 players ---------- */
function adminPlayers() {
    const d = Admin.d, q = Admin.search.toLowerCase();
    const list = d.players.filter(p => !q || p.name.toLowerCase().includes(q) || String(p.id) === q);
    $('adminMain').innerHTML = `
        <div class="plist">
            <div class="search"><i class="fas fa-search"></i><input id="psearch" placeholder="Search name or ID…" value="${esc(Admin.search)}"></div>
            <div class="prow phead"><span>ID</span><span>PLAYER</span><span>TEAM</span><span style="text-align:right">PING</span></div>
            <div class="scroll" style="flex:1">${list.map(p => `
                <div class="prow ${p.id === Admin.sel ? 'sel' : ''}" data-id="${p.id}"><span class="id">${p.id}</span>
                <span>${p.staff ? '<i class="fas fa-shield-alt t-r" style="font-size:10px"></i> ' : ''}${p.vip ? '<i class="fas fa-crown gold" style="font-size:10px"></i> ' : ''}${p.prestige ? `<span class="pmark">${p.prestige}</span>` : ''}${esc(p.name)}${p.reports ? `<span class="rep"><i class="fas fa-flag"></i>${p.reports}</span>` : ''}</span>
                <span>${teamTag(p.team)}</span><span class="ping">${p.ping}</span></div>`).join('') || '<div class="empty">No players</div>'}</div>
        </div>
        <div class="pdet scroll" id="pdet"></div>`;
    const s = $('psearch');
    s.oninput = () => { Admin.search = s.value; const pos = s.selectionStart; adminPlayers(); $('psearch').focus(); $('psearch').setSelectionRange(pos, pos); };
    $('adminMain').querySelectorAll('[data-id]').forEach(r => r.onclick = () => {
        Admin.sel = Number(r.dataset.id); Admin.info = null; Admin.confirm = null; adminPlayers();
        post('admin', { action: 'info', target: Admin.sel });
    });
    adminDetail();
}

function adminDetail() {
    const el = $('pdet'); if (!el) return;
    const i = Admin.info;
    if (!i || i.id !== Admin.sel) { el.innerHTML = '<div class="empty">Select a player</div>'; return; }
    const kd = i.deaths ? (i.kills / i.deaths).toFixed(2) : i.kills;
    const b = (act, icon, label, cls = '') => abtn(act, `data-act="${act}"`, icon, label, cls);
    el.innerHTML = `
        <div class="pcard"><div class="avatar">${esc(i.name[0] || '?')}</div><div>
            <h2 style="font-size:20px">${esc(i.name)} ${i.vip ? '<span class="pill" style="background:rgba(250,204,21,.14);color:var(--gold)">VIP</span>' : ''}
            ${i.prestige ? `<span class="pill" style="background:rgba(168,85,247,.18);color:#c084fc">PRESTIGE ${roman(i.prestige)}</span>` : ''}
            ${i.reports ? `<span class="pill" style="background:rgba(239,68,68,.15);color:#f87171">${i.reports} REPORT${i.reports > 1 ? 'S' : ''}</span>` : ''}</h2>
            <div class="muted" style="font-size:12px;margin-top:3px">ID ${i.id} · ${esc((i.license || '').slice(0, 14))}… · ${teamTag(i.team)} · Level ${i.level} · ${i.ping}ms</div></div></div>
        <div class="kv"><div><small>KILLS (ALL TIME)</small><b>${fmt(i.kills)}</b></div><div><small>K/D</small><b>${kd}</b></div>
            <div><small>PLAYTIME</small><b>${hours(i.playtime)}</b></div><div><small>MONEY</small><b class="t-g">$${fmt(i.money)}</b></div></div>
        <div class="sec">Actions</div>
        <div class="acts">
            ${b('goto', 'fa-location-arrow', 'Goto')}${b('bring', 'fa-magnet', 'Bring')}${b('spectate', 'fa-eye', 'Spectate')}${b('freeze', 'fa-snowflake', 'Freeze')}
            ${b('revive', 'fa-heart', 'Revive')}${b('slay', 'fa-skull', 'Slay')}${b('vip', 'fa-crown', i.vip ? 'Remove VIP' : 'Set VIP')}
            ${b('money', 'fa-dollar-sign', 'Give money')}${b('coins', 'fa-coins', 'Give coins')}
        </div>
        <div class="form" style="margin-top:8px">
            <label class="field"><small>AMOUNT ($ / COINS)</small><input id="amt" type="number" min="1" value="1000"></label>
            <label class="field"><small>DURATION (BAN)</small><select id="dur"><option value="1">1 hour</option><option value="24">1 day</option><option value="72">3 days</option><option value="168">7 days</option><option value="0" selected>Permanent</option></select></label>
        </div>
        <div class="sec">Punish</div>
        <label class="field"><small>REASON</small><input id="why" placeholder="Reason shown to the player" value=""></label>
        <div style="display:flex;gap:8px;margin-top:10px">
            <span class="btn ${can('kick') ? '' : 'off'} ${Admin.confirm === 'kick' ? 'confirm' : ''}" style="flex:1" data-act="kick"><i class="fas fa-door-open"></i>${Admin.confirm === 'kick' ? 'Click again to kick' : 'Kick'}</span>
            <span class="btn red ${can('ban') ? '' : 'off'} ${Admin.confirm === 'ban' ? 'confirm' : ''}" style="flex:1" data-act="ban"><i class="fas fa-gavel"></i>${Admin.confirm === 'ban' ? 'Click again to ban' : 'Ban player'}</span>
        </div>`;
    el.querySelectorAll('[data-act]').forEach(btn => btn.onclick = () => {
        const act = btn.dataset.act;
        const reason = ($('why').value || '').trim();
        if (act === 'kick' || act === 'ban') {
            if (Admin.confirm !== act) { Admin.confirm = act; const keep = $('why').value; adminDetail(); $('why').value = keep; return; }
            Admin.confirm = null;
            adminAct(act, i.id, { reason: reason || 'No reason', hours: Number($('dur').value) });
            return;
        }
        if (act === 'money' || act === 'coins') return adminAct(act, i.id, { amount: Number($('amt').value) });
        adminAct(act, i.id, {});
        if (act === 'vip') setTimeout(() => post('admin', { action: 'info', target: i.id }), 600);
    });
}

/* ---------- 3 self ---------- */
function parseXYZ(text) {
    const n = String(text || '').match(/-?\d+(\.\d+)?/g) || [];
    return n.length >= 3 ? { x: n[0], y: n[1], z: n[2] } : null;
}
function adminSelf() {
    const s = Admin.d.self || {}, d = Admin.d, spots = (d.match && d.match.spots) || {};
    const row = (k, t, sub, on) => `<div class="trow ${on ? 'on' : ''}" data-self="${k}"><span class="tg"></span><div><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</div></div>`;
    const tp = (where, label, cls = '') => `<span class="btn ${cls} ${can('tp') && (where === 'waypoint' || spots[where]) ? '' : 'off'}" data-tp="${where}">${label}</span>`;
    $('adminMain').innerHTML = `<div class="pdet scroll"><h2 class="ptitle">Self</h2>
        <div class="scols">
            <div class="scol">
                ${row('staffmode', 'Admin mode', "Removes you from the team list and shows every player's name and HP. Needed for everything below.", d.staffMode)}
                ${row('noclip', 'Noclip', 'Toggle with F2', s.noclip)}
                ${row('invisible', 'Invisible', '', s.invisible)}
                ${row('god', 'God mode', '', s.god)}
                ${row('fastrun', 'Fast run', '', s.fastrun)}
                ${row('superjump', 'Super jump', '', s.superjump)}
                ${row('infammo', 'Infinite ammo', '', s.infammo)}
            </div>
            <div class="scol">
                ${can('hotbartest') ? `<div class="sblock"><h3>Hotbar test</h3>
                    ${row('hotbartest', '4, 5, 6, 7 always ready', 'Test without kills, as often as you like. Works with admin mode on or off.', s.hotbarTest)}
                    <p class="hint">Close the menu, then: 4 heal, 5 RC-XD, 6 UAV, 7 airstrike</p></div>` : ''}
                <div class="sblock"><h3>Yourself</h3>
                    <div class="bline">${abtn('selfheal', 'data-do="selfheal"', '', 'Heal')}${abtn('selfrevive', 'data-do="selfrevive"', '', 'Revive')}</div></div>
                <div class="sblock"><h3>Teleport</h3>
                    <div class="bline">${tp('waypoint', 'To map waypoint', 'green')}${tp('zone', 'Battle zone')}</div>
                    <div class="bline">${tp('red', 'Red base')}${tp('blue', 'Blue base')}${tp('green', 'Green base')}</div>
                    <div class="xyzline"><input id="tpxyz" placeholder="x, y, z"><span class="btn ${can('tp') ? '' : 'off'}" id="tpgo">Go to</span></div></div>
                <div class="sblock"><h3>Copy coordinates</h3>
                    <div class="bline"><span class="btn" data-copy="v3">vector3</span><span class="btn" data-copy="v4">vector4 (with heading)</span></div>
                    <div class="hint" id="copied"></div></div>
            </div>
        </div></div>`;
    const root = $('adminMain');
    root.querySelectorAll('[data-self]').forEach(r => r.onclick = () => {
        const w = r.dataset.self;
        if (w === 'staffmode') return adminAct('staffmode');
        if (w === 'hotbartest') return adminAct('hotbartest');
        post('admin', { action: 'self', what: w }).then(res => { if (res && res.self) { Admin.d.self = res.self; adminSelf(); } });
    });
    root.querySelectorAll('[data-do]').forEach(b => b.onclick = () => adminAct(b.dataset.do));
    root.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => adminAct('tp', null, { where: b.dataset.tp }));
    const go = () => {
        const c = parseXYZ($('tpxyz').value);
        if (!c) { $('tpxyz').classList.add('bad'); return; }
        $('tpxyz').classList.remove('bad');
        adminAct('tp', null, { where: 'coords', x: c.x, y: c.y, z: c.z });
    };
    $('tpgo').onclick = go;
    $('tpxyz').onkeydown = (e) => { if (e.key === 'Enter') go(); };
    root.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => post('admin', { action: 'coords' }).then(r => {
        const c = r && r.coords; if (!c) return;
        const f = (n) => Number(n).toFixed(2);
        const text = b.dataset.copy === 'v4' ? `vector4(${f(c.x)}, ${f(c.y)}, ${f(c.z)}, ${f(c.h)})` : `vector3(${f(c.x)}, ${f(c.y)}, ${f(c.z)})`;
        copyText(text);
        $('copied').textContent = `Copied: ${text}`;
    }));
}

/* ---------- 4 vehicle ---------- */
function adminVehicle() {
    $('adminMain').innerHTML = page('Vehicle', 'Spawn and fix vehicles for yourself.', `
        ${needMode()}
        <div class="sec">Spawn</div>
        <div class="xyz" style="grid-template-columns:1fr 160px">
            <label class="field"><small>MODEL NAME</small><input id="vmodel" placeholder="e.g. insurgent2" maxlength="32"></label>
            ${abtn('vehicle', 'id="vspawn"', 'fa-plus', 'Spawn', 'blue')}
        </div>
        <div class="chips" style="margin-top:10px">${ADMIN_VEHICLES.map(([m, l]) => `<span class="chip ${can('vehicle') ? '' : 'off'}" data-model="${m}">${l}</span>`).join('')}</div>
        <div class="sec">Current vehicle</div>
        <div class="bline">
            ${abtn('vehicle', 'data-vop="fix"', 'fa-wrench', 'Repair', 'green')}${abtn('vehicle', 'data-vop="clean"', 'fa-tint', 'Clean')}
            ${abtn('vehicle', 'data-vop="flip"', 'fa-sync-alt', 'Flip')}${abtn('vehicle', 'data-vop="tune"', 'fa-tachometer-alt', 'Max upgrades')}
            ${abtn('vehicle', 'data-vop="delete"', 'fa-trash', 'Delete', 'red')}
        </div>`);
    const spawn = (m) => m && adminAct('vehicle', null, { op: 'spawn', model: m });
    $('vspawn').onclick = () => spawn($('vmodel').value.trim());
    $('vmodel').onkeydown = (e) => { if (e.key === 'Enter') spawn($('vmodel').value.trim()); };
    $('adminMain').querySelectorAll('[data-model]').forEach(c => c.onclick = () => spawn(c.dataset.model));
    $('adminMain').querySelectorAll('[data-vop]').forEach(b => b.onclick = () => adminAct('vehicle', null, { op: b.dataset.vop }));
}

/* ---------- 5 weapons ---------- */
function adminWeapons() {
    $('adminMain').innerHTML = page('Weapons', 'Give yourself weapons for testing.', `
        ${needMode()}
        <div class="bline" style="margin-top:6px">${abtn('weapon', 'data-w="AMMO"', 'fa-box', 'Refill ammo', 'green')}${abtn('weapon', 'data-w="CLEAR"', 'fa-trash', 'Remove all weapons', 'red')}</div>
        <div class="sec">Give weapon</div>
        <div class="wgrid">${ADMIN_WEAPONS.map(([w, l]) => `<div class="wcell ${can('weapon') ? '' : 'off'}" data-w="${w}">
            <img src="nui://koth-hud/hud/equiped/${w}.png" onerror="this.style.visibility='hidden'"><span>${l}</span></div>`).join('')}</div>`);
    $('adminMain').querySelectorAll('[data-w]').forEach(b => b.onclick = () => adminAct('weapon', null, { weapon: b.dataset.w }));
}

/* ---------- 6 match ---------- */
function adminMatch() {
    const m = Admin.d.match || {}, teams = m.teams || [];
    $('adminMain').innerHTML = page('Match', `Map: <b style="color:#fff">${esc(m.map || '?')}</b> · first team to 100 points wins`, `
        <div class="tcards">${[1, 2, 3].map(t => {
            const tm = teams[t - 1] || {};
            return `<div class="tcard" style="--c:${TEAM_COLOR[t][1]}"><div class="tn">${TEAM_COLOR[t][2]} team<span>${tm.count ?? 0} players</span></div>
                <b>${tm.points ?? 0}<small> / 100</small></b><div class="bar"><span style="width:${Math.min(100, tm.points || 0)}%"></span></div>
                <div class="pts">${[-5, -1, 1, 5].map(n => `<span class="btn ${can('points') ? '' : 'off'}" data-team="${t}" data-n="${n}">${n > 0 ? '+' : ''}${n}</span>`).join('')}</div></div>`;
        }).join('')}</div>
        <div class="sec">Map vote</div>
        ${abtn('mapvote', 'id="mvBtn"', 'fa-map-marked-alt', 'Start map vote now')}`);
    $('adminMain').querySelectorAll('[data-team]').forEach(b => b.onclick = () => {
        adminAct('points', null, { team: Number(b.dataset.team), amount: Number(b.dataset.n) });
        setTimeout(() => post('admin', { action: 'refresh' }), 400);
    });
    $('mvBtn').onclick = () => adminAct('mapvote');
}

/* ---------- 7 bans ---------- */
function adminBans() {
    const now = Admin.now || Date.now() / 1000;
    $('adminMain').innerHTML = `<div class="pdet scroll" style="padding:12px 0"><h2 class="ptitle" style="padding:6px 20px 12px">Bans</h2>
        <div class="brow" style="font-size:10px;color:var(--muted);font-weight:700;letter-spacing:1px"><span>PLAYER</span><span>BY</span><span>REASON</span><span>EXPIRES</span><span></span></div>
        ${Admin.bans.map(b => {
            const left = b.permanent == 1 ? 'Permanent' : (b.expiration > now ? Math.ceil((b.expiration - now) / 3600) + 'h left' : 'Expired');
            return `<div class="brow"><span>${esc(b.targetName || '—')}</span><span class="muted">${esc(b.sourceName || '—')}</span><span>${esc(b.reason)}</span><span class="${b.permanent == 1 ? 't-r' : ''}">${left}</span>
                <span class="btn ${can('unban') ? '' : 'off'}" data-l="${esc(b.licenseid)}">Unban</span></div>`;
        }).join('') || '<div class="empty">No bans</div>'}</div>`;
    $('adminMain').querySelectorAll('[data-l]').forEach(b => b.onclick = () => {
        adminAct('unban', null, { license: b.dataset.l });
        setTimeout(() => post('admin', { action: 'bans' }), 500);
    });
}

/* ---------- 8 tools ---------- */
function adminTools() {
    $('adminMain').innerHTML = page('Tools', 'Server-wide actions.', `
        <div class="sec">Announcement</div>
        <label class="field"><small>MESSAGE TO ALL PLAYERS</small><input id="ann" maxlength="200" placeholder="Server restart in 10 minutes…"></label>
        <div class="bline" style="margin-top:8px">${abtn('announce', 'id="annBtn"', 'fa-bullhorn', 'Send announcement', 'gold')}</div>
        <div class="sec">Players</div>
        <div class="bline">${abtn('reviveall', 'data-tool="reviveall"', 'fa-heartbeat', 'Revive everyone')}</div>
        <div class="sec">World</div>
        <div class="bline">${abtn('cleanup', 'data-tool="cleanup"', 'fa-broom', 'Delete empty vehicles')}</div>`);
    $('annBtn').onclick = () => { const t = $('ann').value.trim(); if (t) { adminAct('announce', null, { text: t }); $('ann').value = ''; } };
    $('adminMain').querySelectorAll('[data-tool]').forEach(b => b.onclick = () => {
        if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.lastChild.textContent = 'Click again to confirm'; return; }
        adminAct(b.dataset.tool); adminTools();
    });
}

/* ---------- 9 log ---------- */
function adminLog() {
    const list = [...Admin.logs].reverse();
    $('adminMain').innerHTML = `<div class="pdet scroll" style="padding:12px 0">
        <div style="display:flex;align-items:center;padding:6px 20px 12px"><h2 class="ptitle">Log</h2><span class="muted" style="font-size:12px;margin-left:10px">Last ${list.length} staff actions since the server started</span>
        <span class="btn" id="logRefresh" style="margin-left:auto"><i class="fas fa-sync-alt"></i>Refresh</span></div>
        ${list.map(l => `<div class="lrow"><span class="muted">${new Date(l.t * 1000).toLocaleTimeString()}</span><b>${esc(l.by)}</b><span>${esc(l.msg)}</span></div>`).join('') || '<div class="empty">Nothing yet</div>'}</div>`;
    $('logRefresh').onclick = () => post('admin', { action: 'log' });
}
