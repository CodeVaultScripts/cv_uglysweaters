local ITEM_BLANK, ITEM_SWEATER = Config.Items.blank, Config.Items.sweater
local lastKnit = {}

---------------------------------------------------------------------
-- Season
---------------------------------------------------------------------
local function shopOpen()
    local s = Config.Shop
    if s.alwaysOpen then return true end
    local t = os.date('*t')
    local now, from, to = t.month * 100 + t.day, s.from.month * 100 + s.from.day, s.to.month * 100 + s.to.day
    if from <= to then return now >= from and now <= to end
    return now >= from or now <= to
end

CreateThread(function()
    while true do
        GlobalState.cvSweaterShop = shopOpen()
        Wait(10 * 60 * 1000)
    end
end)

---------------------------------------------------------------------
-- Helpers
---------------------------------------------------------------------
local function near(src, coords, dist)
    local ped = GetPlayerPed(src)
    if ped == 0 then return false end
    return #(GetEntityCoords(ped) - vec3(coords.x, coords.y, coords.z)) <= dist
end

local function itemMeta(d)
    return {
        label = d.label,
        description = L('knitted_by', { name = d.ownerName or '?' }),
        imageurl = d.icon,
        design = d.id,
        creator = d.ownerName,
    }
end

local function cleanName(s)
    if type(s) ~= 'string' then return end
    s = s:gsub('[%c<>]', ''):gsub('^%s+', ''):gsub('%s+$', ''):gsub('%s%s+', ' ')
    local len = #s
    if len < Config.Knit.nameMin or len > Config.Knit.nameMax then return end
    return s
end

local MAX_IMAGE = 1800000
local MAX_ICON = 80000

local function validImage(s, max)
    return type(s) == 'string' and #s <= max
        and (s:sub(1, 22) == 'data:image/png;base64,' or s:sub(1, 23) == 'data:image/jpeg;base64,' or s:sub(1, 23) == 'data:image/webp;base64,')
end

local function log(text)
    if not Config.Webhook or Config.Webhook == '' then return end
    PerformHttpRequest(Config.Webhook, function() end, 'POST', json.encode({
        username = 'CodeVault | Sweaters',
        embeds = { { description = text, color = 14856266 } },
    }), { ['Content-Type'] = 'application/json' })
end

local function editorState(src)
    local owner = Bridge.GetCharId(src)
    return {
        designs = owner and DB.ListMine(owner) or {},
        blanks = Bridge.ItemCount(src, ITEM_BLANK),
    }
end

---------------------------------------------------------------------
-- Shop
---------------------------------------------------------------------
lib.callback.register('cv_uglysweaters:shopInfo', function(src)
    return {
        open = shopOpen(),
        price = Config.Shop.price,
        max = Config.Shop.maxPerPurchase,
        account = Config.Shop.account,
        money = Bridge.GetMoney(src, Config.Shop.account),
    }
end)

lib.callback.register('cv_uglysweaters:buy', function(src, qty)
    qty = math.floor(tonumber(qty) or 0)
    if qty < 1 or qty > Config.Shop.maxPerPurchase then return false end
    if not shopOpen() then return false, L('shop_closed') end
    if not near(src, Config.Shop.coords, 6.0) then return false, L('too_far') end

    local total = qty * Config.Shop.price
    if not Bridge.RemoveMoney(src, total, Config.Shop.account, 'cv-sweaters') then
        return false, L('no_money')
    end
    if not Bridge.AddItem(src, ITEM_BLANK, qty) then
        Bridge.AddMoney(src, total, Config.Shop.account, 'cv-sweaters-refund')
        return false, L('pockets_full')
    end
    return true, L('bought', { count = qty }), Bridge.GetMoney(src, Config.Shop.account)
end)

---------------------------------------------------------------------
-- Editor
---------------------------------------------------------------------
lib.callback.register('cv_uglysweaters:openEditor', function(src)
    if Bridge.ItemCount(src, ITEM_BLANK) < 1 then return false, L('no_blank') end
    return editorState(src)
end)

lib.callback.register('cv_uglysweaters:myDesigns', function(src)
    return editorState(src)
end)

-- latent, the image is big
RegisterNetEvent('cv_uglysweaters:knit', function(reqId, data)
    local src = source
    local function reply(ok, msg)
        TriggerClientEvent('cv_uglysweaters:knitDone', src, reqId, ok, msg, editorState(src))
    end

    if type(data) ~= 'table' then return reply(false, L('bad_image')) end
    if lastKnit[src] and os.time() - lastKnit[src] < Config.Knit.cooldown then return reply(false, L('slow_down')) end

    local owner, ownerName = Bridge.GetCharId(src), Bridge.GetCharName(src)
    if not owner then return reply(false, L('bad_image')) end

    local label = cleanName(data.label)
    if not label then return reply(false, L('bad_name', { min = Config.Knit.nameMin, max = Config.Knit.nameMax })) end
    if not validImage(data.image, MAX_IMAGE) or not validImage(data.icon, MAX_ICON) then return reply(false, L('bad_image')) end
    if DB.CountMine(owner) >= Config.Knit.maxDesigns then return reply(false, L('too_many_designs', { max = Config.Knit.maxDesigns })) end
    if Bridge.ItemCount(src, ITEM_BLANK) < 1 then return reply(false, L('no_blank')) end

    lastKnit[src] = os.time()
    if not Bridge.RemoveItem(src, ITEM_BLANK, 1) then return reply(false, L('no_blank')) end

    local d = DB.Create(owner, ownerName, label, data.image, data.icon)
    if not d then
        Bridge.AddItem(src, ITEM_BLANK, 1)
        return reply(false, L('bad_image'))
    end
    if not Bridge.AddItem(src, ITEM_SWEATER, 1, itemMeta(d)) then
        Bridge.AddItem(src, ITEM_BLANK, 1)
        return reply(false, L('pockets_full'))
    end

    log(('**%s** knitted design **#%d** "%s"'):format(ownerName or owner, d.id, label))
    reply(true, L('knitted', { name = label }))
end)

lib.callback.register('cv_uglysweaters:copy', function(src, id, qty)
    qty = math.floor(tonumber(qty) or 0)
    if qty < 1 or qty > Config.Knit.maxCopies then return false end

    local d = DB.Get(id)
    if not d or d.archived then return false, L('admin_missing') end
    if d.owner ~= Bridge.GetCharId(src) then return false, L('not_yours') end
    if d.banned then return false, L('banned') end
    if Bridge.ItemCount(src, ITEM_BLANK) < qty then return false, L('not_enough_blanks', { count = qty }) end

    if not Bridge.RemoveItem(src, ITEM_BLANK, qty) then return false, L('not_enough_blanks', { count = qty }) end
    if not Bridge.AddItem(src, ITEM_SWEATER, qty, itemMeta(d)) then
        Bridge.AddItem(src, ITEM_BLANK, qty)
        return false, L('pockets_full')
    end
    DB.AddKnitted(d.id, qty)
    return true, L('copies_done', { count = qty, name = d.label }), editorState(src)
end)

lib.callback.register('cv_uglysweaters:archive', function(src, id)
    local d = DB.Get(id)
    if not d then return false end
    if d.owner ~= Bridge.GetCharId(src) then return false, L('not_yours') end
    DB.Archive(d.id)
    return true, L('archived'), editorState(src)
end)

lib.callback.register('cv_uglysweaters:loadMine', function(src, id)
    local d = DB.Get(id)
    if not d or d.owner ~= Bridge.GetCharId(src) or d.banned then return end
    return d.image
end)

---------------------------------------------------------------------
-- Wearing
---------------------------------------------------------------------
local function holds(src, design, slot)
    if slot then
        local s = Bridge.GetSlot(src, slot)
        if s then return s.name == ITEM_SWEATER and tonumber(s.metadata.design) == design end
    end
    return #Bridge.FindItems(src, ITEM_SWEATER, { design = design }) > 0
end

lib.callback.register('cv_uglysweaters:wear', function(src, slot, design)
    design = tonumber(design)
    if not design then return false end
    local w = Wearing[src]
    if w and w.item == design then
        TakeOff(src)
        return 'off'
    end

    local gender = Slots.Gender(GetEntityModel(GetPlayerPed(src)))
    if not gender then return false, L('wrong_ped') end
    if not holds(src, design, tonumber(slot)) then return false, L('gone') end

    local d = DB.Get(design)
    if not d then return false, L('admin_missing') end
    if d.banned then return false, L('banned') end

    local data, full = Wear(src, design, gender)
    return 'on', full and L('racks_full') or nil, data
end)

RegisterNetEvent('cv_uglysweaters:takeOff', function()
    TakeOff(source)
end)

-- latent, the image is big
RegisterNetEvent('cv_uglysweaters:getDesign', function(id)
    local src = source
    local d = DB.Get(id)
    if not d or d.banned then
        TriggerClientEvent('cv_uglysweaters:design', src, tonumber(id), false)
        return
    end
    TriggerLatentClientEvent('cv_uglysweaters:design', src, 200000, d.id, d.image)
end)

CreateThread(function()
    while true do
        Wait(30000)
        for src, w in pairs(Wearing) do
            if not holds(src, w.item) then
                TakeOff(src)
                TriggerClientEvent('cv_uglysweaters:client:forceOff', src, L('gone'))
            end
        end
    end
end)

AddEventHandler('playerDropped', function()
    lastKnit[source] = nil
end)

---------------------------------------------------------------------
-- Usable items (qb / framework)
---------------------------------------------------------------------
CreateThread(function()
    Wait(1000)
    Bridge.RegisterUsable(ITEM_BLANK, function(src)
        TriggerClientEvent('cv_uglysweaters:client:useBlank', src)
    end)
    Bridge.RegisterUsable(ITEM_SWEATER, function(src, slot, meta)
        TriggerClientEvent('cv_uglysweaters:client:useSweater', src, slot, meta and meta.design)
    end)
end)
