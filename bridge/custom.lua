--[[
    For anything not covered. Set that part to 'custom' in Config.Bridge and fill it in here.
    Only the parts set to 'custom' are used.

    Example for a made up inventory called my_inventory:

    function Bridge.AddItem(src, item, count, metadata)
        return exports.my_inventory:addItem(src, item, count or 1, metadata) == true
    end

    function Bridge.RemoveItem(src, item, count, slot)
        return exports.my_inventory:removeItem(src, item, count or 1, slot) == true
    end

    function Bridge.ItemCount(src, item)
        return exports.my_inventory:count(src, item) or 0
    end

    -- every stack of item the player has: { { slot = 3, name = item, metadata = {...} } }
    -- filter = metadata that has to match, e.g. { design = 12 }
    function Bridge.FindItems(src, item, filter)
        local out = {}
        for _, s in pairs(exports.my_inventory:getItems(src)) do
            if s.name == item then
                local ok = true
                for k, v in pairs(filter or {}) do if s.metadata[k] ~= v then ok = false end end
                if ok then out[#out + 1] = { slot = s.slot, name = s.name, metadata = s.metadata } end
            end
        end
        return out
    end

    function Bridge.GetSlot(src, slot)
        local s = exports.my_inventory:getSlot(src, slot)
        return s and { slot = slot, name = s.name, metadata = s.metadata or {} }
    end

    -- cb(src, slot, metadata)
    function Bridge.RegisterUsable(item, cb)
        exports.my_inventory:registerUsable(item, function(src, data)
            cb(src, data.slot, data.metadata)
        end)
    end

    Clothing script (client), runs when the sweater comes off.
    Return false to just put the old top back instead.

    function Bridge.ReloadSkin()
        TriggerEvent('my_clothing:reloadSkin')
        return true
    end
]]

if Bridge.Framework == 'custom' then
    if Bridge.IsServer then
        function Bridge.GetCharId(src) return nil end
        function Bridge.GetCharName(src) return nil end
        function Bridge.GetMoney(src, account) return 0 end
        function Bridge.RemoveMoney(src, amount, account, reason) return false end
        function Bridge.AddMoney(src, amount, account, reason) return false end
        function Bridge.FrameworkUsable(item, cb) end
    else
        function Bridge.IsLoaded() return true end
    end
end

if Bridge.Inventory == 'custom' and Bridge.IsServer then
    function Bridge.AddItem(src, item, count, metadata) return false end
    function Bridge.RemoveItem(src, item, count, slot) return false end
    function Bridge.ItemCount(src, item) return 0 end
    function Bridge.FindItems(src, item, filter) return {} end
    function Bridge.GetSlot(src, slot) return nil end
    function Bridge.RegisterUsable(item, cb) end
end

if Bridge.Appearance == 'custom' and not Bridge.IsServer then
    function Bridge.ReloadSkin() return false end
end
