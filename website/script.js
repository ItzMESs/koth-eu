// ===================== ТОХИРГОО =====================
// Сервер асаасны дараа эдгээрийг өөрийнхөөрөө солино.
const CONFIG = {
    // Discord урилгын линк
    discord: 'https://discord.gg/mnnetwork',
    // FiveM дээр сервер listed болсны дараа cfx.re join код (жишээ: 'abc123').
    // Сервер асаахад консолд "cfx.re/join/xxxxxx" гэж гарна.
    cfxCode: '',
    // cfxCode байхгүй үед харуулах IP (жишээ: '123.45.67.89:30120')
    ip: '',
    // Шууд оноо: cfxCode байвал FiveM жагсаалтаас автоматаар уншина.
    // Website http:// дээр байрлавал серверээс шууд уншиж болно:
    // statusUrl: 'http://123.45.67.89:30120/koth-main/status'
    statusUrl: '',

    // ---------- Дэлгүүр ----------
    // Төлбөр хүлээн авах мэдээлэл (өөрийнхөөрөө солино)
    payment: {
        bank: 'Хаан банк',
        account: '0000000000',
        name: 'Нэр Овог',
        qpay: '',            // QPay QR зураг (жишээ: 'img/qpay.png'), хоосон бол харуулахгүй
    },
    // Бүтээгдэхүүн: cat = ангилал, price = төгрөг
    store: [
        { id: 'VIP',    cat: 'VIP',   name: 'VIP',               price: 15000, icon: 'fa-crown', gold: true,
          desc: 'Мөнгө, XP x1.5 · дүүрсэн баг руу орох · бууны skin (tint), attachment · машины өнгө · алтан VIP тэмдэг', note: 'Насан туршид' },
        { id: 'C600',   cat: 'Coin',  name: '600 coin',          price: 5000,  icon: 'fa-coins',
          desc: '1 туг эсвэл малгай авахад хангалттай (F6 cosmetics shop)' },
        { id: 'C1500',  cat: 'Coin',  name: '1,500 coin',        price: 10000, icon: 'fa-coins',
          desc: '2-3 туг эсвэл малгай · 25% илүү' },
        { id: 'C4000',  cat: 'Coin',  name: '4,000 coin',        price: 25000, icon: 'fa-coins',
          desc: 'Бүх туг, ихэнх малгай · 33% илүү' },
        { id: 'FLAG',   cat: 'Туг',   name: 'Дурын улсын туг',   price: 5000,  icon: 'fa-flag', flags: ['mn', 'kz', 'jp', 'kr', 'us', 'gb', 'de', 'tr'],
          desc: 'Чатад нэрийн өмнө гарах туг. Ticket дээр аль улсынхыг бичнэ.' },
        { id: 'UN',     cat: 'Туг',   name: 'United Nations туг', price: 12000, icon: 'fa-globe', flags: ['un'],
          desc: 'Ховор туг, VIP-тэй хамт л авах боломжтой' },
        { id: 'SKIN',   cat: 'Skin',  name: 'Бууны skin (tint)', price: 15000, icon: 'fa-palette', link: 'VIP',
          desc: 'Бүх бууны өнгө, attachment VIP-д багтсан. VIP авбал skin бүгд нээгдэнэ.' },
        { id: 'MONEY',  cat: 'Тоглоомын мөнгө', name: '$250,000',  price: 5000,  icon: 'fa-money-bill-wave',
          desc: 'Тоглоомын мөнгө, буу машин худалдаж авахад' },
    ],
};
// ====================================================

const $ = (id) => document.getElementById(id);
const connectStr = CONFIG.cfxCode ? `cfx.re/join/${CONFIG.cfxCode}` : (CONFIG.ip || 'Тун удахгүй');

// Discord links
document.querySelectorAll('[data-discord]').forEach((a) => {
    a.href = CONFIG.discord; a.target = '_blank'; a.rel = 'noopener';
});

// connect info
$('stConnect').textContent = connectStr;
$('connectCmd').textContent = CONFIG.cfxCode || CONFIG.ip ? `connect ${connectStr}` : 'connect … (тун удахгүй)';
if (CONFIG.cfxCode) {
    $('playBtn').href = `fivem://connect/cfx.re/join/${CONFIG.cfxCode}`;
} else if (CONFIG.ip) {
    $('playBtn').href = `fivem://connect/${CONFIG.ip}`;
}

function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2200);
}
function copy() {
    if (!CONFIG.cfxCode && !CONFIG.ip) return toast('Сервер тун удахгүй нээгдэнэ');
    navigator.clipboard.writeText(`connect ${connectStr}`).then(() => toast('Хуулагдлаа! F8 дараад paste хий'));
}
$('copyBtn').onclick = copy;
$('connectCmd').onclick = copy;

// live server status (FiveM server list API) + match scores
function setState(cls, text) { $('stState').innerHTML = `<span class="live ${cls}"></span> ${text}`; }
function showTeams(t, map) {
    if (!t) return;
    document.querySelectorAll('#teams .team').forEach((el, i) => {
        const x = [t.blue, t.red, t.green][i] || { points: 0, players: 0 };
        el.querySelector('[data-pts]').textContent = x.points;
        el.querySelector('[data-ply]').textContent = x.players;
        el.querySelector('[data-bar]').style.width = Math.min(100, x.points) + '%';
    });
    const best = Math.max(t.red.points, t.blue.points, t.green.points);
    document.querySelectorAll('#teams .team').forEach((el, i) => el.classList.toggle('lead', best > 0 && [t.blue, t.red, t.green][i].points === best));
    if (map) $('liveMap').textContent = 'Газрын зураг: ' + map;
    $('liveNote').textContent = 'Хагас минут тутам шинэчлэгдэнэ.';
}
// "63/20,87/19,71/20" = red, blue, green "points/players"
function parseTeams(v) {
    const p = String(v || '').split(',').map((x) => x.split('/').map(Number));
    if (p.length !== 3) return null;
    const o = (a) => ({ points: a[0] || 0, players: a[1] || 0 });
    return { red: o(p[0]), blue: o(p[1]), green: o(p[2]) };
}
async function status() {
    if (CONFIG.statusUrl) {
        try {
            const d = await (await fetch(CONFIG.statusUrl, { cache: 'no-store' })).json();
            $('stPlayers').textContent = d.players; $('stMax').textContent = d.max;
            setState('', 'Онлайн'); showTeams(d, d.map);
            return;
        } catch (e) { /* fall back to the server list */ }
    }
    if (!CONFIG.cfxCode) { setState('off', 'Тун удахгүй'); return; }
    try {
        const r = await fetch(`https://servers-frontend.fivem.net/api/servers/single/${CONFIG.cfxCode}`);
        if (!r.ok) throw 0;
        const d = (await r.json()).Data;
        $('stPlayers').textContent = d.clients ?? d.players?.length ?? 0;
        $('stMax').textContent = d.sv_maxclients ?? d.vars?.sv_maxClients ?? '–';
        setState('', 'Онлайн');
        showTeams(parseTeams(d.vars?.koth_teams), d.vars?.koth_map);
    } catch (e) {
        setState('down', 'Офлайн');
    }
}
status(); setInterval(status, 30000);

// ---------- store ----------
const fmtMnt = (n) => n.toLocaleString('en-US') + '₮';
const cats = [...new Set(CONFIG.store.map((p) => p.cat))];
let curCat = 'Бүгд';
function drawStore() {
    $('storeTabs').innerHTML = ['Бүгд', ...cats].map((c) => `<button class="${c === curCat ? 'on' : ''}" data-c="${c}">${c}</button>`).join('');
    $('storeTabs').querySelectorAll('button').forEach((b) => b.onclick = () => { curCat = b.dataset.c; drawStore(); });
    $('storeGrid').innerHTML = CONFIG.store.filter((p) => curCat === 'Бүгд' || p.cat === curCat).map((p) => `
        <div class="item ${p.gold ? 'gold' : ''}">
            <div class="item-top">
                ${p.flags ? `<div class="flags">${p.flags.slice(0, 4).map((f) => `<img src="img/flags/${f}.png" alt="">`).join('')}</div>` : `<i class="fas ${p.icon}"></i>`}
                <span class="cat">${p.cat}</span>
            </div>
            <h3>${p.name}</h3>
            <p>${p.desc}</p>
            ${p.note ? `<small class="note">${p.note}</small>` : ''}
            <div class="item-foot"><b>${fmtMnt(p.price)}</b>
                <button class="btn ${p.gold ? 'gold' : 'red'}" data-buy="${p.link || p.id}"><i class="fas fa-shopping-cart"></i> Авах</button></div>
        </div>`).join('');
    $('storeGrid').querySelectorAll('[data-buy]').forEach((b) => b.onclick = () => openBuy(b.dataset.buy));
}
let buying = null;
function refText() { const uid = $('buyUid').value.replace(/\D/g, ''); return `${uid || 'UID'} ${buying.id}`; }
function openBuy(id) {
    buying = CONFIG.store.find((p) => p.id === id); if (!buying) return;
    $('buyName').textContent = buying.name;
    $('buyPrice').textContent = fmtMnt(buying.price);
    const pay = CONFIG.payment;
    $('payInfo').innerHTML = `
        <div><small>Банк</small><b>${pay.bank}</b></div>
        <div><small>Данс</small><b class="mono">${pay.account}</b> <button class="btn dark sm" data-copy="${pay.account}"><i class="far fa-copy"></i></button></div>
        <div><small>Хүлээн авагч</small><b>${pay.name}</b></div>
        ${pay.qpay ? `<img class="qr" src="${pay.qpay}" alt="QPay">` : ''}`;
    $('payInfo').querySelectorAll('[data-copy]').forEach((b) => b.onclick = () => navigator.clipboard.writeText(b.dataset.copy).then(() => toast('Данс хуулагдлаа')));
    $('buyRef').textContent = refText();
    $('buyModal').classList.add('on'); $('buyModal').setAttribute('aria-hidden', 'false');
}
function closeBuy() { $('buyModal').classList.remove('on'); $('buyModal').setAttribute('aria-hidden', 'true'); }
$('buyUid').oninput = () => { $('buyRef').textContent = refText(); };
$('refCopy').onclick = () => navigator.clipboard.writeText(refText()).then(() => toast('Гүйлгээний утга хуулагдлаа'));
$('buyClose').onclick = closeBuy;
$('buyModal').onclick = (e) => { if (e.target.id === 'buyModal') closeBuy(); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeBuy(); });
drawStore();

// nav background + mobile menu
const nav = $('nav');
addEventListener('scroll', () => nav.classList.toggle('solid', scrollY > 40), { passive: true });
$('burger').onclick = () => $('links').classList.toggle('open');
document.querySelectorAll('#links a').forEach((a) => a.addEventListener('click', () => $('links').classList.remove('open')));

// reveal on scroll
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
document.querySelectorAll('.card, .cls, .ksi, .step, .rules li, .head, .keys, .team').forEach((el) => { el.classList.add('rv'); io.observe(el); });
