-- tgiann-inventory (usable items go through the framework)

if Bridge.Inventory == 'tgiann' and Bridge.IsServer then
    local inv = exports['tgiann-inventory']

    function Bridge.AddItem(src, item, count, metadata)
        count = count or 1
        if not metadata then return inv:AddItem(src, item, count) and true or false end
        for _ = 1, count do
            if not inv:AddItem(src, item, 1, nil, metadata) then return false end
        end
        return true
    end

    function Bridge.RemoveItem(src, item, count, slot)
        return inv:RemoveItem(src, item, count or 1, slot) and true or false
    end

    function Bridge.ItemCount(src, item)
        return inv:GetItemCount(src, item, nil, false) or 0
    end

    function Bridge.FindItems(src, item, filter)
        local out = {}
        for _, s in ipairs(inv:GetItemsByName(src, item, filter, false) or {}) do
            out[#out + 1] = { slot = s.slot, name = item, metadata = s.info or s.metadata or {} }
        end
        return out
    end

    function Bridge.GetSlot(src, slot)
        local s = inv:GetItemBySlot(src, slot)
        return s and s.name and { slot = slot, name = s.name, metadata = s.info or s.metadata or {} }
    end

    function Bridge.RegisterUsable(item, cb)
        if Bridge.FrameworkUsable then Bridge.FrameworkUsable(item, cb) end
    end
end
