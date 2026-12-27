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

// live server status (FiveM server list API)
function setState(cls, text) { $('stState').innerHTML = `<span class="live ${cls}"></span> ${text}`; }
async function status() {
    if (!CONFIG.cfxCode) { setState('off', 'Тун удахгүй'); return; }
    try {
        const r = await fetch(`https://servers-frontend.fivem.net/api/servers/single/${CONFIG.cfxCode}`);
        if (!r.ok) throw 0;
        const d = (await r.json()).Data;
        $('stPlayers').textContent = d.clients ?? d.players?.length ?? 0;
        $('stMax').textContent = d.sv_maxclients ?? d.vars?.sv_maxClients ?? '–';
        setState('', 'Онлайн');
    } catch (e) {
        setState('down', 'Офлайн');
    }
}
status(); setInterval(status, 60000);

// nav background + mobile menu
const nav = $('nav');
addEventListener('scroll', () => nav.classList.toggle('solid', scrollY > 40), { passive: true });
$('burger').onclick = () => $('links').classList.toggle('open');
document.querySelectorAll('#links a').forEach((a) => a.addEventListener('click', () => $('links').classList.remove('open')));

// reveal on scroll
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
document.querySelectorAll('.card, .cls, .ksi, .step, .rules li, .head, .vip > *, .keys').forEach((el) => { el.classList.add('rv'); io.observe(el); });
