"""
Builds the 3D rear-view Ganesha Palanquin runner character and integrates into the 3D street corridor.
"""

import math
import os
import bpy

def build_rear_character():
    base_dir = "/Users/naveenreddy/Documents/vinayaka_game"
    rear_img_path = os.path.join(base_dir, "game/images/ganesha_rear_cropped.png")
    street_blend = os.path.join(base_dir, "game/assets/environment/street_corridor.blend")
    
    char_dir = os.path.join(base_dir, "game/assets/characters")
    os.makedirs(char_dir, exist_ok=True)
    glb_out = os.path.join(char_dir, "ganesha_palanquin_rear_3d.glb")
    blend_out = os.path.join(char_dir, "ganesha_palanquin_rear_3d.blend")

    env_dir = os.path.join(base_dir, "game/assets/environment")
    combined_blend = os.path.join(env_dir, "game_scene_with_ganesha.blend")
    combined_glb = os.path.join(env_dir, "game_scene_with_ganesha.glb")
    preview_game = os.path.join(env_dir, "ganesha_rear_running_in_street.png")

    # ==========================================
    # 1. Build Standalone 3D Rear Character
    # ==========================================
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    # Dimensions in meters (width 2.0m, height 2.53m, thickness 0.08m)
    char_w = 2.0
    char_h = 2.53
    thickness = 0.08
    hw = char_w / 2.0
    half_t = thickness / 2.0

    mesh = bpy.data.meshes.new("GaneshaRearMesh")
    obj = bpy.data.objects.new("GaneshaPalanquinRear", mesh)
    scene.collection.objects.link(obj)

    # Vertices: front (towards camera, -Y) and back (+Y)
    verts = [
        # Front face (facing camera -Y, which is the back of the characters running forward!)
        (-hw, -half_t, 0.0),    # 0: bottom-left
        ( hw, -half_t, 0.0),    # 1: bottom-right
        ( hw, -half_t, char_h), # 2: top-right
        (-hw, -half_t, char_h), # 3: top-left
        # Back face (facing +Y forward down the street)
        ( hw, half_t, 0.0),     # 4
        (-hw, half_t, 0.0),     # 5
        (-hw, half_t, char_h),  # 6
        ( hw, half_t, char_h),  # 7
    ]

    faces = [
        (0, 1, 2, 3),  # Front face
        (4, 5, 6, 7),  # Back face
        (1, 0, 5, 4),  # Bottom
        (3, 2, 7, 6),  # Top
        (0, 3, 6, 5),  # Left
        (2, 1, 4, 7),  # Right
    ]

    mesh.from_pydata(verts, [], faces)
    mesh.update(calc_edges=True)

    # UV mapping
    uv_layer = mesh.uv_layers.new(name="UVMap")
    uv_coords = [
        # Front (0, 1, 2, 3)
        (0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0),
        # Back (4, 5, 6, 7)
        (0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0),
        # Bottom
        (0.0, 0.0), (1.0, 0.0), (1.0, 0.05), (0.0, 0.05),
        # Top
        (0.0, 0.95), (1.0, 0.95), (1.0, 1.0), (0.0, 1.0),
        # Left
        (0.0, 0.0), (0.0, 1.0), (0.05, 1.0), (0.05, 0.0),
        # Right
        (1.0, 1.0), (1.0, 0.0), (0.95, 0.0), (0.95, 1.0),
    ]

    for loop_idx, loop in enumerate(mesh.loops):
        uv_layer.data[loop_idx].uv = uv_coords[loop_idx]

    # Material
    mat = bpy.data.materials.new(name="M_GaneshaRear")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links

    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Roughness"].default_value = 0.4
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(rear_img_path)
        links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        if "Alpha" in bsdf.inputs:
            links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
        if "Emission Color" in bsdf.inputs:
            links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = 0.15
        if hasattr(mat, "blend_method"):
            mat.blend_method = 'CLIP'

    obj.data.materials.append(mat)

    # Save standalone character .blend and .glb
    bpy.ops.wm.save_as_mainfile(filepath=blend_out)
    bpy.ops.export_scene.gltf(
        filepath=glb_out,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_image_format="AUTO"
    )
    print(f"Exported rear character GLB: {glb_out}")

    # ==========================================
    # 2. Combine with 3D Street Corridor
    # ==========================================
    bpy.ops.wm.open_mainfile(filepath=street_blend)
    scene = bpy.context.scene

    # Add character into scene
    char_mesh = bpy.data.meshes.new("GaneshaRearMesh")
    char_obj = bpy.data.objects.new("GaneshaPalanquinRear", char_mesh)
    scene.collection.objects.link(char_obj)

    char_mesh.from_pydata(verts, [], faces)
    char_mesh.update(calc_edges=True)

    char_uv = char_mesh.uv_layers.new(name="UVMap")
    for loop_idx, loop in enumerate(char_mesh.loops):
        char_uv.data[loop_idx].uv = uv_coords[loop_idx]

    # Re-apply material in this scene
    mat_scene = bpy.data.materials.new(name="M_GaneshaRear_Scene")
    mat_scene.use_nodes = True
    snodes = mat_scene.node_tree.nodes
    slinks = mat_scene.node_tree.links
    sbsdf = snodes.get("Principled BSDF")
    if sbsdf:
        sbsdf.inputs["Roughness"].default_value = 0.4
        tex = snodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(rear_img_path)
        slinks.new(tex.outputs["Color"], sbsdf.inputs["Base Color"])
        if "Alpha" in sbsdf.inputs:
            slinks.new(tex.outputs["Alpha"], sbsdf.inputs["Alpha"])
        if "Emission Color" in sbsdf.inputs:
            slinks.new(tex.outputs["Color"], sbsdf.inputs["Emission Color"])
            sbsdf.inputs["Emission Strength"].default_value = 0.15
        if hasattr(mat_scene, "blend_method"):
            mat_scene.blend_method = 'CLIP'

    char_obj.data.materials.append(mat_scene)

    # Position character on the road running forward down the street
    # Center of road is x = 0.0
    char_obj.location = (0.0, 6.2, 0.0)
    char_obj.rotation_euler = (0.0, 0.0, 0.0)

    # Setup Runner Game Camera
    cam = scene.camera
    if not cam:
        cam_data = bpy.data.cameras.new(name="RunnerCam")
        cam = bpy.data.objects.new("RunnerCam", cam_data)
        scene.collection.objects.link(cam)
        scene.camera = cam

    cam.data.lens = 32.0  # Wide runner lens
    cam.location = (0.0, 0.5, 2.7)  # Behind and slightly above the devotees
    cam.rotation_euler = (math.radians(76.0), 0.0, 0.0)

    # Save combined blend
    bpy.ops.wm.save_as_mainfile(filepath=combined_blend)
    print(f"Saved combined scene: {combined_blend}")

    # Export combined GLB
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=combined_glb,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_image_format="AUTO"
    )
    print(f"Exported combined scene GLB: {combined_glb}")

    # Render runner preview
    scene.render.resolution_x = 1536
    scene.render.resolution_y = 1024
    scene.render.filepath = preview_game
    bpy.ops.render.render(write_still=True)
    print(f"Rendered game runner preview: {preview_game}")

if __name__ == "__main__":
    build_rear_character()
