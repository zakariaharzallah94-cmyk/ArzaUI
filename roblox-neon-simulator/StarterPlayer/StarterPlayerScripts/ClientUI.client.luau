--[[
	ClientUI — LocalScript
	Emplacement : StarterPlayer > StarterPlayerScripts > ClientUI

	Toute l'interface du joueur, créée par code, adaptée au PC comme au mobile :
	- HUD : pièces, multiplicateur de rebirth, barre d'énergie (le sac) ;
	- gros bouton MINER à maintenir : souris, doigt, touche E ou gâchette R2 de la manette ;
	- boutons BOUTIQUE et REBIRTH, avec leurs fenêtres ;
	- notifications, « +5 ⚡ » qui s'envolent, éclats sur le cristal, ligne verte vers la zone de vente.
	Le client n'envoie que des DEMANDES (RemoteEvents) : c'est toujours le serveur qui décide.
	Les nombres affichés viennent des attributs du joueur, écrits par le serveur.
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local StarterGui = game:GetService("StarterGui")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local Workspace = game:GetService("Workspace")

local GameConfig = require(ReplicatedStorage:WaitForChild("GameConfig"))
local Colors = GameConfig.Colors
local formatNumber = GameConfig.FormatNumber

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

-- Les RemoteEvents sont créés par le serveur (GameServer) au démarrage
local remotes = ReplicatedStorage:WaitForChild("Remotes")
local mineRequest = remotes:WaitForChild("MineRequest") :: RemoteEvent
local buyUpgradeRequest = remotes:WaitForChild("BuyUpgrade") :: RemoteEvent
local rebirthRequest = remotes:WaitForChild("RebirthRequest") :: RemoteEvent
local notifyRemote = remotes:WaitForChild("Notify") :: RemoteEvent
local feedbackRemote = remotes:WaitForChild("Feedback") :: RemoteEvent

-- La map est construite par le serveur (MapBuilder)
local map = Workspace:WaitForChild("NeonMap")
local crystalsFolder = map:WaitForChild("Crystals")

-- Pas d'outils dans ce jeu : on cache la barre d'inventaire (elle prendrait la place du bouton MINER)
pcall(function()
	StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Backpack, false)
end)

--------------------------------------------------------------------------------
-- État local (copie des attributs écrits par le serveur)
--------------------------------------------------------------------------------
local TRACKED_KEYS = { "Coins", "Energy", "PowerLevel", "BagLevel", "Rebirths" }
local state: { [string]: number } = { Coins = 0, Energy = 0, PowerLevel = 1, BagLevel = 1, Rebirths = 0 }
local dataLoaded = false
local dirty = true -- true = l'affichage doit être recalculé à la prochaine image
local mineState = "" -- "Loading", "Ready" (près d'un cristal), "Far" (trop loin), "Full" (sac plein)
local lastMineTime = 0
local guideBeam: Beam? = nil

--------------------------------------------------------------------------------
-- Outils pour créer l'interface
--------------------------------------------------------------------------------
local FONT = Font.fromEnum(Enum.Font.FredokaOne)

-- Crée une instance, règle ses propriétés, puis la range dans son parent (en dernier)
local function make(className: string, props: { [string]: any }): any
	local instance = Instance.new(className)
	for key, value in props do
		if key ~= "Parent" then
			(instance :: any)[key] = value
		end
	end
	instance.Parent = props.Parent
	return instance
end

local function addCorner(parent: Instance, radius: number)
	make("UICorner", { CornerRadius = UDim.new(0, radius), Parent = parent })
end

-- Contour : onBorder = true → autour du cadre ; false → autour des lettres
local function addStroke(parent: Instance, color: Color3, thickness: number, onBorder: boolean): UIStroke
	return make("UIStroke", {
		Color = color,
		Thickness = thickness,
		ApplyStrokeMode = if onBorder then Enum.ApplyStrokeMode.Border else Enum.ApplyStrokeMode.Contextual,
		Parent = parent,
	})
end

-- Texte avec un contour sombre (lisible sur n'importe quel fond). Renvoie le texte et son contour.
local function makeText(parent: Instance, text: string, textSize: number, color: Color3, props: { [string]: any }?): (TextLabel, UIStroke)
	local label = make("TextLabel", {
		BackgroundTransparency = 1,
		Size = UDim2.fromScale(1, 1),
		FontFace = FONT,
		Text = text,
		TextSize = textSize,
		TextColor3 = color,
		Parent = parent,
	})
	if props then
		for key, value in props do
			(label :: any)[key] = value
		end
	end
	local stroke = addStroke(label, Colors.Ink, math.clamp(textSize / 14, 1.5, 3), false)
	return label, stroke
end

-- Une seule interface, même si le script est relancé
local oldGui = playerGui:FindFirstChild("NeonUI")
if oldGui then
	oldGui:Destroy()
end

local screenGui = make("ScreenGui", {
	Name = "NeonUI",
	ResetOnSpawn = false, -- l'interface survit à la mort du personnage
	ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets, -- évite l'encoche des téléphones et les boutons Roblox
	ZIndexBehavior = Enum.ZIndexBehavior.Sibling,
	Parent = playerGui,
})

-- L'interface est dessinée pour un écran de référence de 1100 × 620 points ; chaque panneau
-- est ensuite agrandi ou réduit (UIScale) selon l'écran réel : PC, tablette ou téléphone.
local REFERENCE_SIZE = Vector2.new(1100, 620)
local uiScales: { UIScale } = {}
local currentScale = 1

local function addAutoScale(guiObject: GuiObject)
	table.insert(uiScales, make("UIScale", { Parent = guiObject }))
end

-- Mobile (écran tactile) ou PC / console ?
local function isTouchLayout(): boolean
	local ok, result = pcall(function()
		return UserInputService.PreferredInput == Enum.PreferredInput.Touch
	end)
	if ok then
		return result
	end
	return UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
end

--------------------------------------------------------------------------------
-- HUD (en haut au centre) : pièces, multiplicateur, énergie
--------------------------------------------------------------------------------
local hud = make("Frame", {
	Name = "HUD",
	AnchorPoint = Vector2.new(0.5, 0),
	Position = UDim2.new(0.5, 0, 0, 6),
	Size = UDim2.fromOffset(420, 100),
	BackgroundTransparency = 1,
	Parent = screenGui,
})
addAutoScale(hud)

local coinsPill = make("Frame", {
	Name = "Coins",
	AnchorPoint = Vector2.new(0.5, 0),
	Position = UDim2.fromScale(0.5, 0),
	Size = UDim2.fromOffset(270, 54),
	BackgroundColor3 = Colors.Panel,
	BackgroundTransparency = 0.1,
	Parent = hud,
})
addCorner(coinsPill, 27)
addStroke(coinsPill, Colors.Yellow, 3, true)
local coinsLabel = makeText(coinsPill, "💰 0", 32, Colors.Yellow, {
	Position = UDim2.fromOffset(16, 0),
	Size = UDim2.new(1, -90, 1, 0),
	TextXAlignment = Enum.TextXAlignment.Left,
})

local multiplierBadge = make("Frame", {
	Name = "Multiplier",
	AnchorPoint = Vector2.new(1, 0.5),
	Position = UDim2.new(1, -9, 0.5, 0),
	Size = UDim2.fromOffset(64, 36),
	BackgroundColor3 = Colors.Magenta,
	Parent = coinsPill,
})
addCorner(multiplierBadge, 18)
local multiplierLabel = makeText(multiplierBadge, "×1", 24, Colors.White)

local energyBar = make("Frame", {
	Name = "Energy",
	AnchorPoint = Vector2.new(0.5, 0),
	Position = UDim2.new(0.5, 0, 0, 64),
	Size = UDim2.fromOffset(400, 34),
	BackgroundColor3 = Colors.Night,
	BackgroundTransparency = 0.1,
	Parent = hud,
})
addCorner(energyBar, 17)
local energyStroke = addStroke(energyBar, Colors.Cyan, 2.5, true)
local energyFill = make("Frame", {
	Name = "Fill",
	Size = UDim2.fromScale(0, 1),
	BackgroundColor3 = Colors.White, -- blanc : c'est le dégradé (UIGradient) qui donne la couleur
	Parent = energyBar,
})
addCorner(energyFill, 17)
local energyGradient = make("UIGradient", { Color = ColorSequence.new(Colors.Cyan, Colors.Magenta), Parent = energyFill })
local energyLabel = makeText(energyBar, "⚡ 0 / 20", 21, Colors.White, { ZIndex = 2 })

--------------------------------------------------------------------------------
-- Gros bouton MINER (à maintenir)
--------------------------------------------------------------------------------
local mineHolder = make("Frame", {
	Name = "MineButton",
	Size = UDim2.fromOffset(180, 205),
	BackgroundTransparency = 1,
	Parent = screenGui,
})
addAutoScale(mineHolder)

local mineCircle = make("Frame", {
	Name = "Circle",
	AnchorPoint = Vector2.new(0.5, 0),
	Position = UDim2.fromScale(0.5, 0),
	Size = UDim2.fromOffset(150, 150),
	BackgroundColor3 = Colors.White, -- blanc : c'est le dégradé qui donne la couleur
	Parent = mineHolder,
})
make("UICorner", { CornerRadius = UDim.new(0.5, 0), Parent = mineCircle }) -- cercle parfait
local mineStroke = addStroke(mineCircle, Colors.White, 4, true)
local mineGradient = make("UIGradient", { Rotation = 90, Parent = mineCircle })
local mineIcon = makeText(mineCircle, "⛏️", 58, Colors.White, {
	AnchorPoint = Vector2.new(0.5, 0.5),
	Position = UDim2.fromScale(0.5, 0.4),
	Size = UDim2.fromOffset(90, 80),
})
local mineTitle = makeText(mineCircle, "MINER", 28, Colors.White, {
	Position = UDim2.fromScale(0, 0.64),
	Size = UDim2.fromScale(1, 0.26),
})
local mineHint = makeText(mineHolder, "", 17, Colors.White, {
	AnchorPoint = Vector2.new(0.5, 0),
	Position = UDim2.new(0.5, 0, 0, 156),
	Size = UDim2.new(1, 50, 0, 46),
	TextWrapped = true,
})
-- Zone cliquable invisible posée PAR-DESSUS le bouton : elle reçoit la souris et les doigts
local mineHitArea = make("TextButton", {
	Name = "HitArea",
	AnchorPoint = Vector2.new(0.5, 0),
	Position = UDim2.fromScale(0.5, 0),
	Size = UDim2.fromOffset(150, 150),
	BackgroundTransparency = 1,
	Text = "",
	AutoButtonColor = false,
	ZIndex = 10,
	Parent = mineHolder,
})

-- PC : en bas au centre. Mobile : à droite, AU-DESSUS du bouton de saut de Roblox.
local function layoutMineButton()
	if isTouchLayout() then
		local size = screenGui.AbsoluteSize
		local smallScreen = math.min(size.X, size.Y) <= 500
		mineHolder.AnchorPoint = Vector2.new(1, 1)
		mineHolder.Position = if smallScreen then UDim2.new(1, -12, 1, -100) else UDim2.new(1, -36, 1, -225)
	else
		mineHolder.AnchorPoint = Vector2.new(0.5, 1)
		mineHolder.Position = UDim2.new(0.5, 0, 1, -10)
	end
end

--------------------------------------------------------------------------------
-- Menu (à gauche) : BOUTIQUE et REBIRTH
--------------------------------------------------------------------------------
local menu = make("Frame", {
	Name = "Menu",
	AnchorPoint = Vector2.new(0, 0.5),
	Position = UDim2.new(0, 10, 0.5, -20),
	Size = UDim2.fromOffset(104, 222),
	BackgroundTransparency = 1,
	Parent = screenGui,
})
addAutoScale(menu)
make("UIListLayout", { Padding = UDim.new(0, 14), SortOrder = Enum.SortOrder.LayoutOrder, Parent = menu })

local function makeMenuButton(icon: string, text: string, accent: Color3, order: number): TextButton
	local button = make("TextButton", {
		Name = text,
		Size = UDim2.fromOffset(104, 104),
		BackgroundColor3 = Colors.Panel,
		BackgroundTransparency = 0.05,
		AutoButtonColor = true,
		Text = "",
		LayoutOrder = order,
		Parent = menu,
	})
	addCorner(button, 22)
	addStroke(button, accent, 3, true)
	makeText(button, icon, 44, Colors.White, { Position = UDim2.fromOffset(0, 6), Size = UDim2.new(1, 0, 0, 60) })
	makeText(button, text, 16, accent, { Position = UDim2.fromOffset(0, 66), Size = UDim2.new(1, 0, 0, 28) })
	return button
end

local shopButton = makeMenuButton("🛒", "BOUTIQUE", Colors.Magenta, 1)
local rebirthButton = makeMenuButton("🔄", "REBIRTH", Colors.Yellow, 2)

-- Pastille « ! » quand un rebirth est possible
local rebirthBadge = make("Frame", {
	Name = "Badge",
	AnchorPoint = Vector2.new(0.5, 0.5),
	Position = UDim2.new(1, -6, 0, 6),
	Size = UDim2.fromOffset(30, 30),
	BackgroundColor3 = Colors.Red,
	Visible = false,
	ZIndex = 5,
	Parent = rebirthButton,
})
make("UICorner", { CornerRadius = UDim.new(0.5, 0), Parent = rebirthBadge })
makeText(rebirthBadge, "!", 22, Colors.White)

--------------------------------------------------------------------------------
-- Notifications (sous le HUD)
--------------------------------------------------------------------------------
local toastHolder = make("Frame", {
	Name = "Toasts",
	AnchorPoint = Vector2.new(0.5, 0),
	Position = UDim2.new(0.5, 0, 0, 108), -- juste sous la barre d'énergie, à la même échelle que le HUD
	Size = UDim2.fromOffset(600, 200),
	BackgroundTransparency = 1,
	Parent = hud,
})
make("UIListLayout", {
	HorizontalAlignment = Enum.HorizontalAlignment.Center,
	Padding = UDim.new(0, 6),
	SortOrder = Enum.SortOrder.LayoutOrder,
	Parent = toastHolder,
})

local TOAST_COLORS = { Success = Colors.Green, Error = Colors.Red, Info = Colors.Cyan }
local toastCounter = 0

local function showToast(text: string, kind: string?)
	toastCounter += 1
	local accent = TOAST_COLORS[kind or "Info"] or Colors.Cyan
	local toast = make("TextLabel", {
		Name = "Toast",
		AutomaticSize = Enum.AutomaticSize.X,
		Size = UDim2.fromOffset(0, 42),
		BackgroundColor3 = Colors.Panel,
		BackgroundTransparency = 0.08,
		FontFace = FONT,
		Text = text,
		TextSize = 22,
		TextColor3 = Colors.White,
		LayoutOrder = toastCounter,
		Parent = toastHolder,
	})
	make("UIPadding", { PaddingLeft = UDim.new(0, 18), PaddingRight = UDim.new(0, 18), Parent = toast })
	addCorner(toast, 21)
	local border = addStroke(toast, accent, 2.5, true)

	-- 4 notifications au maximum : on retire la plus ancienne
	local toasts: { TextLabel } = {}
	for _, child in toastHolder:GetChildren() do
		if child:IsA("TextLabel") then
			table.insert(toasts, child)
		end
	end
	if #toasts > 4 then
		table.sort(toasts, function(a, b)
			return a.LayoutOrder < b.LayoutOrder
		end)
		toasts[1]:Destroy()
	end

	-- Disparition en fondu après 2,6 s
	task.delay(2.6, function()
		if not toast.Parent then
			return
		end
		local info = TweenInfo.new(0.35)
		TweenService:Create(border, info, { Transparency = 1 }):Play()
		local fade = TweenService:Create(toast, info, { BackgroundTransparency = 1, TextTransparency = 1 })
		fade.Completed:Once(function()
			toast:Destroy()
		end)
		fade:Play()
	end)
end

--------------------------------------------------------------------------------
-- Petits textes qui s'envolent (« +5 ⚡ », « +120 💰 ») et grand titre (rebirth)
--------------------------------------------------------------------------------
local random = Random.new()

-- rise > 0 : le texte monte ; rise < 0 : il descend
local function popText(parent: GuiObject, text: string, color: Color3, start: UDim2, rise: number)
	local label, stroke = makeText(parent, text, 30, color, {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = start,
		Size = UDim2.fromOffset(220, 40),
		ZIndex = 20,
	})
	local info = TweenInfo.new(0.75, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
	local goal = start + UDim2.fromOffset(random:NextInteger(-28, 28), -rise)
	TweenService:Create(stroke, info, { Transparency = 1 }):Play()
	local tween = TweenService:Create(label, info, { Position = goal, TextTransparency = 1 })
	tween.Completed:Once(function()
		label:Destroy()
	end)
	tween:Play()
end

local function showSplash(text: string, color: Color3)
	local label, stroke = makeText(screenGui, text, 20, color, {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.36),
		Size = UDim2.fromOffset(900, 110),
		ZIndex = 60,
	})
	stroke.Thickness = 5
	local targetSize = math.floor(72 * currentScale) -- même échelle que le reste de l'interface
	TweenService:Create(label, TweenInfo.new(0.45, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { TextSize = targetSize }):Play()
	task.delay(1.6, function()
		local info = TweenInfo.new(0.4)
		TweenService:Create(stroke, info, { Transparency = 1 }):Play()
		local fade = TweenService:Create(label, info, { TextTransparency = 1 })
		fade.Completed:Once(function()
			label:Destroy()
		end)
		fade:Play()
	end)
end

--------------------------------------------------------------------------------
-- Fenêtres : boutique et rebirth
--------------------------------------------------------------------------------
local modals: { Frame } = {}

local function makeModal(title: string, accent: Color3, height: number): (Frame, Frame)
	local modal = make("Frame", {
		Name = title,
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromOffset(520, height),
		BackgroundColor3 = Colors.Night,
		BackgroundTransparency = 0.04,
		Active = true, -- bloque les clics vers le jeu derrière la fenêtre
		Visible = false,
		ZIndex = 50,
		Parent = screenGui,
	})
	addAutoScale(modal)
	addCorner(modal, 24)
	addStroke(modal, accent, 3, true)
	makeText(modal, title, 34, accent, {
		Position = UDim2.fromOffset(22, 10),
		Size = UDim2.new(1, -90, 0, 54),
		TextXAlignment = Enum.TextXAlignment.Left,
	})
	local closeButton = make("TextButton", {
		Name = "Close",
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.new(1, -14, 0, 14),
		Size = UDim2.fromOffset(46, 46),
		BackgroundColor3 = Colors.Red,
		FontFace = FONT,
		Text = "X",
		TextSize = 26,
		TextColor3 = Colors.White,
		Parent = modal,
	})
	addCorner(closeButton, 14)
	closeButton.Activated:Connect(function()
		modal.Visible = false
	end)
	local content = make("Frame", {
		Name = "Content",
		Position = UDim2.fromOffset(20, 74),
		Size = UDim2.new(1, -40, 1, -90),
		BackgroundTransparency = 1,
		Parent = modal,
	})
	table.insert(modals, modal)
	return modal, content
end

-- Ouvre une fenêtre (et ferme les autres), ou la ferme si elle était déjà ouverte
local function toggleModal(modal: Frame)
	local open = not modal.Visible
	for _, other in modals do
		other.Visible = false
	end
	modal.Visible = open
	dirty = true
end

-- 🛒 Boutique : une ligne par amélioration de GameConfig.Upgrades
local shopModal, shopContent = makeModal("🛒 BOUTIQUE", Colors.Magenta, 340)
make("UIListLayout", { Padding = UDim.new(0, 12), SortOrder = Enum.SortOrder.LayoutOrder, Parent = shopContent })

type ShopRow = { Upgrade: any, Name: TextLabel, Effect: TextLabel, Buy: TextButton }
local shopRows: { ShopRow } = {}

for index, upgrade in GameConfig.Upgrades do
	local row = make("Frame", {
		Name = upgrade.Id,
		Size = UDim2.new(1, 0, 0, 108),
		BackgroundColor3 = Colors.Panel,
		LayoutOrder = index,
		Parent = shopContent,
	})
	addCorner(row, 18)
	addStroke(row, Colors.Violet, 2, true)
	makeText(row, upgrade.Icon, 46, Colors.White, { Position = UDim2.fromOffset(6, 0), Size = UDim2.new(0, 74, 1, 0) })
	local nameLabel = makeText(row, upgrade.Name, 26, Colors.White, {
		Position = UDim2.fromOffset(84, 16),
		Size = UDim2.new(1, -240, 0, 38),
		TextXAlignment = Enum.TextXAlignment.Left,
		RichText = true,
	})
	local effectLabel = makeText(row, "", 20, Colors.Cyan, {
		Position = UDim2.fromOffset(84, 56),
		Size = UDim2.new(1, -240, 0, 32),
		TextXAlignment = Enum.TextXAlignment.Left,
	})
	local buyButton = make("TextButton", {
		Name = "Buy",
		AnchorPoint = Vector2.new(1, 0.5),
		Position = UDim2.new(1, -14, 0.5, 0),
		Size = UDim2.fromOffset(136, 62),
		BackgroundColor3 = Colors.Green,
		FontFace = FONT,
		Text = "",
		TextSize = 24,
		TextColor3 = Colors.Ink,
		Parent = row,
	})
	addCorner(buyButton, 16)
	buyButton.Activated:Connect(function()
		if dataLoaded then
			buyUpgradeRequest:FireServer(upgrade.Id) -- simple demande : le serveur vérifie le prix et le niveau
		end
	end)
	table.insert(shopRows, { Upgrade = upgrade, Name = nameLabel, Effect = effectLabel, Buy = buyButton })
end

-- 🔄 Rebirth
local rebirthModal, rebirthContent = makeModal("🔄 REBIRTH", Colors.Yellow, 360)
local rebirthMultiplierLabel = makeText(rebirthContent, "×1  →  ×2", 46, Colors.Yellow, {
	Size = UDim2.new(1, 0, 0, 56),
})
makeText(rebirthContent, "Tes ⚡ par coup et ton sac sont multipliés", 18, Colors.White, {
	Position = UDim2.fromOffset(0, 56),
	Size = UDim2.new(1, 0, 0, 26),
})
local rebirthBar = make("Frame", {
	Name = "Progress",
	Position = UDim2.fromOffset(0, 92),
	Size = UDim2.new(1, 0, 0, 34),
	BackgroundColor3 = Colors.Panel,
	Parent = rebirthContent,
})
addCorner(rebirthBar, 17)
addStroke(rebirthBar, Colors.Yellow, 2, true)
local rebirthFill = make("Frame", {
	Name = "Fill",
	Size = UDim2.fromScale(0, 1),
	BackgroundColor3 = Colors.Yellow,
	Parent = rebirthBar,
})
addCorner(rebirthFill, 17)
local rebirthBarLabel = makeText(rebirthBar, "0 / 500 💰", 20, Colors.White, { ZIndex = 2 })
makeText(rebirthContent, "⚠️ Tu repars de zéro : pièces, énergie et améliorations", 18, Colors.Red, {
	Position = UDim2.fromOffset(0, 134),
	Size = UDim2.new(1, 0, 0, 48),
	TextWrapped = true,
})
local rebirthConfirm = make("TextButton", {
	Name = "Confirm",
	AnchorPoint = Vector2.new(0.5, 0),
	Position = UDim2.new(0.5, 0, 0, 192),
	Size = UDim2.fromOffset(300, 62),
	BackgroundColor3 = Colors.Yellow,
	FontFace = FONT,
	Text = "",
	TextSize = 24,
	TextColor3 = Colors.Ink,
	Parent = rebirthContent,
})
addCorner(rebirthConfirm, 18)

rebirthConfirm.Activated:Connect(function()
	if not dataLoaded then
		return
	end
	local cost = GameConfig.GetRebirthCost(state.Rebirths)
	if state.Coins < cost then
		showToast("💰 Il te manque " .. formatNumber(cost - state.Coins) .. " pièces", "Error")
		return
	end
	rebirthRequest:FireServer() -- le serveur revérifie le prix avant d'accepter
end)

shopButton.Activated:Connect(function()
	toggleModal(shopModal)
end)
rebirthButton.Activated:Connect(function()
	toggleModal(rebirthModal)
end)

-- Message affiché tant que la partie n'est pas chargée
local loadingLabel = makeText(screenGui, "⏳ Chargement de ta partie…", 30, Colors.Cyan, {
	AnchorPoint = Vector2.new(0.5, 0.5),
	Position = UDim2.fromScale(0.5, 0.4),
	Size = UDim2.fromOffset(600, 50),
	ZIndex = 40,
})

--------------------------------------------------------------------------------
-- Mise à jour de l'affichage (quand les attributs envoyés par le serveur changent)
--------------------------------------------------------------------------------
local LEVEL_COLOR = "#" .. Colors.Cyan:ToHex()

local function getCapacity(): number
	return GameConfig.GetBagCapacity(state.BagLevel, state.Rebirths)
end

local function refresh()
	local capacity = getCapacity()
	local multiplier = GameConfig.GetMultiplier(state.Rebirths)

	coinsLabel.Text = "💰 " .. formatNumber(state.Coins)
	multiplierLabel.Text = "×" .. multiplier

	-- Barre d'énergie (le sac)
	local ratio = if capacity > 0 then math.clamp(state.Energy / capacity, 0, 1) else 0
	TweenService:Create(energyFill, TweenInfo.new(0.15), { Size = UDim2.fromScale(ratio, 1) }):Play()
	if state.Energy >= capacity then
		energyLabel.Text = "🎒 SAC PLEIN : va vendre ! 💰"
		energyStroke.Color = Colors.Red
		energyGradient.Color = ColorSequence.new(Colors.Red, Colors.Magenta)
	else
		energyLabel.Text = "⚡ " .. formatNumber(state.Energy) .. " / " .. formatNumber(capacity)
		energyStroke.Color = Colors.Cyan
		energyGradient.Color = ColorSequence.new(Colors.Cyan, Colors.Magenta)
	end

	-- Boutique : niveau, effet actuel → effet suivant, prix (vert si on peut payer)
	for _, row in shopRows do
		local upgrade = row.Upgrade
		local level = state[upgrade.DataKey] or 1
		row.Name.Text = string.format('%s <font size="18" color="%s">niv. %d</font>', upgrade.Name, LEVEL_COLOR, level)
		local current = formatNumber(upgrade.GetEffect(level, state.Rebirths))
		if level >= GameConfig.MAX_LEVEL then
			row.Effect.Text = current .. " " .. upgrade.EffectLabel
			row.Buy.Text = "MAX"
			row.Buy.BackgroundColor3 = Colors.Grey
		else
			local cost = GameConfig.GetUpgradeCost(upgrade, level)
			local nextValue = formatNumber(upgrade.GetEffect(level + 1, state.Rebirths))
			row.Effect.Text = current .. " → " .. nextValue .. " " .. upgrade.EffectLabel
			row.Buy.Text = "💰 " .. formatNumber(cost)
			row.Buy.BackgroundColor3 = if state.Coins >= cost then Colors.Green else Colors.Grey
		end
	end

	-- Rebirth : progression vers le prix
	local rebirthCost = GameConfig.GetRebirthCost(state.Rebirths)
	local canRebirth = state.Coins >= rebirthCost
	rebirthMultiplierLabel.Text = "×" .. multiplier .. "  →  ×" .. GameConfig.GetMultiplier(state.Rebirths + 1)
	rebirthFill.Size = UDim2.fromScale(math.clamp(state.Coins / rebirthCost, 0, 1), 1)
	rebirthBarLabel.Text = formatNumber(state.Coins) .. " / " .. formatNumber(rebirthCost) .. " 💰"
	rebirthConfirm.Text = if canRebirth then "🔄 FAIRE LE REBIRTH" else "Il manque " .. formatNumber(rebirthCost - state.Coins) .. " 💰"
	rebirthConfirm.BackgroundColor3 = if canRebirth then Colors.Yellow else Colors.Grey
	rebirthBadge.Visible = canRebirth
end

--------------------------------------------------------------------------------
-- État du bouton MINER
--------------------------------------------------------------------------------
local function getAliveRoot(): BasePart?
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

-- Distance (à plat) jusqu'au cristal le plus proche
local function nearestCrystalDistance(position: Vector3): number
	local nearest = math.huge
	for _, crystal in crystalsFolder:GetChildren() do
		if crystal:IsA("Model") then
			-- Avec le « streaming » de Roblox, un cristal lointain peut ne pas être encore chargé ici
			local base = crystal.PrimaryPart or crystal:FindFirstChild("Rock")
			if base and base:IsA("BasePart") then
				local offset = base.Position - position
				nearest = math.min(nearest, Vector3.new(offset.X, 0, offset.Z).Magnitude)
			end
		end
	end
	return nearest
end

local function computeMineState(): string
	if not dataLoaded then
		return "Loading"
	end
	if state.Energy >= getCapacity() then
		return "Full"
	end
	local root = getAliveRoot()
	if root and nearestCrystalDistance(root.Position) <= GameConfig.MINE_RANGE then
		return "Ready"
	end
	return "Far"
end

local function applyMineState(newState: string)
	if newState == mineState then
		return
	end
	mineState = newState
	if newState == "Ready" then
		mineGradient.Color = ColorSequence.new(Colors.Cyan, Colors.Magenta)
		mineStroke.Color = Colors.White
		mineTitle.Text = "MINER"
		mineHint.Text = if isTouchLayout() then "Maintiens appuyé" else "Maintiens le clic ou [E]"
	elseif newState == "Full" then
		mineGradient.Color = ColorSequence.new(Colors.Red, Colors.Magenta)
		mineStroke.Color = Colors.Yellow
		mineTitle.Text = "PLEIN"
		mineHint.Text = "💰 Va vendre sur la zone verte"
	elseif newState == "Far" then
		mineGradient.Color = ColorSequence.new(Colors.Grey, Colors.Panel)
		mineStroke.Color = Colors.Grey
		mineTitle.Text = "MINER"
		mineHint.Text = "💎 Approche-toi d'un cristal"
	else
		mineGradient.Color = ColorSequence.new(Colors.Grey, Colors.Panel)
		mineStroke.Color = Colors.Grey
		mineTitle.Text = "..."
		mineHint.Text = "Chargement…"
	end
	-- La ligne verte vers la zone de vente n'apparaît que sac plein
	if guideBeam then
		guideBeam.Enabled = newState == "Full"
	end
end

--------------------------------------------------------------------------------
-- Minage : une DEMANDE toutes les MINE_COOLDOWN secondes tant que le bouton est maintenu
--------------------------------------------------------------------------------
local mouseHolding = false
local keyHolding = false
local touchHolds: { [InputObject]: boolean } = {} -- un doigt peut miner pendant que l'autre se déplace

local function isHolding(): boolean
	return mouseHolding or keyHolding or next(touchHolds) ~= nil
end

local swingInfo = TweenInfo.new(0.08, Enum.EasingStyle.Quad, Enum.EasingDirection.Out, 0, true)

local function tryMine()
	if mineState ~= "Ready" then
		return
	end
	local now = os.clock()
	if now - lastMineTime < GameConfig.MINE_COOLDOWN then
		return
	end
	lastMineTime = now
	mineRequest:FireServer() -- aucune donnée envoyée : le serveur retrouve lui-même le cristal
	-- Petit coup de pioche sur l'icône
	mineIcon.Rotation = 0
	TweenService:Create(mineIcon, swingInfo, { Rotation = -35 }):Play()
end

mineHitArea.InputBegan:Connect(function(input: InputObject)
	if input.UserInputType == Enum.UserInputType.MouseButton1 then
		mouseHolding = true
		tryMine()
	elseif input.UserInputType == Enum.UserInputType.Touch then
		touchHolds[input] = true
		tryMine()
	end
end)

UserInputService.InputBegan:Connect(function(input: InputObject, gameProcessed: boolean)
	if gameProcessed then
		return -- ex. : le joueur écrit dans le chat
	end
	if input.KeyCode == Enum.KeyCode.E or input.KeyCode == Enum.KeyCode.ButtonR2 then
		keyHolding = true
		tryMine()
	end
end)

UserInputService.InputEnded:Connect(function(input: InputObject)
	if input.UserInputType == Enum.UserInputType.MouseButton1 then
		mouseHolding = false
	elseif input.UserInputType == Enum.UserInputType.Touch then
		touchHolds[input] = nil
	elseif input.KeyCode == Enum.KeyCode.E or input.KeyCode == Enum.KeyCode.ButtonR2 then
		keyHolding = false
	end
end)

-- La fenêtre perd le focus (Alt+Tab…) : on relâche tout, sinon le minage resterait bloqué
UserInputService.WindowFocusReleased:Connect(function()
	mouseHolding = false
	keyHolding = false
	table.clear(touchHolds)
end)

--------------------------------------------------------------------------------
-- Ligne verte qui guide vers la zone de vente quand le sac est plein
--------------------------------------------------------------------------------
local sellTarget = Instance.new("Attachment")
sellTarget.Name = "SellGuideTarget"
local sellPadPosition = map:GetAttribute("SellPadPosition")
sellTarget.Position = (if typeof(sellPadPosition) == "Vector3" then sellPadPosition else Vector3.zero) + Vector3.new(0, 1.5, 0)
sellTarget.Parent = Workspace.Terrain -- une Attachment dans Terrain = un point fixe du monde (visible par ce joueur seulement)

local function onCharacterAdded(character: Model)
	if guideBeam then
		guideBeam:Destroy()
		guideBeam = nil
	end
	local root = character:WaitForChild("HumanoidRootPart", 10)
	if not root or not root:IsA("BasePart") then
		return
	end
	local source = Instance.new("Attachment")
	source.Name = "SellGuideSource"
	source.Parent = root

	local beam = Instance.new("Beam")
	beam.Name = "SellGuide"
	beam.Attachment0 = source
	beam.Attachment1 = sellTarget
	beam.Color = ColorSequence.new(Colors.Green)
	beam.LightEmission = 1
	beam.Transparency = NumberSequence.new(0.2)
	beam.Width0 = 0.5
	beam.Width1 = 0.5
	beam.FaceCamera = true
	beam.Segments = 1
	beam.Enabled = mineState == "Full"
	beam.Parent = root
	guideBeam = beam
end

player.CharacterAdded:Connect(onCharacterAdded)
if player.Character then
	task.spawn(onCharacterAdded, player.Character)
end

--------------------------------------------------------------------------------
-- Messages du serveur
--------------------------------------------------------------------------------
notifyRemote.OnClientEvent:Connect(function(text: any, kind: any)
	if type(text) == "string" then
		showToast(text, if type(kind) == "string" then kind else "Info")
	end
end)

-- Éclats + flash blanc sur le cristal miné (effet local, visible seulement par ce joueur)
local function playCrystalHit(crystal: any)
	if typeof(crystal) ~= "Instance" or not crystal:IsDescendantOf(Workspace) then
		return -- cristal pas chargé chez ce joueur (streaming) : pas d'effet, ce n'est pas grave
	end
	local shard = crystal:FindFirstChild("Shard")
	if not shard or not shard:IsA("BasePart") then
		return
	end
	local particles = shard:FindFirstChild("HitParticles")
	if particles and particles:IsA("ParticleEmitter") then
		particles:Emit(8)
	end
	local baseColor = shard:GetAttribute("BaseColor")
	if typeof(baseColor) == "Color3" then
		shard.Color = Colors.White
		TweenService:Create(shard, TweenInfo.new(0.25), { Color = baseColor }):Play()
	end
end

local lastFullToast = 0

feedbackRemote.OnClientEvent:Connect(function(kind: any, amount: any, extra: any)
	local value = if type(amount) == "number" then amount else 0
	if kind == "Mine" then
		popText(mineHolder, "+" .. formatNumber(value) .. " ⚡", Colors.Cyan, UDim2.new(0.5, 0, 0, 0), 70)
		playCrystalHit(extra)
	elseif kind == "Sell" then
		popText(coinsPill, "+" .. formatNumber(value) .. " 💰", Colors.Yellow, UDim2.new(0.5, 0, 1, 18), -50)
		showToast("💰 Énergie vendue : +" .. formatNumber(value) .. " pièces", "Success")
	elseif kind == "Full" then
		if os.clock() - lastFullToast > 3 then
			lastFullToast = os.clock()
			showToast("🎒 Sac plein ! Va vendre sur la zone verte", "Error")
		end
	elseif kind == "Rebirth" then
		for _, modal in modals do
			modal.Visible = false
		end
		showSplash("🔄 REBIRTH ! ×" .. GameConfig.GetMultiplier(value), Colors.Yellow)
	end
end)

--------------------------------------------------------------------------------
-- Attributs du joueur (écrits par le serveur) → état local
--------------------------------------------------------------------------------
local function readAttributes()
	for _, key in TRACKED_KEYS do
		local value = player:GetAttribute(key)
		if type(value) == "number" then
			state[key] = value
		end
	end
	dirty = true
end

local function onDataLoaded()
	if dataLoaded then
		return
	end
	dataLoaded = true
	loadingLabel.Visible = false
	showToast("⚡ Bienvenue ! Maintiens MINER près d'un cristal 💎", "Info")
	if player:GetAttribute("SaveEnabled") == false then
		showToast("⚠️ Sauvegarde désactivée : active l'accès aux API dans Studio", "Error")
	end
end

player.AttributeChanged:Connect(function(name: string)
	readAttributes()
	if name == "DataLoaded" and player:GetAttribute("DataLoaded") == true then
		onDataLoaded()
	end
end)

--------------------------------------------------------------------------------
-- Adaptation à l'écran (PC, tablette, téléphone) et au mode de contrôle
--------------------------------------------------------------------------------
local lastTouchLayout = isTouchLayout()

local function relayout()
	local size = screenGui.AbsoluteSize
	if size.X > 0 and size.Y > 0 then
		local factor = math.clamp(math.min(size.X / REFERENCE_SIZE.X, size.Y / REFERENCE_SIZE.Y), 0.6, 1.3)
		currentScale = factor
		for _, scale in uiScales do
			scale.Scale = factor
		end
	end
	layoutMineButton()
	mineState = "" -- force la mise à jour du texte d'aide (souris ou doigt)
end

screenGui:GetPropertyChangedSignal("AbsoluteSize"):Connect(relayout)
UserInputService.LastInputTypeChanged:Connect(function()
	local touch = isTouchLayout()
	if touch ~= lastTouchLayout then
		lastTouchLayout = touch
		relayout()
	end
end)

--------------------------------------------------------------------------------
-- Boucle principale (à chaque image)
--------------------------------------------------------------------------------
local stateTimer = 0

RunService.Heartbeat:Connect(function(deltaTime: number)
	-- Doigts relâchés sans événement de fin (rare sur mobile) : on les oublie
	for input in touchHolds do
		if input.UserInputState == Enum.UserInputState.End or input.UserInputState == Enum.UserInputState.Cancel then
			touchHolds[input] = nil
		end
	end

	stateTimer += deltaTime
	if stateTimer >= 0.1 then -- 10 fois par seconde suffit pour l'état du bouton
		stateTimer = 0
		applyMineState(computeMineState())
	end

	if dirty then
		dirty = false
		refresh()
	end

	if isHolding() then
		tryMine()
	end
end)

--------------------------------------------------------------------------------
-- Démarrage
--------------------------------------------------------------------------------
relayout()
readAttributes()
applyMineState(computeMineState())
if player:GetAttribute("DataLoaded") == true then
	onDataLoaded()
end
