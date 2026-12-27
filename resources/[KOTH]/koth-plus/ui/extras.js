// Hitmarker, level up screen, daily challenges (loaded after app.js)

/* ================= HITMARKER ================= */
let hitTimer;
function hitShow(d) {
    const el = $('hitmarker');
    el.className = 'hitmarker';
    void el.offsetWidth;                       // restart the animation
    el.className = `hitmarker on${d.head ? ' head' : ''}${d.kill ? ' kill' : ''}`;
    clearTimeout(hitTimer);
    hitTimer = setTimeout(() => { el.className = 'hitmarker'; }, d.kill ? 450 : 260);
}

/* ================= LEVEL UP ================= */
let lvlTimer;
function levelShow(d) {
    const el = $('levelup');
    const items = (d.unlocks || []).slice(0, 6);
    const more = (d.unlocks || []).length - items.length;
    el.innerHTML = `
        <div class="lu-box">
            <div class="lu-top">LEVEL UP</div>
            <div class="lu-lvl">${esc(d.level)}</div>
            ${items.length ? `<div class="lu-sub">Unlocked</div>
            <div class="lu-list">${items.map(u => `
                <div class="lu-item">
                    ${u.thumb ? `<img src="nui://koth-weaponshop/content/item_images/${esc(String(u.thumb).toLowerCase())}" onerror="this.style.visibility='hidden'">`
                              : `<i class="fas ${esc(u.icon || 'fa-unlock')}"></i>`}
                    <span>${esc(u.name)}</span>
                </div>`).join('')}</div>${more > 0 ? `<div class="lu-more">+${more} more in the shop</div>` : ''}`
            : `<div class="lu-sub">Keep going!</div>`}
        </div>`;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(lvlTimer); lvlTimer = setTimeout(() => el.classList.remove('on'), items.length ? 6000 : 3500);
}

/* ================= DAILY CHALLENGES ================= */
const Daily = { s: null, tick: null };
const hms = (sec) => {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
};

function dailyState(d) {
    Daily.s = d;
    Daily.s.until = Date.now() + (Number(d.reset) || 0) * 1000;
    const body = $('cbody');
    if (body && typeof Car !== 'undefined' && Car.tab === 'daily' && !$('career').classList.contains('hidden')) dailyRender(body);
}

function dailyRender(body) {
    clearInterval(Daily.tick);
    const s = Daily.s;
    if (!s || !s.list) { body.innerHTML = '<div class="empty">Loading challenges…</div>'; return; }
    const done = s.list.filter(c => c.done).length;
    body.innerHTML = `
        <div class="dly">
            <div class="dly-head">
                <div><h2>Daily challenges</h2><p>Finish them for coins and XP. Rewards are given automatically.</p></div>
                <div class="dly-reset"><small>NEW CHALLENGES IN</small><b id="dlyReset">${hms((s.until - Date.now()) / 1000)}</b></div>
            </div>
            <div class="dly-list">${s.list.map(c => {
                const pct = Math.round(Math.min(1, c.progress / c.goal) * 100);
                return `<div class="dly-card ${c.done ? 'done' : ''}">
                    <div class="dly-ico"><i class="fas ${c.done ? 'fa-check' : esc(c.icon)}"></i></div>
                    <div class="dly-info">
                        <div class="dly-name">${esc(c.label)}</div>
                        <div class="dly-bar"><span style="width:${pct}%"></span></div>
                        <div class="dly-prog"><span>${fmt(c.progress)} / ${fmt(c.goal)}</span><span>${c.done ? 'COMPLETED' : pct + '%'}</span></div>
                    </div>
                    <div class="dly-rew"><span><i class="fas fa-coins"></i>${fmt(c.coins)}</span><span><i class="fas fa-star"></i>${fmt(c.xp)} XP</span></div>
                </div>`;
            }).join('')}</div>
            <div class="dly-foot">${done} / ${s.list.length} completed today · type <span class="kbd">/daily</span> to open this page</div>
        </div>`;
    Daily.tick = setInterval(() => {
        const el = $('dlyReset');
        if (!el) return clearInterval(Daily.tick);
        el.textContent = hms((Daily.s.until - Date.now()) / 1000);
    }, 1000);
}

let dtTimer;
function dailyDone(c) {
    const el = $('dailyToast');
    el.innerHTML = `<div class="dt-ico"><i class="fas ${esc(c.icon || 'fa-check')}"></i></div>
        <div><small>DAILY CHALLENGE COMPLETE</small><b>${esc(c.label)}</b>
        <p><span><i class="fas fa-coins"></i> +${fmt(c.coins)}</span><span><i class="fas fa-star"></i> +${fmt(c.xp)} XP</span></p></div>`;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(dtTimer); dtTimer = setTimeout(() => el.classList.remove('on'), 6000);
}

window.addEventListener('message', (e) => {
    const m = e.data || {}, d = m.data || {};
    switch (m.app) {
        case 'hit': hitShow(d); break;
        case 'levelup': levelShow(d); break;
        case 'daily': if (m.action === 'state') dailyState(d); else if (m.action === 'done') dailyDone(d); break;
    }
});
