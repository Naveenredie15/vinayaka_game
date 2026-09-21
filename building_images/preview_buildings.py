import bpy, os, math, mathutils

OUT = "/Users/naveenreddy/Documents/vinayaka_game/game/assets/environment/buildings"
names = ["house_a","house_b","house_c","house_d","house_e","house_f"]

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x = 1600
scene.render.resolution_y = 500
scene.world = bpy.data.worlds.new("W")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.5,0.75,0.92,1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = 1.0

x = 0
for n in names:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, n+".glb"))
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        o.location.x += x
    x += 9

# sun
light = bpy.data.lights.new("Sun", 'SUN'); light.energy = 3
lo = bpy.data.objects.new("Sun", light); scene.collection.objects.link(lo)
lo.rotation_euler = (math.radians(55), 0, math.radians(35))

# camera
cam = bpy.data.cameras.new("C"); co = bpy.data.objects.new("C", cam)
scene.collection.objects.link(co); scene.camera = co
co.location = (x/2 - 4.5, -26, 9)
co.rotation_euler = (math.radians(74), 0, 0)

scene.render.filepath = "/private/tmp/claude-501/-Users-naveenreddy-Documents-vinayaka-game/f7a5e9ed-5c96-4621-a566-568649cab06f/scratchpad/buildings_preview.png"
bpy.ops.render.render(write_still=True)
print("rendered")
