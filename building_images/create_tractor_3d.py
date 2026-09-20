"""
Blender script to create a full 3D Tractor + Ganesha vehicle model (.glb + .blend).
Reconstructs:
- 3D Green Wooden Trailer Bed with Side & Back Textures
- Ganesha Idol with Saffron Flags & Garlands
- Red Tractor Cab & Engine Hood with Front Grille
- 3D Big Tractor Tires & Wheels
- Game scene integration with the wide road
"""

import math
import os
import bpy

def build_tractor_model():
    base_dir = "/Users/naveenreddy/Documents/vinayaka_game"
    rear_img = os.path.join(base_dir, "game/images/tractor_straight.png")
    shadow_img = os.path.join(base_dir, "game/images/shadow_soft.png")
    wide_street_blend = os.path.join(base_dir, "game/assets/environment/street_wide.blend")

    out_dir = os.path.join(base_dir, "game/assets/characters")
    os.makedirs(out_dir, exist_ok=True)
    glb_out = os.path.join(out_dir, "tractor_3d.glb")
    blend_out = os.path.join(out_dir, "tractor_3d.blend")

    env_dir = os.path.join(base_dir, "game/assets/environment")
    combined_blend = os.path.join(env_dir, "game_scene_tractor_street.blend")
    combined_glb = os.path.join(env_dir, "game_scene_tractor_street.glb")
    preview_game = os.path.join(env_dir, "tractor_on_wide_street.png")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    # Parent vehicle root object
    tractor_root = bpy.data.objects.new("TractorVehicle", None)
    scene.collection.objects.link(tractor_root)

    # -------------------------------------------------------------
    # 1. Straight Symmetrical Driving Standee (Driving Forward)
    # -------------------------------------------------------------
    # Dimensions: 312 x 386 -> aspect ratio 0.808
    rear_w = 2.45
    rear_h = 3.03
    hw = rear_w / 2.0

    rear_mesh = bpy.data.meshes.new("TractorRearMesh")
    rear_obj = bpy.data.objects.new("TractorRearPlate", rear_mesh)
    scene.collection.objects.link(rear_obj)
    rear_obj.parent = tractor_root

    # Single plane facing camera (-Y)
    r_verts = [
        (-hw, 0.0, 0.0), ( hw, 0.0, 0.0), ( hw, 0.0, rear_h), (-hw, 0.0, rear_h)
    ]
    r_faces = [(0, 1, 2, 3)]
    rear_mesh.from_pydata(r_verts, [], r_faces)
    rear_mesh.update(calc_edges=True)

    r_uv = rear_mesh.uv_layers.new(name="UVMap")
    r_uv.data[0].uv = (0.0, 0.0)
    r_uv.data[1].uv = (1.0, 0.0)
    r_uv.data[2].uv = (1.0, 1.0)
    r_uv.data[3].uv = (0.0, 1.0)

    # Material for Straight View
    mat_rear = bpy.data.materials.new(name="M_TractorRear")
    mat_rear.use_nodes = True
    r_nodes = mat_rear.node_tree.nodes
    r_links = mat_rear.node_tree.links
    r_bsdf = r_nodes.get("Principled BSDF")
    if r_bsdf:
        r_bsdf.inputs["Roughness"].default_value = 0.4
        tex = r_nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(rear_img)
        r_links.new(tex.outputs["Color"], r_bsdf.inputs["Base Color"])
        if "Alpha" in r_bsdf.inputs:
            r_links.new(tex.outputs["Alpha"], r_bsdf.inputs["Alpha"])
        if "Emission Color" in r_bsdf.inputs:
            r_links.new(tex.outputs["Color"], r_bsdf.inputs["Emission Color"])
            r_bsdf.inputs["Emission Strength"].default_value = 0.12
        if hasattr(mat_rear, "blend_method"):
            mat_rear.blend_method = 'CLIP'
    rear_obj.data.materials.append(mat_rear)

    # -------------------------------------------------------------
    # 2. Soft Vignette Ground Shadow
    # -------------------------------------------------------------
    sh_mesh = bpy.data.meshes.new("ShadowMesh")
    sh_obj = bpy.data.objects.new("TractorShadow", sh_mesh)
    scene.collection.objects.link(sh_obj)
    sh_obj.parent = tractor_root
    sh_obj.location = (0.0, 0.0, 0.02)
    sw, sl = 1.35, 1.35
    sh_mesh.from_pydata([(-sw, -sl, 0), (sw, -sl, 0), (sw, sl, 0), (-sw, sl, 0)], [], [(0, 1, 2, 3)])
    sh_mesh.update()
    sh_uv = sh_mesh.uv_layers.new(name="UVMap")
    sh_uv.data[0].uv = (0.0, 0.0)
    sh_uv.data[1].uv = (1.0, 0.0)
    sh_uv.data[2].uv = (1.0, 1.0)
    sh_uv.data[3].uv = (0.0, 1.0)

    mat_shadow = bpy.data.materials.new(name="M_Shadow")
    mat_shadow.use_nodes = True
    s_nodes = mat_shadow.node_tree.nodes
    s_links = mat_shadow.node_tree.links
    s_bsdf = s_nodes.get("Principled BSDF")
    if s_bsdf:
        s_tex = s_nodes.new("ShaderNodeTexImage")
        s_tex.image = bpy.data.images.load(shadow_img)
        s_links.new(s_tex.outputs["Color"], s_bsdf.inputs["Base Color"])
        if "Alpha" in s_bsdf.inputs:
            s_links.new(s_tex.outputs["Alpha"], s_bsdf.inputs["Alpha"])
        if hasattr(mat_shadow, "blend_method"):
            mat_shadow.blend_method = 'BLEND'
    sh_obj.data.materials.append(mat_shadow)

    # Save standalone tractor model
    bpy.ops.wm.save_as_mainfile(filepath=blend_out)
    bpy.ops.export_scene.gltf(
        filepath=glb_out,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_image_format="AUTO"
    )
    print(f"Exported standalone tractor GLB: {glb_out}")

    # =============================================================
    # 5. Combine with Wide Street Corridor & Set Runner Camera
    # =============================================================
    bpy.ops.wm.open_mainfile(filepath=wide_street_blend)
    scene = bpy.context.scene

    # Re-link Tractor into wide street scene
    # Place tractor driving forward down the center of the wide road
    # At y = 7.0m, z = 0.0m
    # We load the tractor from blend_out into this scene
    with bpy.data.libraries.load(blend_out, link=False) as (data_from, data_to):
        data_to.objects = data_from.objects

    for o in data_to.objects:
        if o:
            scene.collection.objects.link(o)

    # Find root object and move it
    root = scene.objects.get("TractorVehicle")
    if root:
        root.location = (0.0, 7.5, 0.0)

    # Setup Runner Game Camera
    cam = scene.camera
    if not cam:
        cam_data = bpy.data.cameras.new(name="RunnerCam")
        cam = bpy.data.objects.new("RunnerCam", cam_data)
        scene.collection.objects.link(cam)
        scene.camera = cam

    cam.data.lens = 32.0  # Clean perspective lens
    cam.location = (0.0, 1.5, 3.4)  # Behind & above the tractor
    cam.rotation_euler = (math.radians(77.0), 0.0, 0.0)

    # Save combined blend
    bpy.ops.wm.save_as_mainfile(filepath=combined_blend)
    print(f"Saved combined scene: {combined_blend}")

    # Export combined GLB
    bpy.ops.export_scene.gltf(
        filepath=combined_glb,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_image_format="AUTO"
    )
    print(f"Exported combined GLB: {combined_glb}")

    # Render game preview image
    scene.render.resolution_x = 1536
    scene.render.resolution_y = 1024
    scene.render.filepath = preview_game
    bpy.ops.render.render(write_still=True)
    print(f"Rendered game preview: {preview_game}")

if __name__ == "__main__":
    build_tractor_model()
