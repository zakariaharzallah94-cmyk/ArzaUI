--[[
	GameConfig — ModuleScript
	Emplacement : ReplicatedStorage > GameConfig

	Réglages et formules PARTAGÉS par le serveur et le client.
	- Le serveur s'en sert pour VALIDER (prix, capacité du sac, gains, portée de minage).
	- Le client s'en sert seulement pour AFFICHER (prix de la boutique, barre d'énergie…).
	Pour équilibrer le jeu, on ne modifie que ce fichier.
]]

local GameConfig = {}

-- Nom du jeu (affiché sur le panneau d'accueil)
GameConfig.GAME_NAME = "NÉON SIMULATOR"

-- ⛏️ Minage
GameConfig.MINE_COOLDOWN = 0.2 -- secondes entre deux coups (5 coups/s au maximum, contrôlé par le serveur)
GameConfig.MINE_BURST = 3 -- coups « d'avance » tolérés par le serveur (gigue du réseau)
GameConfig.MINE_RANGE = 14 -- distance maximale (studs, à plat) entre le joueur et un cristal

-- 💰 Vente
GameConfig.SELL_PRICE = 1 -- pièces gagnées par point d'énergie vendu
GameConfig.SELL_RADIUS = 9 -- rayon de la zone de vente (studs)

-- 🛒 Améliorations
GameConfig.MAX_LEVEL = 30

-- 🔄 Rebirth
GameConfig.REBIRTH_BASE_COST = 500 -- prix du 1er rebirth (mets 50 pour tester plus vite)
GameConfig.REBIRTH_COST_GROWTH = 2.5 -- chaque rebirth suivant coûte ×2,5

-- 💾 Sauvegarde
GameConfig.DATASTORE_NAME = "NeonSimulator_PlayerData_v1" -- changer ce nom = tout le monde repart de zéro
GameConfig.AUTOSAVE_INTERVAL = 120 -- secondes entre deux sauvegardes automatiques

-- 🎨 Couleurs néon
GameConfig.Colors = {
	Night = Color3.fromRGB(12, 9, 28),
	Panel = Color3.fromRGB(24, 17, 52),
	Cyan = Color3.fromRGB(0, 234, 255),
	Magenta = Color3.fromRGB(255, 46, 196),
	Violet = Color3.fromRGB(140, 82, 255),
	Yellow = Color3.fromRGB(255, 214, 10),
	Green = Color3.fromRGB(57, 255, 136),
	Red = Color3.fromRGB(255, 70, 90),
	Grey = Color3.fromRGB(88, 84, 120),
	White = Color3.fromRGB(255, 255, 255),
	Ink = Color3.fromRGB(10, 6, 25),
}

GameConfig.CrystalColors = {
	GameConfig.Colors.Cyan,
	GameConfig.Colors.Magenta,
	GameConfig.Colors.Violet,
	GameConfig.Colors.Yellow,
}

--------------------------------------------------------------------------------
-- Formules (elles renvoient toutes des nombres entiers)
--------------------------------------------------------------------------------

-- Multiplicateur gagné grâce aux rebirths : ×1, ×2, ×3…
function GameConfig.GetMultiplier(rebirths: number): number
	return 1 + rebirths
end

-- Énergie gagnée à chaque coup de pioche
function GameConfig.GetEnergyPerHit(powerLevel: number, rebirths: number): number
	return powerLevel * GameConfig.GetMultiplier(rebirths)
end

-- Capacité du sac (quand il est plein, il faut aller vendre)
function GameConfig.GetBagCapacity(bagLevel: number, rebirths: number): number
	return math.floor(20 * 1.5 ^ (bagLevel - 1)) * GameConfig.GetMultiplier(rebirths)
end

-- Prix du prochain rebirth
function GameConfig.GetRebirthCost(rebirths: number): number
	return math.floor(GameConfig.REBIRTH_BASE_COST * GameConfig.REBIRTH_COST_GROWTH ^ rebirths)
end

-- Améliorations vendues dans la boutique (l'ordre de la liste = l'ordre d'affichage).
-- DataKey = le champ des données du joueur qui stocke le niveau de l'amélioration.
GameConfig.Upgrades = {
	{
		Id = "Power",
		DataKey = "PowerLevel",
		Name = "Puissance",
		Icon = "⛏️",
		BaseCost = 15,
		CostGrowth = 1.55,
		EffectLabel = "⚡/coup",
		GetEffect = function(level: number, rebirths: number): number
			return GameConfig.GetEnergyPerHit(level, rebirths)
		end,
	},
	{
		Id = "Bag",
		DataKey = "BagLevel",
		Name = "Sac",
		Icon = "🎒",
		BaseCost = 20,
		CostGrowth = 1.6,
		EffectLabel = "de capacité",
		GetEffect = function(level: number, rebirths: number): number
			return GameConfig.GetBagCapacity(level, rebirths)
		end,
	},
}

-- Retrouve une amélioration par son Id ("Power", "Bag") ; renvoie nil si l'Id n'existe pas
function GameConfig.GetUpgrade(id: string)
	for _, upgrade in GameConfig.Upgrades do
		if upgrade.Id == id then
			return upgrade
		end
	end
	return nil
end

-- Prix pour passer du niveau `level` au niveau `level + 1`
function GameConfig.GetUpgradeCost(upgrade, level: number): number
	return math.floor(upgrade.BaseCost * upgrade.CostGrowth ^ (level - 1))
end

-- Affichage court des grands nombres : 950 → "950", 1 250 → "1,2K", 3 400 000 → "3,4M"
local SUFFIXES = { "K", "M", "B", "T", "Qa", "Qi" }

function GameConfig.FormatNumber(value: number): string
	value = math.floor(value)
	if value < 1000 then
		return tostring(value)
	end
	local index = 0
	local scaled = value
	while scaled >= 1000 and index < #SUFFIXES do
		scaled /= 1000
		index += 1
	end
	local text
	if scaled < 100 then
		text = string.format("%.1f", math.floor(scaled * 10) / 10)
		text = string.gsub(text, "%.0$", "") -- "12.0" → "12"
		text = string.gsub(text, "%.", ",") -- virgule à la française : "1.2" → "1,2"
	else
		text = tostring(math.floor(scaled))
	end
	return text .. SUFFIXES[index]
end

return GameConfig
