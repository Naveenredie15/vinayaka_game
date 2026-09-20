"""
Blender script to convert 2D ganesha_palanquin_cutout.png into a full 3D game asset (.glb + .blend).
Reconstructs:
1. Solid 3D relief mesh with physical depth layers (Ganesha, palanquin, devotees).
2. Front textured surface with alpha clipping.
3. Beveled rim and sides with metallic festive gold.
4. Export as ganesha_palanquin_3d.glb and .blend.
5. Combined render preview on the 3D street corridor.
"""

import math
import os
import bpy
import numpy as np

def build_ganesha_3d():
    base_dir = "/Users/naveenreddy/Documents/vinayaka_game"
    cutout_path = os.path.join(base_dir, "game/images/ganesha_palanquin_cutout.png")
    depth_path = os.path.join(base_dir, "game/images/ganesha_palanquin_depth.png")
    out_dir = os.path.join(base_dir, "game/assets/characters")
    os.makedirs(out_dir, exist_ok=True)
    glb_out = os.path.join(out_dir, "ganesha_palanquin_3d.glb")
    blend_out = os.path.join(out_dir, "ganesha_palanquin_3d.blend")
    preview_out = os.path.join(out_dir, "ganesha_3d_preview.png")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    # Target 3D size in game units (meters)
    mesh_w = 4.2
    mesh_h = 2.8
    grid_x = 160
    grid_z = 110

    # Load pixel data in Blender
    cutout_img = bpy.data.images.load(cutout_path)
    iw, ih = cutout_img.size
    cutout_pixels = np.array(cutout_img.pixels[:], dtype=np.float32).reshape((ih, iw, cutout_img.channels))
    alpha_arr = cutout_pixels[:, :, 3]

    depth_img = bpy.data.images.load(depth_path)
    depth_pixels = np.array(depth_img.pixels[:], dtype=np.float32).reshape((ih, iw, depth_img.channels))
    depth_arr = depth_pixels[:, :, 0]

    # Build front relief mesh
    verts = []
    uvs = []
    faces = []
    v_map = {}

    max_thick = 0.38  # 38cm relief depth

    for iz in range(grid_z + 1):
        frac_z = iz / grid_z
        z = frac_z * mesh_h
        py = int(np.clip(frac_z * (ih - 1), 0, ih - 1))

        for ix in range(grid_x + 1):
            frac_x = ix / grid_x
            x = -mesh_w / 2.0 + frac_x * mesh_w
            px = int(np.clip(frac_x * (iw - 1), 0, iw - 1))

            a = alpha_arr[py, px]
            d = depth_arr[py, px]
            # Displace forward along -Y (facing camera)
            y = -d * max_thick

            idx = len(verts)
            verts.append((x, y, z))
            uvs.append((frac_x, frac_z))
            v_map[(ix, iz)] = (idx, a > 0.15)

    for iz in range(grid_z):
        for ix in range(grid_x):
            v0, a0 = v_map[(ix, iz)]
            v1, a1 = v_map[(ix + 1, iz)]
            v2, a2 = v_map[(ix + 1, iz + 1)]
            v3, a3 = v_map[(ix, iz + 1)]
            if (int(a0) + int(a1) + int(a2) + int(a3)) >= 3:
                # Normal pointing towards -Y (front)
                faces.append((v0, v3, v2, v1))

    mesh = bpy.data.meshes.new("GaneshaPalanquinMesh")
    obj = bpy.data.objects.new("GaneshaPalanquin", mesh)
    scene.collection.objects.link(obj)

    mesh.from_pydata(verts, [], faces)
    mesh.update(calc_edges=True)

    # Clean loose vertices
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.delete_loose()
    bpy.ops.object.mode_set(mode='OBJECT')

    # Assign UVs
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        for loop_idx in poly.loop_indices:
            v_idx = mesh.loops[loop_idx].vertex_index
            uv_layer.data[loop_idx].uv = uvs[v_idx]

    # Solidify modifier for 3D body and rim
    solid_mod = obj.modifiers.new(name="Solidify", type='SOLIDIFY')
    solid_mod.thickness = 0.10
    solid_mod.offset = 1.0
    solid_mod.use_rim = True
    solid_mod.material_offset = 1
    solid_mod.material_offset_rim = 1

    # Smooth shading
    for poly in mesh.polygons:
        poly.use_smooth = True

    # Material 1: Front Textured Material
    mat_front = bpy.data.materials.new(name="M_GaneshaCutout")
    mat_front.use_nodes = True
    fnodes = mat_front.node_tree.nodes
    flinks = mat_front.node_tree.links

    fbsdf = fnodes.get("Principled BSDF")
    if fbsdf:
        fbsdf.inputs["Roughness"].default_value = 0.4
        tex = fnodes.new("ShaderNodeTexImage")
        tex.image = cutout_img
        flinks.new(tex.outputs["Color"], fbsdf.inputs["Base Color"])
        if "Alpha" in fbsdf.inputs:
            flinks.new(tex.outputs["Alpha"], fbsdf.inputs["Alpha"])
        if hasattr(mat_front, "blend_method"):
            mat_front.blend_method = 'CLIP'

    obj.data.materials.append(mat_front)

    # Material 2: Rim / Back Metallic Gold Material
    mat_gold = bpy.data.materials.new(name="M_PalanquinGold")
    mat_gold.use_nodes = True
    gnodes = mat_gold.node_tree.nodes
    gbsdf = gnodes.get("Principled BSDF")
    if gbsdf:
        gbsdf.inputs["Base Color"].default_value = (0.92, 0.72, 0.22, 1.0)
        gbsdf.inputs["Metallic"].default_value = 0.90
        gbsdf.inputs["Roughness"].default_value = 0.28

    obj.data.materials.append(mat_gold)

    # Camera for preview
    cam_data = bpy.data.cameras.new(name="PreviewCam")
    cam_data.lens = 45.0
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj
    cam_obj.location = (1.5, -3.8, 1.6)
    cam_obj.rotation_euler = (math.radians(82.0), 0.0, math.radians(20.0))

    # Lighting
    sun_data = bpy.data.lights.new(name="Sun", type="SUN")
    sun_data.energy = 3.5
    sun = bpy.data.objects.new("Sun", sun_data)
    scene.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(50.0), math.radians(20.0), math.radians(-30.0))

    fill_data = bpy.data.lights.new(name="Fill", type="POINT")
    fill_data.energy = 400.0
    fill = bpy.data.objects.new("Fill", fill_data)
    scene.collection.objects.link(fill)
    fill.location = (-1.5, -2.5, 2.0)

    # Save .blend
    bpy.ops.wm.save_as_mainfile(filepath=blend_out)
    print(f"Saved .blend: {blend_out}")

    # Export .glb
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=glb_out,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_image_format="AUTO"
    )
    print(f"Exported .glb: {glb_out}")

    # Render angled 3D preview
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 800
    scene.render.filepath = preview_out
    bpy.ops.render.render(write_still=True)
    print(f"Rendered preview: {preview_out}")

if __name__ == "__main__":
    build_ganesha_3d()
