--[[
	MapBuilder — ModuleScript
	Emplacement : ServerScriptService > MapBuilder

	Construit TOUTE la map par code quand le serveur démarre (rien à poser à la main) :
	sol sombre et grille néon, bordure et murs invisibles, spawn, panneau d'accueil, zone de vente,
	champ de 16 cristaux, lampadaires, piliers, éclairage de nuit (bloom, atmosphère, couleurs).
	La map apparaît quand on lance le jeu (Play), pas en mode édition.
]]

local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local GameConfig = require(ReplicatedStorage:WaitForChild("GameConfig"))
local Colors = GameConfig.Colors

local MapBuilder = {}

-- true = supprime la « Baseplate » et la « SpawnLocation » du modèle de Studio (sinon 2 sols et 2 points d'apparition)
local REMOVE_TEMPLATE_PARTS = true

local MAP_SIZE = 200 -- la map fait 200 × 200 studs, centrée sur (0, 0, 0)
local SPAWN_POSITION = Vector3.new(0, 0, 66)
local SELL_PAD_POSITION = Vector3.new(0, 0, 28)
local FIELD_CENTER = Vector3.new(0, 0, -50)
local FIELD_SIZE = 84
local FONT = Font.fromEnum(Enum.Font.FredokaOne)

--------------------------------------------------------------------------------
-- Outils
--------------------------------------------------------------------------------

-- Crée une Part ancrée avec les propriétés données. `Shape` est appliqué en premier (il change la taille).
local function makePart(props: { [string]: any }): Part
	local part = Instance.new("Part")
	part.Anchored = true
	part.Material = Enum.Material.SmoothPlastic
	part.TopSurface = Enum.SurfaceType.Smooth
	part.BottomSurface = Enum.SurfaceType.Smooth
	if props.Shape then
		part.Shape = props.Shape
	end
	for key, value in props do
		if key ~= "Shape" and key ~= "Parent" then
			(part :: any)[key] = value
		end
	end
	part.Parent = props.Parent
	return part
end

-- Même chose en matériau Neon (lumineux), sans ombre portée
local function makeNeon(props: { [string]: any }): Part
	props.Material = Enum.Material.Neon
	props.CastShadow = false
	return makePart(props)
end

-- Texte flottant au-dessus d'une part. Taille en studs : il rapetisse avec la distance comme un vrai objet.
local function makeBillboard(adornee: BasePart, text: string, color: Color3, height: number, width: number)
	local billboard = Instance.new("BillboardGui")
	billboard.Name = "Sign"
	billboard.Size = UDim2.fromScale(width, 3.2)
	billboard.StudsOffset = Vector3.new(0, height, 0)
	billboard.LightInfluence = 0
	billboard.MaxDistance = 260
	billboard.Parent = adornee

	local label = Instance.new("TextLabel")
	label.BackgroundTransparency = 1
	label.Size = UDim2.fromScale(1, 1)
	label.FontFace = FONT
	label.Text = text
	label.TextScaled = true
	label.TextColor3 = color
	label.Parent = billboard

	local stroke = Instance.new("UIStroke")
	stroke.Color = Colors.Ink
	stroke.Thickness = 3
	stroke.Parent = label
end

-- Ligne de texte du panneau d'accueil
local function makeSignLine(parent: Instance, text: string, color: Color3, textSize: number, order: number)
	local label = Instance.new("TextLabel")
	label.BackgroundTransparency = 1
	label.Size = UDim2.new(1, -40, 0, textSize + 22)
	label.FontFace = FONT
	label.Text = text
	label.TextSize = textSize
	label.TextColor3 = color
	label.TextWrapped = true
	label.AutomaticSize = Enum.AutomaticSize.Y -- la ligne grandit si le texte passe sur 2 lignes
	label.LayoutOrder = order
	label.Parent = parent

	local stroke = Instance.new("UIStroke")
	stroke.Color = Colors.Ink
	stroke.Thickness = 3
	stroke.Parent = label
end

--------------------------------------------------------------------------------
-- Éclairage de nuit néon
--------------------------------------------------------------------------------
local function setupLighting()
	Lighting.ClockTime = 0 -- minuit
	Lighting.Brightness = 1
	Lighting.Ambient = Color3.fromRGB(40, 28, 80)
	Lighting.OutdoorAmbient = Color3.fromRGB(70, 50, 130)
	Lighting.EnvironmentDiffuseScale = 0.4
	Lighting.EnvironmentSpecularScale = 0.6
	Lighting.GlobalShadows = true

	-- On réutilise les effets du modèle de Studio s'ils existent, sinon on les crée
	local atmosphere = Lighting:FindFirstChildOfClass("Atmosphere") or Instance.new("Atmosphere")
	atmosphere.Density = 0.3
	atmosphere.Offset = 0.1
	atmosphere.Color = Color3.fromRGB(120, 70, 200)
	atmosphere.Decay = Color3.fromRGB(40, 20, 90)
	atmosphere.Glare = 0
	atmosphere.Haze = 1.5
	atmosphere.Parent = Lighting

	-- Le bloom fait « briller » le matériau Neon
	local bloom = Lighting:FindFirstChildOfClass("BloomEffect") or Instance.new("BloomEffect")
	bloom.Intensity = 0.9
	bloom.Size = 28
	bloom.Threshold = 1.1
	bloom.Parent = Lighting

	local grading = Lighting:FindFirstChildOfClass("ColorCorrectionEffect") or Instance.new("ColorCorrectionEffect")
	grading.Brightness = 0.02
	grading.Contrast = 0.12
	grading.Saturation = 0.25
	grading.TintColor = Color3.fromRGB(240, 235, 255)
	grading.Parent = Lighting
end

--------------------------------------------------------------------------------
-- Sol, grille, bordure, murs invisibles
--------------------------------------------------------------------------------
local function buildGround(folder: Folder)
	makePart({ Name = "Floor", Size = Vector3.new(MAP_SIZE, 2, MAP_SIZE), Position = Vector3.new(0, -1, 0), Color = Colors.Night, Parent = folder })

	-- Grille néon : une ligne tous les 20 studs, dans les deux sens
	local grid = Instance.new("Folder")
	grid.Name = "Grid"
	grid.Parent = folder
	local half = MAP_SIZE / 2
	for offset = -half + 20, half - 20, 20 do
		makeNeon({ Name = "GridLine", Size = Vector3.new(MAP_SIZE, 0.1, 0.25), Position = Vector3.new(0, 0.05, offset), Color = Colors.Violet, Transparency = 0.6, CanCollide = false, CanQuery = false, CanTouch = false, Parent = grid })
		makeNeon({ Name = "GridLine", Size = Vector3.new(0.25, 0.1, MAP_SIZE), Position = Vector3.new(offset, 0.05, 0), Color = Colors.Violet, Transparency = 0.6, CanCollide = false, CanQuery = false, CanTouch = false, Parent = grid })
	end

	-- Bordure magenta + murs invisibles (on ne tombe pas de la map)
	local sides = {
		{ Vector3.new(0, 0, -half), Vector3.new(MAP_SIZE, 1, 1) },
		{ Vector3.new(0, 0, half), Vector3.new(MAP_SIZE, 1, 1) },
		{ Vector3.new(-half, 0, 0), Vector3.new(1, 1, MAP_SIZE) },
		{ Vector3.new(half, 0, 0), Vector3.new(1, 1, MAP_SIZE) },
	}
	for _, side in sides do
		local position, size = side[1], side[2]
		makeNeon({ Name = "Border", Size = size, Position = position + Vector3.new(0, 0.5, 0), Color = Colors.Magenta, Parent = folder })
		makePart({ Name = "InvisibleWall", Size = size + Vector3.new(0, 80, 0), Position = position + Vector3.new(0, 40, 0), Transparency = 1, CanQuery = false, CanTouch = false, Parent = folder })
	end
end

--------------------------------------------------------------------------------
-- Spawn (les joueurs apparaissent ici, tournés vers le champ de cristaux)
--------------------------------------------------------------------------------
local function buildSpawn(folder: Folder): SpawnLocation
	makePart({ Name = "SpawnRim", Size = Vector3.new(15, 0.6, 15), Position = SPAWN_POSITION + Vector3.new(0, 0.3, 0), Color = Colors.Panel, Parent = folder })

	local spawnLocation = Instance.new("SpawnLocation")
	spawnLocation.Name = "NeonSpawn"
	spawnLocation.Anchored = true
	spawnLocation.Size = Vector3.new(12, 1, 12)
	spawnLocation.Position = SPAWN_POSITION + Vector3.new(0, 0.5, 0)
	spawnLocation.Material = Enum.Material.Neon
	spawnLocation.Color = Colors.Cyan
	spawnLocation.Transparency = 0.25
	spawnLocation.CastShadow = false
	spawnLocation.TopSurface = Enum.SurfaceType.Smooth
	spawnLocation.Duration = 0 -- pas de bouclier ForceField à l'apparition
	spawnLocation.Neutral = true -- tout le monde apparaît ici (pas d'équipes)
	spawnLocation.AllowTeamChangeOnTouch = false
	spawnLocation.Parent = folder
	return spawnLocation
end

--------------------------------------------------------------------------------
-- Panneau d'accueil (règles du jeu), tourné vers le spawn
--------------------------------------------------------------------------------
local function buildWelcomePanel(folder: Folder)
	local position = Vector3.new(-17, 9, 44) -- à gauche du chemin, bien visible depuis le spawn
	-- CFrame.lookAt : la face avant du panneau regarde les joueurs qui apparaissent
	local cframe = CFrame.lookAt(position, Vector3.new(SPAWN_POSITION.X, position.Y, SPAWN_POSITION.Z))

	makeNeon({ Name = "PanelGlow", Size = Vector3.new(25, 14, 0.3), CFrame = cframe * CFrame.new(0, 0, 0.45), Color = Colors.Cyan, Parent = folder })
	local board = makePart({ Name = "WelcomePanel", Size = Vector3.new(24, 13, 0.6), CFrame = cframe, Color = Colors.Panel, Parent = folder })
	makePart({ Name = "PanelLeg", Size = Vector3.new(1, 3, 1), CFrame = cframe * CFrame.new(-8, -7.5, 0.3), Color = Colors.Panel, Parent = folder })
	makePart({ Name = "PanelLeg", Size = Vector3.new(1, 3, 1), CFrame = cframe * CFrame.new(8, -7.5, 0.3), Color = Colors.Panel, Parent = folder })

	local gui = Instance.new("SurfaceGui")
	gui.Face = Enum.NormalId.Front
	gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	gui.PixelsPerStud = 40
	gui.LightInfluence = 0
	gui.Parent = board

	local container = Instance.new("Frame")
	container.BackgroundTransparency = 1
	container.Size = UDim2.fromScale(1, 1)
	container.Parent = gui

	local layout = Instance.new("UIListLayout")
	layout.SortOrder = Enum.SortOrder.LayoutOrder
	layout.HorizontalAlignment = Enum.HorizontalAlignment.Center
	layout.VerticalAlignment = Enum.VerticalAlignment.Center
	layout.Padding = UDim.new(0, 6)
	layout.Parent = container

	makeSignLine(container, "⚡ " .. GameConfig.GAME_NAME, Colors.Cyan, 76, 1)
	makeSignLine(container, "💎 Mine les cristaux : maintiens MINER (ou E)", Colors.White, 38, 2)
	makeSignLine(container, "💰 Vends ton énergie sur la zone verte", Colors.Green, 38, 3)
	makeSignLine(container, "🛒 Achète Puissance et Sac", Colors.Magenta, 38, 4)
	makeSignLine(container, "🔄 Rebirth : tous tes gains ×2, puis ×3…", Colors.Yellow, 38, 5)
end

--------------------------------------------------------------------------------
-- Zone de vente (disque vert lumineux)
--------------------------------------------------------------------------------
local function buildSellPad(folder: Folder): Part
	local upright = CFrame.Angles(0, 0, math.rad(90)) -- un Cylinder est couché sur l'axe X : on le met à plat
	local diameter = GameConfig.SELL_RADIUS * 2

	makePart({ Name = "SellPadBase", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.6, diameter + 4, diameter + 4), CFrame = CFrame.new(SELL_PAD_POSITION + Vector3.new(0, 0.3, 0)) * upright, Color = Colors.Panel, Parent = folder })
	local pad = makeNeon({ Name = "SellPad", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.3, diameter, diameter), CFrame = CFrame.new(SELL_PAD_POSITION + Vector3.new(0, 0.55, 0)) * upright, Color = Colors.Green, Transparency = 0.15, Parent = folder })

	local light = Instance.new("PointLight")
	light.Color = Colors.Green
	light.Range = 20
	light.Brightness = 2
	light.Parent = pad

	makeBillboard(pad, "💰 VENDRE", Colors.Green, 7, 14)
	return pad
end

--------------------------------------------------------------------------------
-- Champ de cristaux
--------------------------------------------------------------------------------

-- Un cristal = un socle de pierre + une grande pointe néon + deux petites pointes
local function makeCrystal(position: Vector3, color: Color3, index: number, rng: Random): Model
	local model = Instance.new("Model")
	model.Name = "Crystal" .. index

	local rock = makePart({ Name = "Rock", Shape = Enum.PartType.Cylinder, Size = Vector3.new(2, 7, 7), CFrame = CFrame.new(position + Vector3.new(0, 1, 0)) * CFrame.Angles(0, 0, math.rad(90)), Color = Color3.fromRGB(48, 38, 82), Material = Enum.Material.Slate, Parent = model })

	local spin = rng:NextNumber(0, math.pi * 2)
	local shard = makeNeon({ Name = "Shard", Size = Vector3.new(2.4, 8, 2.4), CFrame = CFrame.new(position + Vector3.new(0, 5.5, 0)) * CFrame.Angles(0, spin, math.rad(8)), Color = color, Parent = model })
	for i = 1, 2 do
		makeNeon({ Name = "SmallShard", Size = Vector3.new(1.4, 4.5, 1.4), CFrame = CFrame.new(position + Vector3.new(0, 3, 0)) * CFrame.Angles(0, spin + i * 2.4, 0) * CFrame.new(2, 0, 0) * CFrame.Angles(0, 0, math.rad(-22)), Color = color, Parent = model })
	end
	shard:SetAttribute("BaseColor", color) -- le client s'en sert pour faire « flasher » le cristal quand on le mine

	local light = Instance.new("PointLight")
	light.Color = color
	light.Range = 14
	light.Brightness = 1.6
	light.Shadows = false
	light.Parent = shard

	-- Éclats : désactivés, le client en lance une rafale avec :Emit() à chaque coup
	local particles = Instance.new("ParticleEmitter")
	particles.Name = "HitParticles"
	particles.Enabled = false
	particles.Color = ColorSequence.new(color)
	particles.LightEmission = 1
	particles.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.5), NumberSequenceKeypoint.new(1, 0) })
	particles.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0), NumberSequenceKeypoint.new(1, 1) })
	particles.Lifetime = NumberRange.new(0.3, 0.6)
	particles.Speed = NumberRange.new(10, 18)
	particles.SpreadAngle = Vector2.new(180, 180)
	particles.Drag = 4
	particles.Parent = shard

	model.PrimaryPart = rock
	model.ModelStreamingMode = Enum.ModelStreamingMode.Atomic -- chez le client, le cristal arrive en entier
	return model
end

local function buildCrystalField(folder: Folder): { Model }
	makePart({ Name = "FieldFloor", Size = Vector3.new(FIELD_SIZE, 0.2, FIELD_SIZE), Position = FIELD_CENTER + Vector3.new(0, 0.1, 0), Color = Color3.fromRGB(30, 19, 64), Parent = folder })

	-- Contour cyan du champ
	local half = FIELD_SIZE / 2
	local edges = {
		{ Vector3.new(0, 0, -half), Vector3.new(FIELD_SIZE, 0.3, 0.6) },
		{ Vector3.new(0, 0, half), Vector3.new(FIELD_SIZE, 0.3, 0.6) },
		{ Vector3.new(-half, 0, 0), Vector3.new(0.6, 0.3, FIELD_SIZE) },
		{ Vector3.new(half, 0, 0), Vector3.new(0.6, 0.3, FIELD_SIZE) },
	}
	for _, edge in edges do
		makeNeon({ Name = "FieldEdge", Size = edge[2], Position = FIELD_CENTER + edge[1] + Vector3.new(0, 0.3, 0), Color = Colors.Cyan, CanCollide = false, Parent = folder })
	end

	-- Panneau flottant à l'entrée du champ
	local signAnchor = makePart({ Name = "FieldSignAnchor", Size = Vector3.new(1, 1, 1), Position = FIELD_CENTER + Vector3.new(0, 0.5, half + 2), Transparency = 1, CanCollide = false, CanQuery = false, CanTouch = false, Parent = folder })
	makeBillboard(signAnchor, "💎 CHAMP DE CRISTAUX", Colors.Cyan, 9, 24)

	-- 16 cristaux sur une grille 4 × 4 légèrement décalée (graine fixe : même disposition à chaque lancement)
	local crystalsFolder = Instance.new("Folder")
	crystalsFolder.Name = "Crystals"
	crystalsFolder.Parent = folder

	local rng = Random.new(2026)
	local spacing = 18
	local crystals = {}
	for row = 0, 3 do
		for column = 0, 3 do
			local index = #crystals + 1
			local position = FIELD_CENTER + Vector3.new((column - 1.5) * spacing + rng:NextNumber(-3, 3), 0, (row - 1.5) * spacing + rng:NextNumber(-3, 3))
			local color = GameConfig.CrystalColors[(index - 1) % #GameConfig.CrystalColors + 1]
			local crystal = makeCrystal(position, color, index, rng)
			crystal.Parent = crystalsFolder
			table.insert(crystals, crystal)
		end
	end
	return crystals
end

--------------------------------------------------------------------------------
-- Décor : lampadaires le long du chemin (aucun entre le spawn et le panneau), piliers lumineux aux coins
--------------------------------------------------------------------------------
local function buildDecor(folder: Folder)
	local lampColors = { Colors.Cyan, Colors.Magenta }
	local count = 0
	for _, z in { 30, 12, -2 } do
		for _, x in { -14, 14 } do
			count += 1
			local color = lampColors[count % 2 + 1]
			makePart({ Name = "LampPost", Size = Vector3.new(0.8, 7, 0.8), Position = Vector3.new(x, 3.5, z), Color = Colors.Panel, Parent = folder })
			local bulb = makeNeon({ Name = "LampBulb", Size = Vector3.new(1.8, 0.9, 1.8), Position = Vector3.new(x, 7.45, z), Color = color, Parent = folder })
			local light = Instance.new("PointLight")
			light.Color = color
			light.Range = 16
			light.Brightness = 1.5
			light.Parent = bulb
		end
	end

	local corners = { Vector3.new(-88, 0, -88), Vector3.new(88, 0, -88), Vector3.new(-88, 0, 88), Vector3.new(88, 0, 88) }
	for _, corner in corners do
		makePart({ Name = "Pillar", Size = Vector3.new(5, 34, 5), Position = corner + Vector3.new(0, 17, 0), Color = Colors.Panel, Parent = folder })
		makeNeon({ Name = "PillarStripe", Size = Vector3.new(5.4, 1, 5.4), Position = corner + Vector3.new(0, 12, 0), Color = Colors.Cyan, Parent = folder })
		makeNeon({ Name = "PillarStripe", Size = Vector3.new(5.4, 1, 5.4), Position = corner + Vector3.new(0, 24, 0), Color = Colors.Magenta, Parent = folder })
		makeNeon({ Name = "PillarTop", Size = Vector3.new(6, 1.2, 6), Position = corner + Vector3.new(0, 34.6, 0), Color = Colors.Violet, Parent = folder })
	end
end

--------------------------------------------------------------------------------
-- Construction complète
--------------------------------------------------------------------------------
local function removeTemplateParts()
	if not REMOVE_TEMPLATE_PARTS then
		return
	end
	for _, name in { "Baseplate", "SpawnLocation" } do
		local templatePart = workspace:FindFirstChild(name)
		if templatePart then
			templatePart:Destroy()
		end
	end
end

-- Construit la map et renvoie ce dont le serveur a besoin (zone de vente, cristaux, spawn)
function MapBuilder.Build()
	removeTemplateParts()
	local previous = workspace:FindFirstChild("NeonMap")
	if previous then
		previous:Destroy()
	end

	setupLighting()

	local folder = Instance.new("Folder")
	folder.Name = "NeonMap"
	buildGround(folder)
	local spawnLocation = buildSpawn(folder)
	buildWelcomePanel(folder)
	local sellPad = buildSellPad(folder)
	local crystals = buildCrystalField(folder)
	buildDecor(folder)

	-- Attribut lu par le client : toujours disponible chez lui, même si la part n'est pas encore chargée
	folder:SetAttribute("SellPadPosition", sellPad.Position)
	folder.Parent = workspace

	return {
		Folder = folder,
		Spawn = spawnLocation,
		SellPad = sellPad,
		Crystals = crystals,
	}
end

return MapBuilder
