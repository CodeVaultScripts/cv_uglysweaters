-- Codem: codem-inventory (usable items go through the framework)

if Bridge.Inventory == 'codem' and Bridge.IsServer then
    local inv = exports['codem-inventory']

    local function items(src)
        return inv:GetInventory(Bridge.GetCharId(src), src) or {}
    end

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
        return inv:GetItemsTotalAmount(src, item) or 0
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
        local s = inv:GetItemBySlot(src, slot)
        return s and s.name and { slot = slot, name = s.name, metadata = s.info or s.metadata or {} }
    end

    function Bridge.RegisterUsable(item, cb)
        if Bridge.FrameworkUsable then Bridge.FrameworkUsable(item, cb) end
    end
end
