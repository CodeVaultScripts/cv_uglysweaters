
EditorOpen = false

local cam, ped, gender
local snapshot, heading
local previewDui, previewTxd, previewNames
local zoom = 1.0
local base

local function snap()
    local out = {}
    for _, c in ipairs({ 3, 8, 11 }) do
        out[c] = { GetPedDrawableVariation(ped, c), GetPedTextureVariation(ped, c), GetPedPaletteVariation(ped, c) }
    end
    return out
end

local function placeCam()
    local h = math.rad(base.heading)
    local fwd = vec3(-math.sin(h), math.cos(h), 0.0)
    local right = vec3(math.cos(h), math.sin(h), 0.0)
    local dist = 2.2 * zoom
    local pos = base.coords + fwd * dist + vec3(0.0, 0.0, 0.35)
    local look = base.coords + right * (0.62 * zoom) + vec3(0.0, 0.0, 0.25)
    SetCamCoord(cam, pos.x, pos.y, pos.z)
    PointCamAtCoord(cam, look.x, look.y, look.z)
end

function OpenEditor()
    if EditorOpen then return end
    ped = PlayerPedId()
    gender = Slots.Gender(GetEntityModel(ped))
    if not gender then return Bridge.Notify(L('wrong_ped'), 'error') end
    if IsPedInAnyVehicle(ped, false) then return Bridge.Notify(L('in_vehicle'), 'error') end

    local data, err = lib.callback.await('cv_uglysweaters:openEditor', false)
    if not data then return Bridge.Notify(err or L('no_blank'), 'error') end

    EditorOpen = true
    snapshot = snap()
    heading = GetEntityHeading(ped)
    base = { coords = GetEntityCoords(ped), heading = heading }
    zoom = 1.0

    local s = Config.Sweater[gender]
    local pedPreview = Config.PedPreview and Slots.Streamed(ped, gender)

    if pedPreview then
        local d0 = s.drawables[1]
        previewDui, previewTxd = Textures.Build('preview', nil)
        previewNames = Slots.TextureNames(gender, d0, Slots.PREVIEW)
        for _, n in ipairs(previewNames) do AddReplaceTexture(n[1], n[2], previewTxd, 'tex') end
        Slots.Apply(ped, gender, d0, Slots.PREVIEW)

        ClearPedTasks(ped)
        FreezeEntityPosition(ped, true)

        cam = CreateCam('DEFAULT_SCRIPTED_CAMERA', true)
        SetCamFov(cam, 40.0)
        placeCam()
        SetCamActive(cam, true)
        RenderScriptCams(true, true, 600, true, false)
    else
        FreezeEntityPosition(ped, true)
        TriggerScreenblurFadeIn(400)
    end

    SetNuiFocus(true, true)
    SendNUIMessage({
        action = 'editor',
        gender = gender,
        size = Config.TextureSize,
        guide = s.guide,
        shade = s.shade,
        parts = s.parts,
        pedPreview = pedPreview,
        designs = data.designs,
        blanks = data.blanks,
        strings = UiStrings(),
        config = {
            maxCopies = Config.Knit.maxCopies,
            maxDesigns = Config.Knit.maxDesigns,
            nameMin = Config.Knit.nameMin,
            nameMax = Config.Knit.nameMax,
            iconCrop = Config.IconCrop,
        },
    })

    CreateThread(function()
        while EditorOpen do
            HideHudAndRadarThisFrame()
            DisableAllControlActions(0)
            Wait(0)
        end
    end)
end

function CloseEditor()
    if not EditorOpen then return end
    EditorOpen = false
    SetNuiFocus(false, false)
    SendNUIMessage({ action = 'close' })

    for _, n in ipairs(previewNames or {}) do RemoveReplaceTexture(n[1], n[2]) end
    previewNames = nil
    Textures.Destroy(previewDui)
    previewDui = nil
    TriggerScreenblurFadeOut(300)

    if cam then
        RenderScriptCams(false, true, 500, true, false)
        DestroyCam(cam, false)
        cam = nil
    end

    for c, v in pairs(snapshot or {}) do
        SetPedComponentVariation(ped, c, v[1], v[2], v[3])
    end
    SetEntityHeading(ped, heading)
    FreezeEntityPosition(ped, false)
end

---------------------------------------------------------------------
-- NUI
---------------------------------------------------------------------
RegisterNUICallback('preview', function(data, cb)
    if previewDui and data.image then
        Textures.Send(previewDui, json.encode({ image = data.image }))
    end
    cb('ok')
end)

RegisterNUICallback('rotate', function(data, cb)
    if EditorOpen and cam then
        SetEntityHeading(ped, GetEntityHeading(ped) + (tonumber(data.dx) or 0) * 0.45)
    end
    cb('ok')
end)

RegisterNUICallback('zoom', function(data, cb)
    if EditorOpen and cam then
        zoom = math.min(1.25, math.max(0.55, zoom + (tonumber(data.dir) or 0) * 0.08))
        placeCam()
    end
    cb('ok')
end)

local pending, reqN = {}, 0

RegisterNetEvent('cv_uglysweaters:knitDone', function(id, ok, msg, state)
    local p = pending[id]
    if p then pending[id] = nil p:resolve({ ok = ok, msg = msg, state = state }) end
end)

RegisterNUICallback('knit', function(data, cb)
    reqN = reqN + 1
    local id = reqN
    local p = promise.new()
    pending[id] = p
    TriggerLatentServerEvent('cv_uglysweaters:knit', 250000, id, {
        label = data.label, image = data.image, icon = data.icon,
    })
    SetTimeout(45000, function()
        if pending[id] then pending[id] = nil p:resolve({ ok = false, msg = L('bad_image') }) end
    end)
    cb(Citizen.Await(p))
end)

RegisterNUICallback('copy', function(data, cb)
    local ok, msg, state = lib.callback.await('cv_uglysweaters:copy', false, data.id, data.qty)
    cb({ ok = ok, msg = msg, state = state })
end)

RegisterNUICallback('archive', function(data, cb)
    local ok, msg, state = lib.callback.await('cv_uglysweaters:archive', false, data.id)
    cb({ ok = ok, msg = msg, state = state })
end)

RegisterNUICallback('loadDesign', function(data, cb)
    cb({ image = lib.callback.await('cv_uglysweaters:loadMine', false, data.id) })
end)

RegisterNUICallback('close', function(_, cb)
    CloseEditor()
    CloseShop()
    cb('ok')
end)

AddEventHandler('onResourceStop', function(res)
    if res == GetCurrentResourceName() then CloseEditor() end
end)

-- dev: paints the sweater red to check the texture swap
local test
if Config.Debug then
    RegisterCommand('sweatertest', function()
        local p = PlayerPedId()
        if test then
            for _, n in ipairs(test.names) do RemoveReplaceTexture(n[1], n[2]) end
            Textures.Destroy(test.dui)
            for c, v in pairs(test.snap) do SetPedComponentVariation(p, c, v[1], v[2], v[3]) end
            test = nil
            return
        end
        local g = Slots.Gender(GetEntityModel(p))
        if not g then return Bridge.Notify(L('wrong_ped'), 'error') end
        ped = p
        local s = Config.Sweater[g]
        local img = 'data:image/svg+xml;base64,' .. 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MTIiIGhlaWdodD0iNTEyIj48cmVjdCB3aWR0aD0iNTEyIiBoZWlnaHQ9IjUxMiIgZmlsbD0iI2UwMWIxYiIvPjx0ZXh0IHg9IjI1NiIgeT0iMzAwIiBmb250LXNpemU9IjE0MCIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXdlaWdodD0iYm9sZCIgZmlsbD0iI2ZmZiIgdGV4dC1hbmNob3I9Im1pZGRsZSI+VEVTVDwvdGV4dD48L3N2Zz4='
        local dui, txd = Textures.Build('test', img)
        local names = Slots.TextureNames(g, s.drawables[1], Slots.PREVIEW)
        for _, n in ipairs(names) do
            AddReplaceTexture(n[1], n[2], txd, 'tex')
            print(('^3[cv_uglysweaters]^7 replacing %s / %s'):format(n[1], n[2]))
        end
        test = { dui = dui, names = names, snap = snap() }
        local streamed = Slots.Apply(p, g, s.drawables[1], Slots.PREVIEW)
        print(('^3[cv_uglysweaters]^7 sweater found: %s, now wearing drawable %d texture %d'):format(
            tostring(streamed), GetPedDrawableVariation(p, 11), GetPedTextureVariation(p, 11)))
    end, false)
end
