-- QBCore: qb-core, qb-inventory (ps / lj) and qb-target (qtarget)

if Bridge.Framework == 'qb' then
    local QBCore = exports['qb-core']:GetCoreObject()
    Bridge.QBCore = QBCore

    if Bridge.IsServer then
        function Bridge.GetPlayer(src)
            return QBCore.Functions.GetPlayer(src)
        end

        function Bridge.GetCharId(src)
            local p = Bridge.GetPlayer(src)
            return p and p.PlayerData.citizenid
        end

        function Bridge.GetCharName(src)
            local p = Bridge.GetPlayer(src)
            if not p then return end
            local ci = p.PlayerData.charinfo
            return ci.firstname .. ' ' .. ci.lastname
        end

        function Bridge.GetMoney(src, account)
            local p = Bridge.GetPlayer(src)
            return p and p.PlayerData.money[account or 'cash'] or 0
        end

        function Bridge.RemoveMoney(src, amount, account, reason)
            account = account or 'cash'
            if Bridge.GetMoney(src, account) < amount then return false end
            local p = Bridge.GetPlayer(src)
            return p and p.Functions.RemoveMoney(account, amount, reason) or false
        end

        function Bridge.AddMoney(src, amount, account, reason)
            local p = Bridge.GetPlayer(src)
            return p and p.Functions.AddMoney(account or 'cash', amount, reason) or false
        end

        function Bridge.FrameworkUsable(item, cb)
            QBCore.Functions.CreateUseableItem(item, function(src, data)
                cb(src, data and data.slot, data and data.info or {})
            end)
        end
    else
        function Bridge.IsLoaded()
            return LocalPlayer.state.isLoggedIn == true
        end

        RegisterNetEvent('QBCore:Client:OnPlayerLoaded', Bridge.FireLoaded)
        RegisterNetEvent('QBCore:Client:OnPlayerUnload', Bridge.FireUnloaded)
    end
end

---------------------------------------------------------------------
-- Inventory: qb-inventory, ps-inventory, lj-inventory
---------------------------------------------------------------------
if Bridge.Inventory == 'qb' and Bridge.IsServer then
    local res
    for _, r in ipairs({ 'qb-inventory', 'ps-inventory', 'lj-inventory' }) do
        if GetResourceState(r) == 'started' then res = r break end
    end

    -- newer qb-inventory has exports, older forks use the player object
    local function call(fn, src, ...)
        if res then
            local args = { ... }
            local ok, out = pcall(function() return exports[res][fn](nil, src, table.unpack(args)) end)
            if ok then return out end
        end
        local p = Bridge.GetPlayer(src)
        return p and p.Functions[fn] and p.Functions[fn](...)
    end

    local function items(src)
        local p = Bridge.GetPlayer(src)
        return p and p.PlayerData.items or {}
    end

    function Bridge.AddItem(src, item, count, metadata)
        count = count or 1
        local ok = true
        if metadata then
            for _ = 1, count do
                ok = call('AddItem', src, item, 1, false, metadata, 'cv_uglysweaters') and ok
            end
        else
            ok = call('AddItem', src, item, count, false, false, 'cv_uglysweaters')
        end
        local shared = ok and Bridge.QBCore and Bridge.QBCore.Shared.Items[item]
        if shared then TriggerClientEvent('qb-inventory:client:ItemBox', src, shared, 'add', count) end
        return ok and true or false
    end

    function Bridge.RemoveItem(src, item, count, slot)
        return call('RemoveItem', src, item, count or 1, slot or false, 'cv_uglysweaters') and true or false
    end

    function Bridge.ItemCount(src, item)
        local total = 0
        for _, it in pairs(items(src)) do
            if it and it.name == item then total = total + (it.amount or it.count or 0) end
        end
        return total
    end

    function Bridge.FindItems(src, item, filter)
        local out = {}
        for _, s in pairs(items(src)) do
            if s and s.name == item then
                local meta, ok = s.info or {}, true
                for k, v in pairs(filter or {}) do if meta[k] ~= v then ok = false break end end
                if ok then out[#out + 1] = { slot = s.slot, name = item, metadata = meta } end
            end
        end
        return out
    end

    function Bridge.GetSlot(src, slot)
        local s = items(src)[slot]
        return s and { slot = slot, name = s.name, metadata = s.info or {} }
    end

    function Bridge.RegisterUsable(item, cb)
        if Bridge.FrameworkUsable then Bridge.FrameworkUsable(item, cb) end
    end
end

---------------------------------------------------------------------
-- Target: qb-target and qtarget
---------------------------------------------------------------------
if Bridge.Target == 'qb' and not Bridge.IsServer then
    local res = Bridge.TargetResource or 'qb-target'

    function Bridge.AddTargetPed(ped, options)
        local list, distance = {}, 2.0
        for i, o in ipairs(options) do
            distance = math.max(distance, o.distance or 2.0)
            list[i] = { icon = o.icon, label = o.label, action = function(ent) o.onSelect({ entity = ent }) end }
        end
        exports[res]:AddTargetEntity(ped, { options = list, distance = distance })
    end

    function Bridge.RemoveTargetPed(ped)
        exports[res]:RemoveTargetEntity(ped)
    end
end

---------------------------------------------------------------------
-- Appearance: qb-clothing
---------------------------------------------------------------------
if Bridge.Appearance == 'qb' and not Bridge.IsServer then
    function Bridge.ReloadSkin()
        TriggerServerEvent('qb-clothes:loadPlayerSkin')
        return true
    end
end
