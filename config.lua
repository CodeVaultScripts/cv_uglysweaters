Config = {}

Config.Locale = 'en'

-- 'auto' detects what you run
Config.Bridge = {
    Framework = 'auto', -- 'qbx', 'qb', 'esx' or 'custom'
    Inventory = 'auto', -- 'ox', 'qs', 'codem', 'tgiann', 'qb' or 'custom'
    Target = 'auto',    -- 'ox', 'qb' or 'none' (press E)
    Appearance = 'auto', -- 'illenium', 'qs', 'crm', 'qb', 'esx', 'fivem', 'custom' or 'none'
}

Config.Items = {
    blank = 'cv_blank_sweater',
    sweater = 'cv_uglysweater',
}

---------------------------------------------------------------------
-- The stand
---------------------------------------------------------------------
Config.Shop = {
    -- open between these dates (server time), wraps over new year
    from = { month = 12, day = 1 },
    to = { month = 1, day = 6 },
    alwaysOpen = false,

    ped = 'a_f_y_hipster_02',
    coords = vec4(184.95, -942.72, 30.09, 323.0), -- Legion Square
    scenario = 'WORLD_HUMAN_STAND_IMPATIENT',

    -- props around the stand
    props = {
        { model = 'prop_table_03', offset = vec3(0.0, 0.9, -1.0), heading = 0.0 },
        { model = 'prop_xmas_tree_int', offset = vec3(1.4, 0.4, -1.0), heading = 0.0 },
    },

    blip = { enabled = true, sprite = 73, color = 1, scale = 0.8 },

    price = 150,
    account = 'cash', -- 'cash' or 'bank'
    maxPerPurchase = 10,
}

---------------------------------------------------------------------
-- Knitting
---------------------------------------------------------------------
Config.Knit = {
    maxDesigns = 15,     -- saved designs per character
    maxCopies = 10,      -- copies per knit from My Designs
    cooldown = 8,        -- seconds between knits
    nameMin = 3,
    nameMax = 28,
}

-- texture size the editor paints at
Config.TextureSize = 512

-- max designs loaded per client, and how far away they load
Config.MaxLoaded = 20
Config.LoadDistance = 60.0

---------------------------------------------------------------------
-- The sweater
---------------------------------------------------------------------
Config.Sweater = {
    -- Default is the vanilla Green Ugly Sweater, no streaming needed.
    -- Each texture variation is a slot for one design being worn (a = plain, b = editor preview).
    -- Stream your own copies for more slots, see install/STREAMING.md
    male = {
        model = 'mp_m_freemode_01',
        collection = 'mp_m_christmas2017',
        drawables = { 4 },                 -- local ids in the collection
        textures = 10,                     -- texture variations per drawable
        drawableBase = nil,                -- global id, only if collection = ''

        -- %03d = drawable, %s = texture letter
        txd = 'mp_m_freemode_01_mp_m_christmas2017^jbib_diff_%03d_%s_uni',
        txn = 'jbib_diff_%03d_%s_uni',

        arms = { drawable = 4, texture = 0 },
        undershirt = { drawable = 15, texture = 0 },
        guide = 'assets/guide_m.png',
        shade = 'assets/shade_m.png',
        -- editor tabs: { x, y, w, h }
        parts = {
            front = { 0.5, 0.29, 0.5, 0.71 },
            back = { 0.0, 0.29, 0.5, 0.71 },
            lsleeve = { 0.0, 0.0, 0.5, 0.31 },
            rsleeve = { 0.5, 0.0, 0.5, 0.31 },
        },

        -- used if the collection isn't found
        fallback = { drawable = 245, texture = 0 },
    },
    female = {
        model = 'mp_f_freemode_01',
        collection = 'mp_f_christmas2017',
        drawables = { 4 },
        textures = 10,
        drawableBase = nil,
        txd = 'mp_f_freemode_01_mp_f_christmas2017^jbib_diff_%03d_%s_uni',
        txn = 'jbib_diff_%03d_%s_uni',
        arms = { drawable = 3, texture = 0 },
        undershirt = { drawable = 14, texture = 0 },
        guide = 'assets/guide_f.png',
        shade = 'assets/shade_f.png',
        -- editor tabs: { x, y, w, h }
        parts = {
            front = { 0.5, 0.29, 0.5, 0.71 },
            back = { 0.0, 0.29, 0.5, 0.71 },
            lsleeve = { 0.0, 0.0, 0.5, 0.31 },
            rsleeve = { 0.5, 0.0, 0.5, 0.31 },
        },
        fallback = { drawable = 253, texture = 0 },
    },
}

-- part of the texture used for the inventory icon (0-1)
Config.IconCrop = { x = 0.52, y = 0.33, w = 0.46, h = 0.46 }

-- true = preview on your ped, false = floating 3D sweater
Config.PedPreview = true

---------------------------------------------------------------------
-- Admin
---------------------------------------------------------------------
-- /sweaterinfo, /sweaterban <id>, /sweaterunban <id>
Config.AdminGroup = 'group.admin'

-- logs new designs, '' = off
Config.Webhook = ''

Config.Debug = false -- /sweatertest and /sweaterfind
