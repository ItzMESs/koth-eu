// KOTH map vote UI
// Messages from client.lua:
//   open   { data }  - show the vote (data = server payload)
//   update { data }  - live counts
//   voted  { id }    - server confirmed this player's vote
//   banner { kind }  - "vote started" banner (no focus)
//   result { map }   - vote closed, next map decided

const RESOURCE = 'koth-mapvote';
const vote   = document.getElementById('vote');
const cards  = document.getElementById('cards');
const banner = document.getElementById('banner');

let state = { maps: [], total: 0, players: 0, myVote: null, active: false, closed: false, winner: null };
let bannerTimer = null;

const post = (name, body) =>
    fetch(`https://${RESOURCE}/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }).catch(() => {});

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const initials = (s) => String(s).split(/\s+/).map(w => w[0]).join('').slice(0, 3).toUpperCase();

/* ---------------- render ---------------- */

function apply(data) {
    if (!data) return;
    state.maps = data.maps || state.maps;
    state.total = data.total ?? state.total;
    state.players = data.players ?? state.players;
    state.active = data.active ?? state.active;
    state.closed = data.closed ?? state.closed;
    state.winner = data.winner ?? state.winner;
    state.current = data.current ?? state.current;
    if (data.myVote !== undefined && data.myVote !== null) state.myVote = data.myVote;
    state.leadTeam = data.leadTeam ?? state.leadTeam;
    state.leadPoints = data.leadPoints ?? state.leadPoints;
    state.teams = data.teams ?? state.teams;
    state.goal = data.goal ?? state.goal;
    render();
}

const TEAM_BOX = { 1: '#e6212b', 2: '#1a5fe6', 3: '#10991d' };

function renderScores() {
    const t = state.teams || [];
    // blue, red, green like the HUD and the admin panel
    document.getElementById('scores').innerHTML = [2, 1, 3].map(i => {
        const x = t[i - 1] || {};
        return `<span class="sc"><span class="z">${x.zone ?? 0} <i class="fas fa-flag"></i></span>
            <b style="background:${TEAM_BOX[i]}">${x.points ?? 0}</b><span class="z">${x.count ?? 0} <i class="fas fa-user"></i></span></span>`;
    }).join('');
}

// optional picture: ui/img/<slug>.jpg or .png
const picCache = {};
function loadPic(name, el) {
    const key = slug(name);
    if (picCache[key] === false) return;
    if (picCache[key]) { el.style.backgroundImage = `url('${picCache[key]}')`; el.classList.add('has'); return; }
    const exts = ['jpg', 'png'];
    let n = 0;
    const img = new Image();
    img.onload = () => { picCache[key] = img.src; el.style.backgroundImage = `url('${img.src}')`; el.classList.add('has'); };
    img.onerror = () => { n++; if (n < exts.length) img.src = `img/${key}.${exts[n]}`; else picCache[key] = false; };
    img.src = `img/${key}.${exts[0]}`;
}

function render() {
    const maxVotes = Math.max(0, ...state.maps.map(m => m.votes));
    const total = state.maps.reduce((a, m) => a + m.votes, 0);

    cards.innerHTML = '';
    state.maps.forEach((m, i) => {
        const pct = total ? Math.round(m.votes / total * 100) : 0;
        const isLead = maxVotes > 0 && m.votes === maxVotes;
        const isMine = state.myVote === m.id;
        const isWinner = state.closed && state.winner === m.name;

        let tag = '';
        if (isWinner) tag = 'NEXT MAP';
        else if (isMine) tag = 'YOUR VOTE';
        else if (state.current === m.name) tag = 'CURRENT';

        const el = document.createElement('div');
        el.className = 'card' + (isLead ? ' lead' : '') + (isMine ? ' mine' : '') + (isWinner ? ' winner' : '');
        el.innerHTML = `
            <div class="pic"><div class="ph">${esc(initials(m.name))}</div>
                ${i < 10 ? `<div class="key">${(i + 1) % 10}</div>` : ''}
                ${tag ? `<div class="tag">${tag}</div>` : ''}</div>
            <div class="info">
                <div class="name">${isLead ? '<i class="fas fa-crown"></i>' : ''}${esc(m.name)}</div>
                <div class="bar"><span style="width:${pct}%"></span></div>
                <div class="votes"><span><b>${m.votes}</b> vote${m.votes === 1 ? '' : 's'}</span><span>${pct}%</span></div>
            </div>`;
        loadPic(m.name, el.querySelector('.pic'));
        el.addEventListener('click', () => castVote(m.id));
        cards.appendChild(el);
    });

    document.getElementById('total').textContent = state.total;
    document.getElementById('players').textContent = state.players;

    const mine = state.maps.find(m => m.id === state.myVote);
    const mineEl = document.getElementById('mine');
    mineEl.textContent = state.closed ? `Next map: ${state.winner || 'Random'}` : (mine ? `Your vote: ${mine.name}` : 'You have not voted yet');
    mineEl.classList.toggle('voted', !!mine && !state.closed);

    renderScores();

    vote.classList.toggle('closed', !!state.closed);
    document.getElementById('title').textContent = state.closed ? 'Voting is closed' : 'Vote for the next map';
    document.getElementById('subtitle').textContent = state.closed
        ? 'The next map starts after this match'
        : `Voting closes when a team reaches ${state.goal || 100} points`;
}

/* ---------------- actions ---------------- */

function castVote(id) {
    if (!state.active || state.closed) return;
    state.myVote = id;          // optimistic, server confirms with "voted"
    render();
    post('vote', { id });
}

function close() {
    vote.classList.remove('open');
    post('close');
}

function showBanner(html, ms) {
    banner.innerHTML = html;
    banner.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => banner.classList.remove('show'), ms);
}

document.getElementById('closebtn').addEventListener('click', close);

document.addEventListener('keydown', (e) => {
    if (!vote.classList.contains('open')) return;
    if (e.key === 'Escape') return close();
    if (/^[0-9]$/.test(e.key)) {
        const idx = e.key === '0' ? 9 : Number(e.key) - 1;
        if (state.maps[idx]) castVote(state.maps[idx].id);
    }
});

window.addEventListener('message', (e) => {
    const d = e.data || {};
    switch (d.action) {
        case 'open':
            apply(d.data);
            vote.classList.add('open');
            break;
        case 'update':
            apply(d.data);
            break;
        case 'voted':
            state.myVote = d.id;
            render();
            break;
        case 'banner':
            showBanner('<i class="fas fa-map-marked-alt"></i> Map vote started — type <span class="kbd">/mapvote</span> to vote', 12000);
            break;
        case 'result':
            state.closed = true;
            state.active = false;
            state.winner = d.map || null;
            render();
            showBanner(`<i class="fas fa-flag-checkered"></i> Next map: <b>${esc(d.map || 'Random')}</b>`, 15000);
            break;
    }
});
