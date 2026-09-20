"""
Blender script to create Street Block B (variation) using the new festive street image.
Matches exact dimensions of street_wide.glb for seamless alternating road blocks.
"""

import os
import bpy

def build_street_block_b():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    base_dir = "/Users/naveenreddy/Documents/vinayaka_game"
    road_img = os.path.join(base_dir, "game/images/road_pavers_seamless_b.png")
    facade_l_img = os.path.join(base_dir, "game/images/facade_left_b.png")
    facade_r_img = os.path.join(base_dir, "game/images/facade_right_b.png")

    out_dir = os.path.join(base_dir, "game/assets/environment")
    glb_out = os.path.join(out_dir, "street_block_b.glb")
    blend_out = os.path.join(out_dir, "street_block_b.blend")

    road_w = 14.0
    half_w = road_w / 2.0  # 7.0m
    seg_len = 40.0
    wall_h = 10.0

    # 1. Road Floor Mesh (Z = 0.0)
    floor_mesh = bpy.data.meshes.new("RoadFloorMesh_B")
    floor_obj = bpy.data.objects.new("RoadFloor_B", floor_mesh)
    scene.collection.objects.link(floor_obj)

    f_verts = [
        (-half_w, 0.0, 0.0),
        ( half_w, 0.0, 0.0),
        ( half_w, seg_len, 0.0),
        (-half_w, seg_len, 0.0),
    ]
    f_faces = [(0, 1, 2, 3)]
    floor_mesh.from_pydata(f_verts, [], f_faces)
    floor_mesh.update()

    f_uv = floor_mesh.uv_layers.new(name="UVMap")
    f_uv.data[0].uv = (0.0, 0.0)
    f_uv.data[1].uv = (2.0, 0.0)
    f_uv.data[2].uv = (2.0, 6.0)
    f_uv.data[3].uv = (0.0, 6.0)

    mat_road = bpy.data.materials.new(name="M_RoadPavers_B")
    mat_road.use_nodes = True
    r_nodes = mat_road.node_tree.nodes
    r_links = mat_road.node_tree.links
    r_bsdf = r_nodes.get("Principled BSDF")
    if r_bsdf:
        r_bsdf.inputs["Roughness"].default_value = 0.8
        tex = r_nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(road_img)
        tex.extension = 'REPEAT'
        r_links.new(tex.outputs["Color"], r_bsdf.inputs["Base Color"])
        if "Emission Color" in r_bsdf.inputs:
            r_links.new(tex.outputs["Color"], r_bsdf.inputs["Emission Color"])
            r_bsdf.inputs["Emission Strength"].default_value = 0.15
    floor_obj.data.materials.append(mat_road)

    # 2. Left Building Wall (X = -half_w)
    left_mesh = bpy.data.meshes.new("LeftWallMesh_B")
    left_obj = bpy.data.objects.new("LeftWall_B", left_mesh)
    scene.collection.objects.link(left_obj)

    l_verts = [
        (-half_w, 0.0, 0.0),
        (-half_w, seg_len, 0.0),
        (-half_w, seg_len, wall_h),
        (-half_w, 0.0, wall_h),
    ]
    l_faces = [(0, 1, 2, 3)]
    left_mesh.from_pydata(l_verts, [], l_faces)
    left_mesh.update()

    l_uv = left_mesh.uv_layers.new(name="UVMap")
    l_uv.data[0].uv = (0.0, 0.0)
    l_uv.data[1].uv = (2.0, 0.0)
    l_uv.data[2].uv = (2.0, 1.0)
    l_uv.data[3].uv = (0.0, 1.0)

    mat_l = bpy.data.materials.new(name="M_LeftFacade_B")
    mat_l.use_nodes = True
    l_nodes = mat_l.node_tree.nodes
    l_links = mat_l.node_tree.links
    l_bsdf = l_nodes.get("Principled BSDF")
    if l_bsdf:
        l_bsdf.inputs["Roughness"].default_value = 0.7
        tex_l = l_nodes.new("ShaderNodeTexImage")
        tex_l.image = bpy.data.images.load(facade_l_img)
        tex_l.extension = 'REPEAT'
        l_links.new(tex_l.outputs["Color"], l_bsdf.inputs["Base Color"])
        if "Emission Color" in l_bsdf.inputs:
            l_links.new(tex_l.outputs["Color"], l_bsdf.inputs["Emission Color"])
            l_bsdf.inputs["Emission Strength"].default_value = 0.15
    left_obj.data.materials.append(mat_l)

    # 3. Right Building Wall (X = +half_w)
    right_mesh = bpy.data.meshes.new("RightWallMesh_B")
    right_obj = bpy.data.objects.new("RightWall_B", right_mesh)
    scene.collection.objects.link(right_obj)

    r_verts = [
        (half_w, seg_len, 0.0),
        (half_w, 0.0, 0.0),
        (half_w, 0.0, wall_h),
        (half_w, seg_len, wall_h),
    ]
    r_faces = [(0, 1, 2, 3)]
    right_mesh.from_pydata(r_verts, [], r_faces)
    right_mesh.update()

    r_uv = right_mesh.uv_layers.new(name="UVMap")
    r_uv.data[0].uv = (2.0, 0.0)
    r_uv.data[1].uv = (0.0, 0.0)
    r_uv.data[2].uv = (0.0, 1.0)
    r_uv.data[3].uv = (2.0, 1.0)

    mat_r = bpy.data.materials.new(name="M_RightFacade_B")
    mat_r.use_nodes = True
    r_nodes_m = mat_r.node_tree.nodes
    r_links_m = mat_r.node_tree.links
    r_bsdf_m = r_nodes_m.get("Principled BSDF")
    if r_bsdf_m:
        r_bsdf_m.inputs["Roughness"].default_value = 0.7
        tex_r = r_nodes_m.new("ShaderNodeTexImage")
        tex_r.image = bpy.data.images.load(facade_r_img)
        tex_r.extension = 'REPEAT'
        r_links_m.new(tex_r.outputs["Color"], r_bsdf_m.inputs["Base Color"])
        if "Emission Color" in r_bsdf_m.inputs:
            r_links_m.new(tex_r.outputs["Color"], r_bsdf_m.inputs["Emission Color"])
            r_bsdf_m.inputs["Emission Strength"].default_value = 0.15
    right_obj.data.materials.append(mat_r)

    # Save and Export
    bpy.ops.wm.save_as_mainfile(filepath=blend_out)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=glb_out,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_image_format="AUTO"
    )
    print(f"Successfully generated street Block B GLB: {glb_out}")

if __name__ == "__main__":
    build_street_block_b()
