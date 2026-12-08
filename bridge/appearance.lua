-- illenium-appearance, crm-appearance, fivem-appearance
-- Only used when the sweater comes off: reloads the player's saved outfit.
-- qb-clothing is in qb.lua, esx_skin in esx.lua, qs-appearance in qs.lua

if Bridge.IsServer then return end

if Bridge.Appearance == 'illenium' then
    function Bridge.ReloadSkin()
        TriggerEvent('illenium-appearance:client:reloadSkin')
        return true
    end
elseif Bridge.Appearance == 'crm' then
    function Bridge.ReloadSkin()
        TriggerEvent('crm-appearance:load-player-skin')
        return true
    end
elseif Bridge.Appearance == 'fivem' then
    -- no reload event, the old top gets put back from what we saved
    function Bridge.ReloadSkin()
        return false
    end
end
