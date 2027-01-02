--[[
	GameServer — Script
	Emplacement : ServerScriptService > GameServer

	Le « cerveau » du jeu, côté serveur :
	1. construit la map (MapBuilder) et crée les RemoteEvents dans ReplicatedStorage > Remotes ;
	2. charge les données de chaque joueur (DataManager) et les publie (classement + attributs du joueur) ;
	3. VALIDE chaque demande des clients : le client demande, le serveur vérifie tout et décide
	   (vivant ? près d'un cristal ? pas trop vite ? assez de pièces ? niveau max ? place dans le sac ?) ;
	4. vend l'énergie des joueurs qui se tiennent sur la zone verte ;
	5. sauvegarde au départ (PlayerRemoving), à l'arrêt du serveur (BindToClose) et toutes les 2 minutes.
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerScriptService = game:GetService("ServerScriptService")

local GameConfig = require(ReplicatedStorage:WaitForChild("GameConfig"))
local DataManager = require(ServerScriptService:WaitForChild("DataManager"))
local MapBuilder = require(ServerScriptService:WaitForChild("MapBuilder"))

type PlayerData = { [string]: number }

-- Marge côté serveur : la position du joueur arrive avec un peu de retard (latence du réseau)
local MINE_RANGE_TOLERANCE = 3
local SELL_CHECK_INTERVAL = 0.25 -- secondes entre deux vérifications de la zone de vente
local ACTION_COOLDOWN = 0.25 -- délai minimum entre deux achats / rebirths d'un même joueur

-- Données recopiées dans les attributs du joueur (l'interface du client les lit)
local SYNCED_KEYS = { "Coins", "Energy", "PowerLevel", "BagLevel", "Rebirths" }

--------------------------------------------------------------------------------
-- 1) La map et les RemoteEvents
--------------------------------------------------------------------------------
local map = MapBuilder.Build()
local sellPadPosition = map.SellPad.Position
local crystals: { Model } = map.Crystals

-- On recrée toujours le dossier Remotes (évite les doublons ou un dossier fait à la main avec des erreurs)
local oldRemotes = ReplicatedStorage:FindFirstChild("Remotes")
if oldRemotes then
	oldRemotes:Destroy()
end
local remotesFolder = Instance.new("Folder")
remotesFolder.Name = "Remotes"

local function createRemote(name: string): RemoteEvent
	local remote = Instance.new("RemoteEvent")
	remote.Name = name
	remote.Parent = remotesFolder
	return remote
end

-- Client → serveur : des DEMANDES, que le serveur vérifie avant d'agir
local mineRequest = createRemote("MineRequest") -- « je donne un coup de pioche »
local buyUpgradeRequest = createRemote("BuyUpgrade") -- « je veux acheter l'amélioration X »
local rebirthRequest = createRemote("RebirthRequest") -- « je veux faire un rebirth »
-- Serveur → client : uniquement de l'affichage
local notifyRemote = createRemote("Notify") -- (texte, genre) → petite notification
local feedbackRemote = createRemote("Feedback") -- (genre, montant, cristal) → effets visuels

remotesFolder.Parent = ReplicatedStorage

--------------------------------------------------------------------------------
-- 2) Outils
--------------------------------------------------------------------------------
local statValues: { [Player]: { Coins: IntValue, Rebirths: IntValue } } = {}
local mineTokens: { [Player]: number } = {}
local mineLastTime: { [Player]: number } = {}
local lastActionTime: { [Player]: number } = {}

local function notify(player: Player, text: string, kind: string)
	notifyRemote:FireClient(player, text, kind)
end

-- Publie les données : attributs du joueur (lus par l'interface) + classement en haut à droite
local function syncPlayer(player: Player, data: PlayerData)
	for _, key in SYNCED_KEYS do
		player:SetAttribute(key, data[key])
	end
	local stats = statValues[player]
	if stats then
		stats.Coins.Value = data.Coins
		stats.Rebirths.Value = data.Rebirths
	end
end

-- Renvoie la HumanoidRootPart si le joueur a un personnage vivant, sinon nil
local function getAliveRoot(player: Player): BasePart?
	local character = player.Character
	if not character then
		return nil
	end
	local humanoid = character:FindFirstChildOfClass("Humanoid")
	local root = character:FindFirstChild("HumanoidRootPart")
	if humanoid and humanoid.Health > 0 and root and root:IsA("BasePart") then
		return root
	end
	return nil
end

-- Cristal le plus proche à portée de minage (distance mesurée à plat), ou nil
local function findCrystalNear(position: Vector3): Model?
	local maxDistance = GameConfig.MINE_RANGE + MINE_RANGE_TOLERANCE
	local nearest: Model? = nil
	local nearestDistance = math.huge
	for _, crystal in crystals do
		local base = crystal.PrimaryPart
		if base then
			local offset = base.Position - position
			local flatDistance = Vector3.new(offset.X, 0, offset.Z).Magnitude
			if flatDistance <= maxDistance and math.abs(offset.Y) <= 15 and flatDistance < nearestDistance then
				nearest = crystal
				nearestDistance = flatDistance
			end
		end
	end
	return nearest
end

-- Anti-triche « seau de jetons » : 1 jeton toutes les MINE_COOLDOWN secondes, MINE_BURST jetons au maximum.
-- Un client modifié qui envoie 100 coups par seconde n'en voit passer que 5 par seconde.
local function consumeMineToken(player: Player): boolean
	local now = os.clock()
	local last = mineLastTime[player] or now
	local tokens = (mineTokens[player] or GameConfig.MINE_BURST) + (now - last) / GameConfig.MINE_COOLDOWN
	tokens = math.min(tokens, GameConfig.MINE_BURST)
	mineLastTime[player] = now
	if tokens < 1 then
		mineTokens[player] = tokens
		return false
	end
	mineTokens[player] = tokens - 1
	return true
end

-- Anti-spam des achats et des rebirths
local function actionAllowed(player: Player): boolean
	local now = os.clock()
	if now - (lastActionTime[player] or 0) < ACTION_COOLDOWN then
		return false
	end
	lastActionTime[player] = now
	return true
end

-- Le joueur est-il debout sur la zone de vente ?
local function isOnSellPad(position: Vector3): boolean
	local offset = position - sellPadPosition
	local flatDistance = Vector3.new(offset.X, 0, offset.Z).Magnitude
	return flatDistance <= GameConfig.SELL_RADIUS + 1 and offset.Y > -2 and offset.Y < 12
end

--------------------------------------------------------------------------------
-- 3) Les demandes des clients (le serveur vérifie TOUT)
--------------------------------------------------------------------------------

-- ⛏️ Coup de pioche : aucun argument n'est lu, le serveur retrouve lui-même le cristal
mineRequest.OnServerEvent:Connect(function(player: Player)
	local data = DataManager.Get(player)
	if not data then
		return -- données pas encore chargées
	end
	if not consumeMineToken(player) then
		return -- trop rapide : on ignore
	end
	local root = getAliveRoot(player)
	if not root then
		return
	end
	local crystal = findCrystalNear(root.Position)
	if not crystal then
		return -- trop loin de tout cristal
	end

	local capacity = GameConfig.GetBagCapacity(data.BagLevel, data.Rebirths)
	local room = capacity - data.Energy
	if room <= 0 then
		feedbackRemote:FireClient(player, "Full", 0)
		return
	end

	local gain = math.min(GameConfig.GetEnergyPerHit(data.PowerLevel, data.Rebirths), room)
	data.Energy += gain
	data.TotalMined += gain
	syncPlayer(player, data)
	feedbackRemote:FireClient(player, "Mine", gain, crystal)
end)

-- 🛒 Achat d'une amélioration : le client n'envoie que son nom, le serveur calcule le prix
buyUpgradeRequest.OnServerEvent:Connect(function(player: Player, upgradeId: any)
	if typeof(upgradeId) ~= "string" then
		return -- argument invalide (client modifié)
	end
	local data = DataManager.Get(player)
	if not data or not actionAllowed(player) then
		return
	end
	local upgrade = GameConfig.GetUpgrade(upgradeId)
	if not upgrade then
		return -- amélioration inconnue
	end

	local level = data[upgrade.DataKey]
	if level >= GameConfig.MAX_LEVEL then
		notify(player, "🔒 Niveau maximum atteint !", "Error")
		return
	end
	local cost = GameConfig.GetUpgradeCost(upgrade, level)
	if data.Coins < cost then
		notify(player, "💰 Il te manque " .. GameConfig.FormatNumber(cost - data.Coins) .. " pièces", "Error")
		return
	end

	data.Coins -= cost
	data[upgrade.DataKey] = level + 1
	syncPlayer(player, data)
	notify(player, string.format("%s %s : niveau %d !", upgrade.Icon, upgrade.Name, level + 1), "Success")
end)

-- 🔄 Rebirth : on repart de zéro, mais tous les gains sont multipliés
rebirthRequest.OnServerEvent:Connect(function(player: Player)
	local data = DataManager.Get(player)
	if not data or not actionAllowed(player) then
		return
	end
	local cost = GameConfig.GetRebirthCost(data.Rebirths)
	if data.Coins < cost then
		notify(player, "💰 Il te manque " .. GameConfig.FormatNumber(cost - data.Coins) .. " pièces pour le rebirth", "Error")
		return
	end

	data.Rebirths += 1
	data.Coins = 0
	data.Energy = 0
	data.PowerLevel = 1
	data.BagLevel = 1
	syncPlayer(player, data)
	notify(player, string.format("🔄 REBIRTH ! Tous tes gains sont maintenant ×%d", GameConfig.GetMultiplier(data.Rebirths)), "Success")
	feedbackRemote:FireClient(player, "Rebirth", data.Rebirths)
end)

--------------------------------------------------------------------------------
-- 4) Vente automatique sur la zone verte
--------------------------------------------------------------------------------
task.spawn(function()
	while true do
		task.wait(SELL_CHECK_INTERVAL)
		for _, player in Players:GetPlayers() do
			local data = DataManager.Get(player)
			if data and data.Energy > 0 then
				local root = getAliveRoot(player)
				if root and isOnSellPad(root.Position) then
					local earned = data.Energy * GameConfig.SELL_PRICE
					data.Coins += earned
					data.Energy = 0
					syncPlayer(player, data)
					feedbackRemote:FireClient(player, "Sell", earned)
				end
			end
		end
	end
end)

--------------------------------------------------------------------------------
-- 5) Arrivée, départ, sauvegardes
--------------------------------------------------------------------------------
local function onPlayerAdded(player: Player)
	-- Classement affiché en haut à droite (le dossier doit s'appeler exactement « leaderstats »)
	local leaderstats = Instance.new("Folder")
	leaderstats.Name = "leaderstats"
	local coinsValue = Instance.new("IntValue")
	coinsValue.Name = "Pièces"
	coinsValue.Parent = leaderstats
	local rebirthsValue = Instance.new("IntValue")
	rebirthsValue.Name = "Rebirths"
	rebirthsValue.Parent = leaderstats
	leaderstats.Parent = player
	statValues[player] = { Coins = coinsValue, Rebirths = rebirthsValue }

	local data, saveEnabled = DataManager.Load(player)
	if not data then
		return -- le joueur est parti pendant le chargement
	end
	syncPlayer(player, data)
	player:SetAttribute("SaveEnabled", saveEnabled)
	player:SetAttribute("DataLoaded", true) -- le client affiche l'interface et autorise le minage
end

Players.PlayerAdded:Connect(onPlayerAdded)
-- Joueurs déjà présents si ce script a démarré après eux (cas rare, surtout en Studio)
for _, player in Players:GetPlayers() do
	task.spawn(onPlayerAdded, player)
end

Players.PlayerRemoving:Connect(function(player: Player)
	statValues[player] = nil
	mineTokens[player] = nil
	mineLastTime[player] = nil
	lastActionTime[player] = nil
	DataManager.SaveAndRelease(player)
end)

-- Arrêt du serveur (mise à jour, dernier joueur parti, bouton Stop de Studio) : on sauvegarde tout le monde
game:BindToClose(function()
	DataManager.SaveAllOnClose()
end)

DataManager.StartAutoSave()
