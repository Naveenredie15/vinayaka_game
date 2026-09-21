"""
Blender script to build all 4 modular street blocks:
1. street_wide.glb     (Block A - Straight Classic)
2. street_block_b.glb  (Block B - Straight Variant)
3. street_curve_l.glb  (Left Curve Vista - Balustrade Left, Shops Right)
4. street_curve_r.glb  (Right Curve Vista - Shops Left, Balustrade Right)

Subdivided along length (40 segments, 1m each) so the road curves smoothly
via dynamic real-time vertex deformation without any jagged facets.
"""

import os
import bpy

BASE_DIR = "/Users/naveenreddy/Documents/vinayaka_game"
IMG_DIR = os.path.join(BASE_DIR, "game/images")
CURVES_DIR = os.path.join(IMG_DIR, "curves")
OUT_DIR = os.path.join(BASE_DIR, "game/assets/environment")

ROAD_W = 14.0
HALF_W = ROAD_W / 2.0  # 7.0m — road floor half-width
WALL_GAP = 1.8         # sidewalk margin between road edge and the walls
WALL_HALF = HALF_W + WALL_GAP  # 8.8m — walls set back from the road
SEG_LEN = 40.0
WALL_H_TALL = 10.0
WALL_H_BALUSTRADE = 2.4

SEG_STEPS_Y = 40  # 1m per segment along length
SEG_STEPS_X = 6   # cross section divisions


def create_subdivided_plane(name, x_min, x_max, steps_x, y_min, y_max, steps_y, z=0.0, u_rep=2.0, v_rep=6.0):
    mesh = bpy.data.meshes.new(name + "Mesh")
    obj = bpy.data.objects.new(name, mesh)

    verts = []
    for j in range(steps_y + 1):
        y = y_min + (y_max - y_min) * (j / steps_y)
        for i in range(steps_x + 1):
            x = x_min + (x_max - x_min) * (i / steps_x)
            verts.append((x, y, z))

    faces = []
    for j in range(steps_y):
        for i in range(steps_x):
            v0 = j * (steps_x + 1) + i
            v1 = v0 + 1
            v2 = (j + 1) * (steps_x + 1) + (i + 1)
            v3 = v2 - 1
            faces.append((v0, v1, v2, v3))

    mesh.from_pydata(verts, [], faces)
    mesh.update()

    uv_layer = mesh.uv_layers.new(name="UVMap")
    idx = 0
    for j in range(steps_y):
        v_low = (j / steps_y) * v_rep
        v_high = ((j + 1) / steps_y) * v_rep
        for i in range(steps_x):
            u_low = (i / steps_x) * u_rep
            u_high = ((i + 1) / steps_x) * u_rep
            uv_layer.data[idx + 0].uv = (u_low, v_low)
            uv_layer.data[idx + 1].uv = (u_high, v_low)
            uv_layer.data[idx + 2].uv = (u_high, v_high)
            uv_layer.data[idx + 3].uv = (u_low, v_high)
            idx += 4

    return obj


def create_subdivided_wall(name, x_pos, y_min, y_max, steps_y, z_min, z_max, steps_z, normal_dir=+1, u_rep=2.0, v_rep=1.0, v_start=0.0):
    # v_start crops the bottom of the facade image (the road/pavement strip) so
    # ground level starts just above it — the crates/curb sit at street level.
    mesh = bpy.data.meshes.new(name + "Mesh")
    obj = bpy.data.objects.new(name, mesh)

    verts = []
    for j in range(steps_y + 1):
        y = y_min + (y_max - y_min) * (j / steps_y)
        for k in range(steps_z + 1):
            z = z_min + (z_max - z_min) * (k / steps_z)
            verts.append((x_pos, y, z))

    faces = []
    for j in range(steps_y):
        for k in range(steps_z):
            v0 = j * (steps_z + 1) + k
            v1 = v0 + 1
            v2 = (j + 1) * (steps_z + 1) + (k + 1)
            v3 = v2 - 1
            if normal_dir > 0:
                faces.append((v0, v3, v2, v1))
            else:
                faces.append((v0, v1, v2, v3))

    mesh.from_pydata(verts, [], faces)
    mesh.update()

    uv_layer = mesh.uv_layers.new(name="UVMap")
    idx = 0
    for j in range(steps_y):
        u_low = (j / steps_y) * u_rep
        u_high = ((j + 1) / steps_y) * u_rep
        for k in range(steps_z):
            v_low = v_start + (k / steps_z) * (v_rep - v_start)
            v_high = v_start + ((k + 1) / steps_z) * (v_rep - v_start)
            if normal_dir > 0:
                uv_layer.data[idx + 0].uv = (u_low, v_low)
                uv_layer.data[idx + 1].uv = (u_high, v_low)
                uv_layer.data[idx + 2].uv = (u_high, v_high)
                uv_layer.data[idx + 3].uv = (u_low, v_high)
            else:
                uv_layer.data[idx + 0].uv = (u_high, v_low)
                uv_layer.data[idx + 1].uv = (u_high, v_high)
                uv_layer.data[idx + 2].uv = (u_low, v_high)
                uv_layer.data[idx + 3].uv = (u_low, v_low)
            idx += 4

    return obj


def create_material(name, img_path, roughness=0.8, emissive=0.15, nrm_path=None):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Roughness"].default_value = roughness
        if os.path.exists(img_path):
            tex = nodes.new("ShaderNodeTexImage")
            tex.image = bpy.data.images.load(img_path)
            tex.extension = 'REPEAT'
            links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
            if "Emission Color" in bsdf.inputs:
                links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
                bsdf.inputs["Emission Strength"].default_value = emissive
        # Normal map for surface relief (windows, ledges, garlands catch light)
        if nrm_path and os.path.exists(nrm_path):
            ntex = nodes.new("ShaderNodeTexImage")
            ntex.image = bpy.data.images.load(nrm_path)
            ntex.image.colorspace_settings.name = "Non-Color"
            ntex.extension = 'REPEAT'
            nmap = nodes.new("ShaderNodeNormalMap")
            nmap.inputs["Strength"].default_value = 1.0
            links.new(ntex.outputs["Color"], nmap.inputs["Color"])
            links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def _nrm(img_path):
    """Sibling normal map: foo_proc.png -> foo_nrm.png."""
    if img_path.endswith("_proc.png"):
        cand = img_path[:-len("_proc.png")] + "_nrm.png"
        return cand if os.path.exists(cand) else None
    return None


def build_block(block_name, road_img, left_img, right_img, left_h, right_h, left_u_rep=2.0, right_u_rep=2.0, left_v_start=0.0, right_v_start=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    # 1. Road Floor
    floor_obj = create_subdivided_plane(f"RoadFloor_{block_name}", -HALF_W, HALF_W, SEG_STEPS_X, 0.0, SEG_LEN, SEG_STEPS_Y, z=0.0, u_rep=2.0, v_rep=6.0)
    mat_floor = create_material(f"M_Floor_{block_name}", road_img, roughness=0.85, emissive=0.15)
    floor_obj.data.materials.append(mat_floor)
    scene.collection.objects.link(floor_obj)

    # 2. Left Wall / Balustrade (X = -HALF_W, facing +X)
    steps_z_l = max(2, int(left_h / 2.0))
    left_obj = create_subdivided_wall(f"LeftWall_{block_name}", -WALL_HALF, 0.0, SEG_LEN, SEG_STEPS_Y, 0.0, left_h, steps_z_l, normal_dir=+1, u_rep=left_u_rep, v_rep=1.0, v_start=left_v_start)
    mat_l = create_material(f"M_Left_{block_name}", left_img, roughness=0.8, emissive=0.08, nrm_path=_nrm(left_img))
    left_obj.data.materials.append(mat_l)
    scene.collection.objects.link(left_obj)

    # 3. Right Wall / Balustrade (X = +HALF_W, facing -X)
    steps_z_r = max(2, int(right_h / 2.0))
    right_obj = create_subdivided_wall(f"RightWall_{block_name}", WALL_HALF, 0.0, SEG_LEN, SEG_STEPS_Y, 0.0, right_h, steps_z_r, normal_dir=-1, u_rep=right_u_rep, v_rep=1.0, v_start=right_v_start)
    mat_r = create_material(f"M_Right_{block_name}", right_img, roughness=0.8, emissive=0.08, nrm_path=_nrm(right_img))
    right_obj.data.materials.append(mat_r)
    scene.collection.objects.link(right_obj)

    # Save blend & export GLB
    glb_path = os.path.join(OUT_DIR, f"{block_name}.glb")
    blend_path = os.path.join(OUT_DIR, f"{block_name}.blend")

    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_tangents=True,
        export_image_format="AUTO"
    )
    print(f"Exported {block_name}: {glb_path}")


def main():
    road_a = os.path.join(IMG_DIR, "road_pavers_seamless.png")
    road_b = os.path.join(IMG_DIR, "road_pavers_seamless_b.png")

    # Pre-processed facades (build via building_images/process_facades.py):
    # road band cropped off, top faded into the sky, contact-shadow baked at the
    # base, plus a sibling *_nrm.png normal map for real surface relief.
    # The curve-specific images were road-heavy street scenes, so all blocks use
    # these clean straight facades, mixed for variety.
    # Portrait market-street image (#17, road kept): facade_L on the left walls,
    # a mirrored copy (facade_R) on the right so shops face the right way.
    # Portrait aspect -> tile twice per 40m block (u_rep=2).
    facade_left = os.path.join(IMG_DIR, "facade_L_proc.png")
    facade_right = os.path.join(IMG_DIR, "facade_R_proc.png")

    for name, road in (("street_wide", road_a), ("street_block_b", road_b),
                       ("street_curve_l", road_a), ("street_curve_r", road_b)):
        build_block(name, road, facade_left, facade_right, WALL_H_TALL, WALL_H_TALL, 2.0, 2.0)


if __name__ == "__main__":
    main()
