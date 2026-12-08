--[[
    Framework / inventory / target bridge.

    bridge/
      init.lua     picks what you run (auto, or Config.Bridge in config.lua)
      qbx.lua      qbx_core
      qb.lua       qb-core, qb-inventory (ps / lj), qb-target (qtarget)
      esx.lua      es_extended (use it with ox_inventory, the default ESX inventory can't hold designs)
      ox.lua       ox_inventory, ox_target
      custom.lua   fill in whatever you set to 'custom'
      common.lua   notify and the stubs (same on every setup)
]]

Bridge = Bridge or {}
Bridge.IsServer = IsDuplicityVersion()

local failed = {}

local function running(res)
    return GetResourceState(res) == 'started'
end

local function pick(layer, setting, list, fallback)
    setting = (setting or 'auto'):lower()
    if setting == 'standalone' then setting = 'custom' end
    if setting ~= 'auto' then return setting end
    for _, entry in ipairs(list) do
        if running(entry[2]) then return entry[1] end
    end
    if fallback then return fallback end
    failed[#failed + 1] = layer
    return 'none'
end

local cfg = Config.Bridge or {}

Bridge.Framework = pick('Framework', cfg.Framework, {
    { 'qbx', 'qbx_core' }, { 'qb', 'qb-core' }, { 'esx', 'es_extended' },
})

Bridge.Inventory = pick('Inventory', cfg.Inventory, {
    { 'ox', 'ox_inventory' }, { 'qs', 'qs-inventory' }, { 'codem', 'codem-inventory' }, { 'tgiann', 'tgiann-inventory' },
    { 'qb', 'qb-inventory' }, { 'qb', 'ps-inventory' }, { 'qb', 'lj-inventory' },
})

-- 'none' is fine, taking the sweater off then just puts your old top back
Bridge.Appearance = pick('Appearance', cfg.Appearance, {
    { 'illenium', 'illenium-appearance' }, { 'qs', 'qs-appearance' }, { 'crm', 'crm-appearance' },
    { 'qb', 'qb-clothing' }, { 'esx', 'esx_skin' }, { 'fivem', 'fivem-appearance' },
}, 'none')

Bridge.Target = pick('Target', cfg.Target, {
    { 'ox', 'ox_target' }, { 'qb', 'qb-target' }, { 'qtarget', 'qtarget' },
}, 'none')
if Bridge.Target == 'qtarget' then Bridge.TargetResource = 'qtarget' elseif Bridge.Target == 'qb' then Bridge.TargetResource = 'qb-target' end
if Bridge.Target == 'qtarget' then Bridge.Target = 'qb' end

local onLoad, onUnload = {}, {}
function Bridge.OnLoaded(cb) onLoad[#onLoad + 1] = cb end
function Bridge.OnUnloaded(cb) onUnload[#onUnload + 1] = cb end
function Bridge.FireLoaded() for _, cb in ipairs(onLoad) do cb() end end
function Bridge.FireUnloaded() for _, cb in ipairs(onUnload) do cb() end end

local options = {
    Framework = "'qbx', 'qb', 'esx' or 'custom'",
    Inventory = "'ox', 'qs', 'codem', 'tgiann', 'qb' or 'custom'",
}

CreateThread(function()
    Wait(Bridge.IsServer and 500 or 2000)
    local res = GetCurrentResourceName()
    if Bridge.IsServer then
        print(('^3[%s]^7 framework: ^2%s^7 | inventory: ^2%s^7 | target: ^2%s^7 | appearance: ^2%s^7'):format(
            res, Bridge.Framework, Bridge.Inventory, Bridge.TargetResource or Bridge.Target, Bridge.Appearance))
    end
    for _, layer in ipairs(failed) do
        print(('^1[%s] Auto-detect for %s didn\'t find anything it supports.^7'):format(res, layer:lower()))
        print(('^1[%s] Set Config.Bridge.%s in config.lua to %s.^7'):format(res, layer, options[layer]))
        print(('^1[%s] For anything else use \'custom\' and fill in bridge/custom.lua.^7'):format(res))
    end
end)
