import bpy, sys, time
argv = sys.argv[sys.argv.index("--") + 1:]
engine, samples, out = argv[0], int(argv[1]), argv[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = int(argv[3]), int(argv[4])
sc.render.engine = engine
if engine == "CYCLES":
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
else:
    sc.eevee.taa_render_samples = samples
# Sol + personnage « pâte à modeler » (sphères lisses)
bpy.ops.mesh.primitive_plane_add(size=20)
clay = bpy.data.materials.new("clay"); clay.use_nodes = True
b = clay.node_tree.nodes["Principled BSDF"]
b.inputs["Base Color"].default_value = (0.8, 0.12, 0.1, 1)
b.inputs["Roughness"].default_value = 0.55
b.inputs["Subsurface Weight"].default_value = 0.25
b.inputs["Sheen Weight"].default_value = 0.4
for (loc, r) in [((0, 0, 1.0), 0.35), ((0, 0, 1.65), 0.25)]:
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=48, ring_count=32)
    o = bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(clay)
# Lumières : projecteur + contre-jour cyan
bpy.ops.object.light_add(type="SPOT", location=(1.5, -2, 4)); s = bpy.context.object; s.data.energy = 1500; s.data.spot_size = 0.9
s.rotation_euler = (0.6, 0.3, 0.4)
bpy.ops.object.light_add(type="POINT", location=(-0.6, 1.0, 1.9)); p = bpy.context.object; p.data.energy = 200; p.data.color = (0.16, 0.9, 1.0)
# Brouillard volumétrique (rayons de lumière)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
vol = w.node_tree.nodes.new("ShaderNodeVolumePrincipled"); vol.inputs["Density"].default_value = 0.03
w.node_tree.links.new(vol.outputs[0], w.node_tree.nodes["World Output"].inputs["Volume"])
w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.005, 0.005, 0.006, 1)
bpy.ops.object.camera_add(location=(0, -4.5, 1.5), rotation=(1.45, 0, 0)); sc.camera = bpy.context.object
sc.render.filepath = out
t = time.time(); bpy.ops.render.render(write_still=True); print("RENDER_SECONDS", round(time.time() - t, 1))
bpy.ops.export_scene.gltf(filepath=out.replace(".png", ".glb"))
print("GLB_OK")
