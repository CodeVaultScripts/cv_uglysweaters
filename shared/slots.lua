
Slots = {}

Slots.PLAIN = 0
Slots.PREVIEW = 1
Slots.FIRST = 2

local LETTERS = 'abcdefghijklmnopqrstuvwxyz'

function Slots.Letter(texture)
    return LETTERS:sub(texture + 1, texture + 1)
end

function Slots.Key(drawable, texture)
    return drawable .. ':' .. texture
end

function Slots.Gender(model)
    if model == joaat(Config.Sweater.male.model) then return 'male' end
    if model == joaat(Config.Sweater.female.model) then return 'female' end
end

-- txd/txn for a slot
function Slots.TextureName(gender, drawable, texture)
    local s = Config.Sweater[gender]
    local letter = Slots.Letter(texture)
    return s.txd:format(drawable, letter), s.txn:format(drawable, letter)
end

function Slots.TextureNames(gender, drawable, texture)
    local txd, txn = Slots.TextureName(gender, drawable, texture)
    local out, seen = {}, {}
    local function add(d)
        if d and not seen[d] then seen[d] = true out[#out + 1] = { d, txn } end
    end
    add(txd)
    add((txd:gsub('%^', '/')))
    add(txd:match('%^(.+)$'))
    return out
end

function Slots.List(gender)
    local out = {}
    for _, drawable in ipairs(Config.Sweater[gender].drawables) do
        local first = drawable == Config.Sweater[gender].drawables[1] and Slots.FIRST or 0
        for tex = first, math.min(25, (Config.Sweater[gender].textures or 26) - 1) do
            out[#out + 1] = { drawable = drawable, texture = tex }
        end
    end
    return out
end

if not IsDuplicityVersion() then
    function Slots.Streamed(ped, gender)
        local s = Config.Sweater[gender]
        if s.collection and s.collection ~= '' then
            if GetNumberOfPedCollectionDrawableVariations then
                return (GetNumberOfPedCollectionDrawableVariations(ped, 11, s.collection) or 0) > 0
            end
            return true
        end
        return s.drawableBase ~= nil
    end

    -- uses the fallback drawable if the collection isn't there
    function Slots.Apply(ped, gender, drawable, texture)
        local s = Config.Sweater[gender]
        local streamed = Slots.Streamed(ped, gender)
        if streamed then
            if s.collection and s.collection ~= '' then
                SetPedCollectionComponentVariation(ped, 11, s.collection, drawable, texture, 0)
            else
                SetPedComponentVariation(ped, 11, s.drawableBase + drawable, texture, 0)
            end
        elseif s.fallback then
            SetPedComponentVariation(ped, 11, s.fallback.drawable, s.fallback.texture, 0)
        end
        if s.arms then SetPedComponentVariation(ped, 3, s.arms.drawable, s.arms.texture, 0) end
        if s.undershirt then SetPedComponentVariation(ped, 8, s.undershirt.drawable, s.undershirt.texture, 0) end
        return streamed
    end

    local warned = false
    function Slots.WarnNotStreamed()
        if warned then return end
        warned = true
        print('^3[cv_uglysweaters] The custom sweater isn\'t streamed, wearing the vanilla one. Designs only show in the editor preview until it is. See install/STREAMING.md^7')
    end
end
