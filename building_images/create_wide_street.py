"""
Blender script to generate a WIDER 3D street corridor from road_block.png.
Widened road surface for 3-4 lane gameplay in runner games.
"""

import math
import os
import bpy
import bpy_extras
import mathutils

def build_wide_street():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    img_w, img_h = 1536, 1024
    scene.render.resolution_x = img_w
    scene.render.resolution_y = img_h
    scene.render.resolution_percentage = 100

    base_dir = "/Users/naveenreddy/Documents/vinayaka_game"
    image_path = os.path.join(base_dir, "game/images/road_block.png")
    output_dir = os.path.join(base_dir, "game/assets/environment")
    os.makedirs(output_dir, exist_ok=True)
    glb_out = os.path.join(output_dir, "street_wide.glb")
    blend_out = os.path.join(output_dir, "street_wide.blend")
    preview_out = os.path.join(output_dir, "street_wide_preview.png")

    # Camera setup (wider view for wide road)
    cam_data = bpy.data.cameras.new(name="MainCamera")
    cam_data.lens = 32.0  # wider lens for wide street
    cam_data.sensor_width = 36.0
    cam_data.clip_start = 0.1
    cam_data.clip_end = 250.0

    cam_obj = bpy.data.objects.new("MainCamera", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    cam_z = 2.0
    cam_pitch_deg = -1.0
    cam_obj.location = (0.0, 0.0, cam_z)
    cam_obj.rotation_euler = (math.radians(90.0 + cam_pitch_deg), 0.0, 0.0)
    bpy.context.view_layer.update()

    # WIDER Dimensions (half-width = 8.5m -> total street width = 17m)
    wall_dist = 8.5
    max_y = 55.0
    wall_h = 15.0

    verts = []
    uvs = []
    faces = []

    # 1. Wide Road Floor Grid (Z = 0)
    num_rx = 24
    num_ry = 40
    road_grid = {}
    for yi in range(num_ry + 1):
        frac_y = yi / num_ry
        y = 1.8 + (max_y - 1.8) * (frac_y ** 1.5)
        for xi in range(num_rx + 1):
            frac_x = xi / num_rx
            x = -wall_dist + 2.0 * wall_dist * frac_x
            z = 0.0

            v_world = mathutils.Vector((x, y, z))
            uv = bpy_extras.object_utils.world_to_camera_view(scene, cam_obj, v_world)
            u_clamped = min(max(uv.x, 0.0), 1.0)
            v_clamped = min(max(uv.y, 0.0), 1.0)

            idx = len(verts)
            verts.append((x, y, z))
            uvs.append((u_clamped, v_clamped))
            road_grid[(xi, yi)] = idx

    for yi in range(num_ry):
        for xi in range(num_rx):
            v0 = road_grid[(xi, yi)]
            v1 = road_grid[(xi + 1, yi)]
            v2 = road_grid[(xi + 1, yi + 1)]
            v3 = road_grid[(xi, yi + 1)]
            faces.append((v0, v1, v2, v3))

    # 2. Left Building Wall (X = -wall_dist)
    num_wz = 16
    left_grid = {}
    for yi in range(num_ry + 1):
        frac_y = yi / num_ry
        y = 1.8 + (max_y - 1.8) * (frac_y ** 1.5)
        for zi in range(num_wz + 1):
            frac_z = zi / num_wz
            z = frac_z * wall_h
            x = -wall_dist

            v_world = mathutils.Vector((x, y, z))
            uv = bpy_extras.object_utils.world_to_camera_view(scene, cam_obj, v_world)
            u_clamped = min(max(uv.x, 0.0), 1.0)
            v_clamped = min(max(uv.y, 0.0), 1.0)

            idx = len(verts)
            verts.append((x, y, z))
            uvs.append((u_clamped, v_clamped))
            left_grid[(zi, yi)] = idx

    for yi in range(num_ry):
        for zi in range(num_wz):
            v0 = left_grid[(zi, yi)]
            v1 = left_grid[(zi, yi + 1)]
            v2 = left_grid[(zi + 1, yi + 1)]
            v3 = left_grid[(zi + 1, yi)]
            faces.append((v0, v1, v2, v3))

    # 3. Right Building Wall (X = +wall_dist)
    right_grid = {}
    for yi in range(num_ry + 1):
        frac_y = yi / num_ry
        y = 1.8 + (max_y - 1.8) * (frac_y ** 1.5)
        for zi in range(num_wz + 1):
            frac_z = zi / num_wz
            z = frac_z * wall_h
            x = wall_dist

            v_world = mathutils.Vector((x, y, z))
            uv = bpy_extras.object_utils.world_to_camera_view(scene, cam_obj, v_world)
            u_clamped = min(max(uv.x, 0.0), 1.0)
            v_clamped = min(max(uv.y, 0.0), 1.0)

            idx = len(verts)
            verts.append((x, y, z))
            uvs.append((u_clamped, v_clamped))
            right_grid[(zi, yi)] = idx

    for yi in range(num_ry):
        for zi in range(num_wz):
            v0 = right_grid[(zi, yi)]
            v1 = right_grid[(zi + 1, yi)]
            v2 = right_grid[(zi + 1, yi + 1)]
            v3 = right_grid[(zi, yi + 1)]
            faces.append((v0, v1, v2, v3))

    # 4. Sky Backdrop (Y = max_y + 0.2)
    sky_y = max_y + 0.2
    sky_w = wall_dist * 3.5
    sky_h = wall_h * 1.6
    num_sx = 16
    num_sz = 16
    sky_grid = {}
    for xi in range(num_sx + 1):
        frac_x = xi / num_sx
        x = -sky_w + 2.0 * sky_w * frac_x
        for zi in range(num_sz + 1):
            frac_z = zi / num_sz
            z = frac_z * sky_h

            v_world = mathutils.Vector((x, sky_y, z))
            uv = bpy_extras.object_utils.world_to_camera_view(scene, cam_obj, v_world)
            u_clamped = min(max(uv.x, 0.0), 1.0)
            v_clamped = min(max(uv.y, 0.0), 1.0)

            idx = len(verts)
            verts.append((x, sky_y, z))
            uvs.append((u_clamped, v_clamped))
            sky_grid[(xi, zi)] = idx

    for xi in range(num_sx):
        for zi in range(num_sz):
            v0 = sky_grid[(xi, zi)]
            v1 = sky_grid[(xi + 1, zi)]
            v2 = sky_grid[(xi + 1, zi + 1)]
            v3 = sky_grid[(xi, zi + 1)]
            faces.append((v0, v1, v2, v3))

    mesh = bpy.data.meshes.new(name="WideStreetMesh")
    obj = bpy.data.objects.new("WideStreet", mesh)
    scene.collection.objects.link(obj)

    mesh.from_pydata(verts, [], faces)
    mesh.update(calc_edges=True)

    uv_layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        for loop_idx in poly.loop_indices:
            v_idx = mesh.loops[loop_idx].vertex_index
            uv_layer.data[loop_idx].uv = uvs[v_idx]

    # Material
    mat = bpy.data.materials.new(name="M_WideStreet")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Roughness"].default_value = 0.8
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(image_path)
        links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        if "Emission Color" in bsdf.inputs:
            links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = 0.2

    obj.data.materials.append(mat)

    # Lighting
    sun_data = bpy.data.lights.new(name="SunLight", type="SUN")
    sun_data.energy = 3.0
    sun_obj = bpy.data.objects.new("SunLight", sun_data)
    scene.collection.objects.link(sun_obj)
    sun_obj.rotation_euler = (math.radians(50.0), math.radians(15.0), math.radians(-30.0))

    # Save and export
    bpy.ops.wm.save_as_mainfile(filepath=blend_out)
    bpy.ops.export_scene.gltf(
        filepath=glb_out,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_image_format="AUTO"
    )
    print(f"Exported wide street GLB: {glb_out}")

    # Preview render
    scene.render.filepath = preview_out
    bpy.ops.render.render(write_still=True)
    print(f"Rendered wide street preview: {preview_out}")

if __name__ == "__main__":
    build_wide_street()
