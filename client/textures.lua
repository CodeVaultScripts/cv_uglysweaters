
Textures = {}

local RES = GetCurrentResourceName()
local DUI_URL = ('nui://%s/html/dui.html'):format(RES)

local loaded = {}
local images = {}
local waiting = {}
local applied = {}
local dead = {}
local made = 0
local alive = {}

local function count(t) local n = 0 for _ in pairs(t) do n = n + 1 end return n end

function Textures.Destroy(dui)
    if dui and alive[dui] then
        alive[dui] = nil
        DestroyDui(dui)
    end
end

function Textures.Send(dui, msg)
    if dui and alive[dui] then SendDuiMessage(dui, msg) end
end

function Textures.Build(name, image)
    made = made + 1
    local size = Config.TextureSize
    local dui = CreateDui(DUI_URL, size, size)
    alive[dui] = true
    local timeout = GetGameTimer() + 5000
    while not IsDuiAvailable(dui) and GetGameTimer() < timeout do Wait(0) end
    local txd = ('cvs_%s_%d'):format(name, made)
    CreateRuntimeTextureFromDuiHandle(CreateRuntimeTxd(txd), 'tex', GetDuiHandle(dui))
    if image then
        local msg = json.encode({ image = image })
        CreateThread(function()
            for _, delay in ipairs({ 50, 150, 300, 600, 1200, 3000 }) do
                Wait(delay)
                Textures.Send(dui, msg)
            end
        end)
    end
    return dui, txd
end

-- reload so the ped picks up the swap
local function refresh(ped)
    if not DoesEntityExist(ped) then return end
    local d, t, p = GetPedDrawableVariation(ped, 11), GetPedTextureVariation(ped, 11), GetPedPaletteVariation(ped, 11)
    SetPedComponentVariation(ped, 11, d, t == 0 and 1 or 0, p)
    SetPedComponentVariation(ped, 11, d, t, p)
end

local function unapply(key)
    local a = applied[key]
    if not a then return end
    for _, n in ipairs(a.names) do RemoveReplaceTexture(n[1], n[2]) end
    applied[key] = nil
end

local function unload(design)
    local l = loaded[design]
    if not l then return end
    for key, a in pairs(applied) do
        if a.design == design then unapply(key) end
    end
    Textures.Destroy(l.dui)
    loaded[design] = nil
end

local function build(design, image)
    if loaded[design] then return end
    local dui, txd = Textures.Build(design, image)
    local l = { dui = dui, txd = txd, seen = GetGameTimer(), ready = false }
    loaded[design] = l
    SetTimeout(450, function() l.ready = true end)
end

local function ensure(design)
    if loaded[design] or waiting[design] or dead[design] then return end
    if count(loaded) >= Config.MaxLoaded then return end
    if images[design] then build(design, images[design]) return end
    waiting[design] = GetGameTimer()
    TriggerServerEvent('cv_uglysweaters:getDesign', design)
end

RegisterNetEvent('cv_uglysweaters:design', function(id, image)
    waiting[id] = nil
    if not image then dead[id] = true return end
    images[id] = image
    build(id, image)
end)

RegisterNetEvent('cv_uglysweaters:client:dropDesign', function(id)
    dead[id] = true
    images[id] = nil
    unload(id)
end)

local function keyOf(w) return w.gender .. ':' .. Slots.Key(w.drawable, w.texture) end

local function apply(w)
    local l = loaded[w.design]
    if not l or not l.ready then return false end
    local key = keyOf(w)
    local cur = applied[key]
    if cur and cur.design == w.design then return true end
    if cur then unapply(key) end
    local names = Slots.TextureNames(w.gender, w.drawable, w.texture)
    for _, n in ipairs(names) do AddReplaceTexture(n[1], n[2], l.txd, 'tex') end
    applied[key] = { design = w.design, names = names, fresh = true }
    return true
end

-- wait for a design to be ready before wearing it
function Textures.Prepare(w, timeout)
    if not w or not w.design then return false end
    local limit = GetGameTimer() + (timeout or 4000)
    ensure(w.design)
    while GetGameTimer() < limit do
        if dead[w.design] then return false end
        if apply(w) then
            applied[keyOf(w)].fresh = false
            return true
        end
        ensure(w.design)
        Wait(50)
    end
    return false
end

CreateThread(function()
    while true do
        local me = GetEntityCoords(PlayerPedId())
        local want = {}
        for _, pid in ipairs(GetActivePlayers()) do
            local ped = GetPlayerPed(pid)
            if #(GetEntityCoords(ped) - me) <= Config.LoadDistance then
                local w = Player(GetPlayerServerId(pid)).state.cvSweater
                if w and w.design then
                    local key = keyOf(w)
                    want[key] = want[key] or { w = w, peds = {} }
                    table.insert(want[key].peds, ped)
                end
            end
        end

        local now = GetGameTimer()
        for key, entry in pairs(want) do
            local w = entry.w
            ensure(w.design)
            if loaded[w.design] then loaded[w.design].seen = now end
            if apply(w) and applied[key].fresh then
                applied[key].fresh = false
                for _, ped in ipairs(entry.peds) do refresh(ped) end
            end
        end
        for key, a in pairs(applied) do
            local e = want[key]
            if not e or e.w.design ~= a.design then
                if not (LocalPlayer.state.cvSweater and keyOf(LocalPlayer.state.cvSweater) == key) then unapply(key) end
            end
        end
        for design, l in pairs(loaded) do
            if now - l.seen > 30000 then unload(design) end
        end
        for design, at in pairs(waiting) do
            if now - at > 15000 then waiting[design] = nil end
        end
        -- nobody around in a sweater, check less often
        Wait((next(want) or next(loaded)) and 500 or 1500)
    end
end)

AddEventHandler('onResourceStop', function(res)
    if res ~= RES then return end
    for design in pairs(loaded) do unload(design) end
end)
