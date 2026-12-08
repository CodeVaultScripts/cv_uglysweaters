-- Config.Locale picks the language. To add one copy shared/en.lua, rename Locales['en'],
-- translate it and add the file to fxmanifest. Missing keys fall back to English.

Locales = Locales or {}

local function lang() return Locales[Config.Locale or 'en'] or {} end
local function en() return Locales.en or {} end

function L(key, vars)
    local s = lang()[key] or en()[key]
    if not s then return key end
    if vars then
        s = s:gsub('{([%w_]+)}', function(k)
            local v = vars[k]
            return v ~= nil and tostring(v) or '{' .. k .. '}'
        end)
    end
    return s
end

function UiStrings()
    local out = {}
    for k, v in pairs(en()) do out[k] = v end
    for k, v in pairs(lang()) do out[k] = v end
    return out
end
