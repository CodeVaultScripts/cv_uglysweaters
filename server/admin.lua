lib.addCommand('sweaterinfo', {
    help = 'Design on the closest player wearing one',
    restricted = Config.AdminGroup,
}, function(src)
    local me = GetEntityCoords(GetPlayerPed(src))
    local best, bestDist
    for other, w in pairs(Wearing) do
        local dist = #(GetEntityCoords(GetPlayerPed(other)) - me)
        if dist < 10.0 and (not bestDist or dist < bestDist) then best, bestDist = w, dist end
    end
    if not best then return Bridge.Notify(src, L('admin_none')) end
    local d = DB.Get(best.item)
    if not d then return Bridge.Notify(src, L('admin_missing'), 'error') end
    Bridge.Notify(src, L('admin_info', { id = d.id, name = d.label, owner = d.ownerName or d.owner, copies = d.knitted }))
end)

lib.addCommand('sweaterban', {
    help = 'Pull a design. Every copy goes plain.',
    params = { { name = 'id', type = 'number', help = 'Design id (/sweaterinfo)' } },
    restricted = Config.AdminGroup,
}, function(src, args)
    local d = DB.Get(args.id)
    if not d then return Bridge.Notify(src, L('admin_missing'), 'error') end
    DB.SetBanned(d.id, true)
    local wearers = WearersOf(d.id)
    for _, who in ipairs(wearers) do
        TakeOff(who)
        TriggerClientEvent('cv_uglysweaters:client:forceOff', who, L('banned'))
    end
    TriggerClientEvent('cv_uglysweaters:client:dropDesign', -1, d.id)
    Bridge.Notify(src, L('admin_banned', { id = d.id, count = #wearers }), 'success')
end)

lib.addCommand('sweaterunban', {
    help = 'Allow a pulled design again',
    params = { { name = 'id', type = 'number' } },
    restricted = Config.AdminGroup,
}, function(src, args)
    local d = DB.Get(args.id)
    if not d then return Bridge.Notify(src, L('admin_missing'), 'error') end
    DB.SetBanned(d.id, false)
    Bridge.Notify(src, L('admin_unbanned', { id = d.id }), 'success')
end)
