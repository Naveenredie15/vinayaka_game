"""
Script to create the 3D Ganesha Palanquin character and place it into the 3D Street Corridor scene.
- Creates ganesha_palanquin_3d.glb (game-ready character model with thickness & alpha).
- Combines street corridor + Ganesha palanquin in game_street_with_ganesha.blend
- Renders the final 3rd-person runner game view.
"""

import math
import os
import bpy

def build_ganesha_and_scene():
    base_dir = "/Users/naveenreddy/Documents/vinayaka_game"
    cutout_path = os.path.join(base_dir, "game/images/ganesha_palanquin_cutout.png")
    street_blend = os.path.join(base_dir, "game/assets/environment/street_corridor.blend")
    
    char_dir = os.path.join(base_dir, "game/assets/characters")
    os.makedirs(char_dir, exist_ok=True)
    glb_out = os.path.join(char_dir, "ganesha_palanquin_3d.glb")
    blend_out = os.path.join(char_dir, "ganesha_palanquin_3d.blend")
    preview_char = os.path.join(char_dir, "ganesha_3d_preview.png")

    env_dir = os.path.join(base_dir, "game/assets/environment")
    combined_blend = os.path.join(env_dir, "game_scene_with_ganesha.blend")
    combined_glb = os.path.join(env_dir, "game_scene_with_ganesha.glb")
    preview_game = os.path.join(env_dir, "ganesha_running_in_street.png")

    # ==========================================
    # PART 1: Build Standalone Ganesha 3D Model
    # ==========================================
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    # Character Dimensions (meters)
    char_w = 3.6
    char_h = 2.4
    thickness = 0.08  # 8cm thickness

    # Create front plane and back plane with slight thickness
    mesh = bpy.data.meshes.new("GaneshaPalanquinMesh")
    obj = bpy.data.objects.new("GaneshaPalanquin", mesh)
    scene.collection.objects.link(obj)

    hw = char_w / 2.0
    half_t = thickness / 2.0

    # Vertices for front face (y = -half_t) and back face (y = +half_t)
    verts = [
        # Front face (facing -Y)
        (-hw, -half_t, 0.0),    # 0: bottom-left
        ( hw, -half_t, 0.0),    # 1: bottom-right
        ( hw, -half_t, char_h), # 2: top-right
        (-hw, -half_t, char_h), # 3: top-left
        # Back face (facing +Y)
        ( hw, half_t, 0.0),     # 4: bottom-left (mirrored)
        (-hw, half_t, 0.0),     # 5: bottom-right
        (-hw, half_t, char_h),  # 6: top-right
        ( hw, half_t, char_h),  # 7: top-left
        # Side rim faces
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
        # Back (4, 5, 6, 7) - mirrored so characters face same way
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
    mat = bpy.data.materials.new(name="M_GaneshaPalanquin")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links

    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Roughness"].default_value = 0.4
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(cutout_path)
        links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        if "Alpha" in bsdf.inputs:
            links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
        # Slight warm festive emission so colors pop
        if "Emission Color" in bsdf.inputs:
            links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = 0.15

        if hasattr(mat, "blend_method"):
            mat.blend_method = 'CLIP'

    obj.data.materials.append(mat)

    # Save character .blend and export .glb
    bpy.ops.wm.save_as_mainfile(filepath=blend_out)
    bpy.ops.export_scene.gltf(
        filepath=glb_out,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_image_format="AUTO"
    )
    print(f"Exported character GLB: {glb_out}")

    # ==========================================
    # PART 2: Combine Corridor + Ganesha Palanquin
    # ==========================================
    # Open the street corridor blend file
    bpy.ops.wm.open_mainfile(filepath=street_blend)
    scene = bpy.context.scene

    # Import the Ganesha Palanquin into the street
    # Duplicate the mesh & object into this scene
    char_mesh = bpy.data.meshes.new("GaneshaPalanquinMesh")
    char_obj = bpy.data.objects.new("GaneshaPalanquin", char_mesh)
    scene.collection.objects.link(char_obj)

    char_mesh.from_pydata(verts, [], faces)
    char_mesh.update(calc_edges=True)

    char_uv = char_mesh.uv_layers.new(name="UVMap")
    for loop_idx, loop in enumerate(char_mesh.loops):
        char_uv.data[loop_idx].uv = uv_coords[loop_idx]

    # Re-apply material
    mat_street = bpy.data.materials.new(name="M_GaneshaPalanquin_Scene")
    mat_street.use_nodes = True
    snodes = mat_street.node_tree.nodes
    slinks = mat_street.node_tree.links
    sbsdf = snodes.get("Principled BSDF")
    if sbsdf:
        sbsdf.inputs["Roughness"].default_value = 0.4
        tex = snodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(cutout_path)
        slinks.new(tex.outputs["Color"], sbsdf.inputs["Base Color"])
        if "Alpha" in sbsdf.inputs:
            slinks.new(tex.outputs["Alpha"], sbsdf.inputs["Alpha"])
        if "Emission Color" in sbsdf.inputs:
            slinks.new(tex.outputs["Color"], sbsdf.inputs["Emission Color"])
            sbsdf.inputs["Emission Strength"].default_value = 0.15
        if hasattr(mat_street, "blend_method"):
            mat_street.blend_method = 'CLIP'

    char_obj.data.materials.append(mat_street)

    # Position Ganesha palanquin running in center of the road
    # Road center is x=0, ground is z=0
    # Place at y = 6.5m (in front of camera), z = 0.05m
    char_obj.location = (0.0, 6.5, 0.05)
    char_obj.rotation_euler = (0.0, 0.0, 0.0)

    # Set up 3rd person runner camera (behind the palanquin, looking down the festive street)
    cam = scene.camera
    if not cam:
        cam_data = bpy.data.cameras.new(name="RunnerCam")
        cam = bpy.data.objects.new("RunnerCam", cam_data)
        scene.collection.objects.link(cam)
        scene.camera = cam

    cam.data.lens = 32.0
    cam.location = (0.0, 2.2, 2.4)
    cam.rotation_euler = (math.radians(78.0), 0.0, 0.0)

    # Save combined scene
    bpy.ops.wm.save_as_mainfile(filepath=combined_blend)
    print(f"Saved combined scene: {combined_blend}")

    # Export combined scene GLB
    bpy.ops.object.select_all(action="SELECT")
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
    print(f"Rendered game runner preview: {preview_game}")

if __name__ == "__main__":
    build_ganesha_and_scene()
