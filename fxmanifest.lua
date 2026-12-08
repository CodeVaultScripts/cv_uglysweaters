fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'cv_uglysweaters'
author 'CodeVault'
description 'Ugly Sweaters - design your own, knit copies, hand them out'
version '1.0.0'

shared_scripts {
    '@ox_lib/init.lua',
    'config.lua',
    'shared/locale.lua',
    'shared/en.lua',
    'bridge/init.lua',
    'bridge/qbx.lua',
    'bridge/qb.lua',
    'bridge/esx.lua',
    'bridge/ox.lua',
    'bridge/qs.lua',
    'bridge/codem.lua',
    'bridge/tgiann.lua',
    'bridge/appearance.lua',
    'bridge/custom.lua',
    'bridge/common.lua',
    'shared/slots.lua',
}

client_scripts {
    'client/textures.lua',
    'client/wear.lua',
    'client/editor.lua',
    'client/shop.lua',
}

server_scripts {
    '@oxmysql/lib/MySQL.lua',
    'server/db.lua',
    'server/slots.lua',
    'server/main.lua',
    'server/admin.lua',
}

ui_page 'html/index.html'

files {
    'html/index.html',
    'html/style.css',
    'html/app.js',
    'html/stamps.js',
    'html/dui.html',
    'html/preview.js',
    'html/assets/*',
}

dependencies {
    'ox_lib',
    'oxmysql',
}

escrow_ignore {
    'config.lua',
    'shared/en.lua',
    'bridge/*.lua',
    'install/*',
}
