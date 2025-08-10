local Config = {
    toggleKey = "CAPS",  -- Touche pour activer/désactiver rapidement
    menuKey = "L",      -- Touche pour ouvrir le menu
    checkInterval = 100,
    minSpeed = 10,
    maxSpeed = 300,
    tolerance = 5,
    speedOptions = {30, 50, 80, 90, 100, 110, 120, 130, 150, 200}
}

local QBCore = exports['qb-core']:GetCoreObject()
local speedLimiterActive = false
local speedLimit = 0.0
local lastToggleTime = 0
local menuOpen = false

-- Fonctions de conversion
local function MsToKmh(speed) return speed * 3.6 end
local function KmhToMs(speed) return speed / 3.6 end
local function Round(num) return math.floor(num + 0.5) end

-- Mise à jour NUI
local function UpdateUI()
    local ped = PlayerPedId()
    local inVehicle = IsPedInAnyVehicle(ped, false)
    
    SendNUIMessage({
        action = "updateUI",
        active = speedLimiterActive,
        speed = speedLimit,
        visible = inVehicle
    })

    if not inVehicle and speedLimiterActive then
        speedLimiterActive = false
        local veh = GetVehiclePedIsIn(ped, false)
        if veh ~= 0 then
            SetVehicleMaxSpeed(veh, 0.0)
        end
    end
end

-- Gestion du menu NUI
local function ToggleMenu(show)
    menuOpen = show
    SetNuiFocus(show, show)
    SendNUIMessage({
        action = "toggleMenu",
        show = show,
        speeds = Config.speedOptions
    })
end

-- Thread principal de limitation
CreateThread(function()
    while true do
        local ped = PlayerPedId()
        local inVehicle = IsPedInAnyVehicle(ped, false)
        
        if not inVehicle then
            SendNUIMessage({ action = "setVisible", visible = false })
        else
            UpdateUI() 
        end
        
        Wait(1000) 
    end
end)

-- Activation/Désactivation rapide
local function ToggleSpeedLimiter()
    if GetGameTimer() - lastToggleTime < 500 then return end
    lastToggleTime = GetGameTimer()
    
    local ped = PlayerPedId()
    if IsPedInAnyVehicle(ped, false) then
        local veh = GetVehiclePedIsIn(ped, false)
        if GetPedInVehicleSeat(veh, -1) == ped then
            if not speedLimiterActive then
                speedLimit = Round(MsToKmh(GetEntitySpeed(veh)))
                if speedLimit >= Config.minSpeed then
                    speedLimiterActive = true
                    SetVehicleMaxSpeed(veh, KmhToMs(speedLimit))
                    UpdateUI()
                end
            else
                speedLimiterActive = false
                SetVehicleMaxSpeed(veh, 0.0)
                UpdateUI()
            end
        end
    end
end

-- Callbacks NUI
RegisterNUICallback('selectSpeed', function(data, cb)
    speedLimit = Config.speedOptions[data.index + 1] 
    speedLimiterActive = true
    local veh = GetVehiclePedIsIn(PlayerPedId(), false)
    SetVehicleMaxSpeed(veh, KmhToMs(speedLimit))
    ToggleMenu(false)
    cb({})
end)

RegisterNUICallback('closeMenu', function(_, cb)
    ToggleMenu(false)
    cb({})
end)

-- Commandes
RegisterCommand('speedlimiter', ToggleSpeedLimiter, false)
RegisterKeyMapping('speedlimiter', 'Limiteur de vitesse', 'keyboard', Config.toggleKey)

RegisterCommand('speedmenu', function()
    local ped = PlayerPedId()
    if IsPedInAnyVehicle(ped, false) and GetPedInVehicleSeat(GetVehiclePedIsIn(ped, false), -1) == ped then
        ToggleMenu(not menuOpen)
    end
end, false)
RegisterKeyMapping('speedmenu', 'Menu Limiteur', 'keyboard', Config.menuKey)

-- Initialisation
AddEventHandler('onResourceStart', function(resourceName)
    if GetCurrentResourceName() == resourceName then
        UpdateUI()
    end
end)