
Wearing = {}

local held = { male = {}, female = {} }
local taken = { male = {}, female = {} }

local function acquire(gender, design)
    local h = held[gender][design]
    if h then
        h.count = h.count + 1
        return h.drawable, h.texture
    end
    for _, s in ipairs(Slots.List(gender)) do
        local key = Slots.Key(s.drawable, s.texture)
        if not taken[gender][key] then
            taken[gender][key] = design
            held[gender][design] = { drawable = s.drawable, texture = s.texture, count = 1 }
            return s.drawable, s.texture
        end
    end
end

local function release(gender, design)
    local h = held[gender][design]
    if not h then return end
    h.count = h.count - 1
    if h.count <= 0 then
        taken[gender][Slots.Key(h.drawable, h.texture)] = nil
        held[gender][design] = nil
    end
end

local function publish(src, data)
    Player(src).state:set('cvSweater', data, true)
end

-- second return is true when every slot was taken
function Wear(src, design, gender)
    TakeOff(src)
    local drawable, texture = acquire(gender, design)
    local full = false
    if not drawable then
        drawable, texture, full = Config.Sweater[gender].drawables[1], Slots.PLAIN, true
    end
    local data = { design = not full and design or nil, gender = gender, drawable = drawable, texture = texture, item = design }
    Wearing[src] = data
    publish(src, data)
    return data, full
end

function TakeOff(src)
    local w = Wearing[src]
    if not w then return end
    if w.design then release(w.gender, w.design) end
    Wearing[src] = nil
    publish(src, nil)
end

function WearersOf(design)
    local out = {}
    for src, w in pairs(Wearing) do
        if w.item == design then out[#out + 1] = src end
    end
    return out
end

AddEventHandler('playerDropped', function()
    TakeOff(source)
end)
