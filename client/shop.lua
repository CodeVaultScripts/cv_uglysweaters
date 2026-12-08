
local shop = Config.Shop
local ped, props, blip = nil, {}, nil
local shopOpen = false
local inside = false

local function groundZ(c)
    local ok, z = GetGroundZFor_3dCoord(c.x, c.y, c.z + 2.0, false)
    return ok and z or c.z
end

local function spawn()
    if ped then return end
    local model = joaat(shop.ped)
    lib.requestModel(model)
    local z = groundZ(shop.coords)
    ped = CreatePed(4, model, shop.coords.x, shop.coords.y, z, shop.coords.w, false, true)
    SetModelAsNoLongerNeeded(model)
    SetEntityInvincible(ped, true)
    SetBlockingOfNonTemporaryEvents(ped, true)
    FreezeEntityPosition(ped, true)
    if shop.scenario then TaskStartScenarioInPlace(ped, shop.scenario, 0, true) end

    for _, p in ipairs(shop.props or {}) do
        local m = joaat(p.model)
        if IsModelValid(m) then
            lib.requestModel(m)
            local pos = GetOffsetFromEntityInWorldCoords(ped, p.offset.x, p.offset.y, 0.0)
            local obj = CreateObject(m, pos.x, pos.y, z, false, false, false)
            SetEntityHeading(obj, shop.coords.w + (p.heading or 0.0))
            PlaceObjectOnGroundProperly(obj)
            FreezeEntityPosition(obj, true)
            SetModelAsNoLongerNeeded(m)
            props[#props + 1] = obj
        end
    end

    if Bridge.Target ~= 'none' then
        Bridge.AddTargetPed(ped, { {
            name = 'cv_uglysweaters_shop', label = L('target_shop'), icon = 'fa-solid fa-gift', distance = 2.5,
            onSelect = function() OpenShop() end,
        } })
    end
end

local function despawn()
    if ped then
        if Bridge.Target ~= 'none' then Bridge.RemoveTargetPed(ped, { 'cv_uglysweaters_shop' }) end
        DeleteEntity(ped)
        ped = nil
    end
    for _, o in ipairs(props) do DeleteEntity(o) end
    props = {}
end

local function setBlip(on)
    if on and shop.blip.enabled and not blip then
        blip = AddBlipForCoord(shop.coords.x, shop.coords.y, shop.coords.z)
        SetBlipSprite(blip, shop.blip.sprite)
        SetBlipColour(blip, shop.blip.color)
        SetBlipScale(blip, shop.blip.scale)
        SetBlipAsShortRange(blip, true)
        BeginTextCommandSetBlipName('STRING')
        AddTextComponentSubstringPlayerName(L('blip'))
        EndTextCommandSetBlipName(blip)
    elseif not on and blip then
        RemoveBlip(blip)
        blip = nil
    end
end

-- spawn range, enter/exit only so nothing runs per frame
local point = lib.points.new({ coords = shop.coords.xyz, distance = 60.0 })

function point:onEnter() if shopOpen then spawn() end end
function point:onExit() despawn() end

-- press E prompt, only when there's no target resource
if Bridge.Target == 'none' then
    local prompt = lib.points.new({ coords = shop.coords.xyz, distance = 2.5 })

    function prompt:onEnter()
        if not shopOpen or not ped then return end
        inside = true
        lib.showTextUI(L('prompt_shop'))
    end

    function prompt:onExit()
        if inside then inside = false lib.hideTextUI() end
    end

    function prompt:nearby()
        if inside and IsControlJustReleased(0, 38) then OpenShop() end
    end
end

local function refresh(open)
    shopOpen = open == true
    setBlip(shopOpen)
    if not shopOpen then
        despawn()
    elseif #(GetEntityCoords(PlayerPedId()) - shop.coords.xyz) < 60.0 then
        spawn()
    end
end

AddStateBagChangeHandler('cvSweaterShop', 'global', function(_, _, value)
    refresh(value)
end)

CreateThread(function()
    Wait(1000)
    refresh(GlobalState.cvSweaterShop)
end)

---------------------------------------------------------------------
-- Shop UI
---------------------------------------------------------------------
local shopUi = false

function OpenShop()
    if shopUi or EditorOpen then return end
    local info = lib.callback.await('cv_uglysweaters:shopInfo', false)
    if not info or not info.open then return Bridge.Notify(L('shop_closed'), 'error') end
    shopUi = true
    if inside then lib.hideTextUI() inside = false end
    SetNuiFocus(true, true)
    SendNUIMessage({ action = 'shop', info = info, strings = UiStrings() })
end

function CloseShop()
    if not shopUi then return end
    shopUi = false
    SetNuiFocus(false, false)
    SendNUIMessage({ action = 'close' })
end

RegisterNUICallback('buy', function(data, cb)
    local ok, msg, money = lib.callback.await('cv_uglysweaters:buy', false, data.qty)
    if msg then Bridge.Notify(msg, ok and 'success' or 'error') end
    cb({ ok = ok, money = money })
end)

AddEventHandler('onResourceStop', function(res)
    if res ~= GetCurrentResourceName() then return end
    despawn()
    setBlip(false)
    if inside then lib.hideTextUI() end
end)
