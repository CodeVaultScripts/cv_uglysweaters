DB = {}

local cache = {}

CreateThread(function()
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `cv_uglysweater_designs` (
            `id` INT NOT NULL AUTO_INCREMENT,
            `owner` VARCHAR(64) NOT NULL,
            `owner_name` VARCHAR(100) DEFAULT NULL,
            `label` VARCHAR(40) NOT NULL,
            `image` LONGTEXT NOT NULL,
            `icon` MEDIUMTEXT DEFAULT NULL,
            `knitted` INT NOT NULL DEFAULT 0,
            `archived` TINYINT(1) NOT NULL DEFAULT 0,
            `banned` TINYINT(1) NOT NULL DEFAULT 0,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `owner` (`owner`)
        )
    ]])
end)

local function row(r)
    if not r then return end
    return {
        id = r.id, owner = r.owner, ownerName = r.owner_name, label = r.label,
        image = r.image, icon = r.icon, knitted = r.knitted,
        archived = r.archived == 1 or r.archived == true,
        banned = r.banned == 1 or r.banned == true,
    }
end

function DB.Get(id)
    id = tonumber(id)
    if not id then return end
    if cache[id] then return cache[id] end
    local d = row(MySQL.single.await('SELECT * FROM cv_uglysweater_designs WHERE id = ?', { id }))
    if d then cache[id] = d end
    return d
end

function DB.ListMine(owner)
    local rows = MySQL.query.await(
        'SELECT id, label, icon, knitted, banned, created_at FROM cv_uglysweater_designs WHERE owner = ? AND archived = 0 ORDER BY id DESC',
        { owner }) or {}
    local out = {}
    for i, r in ipairs(rows) do
        out[i] = { id = r.id, label = r.label, icon = r.icon, knitted = r.knitted, banned = r.banned == 1 or r.banned == true }
    end
    return out
end

function DB.CountMine(owner)
    return MySQL.scalar.await('SELECT COUNT(*) FROM cv_uglysweater_designs WHERE owner = ? AND archived = 0', { owner }) or 0
end

function DB.Create(owner, ownerName, label, image, icon)
    local id = MySQL.insert.await(
        'INSERT INTO cv_uglysweater_designs (owner, owner_name, label, image, icon, knitted) VALUES (?, ?, ?, ?, ?, 1)',
        { owner, ownerName, label, image, icon })
    if not id then return end
    cache[id] = { id = id, owner = owner, ownerName = ownerName, label = label, image = image, icon = icon, knitted = 1, archived = false, banned = false }
    return cache[id]
end

function DB.AddKnitted(id, count)
    MySQL.update('UPDATE cv_uglysweater_designs SET knitted = knitted + ? WHERE id = ?', { count, id })
    if cache[id] then cache[id].knitted = cache[id].knitted + count end
end

function DB.Archive(id)
    MySQL.update.await('UPDATE cv_uglysweater_designs SET archived = 1 WHERE id = ?', { id })
    if cache[id] then cache[id].archived = true end
end

function DB.SetBanned(id, banned)
    MySQL.update.await('UPDATE cv_uglysweater_designs SET banned = ? WHERE id = ?', { banned and 1 or 0, id })
    if cache[id] then cache[id].banned = banned end
end
