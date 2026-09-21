"""Export a few village houses as small, web-light GLBs.

Textures are missing (and too heavy for web), so we map each named material to
an approximate solid colour, strip texture nodes, recentre each house at the
origin, and export one GLB per house into game/assets/environment/buildings/.
"""
import os
import re
import bpy
import mathutils

BLEND = "/Users/naveenreddy/Documents/vinayaka_game/_unused_images_backup/VillageEnvironmentSetNoInstancinng.blend"
OUT = "/Users/naveenreddy/Documents/vinayaka_game/game/assets/environment/buildings"
os.makedirs(OUT, exist_ok=True)

# material name -> (base color RGB, emissive?)
COLORS = {
    "BrickWall": (0.55, 0.28, 0.20), "BrickWallB": (0.60, 0.32, 0.22),
    "MudWallTexture": (0.72, 0.58, 0.40), "ConcreteFloor": (0.60, 0.58, 0.54),
    "ClayRoofTiles": (0.66, 0.26, 0.16), "ThatchRoof": (0.70, 0.58, 0.32),
    "StoneTiles": (0.55, 0.52, 0.47), "Rock": (0.48, 0.45, 0.41),
    "WoodA": (0.46, 0.29, 0.16), "WoodB": (0.42, 0.26, 0.14), "WoodC": (0.50, 0.32, 0.18),
    "WoodSiding": (0.48, 0.30, 0.17), "WoodSidingA": (0.50, 0.32, 0.18), "WoodSidingB": (0.44, 0.28, 0.15),
    "LogEnd": (0.42, 0.28, 0.16), "bark": (0.36, 0.26, 0.17),
    "Door1": (0.36, 0.22, 0.12), "Door2": (0.34, 0.20, 0.11), "Door3": (0.30, 0.28, 0.30),
    "Window1": (0.62, 0.77, 0.84), "Window2": (0.62, 0.77, 0.84), "Window3": (0.62, 0.77, 0.84),
    "Glass": (0.60, 0.75, 0.85),
    "Chrome": (0.7, 0.72, 0.74), "MetalA": (0.5, 0.5, 0.52), "MetalB": (0.45, 0.45, 0.47),
    "MetalC": (0.4, 0.4, 0.42), "MetalD": (0.55, 0.55, 0.57), "MetalE": (0.5, 0.5, 0.5),
    "MetalF": (0.42, 0.42, 0.44), "asbestos": (0.72, 0.73, 0.70),
    "PlasticBlue": (0.15, 0.40, 0.68), "Rope": (0.72, 0.60, 0.36),
    "haytexture_loopable": (0.78, 0.66, 0.34), "Blank": (0.78, 0.74, 0.66),
    "Lights": (1.0, 0.78, 0.42),  # emissive
}

# Houses to export (id -> output name). Chosen for size variety / clean walls.
HOUSES = {
    "3": "house_a", "8": "house_b", "10": "house_c",
    "12": "house_d", "15": "house_e", "18": "house_f",
}


def recolor_materials():
    for m in bpy.data.materials:
        if not m.use_nodes:
            continue
        bsdf = m.node_tree.nodes.get("Principled BSDF")
        if not bsdf:
            continue
        rgb = COLORS.get(m.name, (0.7, 0.68, 0.62))
        # unlink any texture feeding base color / emission, then set flat colour
        for inp_name in ("Base Color", "Emission Color"):
            inp = bsdf.inputs.get(inp_name)
            if inp:
                for link in list(inp.links):
                    m.node_tree.links.remove(link)
        bsdf.inputs["Base Color"].default_value = (*rgb, 1.0)
        if m.name == "Lights" and "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*rgb, 1.0)
            bsdf.inputs["Emission Strength"].default_value = 2.0
        if m.name in ("Glass", "Window1", "Window2", "Window3"):
            bsdf.inputs["Roughness"].default_value = 0.15
        elif "Metal" in m.name or m.name == "Chrome":
            bsdf.inputs["Metallic"].default_value = 0.8
            bsdf.inputs["Roughness"].default_value = 0.4


def export_house(house_id, out_name):
    scene_col = bpy.context.scene.collection
    pat = re.compile(rf"^House{house_id}(?!\d)")
    objs = [o for o in bpy.data.objects if o.type == "MESH" and pat.match(o.name)]
    if not objs:
        print(f"  !! no objects for House{house_id}")
        return

    # copy into the scene collection (originals live in excluded collections)
    copies = []
    for o in objs:
        nd = o.copy()
        nd.data = o.data.copy()
        scene_col.objects.link(nd)
        copies.append(nd)

    bpy.ops.object.select_all(action="DESELECT")
    for nd in copies:
        nd.select_set(True)
    bpy.context.view_layer.objects.active = copies[0]
    bpy.ops.object.join()
    house = copies[0]  # join merges into the active/first object
    bpy.context.view_layer.objects.active = house

    # recentre at origin, sitting on z=0
    bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
    house.location = (0.0, 0.0, house.dimensions.z / 2.0)

    bpy.ops.object.select_all(action="DESELECT")
    house.select_set(True)
    path = os.path.join(OUT, out_name + ".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB",
                              use_selection=True, export_apply=True)
    dim = house.dimensions
    print(f"  exported {out_name}.glb  ({dim.x:.1f} x {dim.y:.1f} x {dim.z:.1f})")

    bpy.data.objects.remove(house, do_unlink=True)


def main():
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    recolor_materials()
    for hid, name in HOUSES.items():
        export_house(hid, name)


if __name__ == "__main__":
    main()
