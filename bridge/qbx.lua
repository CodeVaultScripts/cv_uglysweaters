-- Qbox: qbx_core

if Bridge.Framework == 'qbx' then
    if Bridge.IsServer then
        function Bridge.GetPlayer(src)
            return exports.qbx_core:GetPlayer(src)
        end

        function Bridge.GetCharId(src)
            local p = Bridge.GetPlayer(src)
            return p and p.PlayerData.citizenid
        end

        function Bridge.GetCharName(src)
            local p = Bridge.GetPlayer(src)
            if not p then return end
            local ci = p.PlayerData.charinfo
            return ci.firstname .. ' ' .. ci.lastname
        end

        function Bridge.GetMoney(src, account)
            local p = Bridge.GetPlayer(src)
            return p and p.PlayerData.money[account or 'cash'] or 0
        end

        function Bridge.RemoveMoney(src, amount, account, reason)
            account = account or 'cash'
            if Bridge.GetMoney(src, account) < amount then return false end
            return exports.qbx_core:RemoveMoney(src, account, amount, reason)
        end

        function Bridge.AddMoney(src, amount, account, reason)
            return exports.qbx_core:AddMoney(src, account or 'cash', amount, reason)
        end

        function Bridge.FrameworkUsable(item, cb)
            exports.qbx_core:CreateUseableItem(item, function(src, data)
                cb(src, data and data.slot, data and (data.info or data.metadata) or {})
            end)
        end
    else
        function Bridge.IsLoaded()
            return LocalPlayer.state.isLoggedIn == true
        end

        RegisterNetEvent('QBCore:Client:OnPlayerLoaded', Bridge.FireLoaded)
        RegisterNetEvent('QBCore:Client:OnPlayerUnload', Bridge.FireUnloaded)
    end
end
