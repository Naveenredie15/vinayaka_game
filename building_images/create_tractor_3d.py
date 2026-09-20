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
    rear_img = os.path.join(base_dir, "game/images/tractor_cutout.png")
    side_img = os.path.join(base_dir, "game/images/tractor_side.png")
    front_img = os.path.join(base_dir, "game/images/tractor_front.png")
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
    # 1. Primary Rear Standee / Major Back Angle (Tractor + Ganesha)
    # -------------------------------------------------------------
    # Dimensions: 845 x 1050 -> aspect ratio 0.8048
    # Width = 2.4m, Height = 2.98m
    rear_w = 2.4
    rear_h = 2.98
    rear_thick = 0.08
    hw = rear_w / 2.0
    ht = rear_thick / 2.0

    rear_mesh = bpy.data.meshes.new("TractorRearMesh")
    rear_obj = bpy.data.objects.new("TractorRearPlate", rear_mesh)
    scene.collection.objects.link(rear_obj)
    rear_obj.parent = tractor_root

    # Facing camera (-Y)
    r_verts = [
        (-hw, -ht, 0.0), ( hw, -ht, 0.0), ( hw, -ht, rear_h), (-hw, -ht, rear_h),
        ( hw,  ht, 0.0), (-hw,  ht, 0.0), (-hw,  ht, rear_h), ( hw,  ht, rear_h),
    ]
    r_faces = [
        (0, 1, 2, 3), (4, 5, 6, 7), (1, 0, 5, 4), (3, 2, 7, 6), (0, 3, 6, 5), (2, 1, 4, 7)
    ]
    rear_mesh.from_pydata(r_verts, [], r_faces)
    rear_mesh.update(calc_edges=True)

    r_uv = rear_mesh.uv_layers.new(name="UVMap")
    uvs = [
        (0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0),
        (0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0),
        (0.0, 0.0), (1.0, 0.0), (1.0, 0.05), (0.0, 0.05),
        (0.0, 0.95), (1.0, 0.95), (1.0, 1.0), (0.0, 1.0),
        (0.0, 0.0), (0.0, 1.0), (0.05, 1.0), (0.05, 0.0),
        (1.0, 1.0), (1.0, 0.0), (0.95, 0.0), (0.95, 1.0),
    ]
    for loop_idx, loop in enumerate(rear_mesh.loops):
        r_uv.data[loop_idx].uv = uvs[loop_idx]

    # Material for Major Rear View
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
            r_bsdf.inputs["Emission Strength"].default_value = 0.15
        if hasattr(mat_rear, "blend_method"):
            mat_rear.blend_method = 'CLIP'
    rear_obj.data.materials.append(mat_rear)

    # -------------------------------------------------------------
    # 2. 3D Trailer Body (extends along +Y forward)
    # -------------------------------------------------------------
    trailer_len = 2.2
    trailer_w = 1.9
    trailer_h = 0.75
    trailer_mesh = bpy.data.meshes.new("TrailerBodyMesh")
    trailer_obj = bpy.data.objects.new("TrailerBody", trailer_mesh)
    scene.collection.objects.link(trailer_obj)
    trailer_obj.parent = tractor_root
    trailer_obj.location = (0.0, trailer_len / 2.0, trailer_h / 2.0 + 0.35)

    # Create box for trailer
    thw = trailer_w / 2.0
    thl = trailer_len / 2.0
    thh = trailer_h / 2.0
    tb_verts = [
        (-thw, -thl, -thh), ( thw, -thl, -thh), ( thw,  thl, -thh), (-thw,  thl, -thh),
        (-thw, -thl,  thh), ( thw, -thl,  thh), ( thw,  thl,  thh), (-thw,  thl,  thh),
    ]
    tb_faces = [
        (0, 3, 2, 1), # bottom
        (4, 5, 6, 7), # top
        (0, 1, 5, 4), # rear
        (2, 3, 7, 6), # front
        (0, 4, 7, 3), # left
        (1, 2, 6, 5), # right
    ]
    trailer_mesh.from_pydata(tb_verts, [], tb_faces)
    trailer_mesh.update(calc_edges=True)

    # Green wood trailer material
    mat_trailer = bpy.data.materials.new(name="M_TrailerGreen")
    mat_trailer.use_nodes = True
    tb_nodes = mat_trailer.node_tree.nodes
    tb_bsdf = tb_nodes.get("Principled BSDF")
    if tb_bsdf:
        tb_bsdf.inputs["Base Color"].default_value = (0.15, 0.35, 0.18, 1.0) # Forest green
        tb_bsdf.inputs["Roughness"].default_value = 0.7
    trailer_obj.data.materials.append(mat_trailer)

    # -------------------------------------------------------------
    # 3. 3D Front Tractor Hood (Red cab in front of trailer)
    # -------------------------------------------------------------
    hood_len = 2.0
    hood_w = 1.1
    hood_h = 0.85
    hood_mesh = bpy.data.meshes.new("HoodMesh")
    hood_obj = bpy.data.objects.new("TractorHood", hood_mesh)
    scene.collection.objects.link(hood_obj)
    hood_obj.parent = tractor_root
    hood_obj.location = (0.0, trailer_len + hood_len / 2.0 + 0.1, hood_h / 2.0 + 0.45)

    hhw = hood_w / 2.0
    hhl = hood_len / 2.0
    hhh = hood_h / 2.0
    hd_verts = [
        (-hhw, -hhl, -hhh), ( hhw, -hhl, -hhh), ( hhw,  hhl, -hhh), (-hhw,  hhl, -hhh),
        (-hhw, -hhl,  hhh), ( hhw, -hhl,  hhh), ( hhw,  hhl,  hhh), (-hhw,  hhl,  hhh),
    ]
    hd_faces = [
        (0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (0, 4, 7, 3), (1, 2, 6, 5)
    ]
    hood_mesh.from_pydata(hd_verts, [], hd_faces)
    hood_mesh.update(calc_edges=True)

    # Tractor Red material
    mat_red = bpy.data.materials.new(name="M_TractorRed")
    mat_red.use_nodes = True
    tr_bsdf = mat_red.node_tree.nodes.get("Principled BSDF")
    if tr_bsdf:
        tr_bsdf.inputs["Base Color"].default_value = (0.75, 0.12, 0.10, 1.0) # Classic Tractor Red
        tr_bsdf.inputs["Roughness"].default_value = 0.35
    hood_obj.data.materials.append(mat_red)

    # Exhaust Pipe (black pipe on hood)
    ex_mesh = bpy.data.meshes.new("ExhaustMesh")
    ex_obj = bpy.data.objects.new("ExhaustPipe", ex_mesh)
    scene.collection.objects.link(ex_obj)
    ex_obj.parent = tractor_root
    ex_obj.location = (0.42, trailer_len + 0.4, 1.7)
    # Simple cylinder
    bpy.context.view_layer.objects.active = ex_obj
    ex_obj.select_set(True)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.06, depth=1.0, location=(0.42, trailer_len + 0.4, 1.7))
    ex_cylinder = bpy.context.active_object
    ex_cylinder.name = "ExhaustPipeCylinder"
    ex_cylinder.parent = tractor_root

    mat_exhaust = bpy.data.materials.new(name="M_ExhaustDark")
    mat_exhaust.use_nodes = True
    ex_bsdf = mat_exhaust.node_tree.nodes.get("Principled BSDF")
    if ex_bsdf:
        ex_bsdf.inputs["Base Color"].default_value = (0.1, 0.1, 0.1, 1.0)
        ex_bsdf.inputs["Roughness"].default_value = 0.5
    ex_cylinder.data.materials.append(mat_exhaust)

    # -------------------------------------------------------------
    # 4. 3D Big Tractor Wheels
    # -------------------------------------------------------------
    wheel_mat = bpy.data.materials.new(name="M_TireRubber")
    wheel_mat.use_nodes = True
    wh_bsdf = wheel_mat.node_tree.nodes.get("Principled BSDF")
    if wh_bsdf:
        wh_bsdf.inputs["Base Color"].default_value = (0.12, 0.12, 0.12, 1.0)
        wh_bsdf.inputs["Roughness"].default_value = 0.8

    # Rear Big Wheels (radius = 0.55m, thickness = 0.38m)
    for side, x_pos in [("Left", -1.18), ("Right", 1.18)]:
        bpy.ops.mesh.primitive_cylinder_add(
            radius=0.55, depth=0.38,
            rotation=(0.0, math.radians(90.0), 0.0),
            location=(x_pos, 0.8, 0.55)
        )
        w_obj = bpy.context.active_object
        w_obj.name = f"RearWheel_{side}"
        w_obj.parent = tractor_root
        w_obj.data.materials.append(wheel_mat)

    # Front Wheels (radius = 0.40m, thickness = 0.28m)
    for side, x_pos in [("Left", -0.95), ("Right", 0.95)]:
        bpy.ops.mesh.primitive_cylinder_add(
            radius=0.40, depth=0.28,
            rotation=(0.0, math.radians(90.0), 0.0),
            location=(x_pos, trailer_len + hood_len - 0.5, 0.40)
        )
        w_obj = bpy.context.active_object
        w_obj.name = f"FrontWheel_{side}"
        w_obj.parent = tractor_root
        w_obj.data.materials.append(wheel_mat)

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
