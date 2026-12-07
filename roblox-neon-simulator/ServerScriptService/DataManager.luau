--[[
	DataManager — ModuleScript
	Emplacement : ServerScriptService > DataManager

	Charge et sauvegarde les données des joueurs avec DataStoreService.
	- Chaque appel au DataStore est protégé par pcall et retenté 3 fois.
	- Si le chargement échoue (panne Roblox, ou Studio sans accès aux API), le joueur peut jouer,
	  mais sa partie N'EST PAS sauvegardée : on n'écrase jamais ses vraies données par une partie vide.
	- Sauvegardes : automatique toutes les 2 minutes, au départ du joueur (PlayerRemoving)
	  et à l'arrêt du serveur (BindToClose) — ces deux derniers sont branchés dans GameServer.
]]

local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local GameConfig = require(ReplicatedStorage:WaitForChild("GameConfig"))

local DataManager = {}

local MAX_RETRIES = 3

-- Toutes les données d'un joueur sont des nombres entiers
export type PlayerData = { [string]: number }

type Profile = {
	Key: string,
	UserId: number,
	Data: PlayerData,
	CanSave: boolean, -- false si le chargement a échoué : on ne sauvegarde pas (protection des vraies données)
	IsSaving: boolean, -- une seule écriture à la fois par joueur
}

-- Données d'un nouveau joueur
local DEFAULT_DATA: PlayerData = {
	Coins = 0,
	Energy = 0,
	PowerLevel = 1,
	BagLevel = 1,
	Rebirths = 0,
	TotalMined = 0,
}

local profiles: { [Player]: Profile } = {}
local pendingSaves = 0 -- sauvegardes de départ en cours (BindToClose attend qu'elles soient finies)

-- GetDataStore échoue si la place n'a jamais été publiée : on le protège aussi par pcall
local store: DataStore? = nil
do
	local ok, result = pcall(function()
		return DataStoreService:GetDataStore(GameConfig.DATASTORE_NAME)
	end)
	if ok then
		store = result
	else
		warn("[DataManager] DataStore inaccessible, la sauvegarde est désactivée : " .. tostring(result))
	end
end

-- Nettoie des données lues dans le DataStore : champs manquants, mauvais types, valeurs absurdes
local function sanitize(raw: any): PlayerData
	local data: PlayerData = table.clone(DEFAULT_DATA)
	if type(raw) == "table" then
		for key in DEFAULT_DATA do
			local value = raw[key]
			-- value == value élimine NaN ; on refuse aussi l'infini
			if type(value) == "number" and value == value and math.abs(value) ~= math.huge then
				data[key] = math.max(math.floor(value), 0)
			end
		end
	end
	data.PowerLevel = math.clamp(data.PowerLevel, 1, GameConfig.MAX_LEVEL)
	data.BagLevel = math.clamp(data.BagLevel, 1, GameConfig.MAX_LEVEL)
	data.Energy = math.min(data.Energy, GameConfig.GetBagCapacity(data.BagLevel, data.Rebirths))
	return data
end

-- Charge les données d'un joueur.
-- Renvoie (données, sauvegardeActive), ou (nil, false) si le joueur est parti pendant le chargement.
function DataManager.Load(player: Player): (PlayerData?, boolean)
	local key = "Player_" .. player.UserId
	local raw: any = nil
	local loaded = false

	local dataStore = store
	if dataStore then
		for attempt = 1, MAX_RETRIES do
			local ok, result = pcall(function()
				return dataStore:GetAsync(key)
			end)
			if ok then
				raw = result
				loaded = true
				break
			end
			local message = tostring(result)
			warn(string.format("[DataManager] Chargement raté pour %s (essai %d/%d) : %s", player.Name, attempt, MAX_RETRIES, message))
			-- Studio sans accès aux API, ou place jamais publiée : inutile de réessayer (voir le README)
			if string.find(message, "StudioAccessToApisNotAllowed", 1, true) or string.find(message, "publish", 1, true) then
				break
			end
			if attempt < MAX_RETRIES then
				task.wait(attempt * 2)
			end
		end
	end

	-- Le joueur a quitté pendant le chargement : on ne garde rien en mémoire
	if player.Parent ~= Players then
		return nil, false
	end

	local profile: Profile = {
		Key = key,
		UserId = player.UserId,
		Data = sanitize(raw),
		CanSave = loaded,
		IsSaving = false,
	}
	profiles[player] = profile
	return profile.Data, loaded
end

-- Données en mémoire d'un joueur (nil tant qu'elles ne sont pas chargées)
function DataManager.Get(player: Player): PlayerData?
	local profile = profiles[player]
	return if profile then profile.Data else nil
end

-- Écrit une copie des données dans le DataStore (3 essais). Renvoie true si c'est enregistré.
local function saveProfile(profile: Profile): boolean
	local dataStore = store
	if not dataStore or not profile.CanSave then
		return false
	end

	-- Une seule écriture à la fois : la suivante attend, puis part avec les données les plus récentes
	while profile.IsSaving do
		task.wait(0.1)
	end
	profile.IsSaving = true

	local snapshot = table.clone(profile.Data) -- copie figée au moment de la sauvegarde
	local saved = false
	for attempt = 1, MAX_RETRIES do
		local ok, err = pcall(function()
			dataStore:UpdateAsync(profile.Key, function()
				-- 2e valeur : l'UserId du joueur (la clé reste rattachée à lui, utile pour les demandes RGPD)
				return snapshot, { profile.UserId }
			end)
		end)
		if ok then
			saved = true
			break
		end
		warn(string.format("[DataManager] Sauvegarde ratée (%s, essai %d/%d) : %s", profile.Key, attempt, MAX_RETRIES, tostring(err)))
		if attempt < MAX_RETRIES then
			task.wait(attempt * 2)
		end
	end

	profile.IsSaving = false
	return saved
end

-- Sauvegarde puis oublie le joueur (quand il quitte, ou à l'arrêt du serveur).
-- Un 2e appel pour le même joueur ne fait rien : le profil est retiré tout de suite.
function DataManager.SaveAndRelease(player: Player)
	local profile = profiles[player]
	if not profile then
		return
	end
	profiles[player] = nil
	pendingSaves += 1
	local ok, err = pcall(saveProfile, profile)
	pendingSaves -= 1
	if not ok then
		warn("[DataManager] Erreur inattendue pendant la sauvegarde : " .. tostring(err))
	end
end

-- Sauvegarde automatique de tous les joueurs (protège la progression si le serveur plante)
function DataManager.StartAutoSave()
	task.spawn(function()
		while true do
			task.wait(GameConfig.AUTOSAVE_INTERVAL)
			for _, profile in profiles do
				if not profile.IsSaving then
					task.spawn(saveProfile, profile)
				end
			end
		end
	end)
end

-- Arrêt du serveur : sauvegarde tout le monde en parallèle et attend la fin
-- (25 s au maximum : Roblox coupe BindToClose au bout de 30 s)
function DataManager.SaveAllOnClose()
	local remaining = {}
	for player in profiles do
		table.insert(remaining, player)
	end
	for _, player in remaining do
		task.spawn(DataManager.SaveAndRelease, player)
	end
	local deadline = os.clock() + 25
	while pendingSaves > 0 and os.clock() < deadline do
		task.wait(0.1)
	end
end

return DataManager
