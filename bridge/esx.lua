-- ESX: es_extended (needs ox_inventory for designs)

if Bridge.Framework == 'esx' then
    local ESX = exports['es_extended']:getSharedObject()
    Bridge.ESX = ESX

    if Bridge.IsServer then
        function Bridge.GetPlayer(src)
            return ESX.GetPlayerFromId(src)
        end

        function Bridge.GetCharId(src)
            local p = Bridge.GetPlayer(src)
            return p and p.identifier
        end

        function Bridge.GetCharName(src)
            local p = Bridge.GetPlayer(src)
            if not p then return end
            local first, last = p.get('firstName'), p.get('lastName')
            if first and last then return first .. ' ' .. last end
            return p.getName()
        end

        local ACCOUNT = { cash = 'money', bank = 'bank' }

        function Bridge.GetMoney(src, account)
            local p = Bridge.GetPlayer(src)
            if not p then return 0 end
            local acc = p.getAccount(ACCOUNT[account or 'cash'] or account)
            return acc and acc.money or 0
        end

        function Bridge.RemoveMoney(src, amount, account, reason)
            account = account or 'cash'
            if Bridge.GetMoney(src, account) < amount then return false end
            Bridge.GetPlayer(src).removeAccountMoney(ACCOUNT[account] or account, amount, reason)
            return true
        end

        function Bridge.AddMoney(src, amount, account, reason)
            local p = Bridge.GetPlayer(src)
            if not p then return false end
            p.addAccountMoney(ACCOUNT[account or 'cash'] or account, amount, reason)
            return true
        end

        function Bridge.FrameworkUsable(item, cb)
            ESX.RegisterUsableItem(item, function(src)
                cb(src, nil, {})
            end)
        end
    else
        function Bridge.IsLoaded()
            return ESX.IsPlayerLoaded()
        end

        RegisterNetEvent('esx:playerLoaded', Bridge.FireLoaded)
        RegisterNetEvent('esx:onPlayerLogout', Bridge.FireUnloaded)
    end
end

---------------------------------------------------------------------
-- Appearance: esx_skin / skinchanger
---------------------------------------------------------------------
if Bridge.Appearance == 'esx' and not Bridge.IsServer then
    function Bridge.ReloadSkin()
        local ESX = Bridge.ESX or exports['es_extended']:getSharedObject()
        ESX.TriggerServerCallback('esx_skin:getPlayerSkin', function(skin)
            if skin then TriggerEvent('skinchanger:loadSkin', skin) end
        end)
        return true
    end
end
