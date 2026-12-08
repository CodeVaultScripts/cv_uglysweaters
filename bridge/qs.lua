-- Quasar: qs-inventory and qs-appearance

if Bridge.Inventory == 'qs' and Bridge.IsServer then
    local qs = exports['qs-inventory']

    local function items(src)
        return qs:GetInventory(src) or {}
    end

    function Bridge.AddItem(src, item, count, metadata)
        count = count or 1
        if not metadata then return qs:AddItem(src, item, count) and true or false end
        for _ = 1, count do
            if not qs:AddItem(src, item, 1, nil, metadata) then return false end
        end
        return true
    end

    function Bridge.RemoveItem(src, item, count, slot)
        return qs:RemoveItem(src, item, count or 1, slot) and true or false
    end

    function Bridge.ItemCount(src, item)
        return qs:GetItemTotalAmount(src, item) or 0
    end

    function Bridge.FindItems(src, item, filter)
        local out = {}
        for _, s in pairs(items(src)) do
            if s and s.name == item then
                local meta, ok = s.info or s.metadata or {}, true
                for k, v in pairs(filter or {}) do if meta[k] ~= v then ok = false break end end
                if ok then out[#out + 1] = { slot = s.slot, name = item, metadata = meta } end
            end
        end
        return out
    end

    function Bridge.GetSlot(src, slot)
        for _, s in pairs(items(src)) do
            if s and s.slot == slot then return { slot = slot, name = s.name, metadata = s.info or s.metadata or {} } end
        end
    end

    function Bridge.RegisterUsable(item, cb)
        qs:CreateUsableItem(item, function(src, data)
            cb(src, data and data.slot, data and (data.info or data.metadata) or {})
        end)
    end
end

if Bridge.Appearance == 'qs' and not Bridge.IsServer then
    function Bridge.ReloadSkin()
        ExecuteCommand('reloadskin')
        return true
    end
end
