fx_version 'cerulean'
game 'gta5'

description 'KOTH admin panel, reports, career stats, bounty, prestige and killstreaks (server: koth-main/server/admin.lua + stats.lua)'

dependency 'koth-main'

ui_page 'ui/index.html'

client_scripts {
    'client/main.lua',
    'client/admin.lua',
    'client/report.lua',
    'client/cosmetics.lua',
    'client/career.lua',
    'client/bounty.lua',
    'client/killstreak.lua',
    'client/extras.lua',
}

files {
    'ui/index.html',
    'ui/style.css',
    'ui/app.js',
    'ui/admin.js',
    'ui/extras.js',
    'ui/server-banner.js',
    'ui/img/*.png',
    'ui/img/logo/*.png',
    'ui/img/ks/*.svg',
    'ui/img/*.jpg',
    'ui/img/*.gif',
}
