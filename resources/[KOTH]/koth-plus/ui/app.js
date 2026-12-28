// koth-plus UI: admin panel, report, career/prestige, killstreaks, bounty, toasts
const RES = 'koth-plus';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => Number(n || 0).toLocaleString('en-US');
const post = (name, body) => fetch(`https://${RES}/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
    .then(r => r.json()).catch(() => ({}));
const TEAM = { 1: ['OPFOR', 't-r'], 2: ['BLUFOR', 't-b'], 3: ['INDFOR', 't-g'] };
const teamTag = (t) => TEAM[t] ? `<span class="${TEAM[t][1]}">${TEAM[t][0]}</span>` : '<span class="muted">—</span>';
const roman = (n) => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] || String(n);
const hours = (sec) => Math.floor((Number(sec) || 0) / 3600) + 'h';
const PANELS = ['admin', 'report', 'career', 'ks', 'cosmetics'];

function showPanel(id) {
    PANELS.forEach(p => $(p).classList.toggle('hidden', p !== id));
    $('dim').classList.toggle('on', !!id);
}
function closePanel() {
    showPanel(null);
    clearInterval(Admin.timer);
    post('close');
}
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && PANELS.some(p => !$(p).classList.contains('hidden'))) closePanel();
});
const hdr = (icon, color, title, sub, extra = '') => `
    <div class="hdr"><div class="ico" style="background:${color}"><i class="fas ${icon}"></i></div>
    <div><h1>${title}</h1><div class="s">${sub}</div></div>${extra}<div class="x" data-close style="${extra ? 'margin-left:14px' : 'margin-left:auto'}"><i class="fas fa-times"></i></div></div>`;
function bindClose(root) { root.querySelectorAll('[data-close]').forEach(b => b.onclick = closePanel); }

/* ================= toasts / announce / big message ================= */
function toast(text, kind) {
    const t = document.createElement('div');
    t.className = `toast ${kind || ''}`;
    t.textContent = text;
    $('toasts').appendChild(t);
    setTimeout(() => t.remove(), 4500);
}
let annTimer, bigTimer;
function announce(d) {
    $('announce').innerHTML = `<small><i class="fas fa-bullhorn"></i> ANNOUNCEMENT · ${esc(d.by || 'Staff')}</small><p>${esc(d.text)}</p>`;
    $('announce').classList.add('on');
    clearTimeout(annTimer); annTimer = setTimeout(() => $('announce').classList.remove('on'), 9000);
}
function bigmsg(d) {
    const el = $('bigmsg');
    el.className = `bigmsg on ${d.color || ''}`;
    el.innerHTML = `<h2>${esc(d.title)}</h2><p>${esc(d.sub || '')}</p>`;
    clearTimeout(bigTimer); bigTimer = setTimeout(() => el.classList.remove('on'), 3500);
}

/* ADMIN panel: see admin.js */

/* ================= REPORT ================= */
const Rep = { d: null, target: null, reason: 'Cheating', q: '' };
function reportOpen(d) {
    Rep.d = d; Rep.q = ''; Rep.reason = 'Cheating';
    Rep.target = d.lastKiller ? d.lastKiller.id : null;
    showPanel('report'); reportRender();
}
function reportRender() {
    const d = Rep.d, root = $('report');
    const list = d.players.filter(p => !Rep.q || p.name.toLowerCase().includes(Rep.q.toLowerCase()) || String(p.id) === Rep.q);
    const reasons = ['Cheating', 'Teamkill', 'Toxic', 'Base camping', 'Bug abuse', 'Other'];
    root.innerHTML = hdr('fa-flag', 'var(--orange)', 'Report a player', `Staff online: ${d.staff}`) + `<div class="rbody">
        <div class="sec" style="margin-top:0">Player</div>
        <div class="search"><i class="fas fa-search"></i><input id="rq" placeholder="Search name or ID…" value="${esc(Rep.q)}"></div>
        <div class="plpick scroll">${list.map(p => `<div data-p="${p.id}" class="${p.id === Rep.target ? 'on' : ''}"><span>[${p.id}] ${esc(p.name)}</span>
            <span style="font-size:11px">${teamTag(p.team)}${d.lastKiller && d.lastKiller.id === p.id ? ` <span class="t-r">· killed you ${Math.round(d.lastKiller.ago / 60)} min ago</span>` : ''}</span></div>`).join('') || '<div class="muted">No players</div>'}</div>
        <div class="sec">Reason</div>
        <div class="chips">${reasons.map(r => `<span class="chip ${r === Rep.reason ? 'on' : ''}" data-c="${r}">${r}</span>`).join('')}</div>
        <div class="sec">Details</div>
        <textarea class="ta" id="rd" maxlength="400" placeholder="What happened? Where?"></textarea>
        <div style="display:flex;align-items:center;gap:10px;margin-top:14px">
            <span class="muted" style="font-size:11px"><i class="fas fa-info-circle"></i> ${d.cooldown > 0 ? `Wait ${d.cooldown}s before the next report.` : 'False reports can get you punished. 1 report / 60s.'}</span>
            <span class="btn orange ${Rep.target && d.cooldown <= 0 ? '' : 'off'}" id="rsend" style="margin-left:auto"><i class="fas fa-paper-plane"></i>Send report</span></div></div>`;
    bindClose(root);
    const keep = Rep.details || '';
    $('rd').value = keep; $('rd').oninput = () => Rep.details = $('rd').value;
    const q = $('rq'); q.oninput = () => { Rep.q = q.value; reportRender(); $('rq').focus(); };
    root.querySelectorAll('[data-p]').forEach(e => e.onclick = () => { Rep.target = Number(e.dataset.p); reportRender(); });
    root.querySelectorAll('[data-c]').forEach(e => e.onclick = () => { Rep.reason = e.dataset.c; reportRender(); });
    $('rsend').onclick = () => {
        post('report', { target: Rep.target, reason: Rep.reason, details: Rep.details || '' });
        Rep.details = ''; showPanel(null);
    };
}
let rtTimer;
function reportToast(r) {
    const el = $('reportToast');
    el.innerHTML = `<b><i class="fas fa-flag" style="color:var(--orange)"></i> New report #${r.id}</b>
        <p><b>${esc(r.reporter)}</b> reported <b class="t-r">${esc(r.target)}</b> for <b style="color:var(--orange)">${esc(r.reason)}</b>${r.details ? `<br>"${esc(r.details.slice(0, 90))}${r.details.length > 90 ? '…' : ''}"` : ''}</p>
        <p class="muted" style="font-size:11px"><span class="kbd">F11</span> open admin panel → Overview</p>`;
    el.classList.add('on');
    clearTimeout(rtTimer); rtTimer = setTimeout(() => el.classList.remove('on'), 10000);
}

/* ================= CAREER / PRESTIGE ================= */
const Car = { d: null, tab: 'stats' };
const wName = (w) => String(w || '').replace(/^WEAPON_/, '').replace(/MK2$/, ' Mk II').replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
const wImg = (w) => { w = String(w || ''); return w.replace(/MK2$/, '_MK2').replace(/__/g, '_'); };
function careerOpen(d) { Car.d = d; Car.tab = d.tab || 'stats'; showPanel('career'); careerRender(); }
function careerRender() {
    const d = Car.d, root = $('career'), me = d.me || {};
    const tabs = [['stats', 'My stats'], ['daily', 'Daily challenges'], ['top', 'Top players'], ['prestige', 'Prestige']];
    root.innerHTML = hdr(Car.tab === 'prestige' ? 'fa-gem' : 'fa-chart-line', Car.tab === 'prestige' ? 'var(--purple)' : 'var(--blue2)', 'Career',
        `${esc(d.name)} · rank #${d.rank} · level ${d.level}${d.prestige ? ' · Prestige ' + roman(d.prestige) : ''}`,
        `<div class="tabs">${tabs.map(([id, l]) => `<span data-t="${id}" class="${Car.tab === id ? 'on' : ''}">${l}</span>`).join('')}</div><span style="margin-left:auto"></span>`) +
        `<div class="cbody" id="cbody"></div>`;
    bindClose(root);
    root.querySelectorAll('[data-t]').forEach(t => t.onclick = () => { Car.tab = t.dataset.t; careerRender(); });
    const body = $('cbody');

    if (Car.tab === 'daily') { dailyRender(body); return; }

    if (Car.tab === 'stats' || Car.tab === 'top') {
        const kd = me.deaths ? (me.kills / me.deaths).toFixed(2) : (me.kills || 0);
        const maxW = Math.max(1, ...(d.weapons || []).map(w => w.kills));
        const top = `<div class="sec" style="margin-top:0">All-time top killers</div>${(d.top || []).map((t, i) => `
            <div class="lb ${t.me ? 'me' : ''}"><span class="r" style="${i === 0 ? 'color:var(--gold)' : i === 1 ? 'color:#d4d4d8' : i === 2 ? 'color:#d97706' : ''}">#${i + 1}</span>
            <span>${t.prestige ? `<span class="pmark">${t.prestige}</span>` : ''}${esc(t.name)}${t.me ? ' (you)' : ''}</span><span>${fmt(t.kills)}</span>
            <span class="muted">${t.deaths ? (t.kills / t.deaths).toFixed(1) : t.kills}</span></div>`).join('') || '<div class="empty">No data yet</div>'}`;
        if (Car.tab === 'top') { body.innerHTML = `<div style="max-width:640px;margin:0 auto">${top}</div>`; return; }
        body.innerHTML = `<div class="cgrid"><div>
            <div class="big"><div><small>TOTAL KILLS</small><b>${fmt(me.kills)}</b></div><div><small>DEATHS</small><b>${fmt(me.deaths)}</b></div>
            <div><small>K/D</small><b class="t-b">${kd}</b></div><div><small>HEADSHOTS</small><b>${fmt(me.headshots)}</b></div>
            <div><small>ASSISTS</small><b>${fmt(me.assists)}</b></div><div><small>MATCHES</small><b>${fmt(me.matches)}</b></div>
            <div><small>WINS</small><b class="t-g">${fmt(me.wins)}</b></div><div><small>PLAYTIME</small><b>${hours(me.playtime)}</b></div>
            <div><small>BEST STREAK</small><b style="color:var(--orange)">${fmt(me.best_streak)}</b></div><div><small>BOUNTIES</small><b>${fmt(me.bounties)}</b></div></div>
            <div class="sec">Most kills by weapon</div>
            ${(d.weapons || []).map(w => `<div class="wbar"><div class="wn"><img src="nui://koth-hud/hud/equiped/${esc(wImg(w.weapon))}.png" onerror="this.remove()"><span>${esc(wName(w.weapon))}</span></div>
                <div class="bar"><span style="width:${Math.round(w.kills / maxW * 100)}%"></span></div><b>${fmt(w.kills)}</b></div>`).join('') || '<div class="muted" style="font-size:12px">Get some kills first!</div>'}
            </div><div>${top}</div></div>`;
        return;
    }

    // prestige
    const p = d.prestige, max = d.prestigeMax, can = d.level >= d.prestigeLevel && p < max;
    const next = Math.min(p + 1, max);
    body.innerHTML = `<div class="pgrid">
        <div class="emblem"><div class="hex ${p ? '' : 'zero'}"><b>${p}</b></div>
            <h2>${p >= max ? 'Max prestige' : `Prestige ${p ? roman(p) : '0'} → ${roman(next)}`}</h2>
            <p>You are level <b style="color:#fff">${d.level}</b> · need level ${d.prestigeLevel}</p>
            <div class="lvlbar"><div class="bar"><span style="width:${Math.min(100, d.level / d.prestigeLevel * 100)}%"></span></div>
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-top:6px" class="muted"><span>Level ${d.level}</span><span>${d.prestigeLevel}</span></div></div>
            <span class="btn purple ${can ? '' : 'off'}" id="presBtn" style="margin-top:18px;width:100%;height:44px;font-size:14px"><i class="fas fa-gem"></i>${p >= max ? 'MAX PRESTIGE' : can ? 'PRESTIGE NOW' : `REACH LEVEL ${d.prestigeLevel}`}</span></div>
        <div><div class="sec" style="margin-top:0">Prestige ranks</div>
            <div class="tiers">${Array.from({ length: max }, (_, i) => i + 1).map(n => `<div class="tier ${n <= p ? 'done' : n === p + 1 ? 'next' : 'lock'}"><span class="m">${n}</span>${roman(n)}</div>`).join('')}</div>
            <div class="sec">Every prestige gives</div>
            <div class="rew"><i class="fas fa-gem"></i>Prestige emblem next to your name on the scoreboard</div>
            <div class="rew"><i class="fas fa-angle-double-up"></i>+${Math.round(d.prestigeBonus * 100)}% XP permanently (stacks: +${Math.round(d.prestigeBonus * 100 * max)}% at Prestige ${roman(max)})</div>
            <div class="rew"><i class="fas fa-gift"></i>$${fmt(d.prestigeMoney)} prestige bonus</div>
            ${(d.killstreaks || []).filter(k => k.prestige).map(k => `<div class="rew"><i class="fas ${esc(k.icon)}"></i>Prestige ${roman(k.prestige)} unlocks the ${esc(k.label)} killstreak</div>`).join('')}
            <div class="warn"><i class="fas fa-exclamation-triangle"></i> Your level goes back to 1. You keep your money, purchased weapons, stats and VIP.</div></div></div>`;
    let armed = false;
    $('presBtn').onclick = () => {
        if (!can) return;
        if (!armed) { armed = true; $('presBtn').innerHTML = '<i class="fas fa-exclamation-triangle"></i>CLICK AGAIN TO CONFIRM'; return; }
        post('prestige');
    };
}

/* ================= COSMETICS ================= */
const Cos = { s: null, tab: 'hats', open: false };
// sizes are for 1920x1080; scale to the real screen (a bit bigger, same as the weapon shop)
function cosFit() { $('cosmetics').style.zoom = Math.min(innerWidth / 1920, innerHeight / 1080) * 1.1; }
addEventListener('resize', cosFit);
function cosOpen(s) { Cos.s = s; Cos.open = true; cosFit(); showPanel('cosmetics'); cosRender(); }
function cosRender() {
    const s = Cos.s, root = $('cosmetics');
    const tabs = [['hats', 'Hats'], ['tags', 'Chat Tags']];
    // same layout as the weapon shop: title, coins in the middle, close; tabs below
    root.innerHTML = `<div class="shdr"><h1>MN Network Cosmetic Shop</h1>
        <span class="coinpill" title="+${s.coinsPerKill} per kill, +${s.coinsPerWin} per win"><i class="fas fa-coins"></i> ${fmt(s.coins)}</span>
        <div class="x" data-close><i class="fas fa-times"></i></div></div>
        <div class="stabs">${tabs.map(([id, l]) => `<span data-t="${id}" class="${Cos.tab === id ? 'on' : ''}">${l}</span>`).join('')}</div>
        <div class="cbody"><div class="cosgrid scroll" id="cosGrid"></div></div>`;
    bindClose(root);
    root.querySelectorAll('[data-t]').forEach(t => t.onclick = () => { Cos.tab = t.dataset.t; cosRender(); });

    const isHat = Cos.tab === 'hats';
    const list = isHat ? s.hats : s.tags;
    const kind = isHat ? 'hat' : 'tag';
    const current = isHat ? s.hat : s.tag;
    const none = `<div class="cositem ${current ? '' : 'on'}" data-equip="${kind}:none"><div class="cosico"><i class="fas fa-ban"></i></div>
        <div class="cosname">${isHat ? 'No hat' : 'No tag'}</div><div class="cosact">${current ? '<span class="btn">EQUIP</span>' : '<span class="eq"><i class="fas fa-check"></i> EQUIPPED</span>'}</div></div>`;
    $('cosGrid').innerHTML = none + list.map(it => {
        const key = `${kind}:${it.id}`, owned = s.owned && s.owned[key], on = current === it.id;
        const locked = it.vip && !s.vip;
        const ico = isHat ? `<div class="cosico"><i class="fas ${esc(it.icon || 'fa-hat-cowboy')}"></i></div>`
                          : `<div class="cosico flag"><img src="nui://koth-ui/flags/${esc(it.id)}.png" onerror="this.remove()"></div>`;
        let act;
        if (locked && !owned) act = `<i class="fas fa-lock coslock"></i>`;
        else if (on) act = `<span class="eq"><i class="fas fa-check"></i> EQUIPPED</span>`;
        else if (owned) act = `<span class="btn" data-equip="${key}">EQUIP</span>`;
        else act = `<div class="buy ${s.coins < it.price ? 'poor' : ''}" data-buy="${key}"><span><i class="fas fa-coins"></i> ${fmt(it.price)}</span><small>PURCHASE</small></div>`;
        return `<div class="cositem ${on ? 'on' : ''} ${locked && !owned ? 'lock' : ''}">${ico}<div class="cosname">${esc(it.label)}${locked && !owned ? '<small>You need VIP to unlock this! (F5)</small>' : ''}</div><div class="cosact">${act}</div></div>`;
    }).join('');
    $('cosGrid').querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
        if (b.classList.contains('poor')) return toast('Not enough coins.', 'error');
        if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.querySelector('small').textContent = 'CLICK TO CONFIRM'; return; }
        post('cosBuy', { key: b.dataset.buy });
    });
    $('cosGrid').querySelectorAll('[data-equip]').forEach(b => b.onclick = () => post('cosEquip', { key: b.dataset.equip }));
}

/* ================= KILLSTREAKS ================= */
const KS = { s: null, pick: [] };
function ksOpen(s) { KS.s = s; KS.pick = [...(s.selected || [])]; showPanel('ks'); ksRender(); }
function ksRender() {
    const s = KS.s, root = $('ks'), slots = s.slots || 3;
    root.innerHTML = hdr('fa-fire', 'var(--red)', 'Select killstreaks', `Pick ${slots} · kills without dying unlock them · resets on death · keys <span class="kbd">5</span> <span class="kbd">6</span> <span class="kbd">7</span> · <span class="kbd">4</span> = heal`,
        `<span class="pill" style="margin-left:auto;background:rgba(239,68,68,.15);color:#f87171">${KS.pick.length} / ${slots} SELECTED</span>`) +
        `<div class="kgrid">${(s.killstreaks || []).map(k => {
            const lock = (k.prestige || 0) > (s.prestige || 0), on = KS.pick.includes(k.id);
            return `<div class="kcard ${on ? 'on' : ''} ${lock ? 'lock' : ''}" data-k="${k.id}"><span class="kk">${k.kills} KILLS</span>
                <div class="ki"><i class="fas ${esc(k.icon)}"></i></div><h3>${esc(k.label)}</h3><p>${esc(k.text)}${lock ? ` <b class="gold">Prestige ${roman(k.prestige)}</b>` : ''}</p>
                ${on ? '<span class="sel"><i class="fas fa-check"></i> SELECTED</span>' : ''}</div>`;
        }).join('')}</div>
        <div class="kfoot"><span>Your streak now: <b style="color:#fff">${s.streak || 0}</b></span><span class="btn red" id="ksSave"><i class="fas fa-save"></i>Save</span></div>`;
    bindClose(root);
    root.querySelectorAll('[data-k]').forEach(c => c.onclick = () => {
        if (c.classList.contains('lock')) return;
        const id = c.dataset.k;
        if (KS.pick.includes(id)) KS.pick = KS.pick.filter(x => x !== id);
        else if (KS.pick.length < slots) KS.pick.push(id);
        ksRender();
    });
    $('ksSave').onclick = () => { post('ksSelect', { list: KS.pick }); showPanel(null); };
}
function ksHud(s) {
    KS.s = s;
    const map = {}; (s.killstreaks || []).forEach(k => map[k.id] = k);
    const streak = s.streak || 0, used = s.used || {}, test = !!s.hotbarTest;
    // slots 5, 6, 7 = the three picked killstreaks (drawn bottom to top: 7 on top)
    const sel = (s.selected || []).slice(0, 3).map(id => map[id]);
    $('ksHud').innerHTML = sel.map((k, i) => {
        if (!k) return '';
        const done = !test && used[k.id], ready = test || (!done && streak >= k.kills);
        if (!ready) return '';   // only show a killstreak once it is earned and can be used
        const pct = ready ? 100 : Math.min(100, streak / k.kills * 100);
        return `<div class="kh ${ready ? 'ready' : ''} ${done ? 'used' : ''}" title="${esc(k.label)}">
            <span class="key">${i + 5}</span>
            <div class="fill" style="height:${done ? 0 : pct}%"></div>
            <img src="img/ks/${esc(k.id)}.svg" onerror="this.outerHTML='<i class=&quot;fas ${esc(k.icon)}&quot;></i>'">
            <small>${done ? 'USED' : ready ? '' : `${Math.min(streak, k.kills)}/${k.kills}`}</small></div>`;
    }).join('');
    $('ksTip').classList.remove('on');   // the red slot is the only sign that a killstreak is ready
}

/* ================= BOUNTY ================= */
let bbTimer, bcTimer;
function bountyBoard(list) {
    const el = $('bountyBoard');
    if (!list || !list.length) { el.classList.remove('on'); return; }
    el.innerHTML = `<div class="h"><i class="fas fa-skull-crossbones" style="color:var(--orange)"></i> ACTIVE BOUNTIES</div>` +
        list.slice(0, 5).map(b => `<div class="r"><span class="${TEAM[b.team] ? TEAM[b.team][1] : ''}">${esc(b.name)}</span><span class="str">${b.streak} <i class="fas fa-fire"></i></span><span class="cash">$${fmt(b.amount)}</span></div>`).join('');
    el.classList.add('on');
}
function bountyPlaced(b) {
    const el = $('bountyBanner');
    el.innerHTML = `<div class="skull"><i class="fas fa-skull-crossbones"></i></div><div>
        <b>${b.me ? 'YOU have a bounty' : `BOUNTY on <span class="t-r">${esc(b.name)}</span>`} — <span class="t-g">$${fmt(b.amount)}</span></b>
        <p>${b.streak} kills without dying · ${b.me ? 'stay alive!' : 'kill them to claim the reward'}</p></div>`;
    el.classList.add('on');
    clearTimeout(bbTimer); bbTimer = setTimeout(() => el.classList.remove('on'), 7000);
}
function bountyClaimed(c) {
    if (!c.me) { toast(`${c.killer} claimed the $${fmt(c.amount)} bounty on ${c.victim}`, 'success'); return; }
    const el = $('bountyClaim');
    el.innerHTML = `<h2>BOUNTY CLAIMED!</h2><p>You killed <span class="t-r">${esc(c.victim)}</span> · <b>+$${fmt(c.amount)}</b> · +${c.xp} XP</p>`;
    el.classList.add('on');
    clearTimeout(bcTimer); bcTimer = setTimeout(() => el.classList.remove('on'), 5000);
}

/* ================= END OF MATCH ================= */
let endTimer;
const mapSlug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function endShow(d) {
    const el = $('endScreen');
    const map = d.nextMap || 'Random';
    const initials = String(map).split(/\s+/).map(w => w[0]).join('').slice(0, 3).toUpperCase();
    el.className = `endscreen on ${d.victory ? 'win' : 'lose'}`;
    el.innerHTML = `
        <h1>${d.victory ? 'VICTORY!' : 'DEFEAT'}</h1>
        <div class="restart">Game restarting in <span id="endSec">${d.seconds}</span> seconds.</div>
        <div class="winner">${esc(d.winner)} WON THE MATCH</div>
        <div class="nm">NEXT MAP:</div>
        <div class="card" id="endCard"><div class="ph">${esc(initials)}</div><div class="top"><b>${esc(map)}</b><span>KOTH</span></div></div>
        <div class="bonus">Personal bonus: <span class="b-money">$${fmt(d.money)}</span> and <span class="b-xp">${fmt(d.xp)}xp!</span></div>`;
    // map picture from koth-mapvote/ui/img/<slug>.jpg or .png (optional)
    if (d.nextMap) {
        const img = new Image();
        const exts = ['jpg', 'png'];
        let i = 0;
        img.onload = () => { const c = $('endCard'); if (c) c.insertBefore(img, c.querySelector('.top')); };
        img.onerror = () => { i++; if (i < exts.length) img.src = `nui://koth-mapvote/ui/img/${mapSlug(map)}.${exts[i]}`; };
        img.src = `nui://koth-mapvote/ui/img/${mapSlug(map)}.${exts[0]}`;
    }
    let left = Number(d.seconds) || 30;
    clearInterval(endTimer);
    endTimer = setInterval(() => {
        left = Math.max(0, left - 1);
        const s = $('endSec'); if (s) s.textContent = left;
        if (left <= 0) clearInterval(endTimer);
    }, 1000);
}

/* ================= messages ================= */
window.addEventListener('message', (e) => {
    const m = e.data || {};
    const d = m.data;
    switch (m.app) {
        case 'admin': adminMessage(m.action, d); break;
        case 'report': if (m.action === 'open') reportOpen(d); break;
        case 'reportToast': reportToast(d); break;
        case 'career': if (m.action === 'open') careerOpen(d); else if (m.action === 'close') showPanel(null); break;
        case 'ks': if (m.action === 'open') ksOpen(d); else if (m.action === 'hud') ksHud(d); break;
        case 'bounty':
            if (m.action === 'board') bountyBoard(d);
            else if (m.action === 'placed') bountyPlaced(d);
            else if (m.action === 'claimed') bountyClaimed(d);
            break;
        case 'toast': toast(d.text, d.kind); break;
        case 'announce': announce(d); break;
        case 'bigmsg': bigmsg(d); break;
        case 'end': endShow(d); break;
        case 'cosmetics': if (m.action === 'open') cosOpen(d); else if (m.action === 'state') { Cos.s = d; if (!$('cosmetics').classList.contains('hidden')) cosRender(); } break;
    }
});
