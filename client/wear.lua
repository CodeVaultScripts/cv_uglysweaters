
local saved
local COMPS = { 3, 8, 11 }

function SaveOutfit()
    local ped = PlayerPedId()
    saved = {}
    for _, c in ipairs(COMPS) do
        saved[c] = { GetPedDrawableVariation(ped, c), GetPedTextureVariation(ped, c), GetPedPaletteVariation(ped, c) }
    end
end

local worn -- { drawable, texture } we put on comp 11

function RestoreOutfit()
    worn = nil
    if not saved then return end
    local ped = PlayerPedId()
    for c, v in pairs(saved) do
        SetPedComponentVariation(ped, c, v[1], v[2], v[3])
    end
    saved = nil
    Bridge.ReloadSkin()
end

function PutOnSweater(gender, drawable, texture)
    if not saved then SaveOutfit() end
    local ped = PlayerPedId()
    if not Slots.Apply(ped, gender, drawable, texture) then Slots.WarnNotStreamed() end
    worn = { GetPedDrawableVariation(ped, 11), GetPedTextureVariation(ped, 11) }
end

-- another script changed the top (clothing store, outfit, reloadskin): the sweater is off
CreateThread(function()
    while true do
        Wait(1000)
        if worn and not EditorOpen then
            local ped = PlayerPedId()
            if GetPedDrawableVariation(ped, 11) ~= worn[1] or GetPedTextureVariation(ped, 11) ~= worn[2] then
                worn, saved = nil, nil
                TriggerServerEvent('cv_uglysweaters:takeOff')
            end
        end
    end
end)

local function changeAnim()
    local ped = PlayerPedId()
    if IsPedInAnyVehicle(ped, false) then return end
    lib.requestAnimDict('clothingtie')
    TaskPlayAnim(ped, 'clothingtie', 'try_tie_neutral_a', 3.0, 3.0, 1600, 49, 0, false, false, false)
    Wait(1200)
    RemoveAnimDict('clothingtie')
end

local busy = false

function UseSweater(slot, design)
    if busy or EditorOpen then return end
    if not design then return Bridge.Notify(L('gone'), 'error') end
    busy = true
    local res, msg, data = lib.callback.await('cv_uglysweaters:wear', false, slot, design)
    if res == 'on' then
        if data.design then Textures.Prepare(data, 4000) end
        changeAnim()
        PutOnSweater(data.gender, data.drawable, data.texture)
        if msg then Bridge.Notify(msg, 'inform') end
    elseif res == 'off' then
        changeAnim()
        RestoreOutfit()
        Bridge.Notify(L('taken_off'))
    elseif msg then
        Bridge.Notify(msg, 'error')
    end
    busy = false
end

RegisterNetEvent('cv_uglysweaters:client:useSweater', function(slot, design)
    UseSweater(slot, design)
end)

RegisterNetEvent('cv_uglysweaters:client:forceOff', function(msg)
    RestoreOutfit()
    if msg then Bridge.Notify(msg, 'error') end
end)

-- ox_inventory exports
exports('useSweater', function(data, slot)
    UseSweater(slot and slot.slot, slot and slot.metadata and slot.metadata.design)
end)

exports('useBlank', function()
    OpenEditor()
end)

RegisterNetEvent('cv_uglysweaters:client:useBlank', function()
    OpenEditor()
end)

AddEventHandler('onResourceStop', function(res)
    if res == GetCurrentResourceName() and LocalPlayer.state.cvSweater then
        RestoreOutfit()
    end
end)

Bridge.OnUnloaded(function()
    saved = nil
end)

-- dev: prints the file names for the fallback sweater
if Config.Debug then
    RegisterCommand('sweaterfind', function()
        local ped = PlayerPedId()
        local gender = Slots.Gender(GetEntityModel(ped))
        if not gender then return Bridge.Notify(L('wrong_ped'), 'error') end
        local s = Config.Sweater[gender]
        local before = { GetPedDrawableVariation(ped, 11), GetPedTextureVariation(ped, 11), GetPedPaletteVariation(ped, 11) }
        SetPedComponentVariation(ped, 11, s.fallback.drawable, s.fallback.texture, 0)
        Wait(200)
        local coll = GetPedDrawableVariationCollectionName and GetPedDrawableVariationCollectionName(ped, 11) or '?'
        local idx = GetPedDrawableVariationCollectionLocalIndex and GetPedDrawableVariationCollectionLocalIndex(ped, 11) or -1
        local prefix = ('%s_%s^'):format(s.model, coll)
        local ydd = ('%sjbib_%03d_u.ydd'):format(prefix, idx)
        local ytd = ('%sjbib_diff_%03d_a_uni.ytd'):format(prefix, idx)
        print(('^3[cv_uglysweaters]^7 %s drawable %d -> collection ^2%s^7 local ^2%d^7'):format(gender, s.fallback.drawable, coll, idx))
        print(('^3[cv_uglysweaters]^7 model:   ^2%s^7'):format(ydd))
        print(('^3[cv_uglysweaters]^7 texture: ^2%s^7'):format(ytd))
        print(('^3[cv_uglysweaters]^7 texture variations: ^2%d^7 (set textures = %d in Config.Sweater.%s)'):format(
            GetNumberOfPedTextureVariations(ped, 11, s.fallback.drawable), GetNumberOfPedTextureVariations(ped, 11, s.fallback.drawable), gender))
        Bridge.Notify(('%s / %s (see F8)'):format(coll, ydd))
        SetPedComponentVariation(ped, 11, before[1], before[2], before[3])
    end, false)
end
