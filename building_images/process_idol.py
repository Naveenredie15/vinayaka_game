"""Remove the stone pedestal from the Ganesha photoscan and reseat the base at
the origin, then re-export. Keeps the seated figure, drops the slab."""
import bpy, bmesh, mathutils

SRC = "/Users/naveenreddy/Documents/vinayaka_game/game/assets/characters/ganesha.glb"
THRESHOLD = 0.24  # world-Z below this (the pedestal slab) is deleted

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

# apply transforms so mesh coords == world coords
bpy.ops.object.select_all(action="SELECT")
bpy.context.view_layer.objects.active = [o for o in bpy.data.objects if o.type == "MESH"][0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# delete geometry below the threshold
for o in bpy.data.objects:
    if o.type != "MESH":
        continue
    bm = bmesh.new(); bm.from_mesh(o.data)
    doomed = [v for v in bm.verts if v.co.z < THRESHOLD]
    bmesh.ops.delete(bm, geom=doomed, context="VERTS")
    bm.to_mesh(o.data); bm.free(); o.data.update()

# reseat: translate everything so the new lowest point is at z=0
minz = 1e9
for o in bpy.data.objects:
    if o.type == "MESH":
        for v in o.data.vertices:
            minz = min(minz, (o.matrix_world @ v.co).z)
for o in bpy.data.objects:
    if o.type == "MESH":
        o.location.z -= minz

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=SRC, export_format="GLB", use_selection=True, export_apply=True)
print("IDOL_DONE minz_removed", round(minz, 3))
