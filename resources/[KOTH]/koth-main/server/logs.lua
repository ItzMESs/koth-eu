local img = "https://cdn.discordapp.com/attachments/807265225719808040/813506607828172860/Original_Logo.png"

-- ============================================================
--  Discord webhooks. The links are NOT written here (this repo is
--  public): they are read from webhooks.cfg / server.cfg, e.g.
--      set koth_webhook_connection "https://discord.com/api/webhooks/..."
--      set koth_mapvote_webhook   "https://discord.com/api/webhooks/..."
--  One line per channel; a channel without a line is just not logged.
-- ============================================================
local LOG_TYPES = {
    "connection", "cheat", "connexion-extra", "staff", "money", "skin",
    "ban", "ban-cheat", "unban", "owned", "revive", "ON", "Kill",
    "staffmod", "rent", "report", "admin", "mapvote",
}

local function hookFor(type)
    if type == "mapvote" then
        local v = GetConvar("koth_mapvote_webhook", "")
        if v ~= "" then return v end
    end
    local v = GetConvar("koth_webhook_" .. tostring(type), "")
    if v == "" or v == "X" then return nil end
    return v
end
WebhookFor = hookFor   -- used by mapvote.lua

local function post(url, payload)
    if not url then return end
    PerformHttpRequest(url, function(code, body, headers, err)
        if code ~= 200 and code ~= 204 then
            print(("^1[Logs]^7 Discord webhook failed: HTTP %s %s"):format(tostring(code), tostring(err or "")))
        end
    end, 'POST', json.encode(payload), { ['Content-Type'] = 'application/json' })
end
PostWebhook = post

function SendLog(msg, type)
    post(hookFor(type), {username = type, content = msg, avatar_url = img, tts = false})
end

-- console: which channels have a webhook
RegisterCommand("webhooks", function(source)
    if source ~= 0 then return end
    for _, t in ipairs(LOG_TYPES) do
        print(("  %-16s %s"):format(t, hookFor(t) and "^2set^7" or "^8-^7"))
    end
end, true)

RegisterNetEvent("SendLogs")
AddEventHandler("SendLogs", function(msg,type)
    SendLog(msg, type)
end)

RegisterNetEvent("SendConnectionExtra")
AddEventHandler("SendConnectionExtra", function(source,info)
    local _src = source
    local webhook = hookFor("connexion-extra")
    local discord = GetIdentifierFromIdDiscord(_src)
    local token = GetPlayerToken(_src, 0)
    local test = GetNumPlayerTokens(_src)
    local licences = GetIdentifierFromId(_src)
    TriggerClientEvent("SendUtis",_src,info)

    if not discord then
        for k,v in pairs(info) do
            msg = '**__Id Boutique__** : '..v.id..'\n\n**__Nom__** : ' ..GetPlayerName(_src).. '\n\n**__License__** : '..licences..'\n\n**__Token Player__** : '..token..'\n\n**__Token Player 2__** : '..test..'\n\n**__ID__** : '.._src..'\n\n**__IP__** : ' ..GetPlayerEndpoint(_src).. '\n\n**__Ping__** : ' ..GetPlayerPing(_src)..'\n\n**__Discord__** :null\n\n**__DiscordID__** : null\n\n**__Money__** : ' ..v.money..'\n\n**__Level__** : ' ..v.level..''
        end
    else
        for k,v in pairs(info) do
            msg = '**__Id Boutique__** : '..v.id..'\n\n**__Nom__** : ' ..GetPlayerName(_src).. '\n\n**__License__** : '..licences..'\n\n**__Token Player__** : '..token..'\n\n**__Token Player 2__** : '..test..'\n\n**__ID__** : '.._src..'\n\n**__IP__** : ' ..GetPlayerEndpoint(_src).. '\n\n**__Ping__** : ' ..GetPlayerPing(_src)..'\n\n**__Discord__** : <@' ..discord:gsub("discord:", "")..'>\n\n**__DiscordID__** : '..discord:gsub("discord:", "")..'\n\n**__Money__** : ' ..v.money..'\n\n**__Level__** : ' ..v.level..''
        end
    end


    local content = {
        {
        	["color"] = '16711680', --rosso
            ["title"] = "Kylian Connection extra",
            ["description"] = msg,
            ["footer"] = {
                ["text"] = "© Kylian#9977 - "..os.date("%x %X %p")
                
            }, 
        }
    }
    post(webhook, {username = "Kylian", embeds = content})
end)

RegisterNetEvent("SendLogsBanCheat")
AddEventHandler("SendLogsBanCheat", function(msg)
    local webhook = hookFor("ban-cheat")
    local id = source
    local banid = math.random(1,999)
    local content = {
        {
            ["color"] = '14177041',
            ["title"] = "**DETECTION ["..id.."] ".. GetPlayerName(id) .."** BAN-ID: "..banid,
            ["description"] = msg,
            ["footer"] = {
                ["text"] = "Ban AC",
            },
        }
    }
    post(webhook, {username = "Ban", embeds = content})
    TriggerEvent("Kylian::0909::BanSql:ICheatClient",id, ""..banid.." : Cheat.")
end)


RegisterNetEvent("SendLogsBan")
AddEventHandler("SendLogsBan", function(target,name,banid,msg)
    local webhook = hookFor("ban")
    local id = target
    local content = {
        {
            ["color"] = '14177041',
            ["title"] = "**Ban ["..id.."] ".. name .."** BAN-ID: "..banid,
            ["description"] = msg,
            ["footer"] = {
                ["text"] = "Ban",
            },
        }
    }
    post(webhook, {username = "Ban", embeds = content})
end)

RegisterNetEvent("SendLogsUnban")
AddEventHandler("SendLogsUnban", function(msg)
    local webhook = hookFor("unban")
    local id = target
    local content = {
        {
            ["color"] = '14177041',
            ["title"] = "**UNBAN**",
            ["description"] = msg,
            ["footer"] = {
                ["text"] = "UNBAN",
            },
        }
    }
    post(webhook, {username = "Unban", embeds = content})
end)
