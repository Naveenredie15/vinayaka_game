import bpy

path = "/Users/naveenreddy/Documents/vinayaka_game/_unused_images_backup/VillageEnvironmentSetNoInstancinng.blend"
bpy.ops.wm.open_mainfile(filepath=path)

meshes = [o for o in bpy.data.objects if o.type == 'MESH']
print(f"\n=== {len(meshes)} mesh objects ===")
for o in sorted(meshes, key=lambda x: x.name):
    d = o.dimensions
    print(f"  {o.name:40s}  {d.x:5.1f} x {d.y:5.1f} x {d.z:5.1f}")

print("\n=== images / textures ===")
for img in bpy.data.images:
    if img.name == 'Render Result':
        continue
    packed = "PACKED" if img.packed_file else "external"
    print(f"  {img.name:40s} {img.size[0]}x{img.size[1]}  {packed}  src={img.filepath}")
