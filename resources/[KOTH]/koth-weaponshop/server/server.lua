-- ============================================================
--  Rent / spawn an item. The server decides the price (from
--  ConfigWeapon.lua), checks the level and takes the money itself.
--  Nothing the client sends about price or ownership is trusted.
-- ============================================================
local function num(v)
    if v == nil or v == "" or tostring(v):lower() == "free" then return 0 end
    return tonumber(v) or 0
end

local function levelFromExp(exp)
    exp = tonumber(exp) or 0
    return math.floor((-950 + math.sqrt(902500 + 200 * math.max(0, tonumber(exp) or 0))) / 100 + 1e-9) + 1
end

-- best matching shop item for this id (cheapest one the player can use)
local function findItem(id, cat, wrap, level)
    local best
    for _, it in pairs(_items or {}) do
        if it.id == id and it.cat == cat and (cat ~= "weapon" or it.wrap == wrap) and (tonumber(it.lvl) or 0) <= level then
            if not best or num(it.rent) < num(best.rent) then best = it end
        end
    end
    return best
end
ShopFindItem = findItem

local function give(src, kind, id, class)
    if kind == "vehicule" then
        TriggerClientEvent("koth-main:createcar", src, "fzeqzef5ef5z4f411zq4f4qz1fe", id)
    else
        local hash = GetHashKey(id)
        if class == "primary" then
            TriggerClientEvent("ReturnClientWeapon", src, hash, class, { primary = id })
        elseif class == "secondary" then
            TriggerClientEvent("ReturnClientWeapon", src, hash, class, { secondary = id })
        elseif class == "throwable" then
            TriggerClientEvent("ReturnClientWeapon", src, hash, class, { throwable = id })
        end
    end
end

local lastGet = {}

RegisterNetEvent("Koth-GetItem")
AddEventHandler("Koth-GetItem", function(_, kind, id, _, class)
    local src = source
    if kind ~= "vehicule" and kind ~= "weapon" then return end
    if type(id) ~= "string" then return end
    -- a few requests per second at most (loadout rebuy sends 3 at once)
    local now = GetGameTimer()
    lastGet[src] = lastGet[src] or {}
    local recent = 0
    for i = #lastGet[src], 1, -1 do
        if now - lastGet[src][i] < 2000 then recent = recent + 1 else table.remove(lastGet[src], i) end
    end
    if recent >= 4 then return end
    table.insert(lastGet[src], now)

    local identifier = GetIdentifierFromId(src)
    if not identifier then return end
    MySQL.Async.fetchAll('SELECT exp, money FROM player WHERE license1 = @l', { ['@l'] = identifier }, function(p)
        if not p or not p[1] then return end
        local level = levelFromExp(p[1].exp)
        local item = findItem(id, kind, class, level)
        if not item then
            TriggerClientEvent("KOTH-Plus:Notify", src, "You can't take this item yet.", "error")
            return
        end
        MySQL.Async.fetchAll('SELECT id FROM owned_weapons WHERE license = @l AND id = @id LIMIT 1', { ['@l'] = identifier, ['@id'] = id }, function(owned)
            local cost = (owned and owned[1]) and 0 or num(item.rent)
            if cost <= 0 then
                give(src, kind, id, class)
                TriggerEvent("SendLogs", ("Player %s took %s"):format(GetPlayerName(src) or src, id), "rent")
                return
            end
            MySQL.Async.execute('UPDATE player SET money = money - @c WHERE license1 = @l AND money >= @c', { ['@c'] = cost, ['@l'] = identifier }, function(changed)
                if changed and changed > 0 then
                    give(src, kind, id, class)
                    TriggerEvent("SendLogs", ("Player %s rented %s for $%d"):format(GetPlayerName(src) or src, id, cost), "rent")
                else
                    TriggerClientEvent("KOTH-Plus:Notify", src, "Not enough money!", "error")
                end
            end)
        end)
    end)
end)

AddEventHandler("playerDropped", function() lastGet[source] = nil end)

RegisterNetEvent("Koth-Refreh")
AddEventHandler("Koth-Refreh", function() 
    TriggerClientEvent("Koth-Refreh",source,_type,_items)
 end)


 function GetIdentifierFromId(source, identifier)
    identifier = identifier or 'license:'
    local identifiers = GetPlayerIdentifiers(tonumber(source))

    for i = 1, #identifiers, 1 do
        if string.sub(identifiers[i], 1, string.len(identifier)) == identifier then
            return identifiers[i]
        end
    end
return false
end
 
RegisterNetEvent("Koth-RefrehOwned")
AddEventHandler("Koth-RefrehOwned", function()
    local _src = source
    local identifier = GetIdentifierFromId(_src)
    MySQL.Async.fetchAll('SELECT * FROM owned_weapons WHERE license = @identifier', {
        ['@identifier'] = identifier
    }, function(resulte)
        TriggerClientEvent("Koth-RefrehOwned",_src,resulte)
    end)
end)

-- Old event: the client used to tell the server how much to take.
-- Payment now happens on the server (Koth-GetItem / Koth:AddOwned),
-- so this does nothing. Kept so old clients don't error.
RegisterNetEvent("Koth-RemoveMoney")
AddEventHandler("Koth-RemoveMoney", function() end)

 
RegisterNetEvent("Koth-GetLevel")
AddEventHandler("Koth-GetLevel", function()
    local _src = source
    local identifier = GetIdentifierFromId(_src)
    MySQL.Async.fetchAll('SELECT * FROM player WHERE license1 = @identifier', {
        ['@identifier'] = identifier
    }, function(resulte)
        TriggerClientEvent("Koth-GetLevel",_src,resulte)
    end)
end)

Whitl = {
    [GetHashKey("scorcher")] = true,
    [GetHashKey("rancherxl")] = true,
    [GetHashKey("rebel")] = true,
    [GetHashKey("blazer")] = true,
    [GetHashKey("sanchez2")] = true,
    [GetHashKey("dune")] = true,
    [GetHashKey("crusader")] = true,
    [GetHashKey("m939")] = true,
    [GetHashKey("policet")] = true,
    [GetHashKey("rumpo3")] = true,
    [GetHashKey("wastelander")] = true,
    [GetHashKey("fbi2")] = true,
    [GetHashKey("guardian")] = true,
    [GetHashKey("dune3")] = true,
    [GetHashKey("bf400")] = true,
    [GetHashKey("technical3")] = true,
    [GetHashKey("gurkha")] = true,
    [GetHashKey("baller5")] = true,
    [GetHashKey("xls2")] = true,
    [GetHashKey("cog552")] = true,
    [GetHashKey("schafter5")] = true,
    [GetHashKey("unarm")] = true,
    [GetHashKey("barrage")] = true,
    [GetHashKey("stryker")] = true,
    [GetHashKey("insurgent3")] = true,
    [GetHashKey("insurgent")] = true,
    [GetHashKey("insurgent2")] = true,
    [GetHashKey("dukes2")] = true,
    [GetHashKey("scarab")] = true,
    [GetHashKey("rhino")] = true,
    [GetHashKey("buzzard2")] = true,
    [GetHashKey("haitun")] = true,
    [GetHashKey("annihilator")] = true,
    [GetHashKey("mhx")] = true,
    [GetHashKey("buzzard")] = true,
    [GetHashKey("cargobob")] = true,
    [GetHashKey("nh90")] = true,
    [GetHashKey("pavehawk")] = true,
    [GetHashKey("valkyrie2")] = true,
    [GetHashKey("pavelow")] = true,
    [GetHashKey("hunter")] = true, 
    [GetHashKey("osprey")] = true,
    [GetHashKey("ahx")] = true,
    [GetHashKey("ah1z")] = true,
    [GetHashKey("oppressor")] = true,
    [GetHashKey("oppressor1")] = true,
    [GetHashKey("oppressor2")] = true,
    [GetHashKey("cuban800")] = true,
    [GetHashKey("vigilante")] = true,
    [GetHashKey("Vagner")] = true,
    [GetHashKey("Voltic2")] = true,
    [GetHashKey("akula")] = true,
    [GetHashKey("brabus500")] = true,
    [GetHashKey("rcbandito")] = true,
    [GetHashKey("strikeforce")] = true,
    [GetHashKey("s_m_y_pilot_01")] = true

}


AddEventHandler("entityCreating", function(entity)
    if DoesEntityExist(entity) then
        if not Whitl[GetEntityModel(entity)] then
            CancelEvent()
        end
    end
end)
