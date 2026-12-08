-- Overextended: ox_inventory and ox_target

---------------------------------------------------------------------
-- Inventory: ox_inventory
---------------------------------------------------------------------
if Bridge.Inventory == 'ox' and Bridge.IsServer then
    function Bridge.AddItem(src, item, count, metadata)
        if not exports.ox_inventory:CanCarryItem(src, item, count or 1, metadata) then return false end
        return exports.ox_inventory:AddItem(src, item, count or 1, metadata) == true
    end

    function Bridge.RemoveItem(src, item, count, slot)
        return exports.ox_inventory:RemoveItem(src, item, count or 1, nil, slot) == true
    end

    function Bridge.ItemCount(src, item)
        return exports.ox_inventory:GetItemCount(src, item) or 0
    end

    function Bridge.FindItems(src, item, filter)
        local out = {}
        for _, s in ipairs(exports.ox_inventory:GetSlotsWithItem(src, item) or {}) do
            local meta, ok = s.metadata or {}, true
            for k, v in pairs(filter or {}) do if meta[k] ~= v then ok = false break end end
            if ok then out[#out + 1] = { slot = s.slot, name = item, metadata = meta } end
        end
        return out
    end

    function Bridge.GetSlot(src, slot)
        local s = exports.ox_inventory:GetSlot(src, slot)
        return s and { slot = slot, name = s.name, metadata = s.metadata or {} }
    end

    -- ox uses the client exports from items.lua, see install/README.md
    function Bridge.RegisterUsable(item, cb)
    end
end

---------------------------------------------------------------------
-- Target: ox_target
---------------------------------------------------------------------
if Bridge.Target == 'ox' and not Bridge.IsServer then
    function Bridge.AddTargetPed(ped, options)
        exports.ox_target:addLocalEntity(ped, options)
    end

    function Bridge.RemoveTargetPed(ped, names)
        exports.ox_target:removeLocalEntity(ped, names)
    end
end
