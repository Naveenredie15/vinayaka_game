"""
Blender script to convert 2D road_block.png into a playable 3D Street Corridor (.glb + .blend).
Uses camera ray projection mapping to reconstruct:
- Ground floor (Z = 0)
- Left building facade (vertical plane X = -W)
- Right building facade (vertical plane X = +W)
- Sky / horizon backdrop (plane Y = Y_far)
All normals face inward, and UVs perfectly match road_block.png.
"""

import math
import os
import bpy
import bpy_extras
import mathutils

def create_street_scene():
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
    glb_out = os.path.join(output_dir, "street_corridor.glb")
    blend_out = os.path.join(output_dir, "street_corridor.blend")
    preview_front = os.path.join(output_dir, "corridor_front.png")
    preview_runner = os.path.join(output_dir, "corridor_runner_view.png")

    # Camera setup
    cam_data = bpy.data.cameras.new(name="MainCamera")
    cam_data.lens = 42.0
    cam_data.sensor_width = 36.0
    cam_data.clip_start = 0.1
    cam_data.clip_end = 200.0

    cam_obj = bpy.data.objects.new("MainCamera", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    # Camera position: eye level 1.7m, looking down +Y
    cam_z = 1.7
    cam_pitch_deg = -1.2  # slight pitch to align horizon with image
    cam_obj.location = (0.0, 0.0, cam_z)
    cam_obj.rotation_euler = (math.radians(90.0 + cam_pitch_deg), 0.0, 0.0)
    bpy.context.view_layer.update()

    # Geometry construction via grid of (u, v) samples
    # We partition the UV space:
    # - Road floor: u in [u_left(v), u_right(v)], v from 0 to v_horizon
    # - Left wall: u from 0 to u_left(v), v from 0 to v_roof_left(u)
    # - Right wall: u from u_right(v) to 1, v from 0 to v_roof_right(u)
    # - Sky backdrop: top region and far horizon

    # Camera frustum parameters
    aspect = img_w / img_h
    fov_y = 2.0 * math.atan((cam_data.sensor_width / aspect / 2.0) / cam_data.lens)
    fov_x = 2.0 * math.atan((cam_data.sensor_width / 2.0) / cam_data.lens)
    tan_half_x = math.tan(fov_x / 2.0)
    tan_half_y = math.tan(fov_y / 2.0)

    # Road & wall parameters in 3D
    wall_dist = 5.2     # Corridor half-width (meters)
    max_y = 48.0        # Corridor length (meters)
    v_horizon = 0.485   # Horizon UV height in image

    def get_cam_ray(u, v):
        """Returns ray direction in world space for screen UV (u, v)"""
        # Camera local coordinates: X right, Y up, Z towards viewer (-Z look vector)
        # MainCamera is rotated by (90 + pitch) around world X:
        # local X -> world X
        # local Y -> world Z (up)
        # local -Z -> world Y (forward)
        dx = (u - 0.5) * 2.0 * tan_half_x
        dz_loc = (v - 0.5) * 2.0 * tan_half_y

        pitch_rad = math.radians(cam_pitch_deg)
        cos_p = math.cos(pitch_rad)
        sin_p = math.sin(pitch_rad)

        # Forward (+Y in world) and Up (+Z in world) with pitch
        world_dx = dx
        world_dy = cos_p - dz_loc * sin_p
        world_dz = sin_p + dz_loc * cos_p

        # Normalize
        length = math.sqrt(world_dx*world_dx + world_dy*world_dy + world_dz*world_dz)
        return (world_dx / length, world_dy / length, world_dz / length)

    def intersect_floor(r_dx, r_dy, r_dz):
        if r_dz >= -1e-4:
            return None
        t = -cam_z / r_dz
        y = t * r_dy
        if y < 0.5 or y > max_y:
            return None
        return (t * r_dx, y, 0.0)

    def intersect_left_wall(r_dx, r_dy, r_dz):
        if r_dx >= -1e-4:
            return None
        t = -wall_dist / r_dx
        y = t * r_dy
        if y < 0.5 or y > max_y:
            return None
        z = cam_z + t * r_dz
        if z < -0.2 or z > 16.0:
            return None
        return (-wall_dist, y, max(0.0, z))

    def intersect_right_wall(r_dx, r_dy, r_dz):
        if r_dx <= 1e-4:
            return None
        t = wall_dist / r_dx
        y = t * r_dy
        if y < 0.5 or y > max_y:
            return None
        z = cam_z + t * r_dz
        if z < -0.2 or z > 16.0:
            return None
        return (wall_dist, y, max(0.0, z))

    verts = []
    uvs = []
    faces = []

    # 1. Road Floor Grid (3D plane at Z = 0)
    # Parametrize by (x, y) grid for clean collision and running in game engines
    num_rx = 16
    num_ry = 36
    road_grid = {}
    for yi in range(num_ry + 1):
        frac_y = yi / num_ry
        # Nonlinear spacing for good near and far LOD
        y = 1.5 + (max_y - 1.5) * (frac_y ** 1.6)
        for xi in range(num_rx + 1):
            frac_x = xi / num_rx
            x = -wall_dist + 2.0 * wall_dist * frac_x
            z = 0.0

            # Project into camera to get exact UV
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
            faces.append((v0, v1, v2, v3))  # Normal pointing +Z (UP)

    # 2. Left Building Wall (3D plane at X = -wall_dist)
    num_wz = 16
    left_grid = {}
    wall_h = 14.0
    for yi in range(num_ry + 1):
        frac_y = yi / num_ry
        y = 1.5 + (max_y - 1.5) * (frac_y ** 1.6)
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
            faces.append((v0, v1, v2, v3))  # Normal pointing +X (towards road center)

    # 3. Right Building Wall (3D plane at X = +wall_dist)
    right_grid = {}
    for yi in range(num_ry + 1):
        frac_y = yi / num_ry
        y = 1.5 + (max_y - 1.5) * (frac_y ** 1.6)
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
            faces.append((v0, v1, v2, v3))  # Normal pointing -X (towards road center)

    # 4. Sky / Far Horizon Backdrop (vertical plane at Y = max_y + 0.1)
    sky_y = max_y + 0.2
    sky_w = wall_dist * 3.5
    sky_h = wall_h * 1.8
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
            faces.append((v0, v1, v2, v3))  # Normal pointing -Y (towards player)

    # Create mesh in Blender
    mesh = bpy.data.meshes.new(name="StreetCorridorMesh")
    obj = bpy.data.objects.new("StreetCorridor", mesh)
    scene.collection.objects.link(obj)

    mesh.from_pydata(verts, [], faces)
    mesh.update(calc_edges=True)

    # Set UV coordinates per loop
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        for loop_idx in poly.loop_indices:
            v_idx = mesh.loops[loop_idx].vertex_index
            uv_layer.data[loop_idx].uv = uvs[v_idx]

    # Material setup
    mat = bpy.data.materials.new(name="M_StreetCorridor")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links

    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Roughness"].default_value = 0.8
        tex_node = nodes.new("ShaderNodeTexImage")
        tex_node.image = bpy.data.images.load(image_path)
        links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])

        # Add slight emission so it looks vibrant in game engines
        if "Emission Color" in bsdf.inputs:
            links.new(tex_node.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = 0.25

    obj.data.materials.append(mat)

    # Sun light
    sun_data = bpy.data.lights.new(name="SunLight", type="SUN")
    sun_data.energy = 3.0
    sun_obj = bpy.data.objects.new("SunLight", sun_data)
    scene.collection.objects.link(sun_obj)
    sun_obj.rotation_euler = (math.radians(50.0), math.radians(15.0), math.radians(-30.0))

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
    print(f"Mesh stats: {len(verts)} vertices, {len(faces)} polygons")

    # Render Front Camera View
    scene.camera = cam_obj
    scene.render.filepath = preview_front
    bpy.ops.render.render(write_still=True)
    print(f"Rendered front preview: {preview_front}")

    # Render 3rd-Person Runner Game Camera View
    runner_cam_data = bpy.data.cameras.new(name="RunnerCamera")
    runner_cam_data.lens = 35.0
    runner_cam = bpy.data.objects.new("RunnerCamera", runner_cam_data)
    scene.collection.objects.link(runner_cam)

    # Position behind and above player position (x=0, y=3.0, z=2.8) looking down corridor
    runner_cam.location = (0.0, 3.0, 3.2)
    runner_cam.rotation_euler = (math.radians(78.0), 0.0, 0.0)
    scene.camera = runner_cam
    scene.render.filepath = preview_runner
    bpy.ops.render.render(write_still=True)
    print(f"Rendered runner preview: {preview_runner}")

if __name__ == "__main__":
    create_street_scene()
