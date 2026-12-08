-- loads after the other bridge files

local function stub(names, value)
    for _, n in ipairs(names) do
        if not Bridge[n] then Bridge[n] = function() return value end end
    end
end

if Bridge.IsServer then
    stub({ 'GetPlayer', 'GetCharId', 'GetCharName', 'GetSlot' }, nil)
    stub({ 'FindItems' }, {})
    stub({ 'GetMoney', 'ItemCount' }, 0)
    stub({ 'AddMoney', 'RemoveMoney', 'AddItem', 'RemoveItem' }, false)
    stub({ 'RegisterUsable' }, nil)
    if Bridge.Inventory == 'none' then Bridge.FindItems = function() return {} end end

    function Bridge.Notify(src, msg, kind)
        TriggerClientEvent('ox_lib:notify', src, { description = msg, type = kind or 'inform' })
    end
else
    stub({ 'IsLoaded' }, true)
    stub({ 'AddTargetPed', 'RemoveTargetPed' }, nil)
    stub({ 'ReloadSkin' }, false)

    function Bridge.Notify(msg, kind)
        lib.notify({ description = msg, type = kind or 'inform' })
    end
end
