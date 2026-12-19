"""SH-WR1 V2 Hybrid Autonomous Cleaning Robot — Parametric Blender 5.x 3D CAD Builder.

Generates the complete, zero-overlap 3D CAD assembly matching:
  docs/research/sh-wr1-hybrid-robot-research.md

Envelope: 660 mm (L, X) x 460 mm (W, Y) x 1,050 mm (H, Z) in REP-103 (+X fwd, +Y port/left, +Z up).
Exports:
  - SH_WR1_V2_Hybrid.blend
  - SH_WR1_V2_Hybrid.glb  (binary glTF PBR for Three.js / WebGL CAD Editor)
  - SH_WR1_V2_Hybrid.stl  (millimeter-scale robot-only undeformed mesh)
  - SH_WR1_V2_Hybrid.obj / .mtl
  - SH_WR1_V2_Hybrid.dxf  (layered 3DFACE AutoCAD DXF, $INSUNITS=4 mm, robot-only)
  - sh_wr1_v2_parts_manifest.json (layers, explode vectors, bounding boxes, masses, specs)

Run headless:
  blender -b -P cad/sh_wr1_v2/scripts/build_sh_wr1_v2_cad.py
"""

import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))

LAYER_ACI = {
    "V2_STRUCTURAL_CHASSIS": 7,
    "V2_SHELL_AND_PANELS": 9,
    "V2_MOBILITY_ROCKER_DRIVE": 30,
    "V2_FLOOR_SCRUB_CYL_DECK": 96,
    "V2_PORT_SIDE_DRY_VAC": 140,
    "V2_POWER_48V_24V_PDU": 1,
    "V2_FLUIDICS_AND_EO_TANKS": 4,
    "V2_STARBOARD_ARM_7DOF": 2,
    "V2_FIVE_TOOL_BAY_AND_BAFFLE": 3,
    "V2_COMPUTE_SENSORS_SAFETY": 5,
    "V2_WIRING_AND_PLUMBING": 40,
    "V2_DOCKING_STATION_DCK02": 6,
}

LAYER_EXPLODE = {
    "V2_STRUCTURAL_CHASSIS": [0.0, 0.0, 0.0],
    "V2_SHELL_AND_PANELS": [0.0, 0.44, 0.10],
    "V2_MOBILITY_ROCKER_DRIVE": [0.0, 0.0, -0.14],
    "V2_FLOOR_SCRUB_CYL_DECK": [0.0, 0.0, -0.26],
    "V2_PORT_SIDE_DRY_VAC": [0.0, 0.42, 0.02],
    "V2_POWER_48V_24V_PDU": [0.0, 0.0, -0.06],
    "V2_FLUIDICS_AND_EO_TANKS": [0.0, 0.24, 0.08],
    "V2_STARBOARD_ARM_7DOF": [0.0, -0.40, 0.08],
    "V2_FIVE_TOOL_BAY_AND_BAFFLE": [0.32, -0.30, 0.04],
    "V2_COMPUTE_SENSORS_SAFETY": [0.0, 0.0, 0.30],
    "V2_WIRING_AND_PLUMBING": [0.0, 0.16, 0.16],
    "V2_DOCKING_STATION_DCK02": [-0.45, 0.0, 0.0],
}


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_mat(name, rgba, metallic=0.0, roughness=0.35, coat=0.0, emission=None, emission_strength=0.0, alpha=1.0):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*rgba[:3], 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
    if alpha < 0.99:
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "OPAQUE"
    if emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission[:3], 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def register_obj(obj, name, layer, col, mat, mass_kg=0.0, spec="", explode=None):
    obj.name = name
    if obj.data:
        obj.data.name = name + "_Mesh"
        obj.data.materials.clear()
        obj.data.materials.append(mat)
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)
    obj["cad_layer"] = layer
    obj["mass_kg"] = float(mass_kg)
    obj["spec"] = spec
    if explode is not None:
        obj["v2_explode"] = list(explode)
    return obj


def add_box(name, center, size, layer, col, mat, rot=(0.0, 0.0, 0.0), bevel=0.0, mass_kg=0.0, spec="", explode=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, min(size) * 0.25), segments=2, affect="EDGES")
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(center)
    obj.rotation_euler = Euler(rot, "XYZ")
    return register_obj(obj, name, layer, col, mat, mass_kg, spec, explode)


def add_box_bounds(name, bmin, bmax, layer, col, mat, rot=(0.0, 0.0, 0.0), bevel=0.0, mass_kg=0.0, spec="", explode=None):
    center = [(bmin[i] + bmax[i]) * 0.5 for i in range(3)]
    size = [max(0.002, bmax[i] - bmin[i]) for i in range(3)]
    return add_box(name, center, size, layer, col, mat, rot=rot, bevel=bevel, mass_kg=mass_kg, spec=spec, explode=explode)


def add_cyl(name, center, radius, length, layer, col, mat, rot=(0.0, 0.0, 0.0), segs=24, mass_kg=0.0, spec="", explode=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=radius, radius2=radius, depth=length)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(center)
    obj.rotation_euler = Euler(rot, "XYZ")
    return register_obj(obj, name, layer, col, mat, mass_kg, spec, explode)


def add_hollow_tank(name, bmin, bmax, wall, layer, col, mat, mass_kg=0.0, spec="", explode=None):
    """Create a 5-sided open-top hollow tank plus lid flange as watertight solid walls."""
    cx = (bmin[0] + bmax[0]) * 0.5
    cy = (bmin[1] + bmax[1]) * 0.5
    cz = (bmin[2] + bmax[2]) * 0.5
    sx = bmax[0] - bmin[0]
    sy = bmax[1] - bmin[1]
    sz = bmax[2] - bmin[2]
    bm = bmesh.new()
    # Bottom, front, back, left, right, top rim slabs merged into one crisp shell
    slabs = [
        ((0, 0, -sz * 0.5 + wall * 0.5), (sx, sy, wall)),
        ((0, 0, sz * 0.5 - wall * 0.5), (sx, sy, wall)),
        ((sx * 0.5 - wall * 0.5, 0, 0), (wall, sy - 2 * wall, sz - 2 * wall)),
        ((-sx * 0.5 + wall * 0.5, 0, 0), (wall, sy - 2 * wall, sz - 2 * wall)),
        ((0, sy * 0.5 - wall * 0.5, 0), (sx, wall, sz - 2 * wall)),
        ((0, -sy * 0.5 + wall * 0.5, 0), (sx, wall, sz - 2 * wall)),
    ]
    for off, dim in slabs:
        res = bmesh.ops.create_cube(bm, size=1.0)
        verts = res["verts"]
        bmesh.ops.scale(bm, vec=Vector(dim), verts=verts)
        bmesh.ops.translate(bm, vec=Vector(off), verts=verts)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector((cx, cy, cz))
    return register_obj(obj, name, layer, col, mat, mass_kg, spec, explode)


def add_tube(name, points, radius, layer, col, mat, segs=10, mass_kg=0.05, spec="", explode=None):
    curve_data = bpy.data.curves.new(name + "_Crv", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = 2
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = 3
    curve_data.use_fill_caps = True
    spline = curve_data.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for i, pt in enumerate(points):
        spline.points[i].co = (pt[0], pt[1], pt[2], 1.0)
    crv_obj = bpy.data.objects.new(name + "_TempCrv", curve_data)
    bpy.context.scene.collection.objects.link(crv_obj)
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = crv_obj.evaluated_get(depsgraph)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    temp_mesh = eval_obj.to_mesh()
    bm = bmesh.new()
    bm.from_mesh(temp_mesh)
    bm.to_mesh(mesh)
    bm.free()
    eval_obj.to_mesh_clear()
    bpy.data.objects.remove(crv_obj, do_unlink=True)
    bpy.data.curves.remove(curve_data)
    obj = bpy.data.objects.new(name, mesh)
    return register_obj(obj, name, layer, col, mat, mass_kg, spec, explode)


def build_materials():
    return {
        "ss316": make_pbr_mat("SS316L_WetTub", (0.64, 0.68, 0.72), metallic=0.92, roughness=0.24),
        "alu6061": make_pbr_mat("Al6061_Anodized", (0.76, 0.79, 0.83), metallic=0.85, roughness=0.26, coat=0.2),
        "graphite": make_pbr_mat("Frame_Graphite", (0.14, 0.16, 0.19), metallic=0.45, roughness=0.40),
        "slate_shell": make_pbr_mat("Shell_Titanium_Slate", (0.42, 0.48, 0.56), metallic=0.35, roughness=0.30, coat=0.45, alpha=0.88),
        "shell_door": make_pbr_mat("Shell_Door_Silver", (0.70, 0.74, 0.80), metallic=0.45, roughness=0.28, coat=0.40, alpha=0.86),
        "rubber": make_pbr_mat("Rubber_Tread_EPDM", (0.04, 0.042, 0.048), metallic=0.0, roughness=0.78),
        "hub_blue": make_pbr_mat("Wheel_Hub_Cobalt", (0.08, 0.42, 0.88), metallic=0.55, roughness=0.28),
        "pu_orange": make_pbr_mat("Roller_PU_Orange", (0.92, 0.44, 0.08), metallic=0.05, roughness=0.45),
        "roller_bristle": make_pbr_mat("CylRoller_Teal", (0.04, 0.62, 0.66), metallic=0.05, roughness=0.65),
        "squeegee_linatex": make_pbr_mat("Squeegee_RedGum", (0.78, 0.14, 0.12), metallic=0.0, roughness=0.65),
        "hepa_white": make_pbr_mat("HEPA_H13_Pleat", (0.92, 0.93, 0.95), metallic=0.0, roughness=0.70),
        "cyclone_smoke": make_pbr_mat("Cyclone_Polycarb", (0.28, 0.34, 0.40), metallic=0.10, roughness=0.18, alpha=0.65),
        "batt_blue": make_pbr_mat("LiFePO4_48V_Blue", (0.07, 0.35, 0.85), metallic=0.25, roughness=0.30),
        "copper": make_pbr_mat("Copper_Busbar", (0.88, 0.46, 0.22), metallic=0.94, roughness=0.20),
        "tank_clean": make_pbr_mat("HDPE_Clean_12L", (0.22, 0.74, 0.95), metallic=0.0, roughness=0.22, alpha=0.42),
        "tank_dirty": make_pbr_mat("HDPE_Dirty_14L", (0.30, 0.40, 0.46), metallic=0.0, roughness=0.25, alpha=0.45),
        "tank_acid": make_pbr_mat("HDPE_Descaler_Amber", (0.92, 0.56, 0.08), metallic=0.0, roughness=0.25, alpha=0.50),
        "tank_brine": make_pbr_mat("HDPE_Brine_Cyan", (0.14, 0.82, 0.78), metallic=0.0, roughness=0.25, alpha=0.48),
        "liquid_clean": make_pbr_mat("Fluid_Clean_Blue", (0.12, 0.68, 0.96), metallic=0.0, roughness=0.10, alpha=0.75),
        "liquid_dirty": make_pbr_mat("Fluid_Dirty_Grey", (0.38, 0.42, 0.40), metallic=0.0, roughness=0.18, alpha=0.78),
        "pcb_green": make_pbr_mat("PCB_Green", (0.05, 0.44, 0.16), metallic=0.15, roughness=0.32),
        "pcb_red": make_pbr_mat("PCB_Safety_Red", (0.68, 0.08, 0.10), metallic=0.15, roughness=0.32),
        "pcb_black": make_pbr_mat("PCB_Orin_Black", (0.06, 0.07, 0.09), metallic=0.22, roughness=0.30),
        "ic_black": make_pbr_mat("IC_Package", (0.02, 0.02, 0.025), roughness=0.42),
        "arm_titanium": make_pbr_mat("Arm_QDD_Housing", (0.20, 0.24, 0.29), metallic=0.75, roughness=0.28),
        "arm_gold": make_pbr_mat("Arm_Bearing_Gold", (0.86, 0.66, 0.18), metallic=0.88, roughness=0.22),
        "tool_red": make_pbr_mat("Tool_Commode_Red", (0.86, 0.14, 0.16), metallic=0.05, roughness=0.38),
        "tool_amber": make_pbr_mat("Tool_Urinal_Amber", (0.94, 0.58, 0.08), metallic=0.05, roughness=0.38),
        "tool_blue": make_pbr_mat("Tool_Basin_Blue", (0.12, 0.56, 0.94), metallic=0.05, roughness=0.38),
        "tool_green": make_pbr_mat("Tool_WallTile_Green", (0.12, 0.72, 0.36), metallic=0.05, roughness=0.38),
        "tool_cyan": make_pbr_mat("Tool_Mirror_Cyan", (0.12, 0.84, 0.92), metallic=0.05, roughness=0.32),
        "led_cyan": make_pbr_mat("LED_DPDP_Cyan", (0.06, 0.88, 0.96), roughness=0.15, emission=(0.06, 0.88, 0.96), emission_strength=2.4),
        "estop_red": make_pbr_mat("EStop_Red", (0.88, 0.06, 0.08), metallic=0.15, roughness=0.30),
        "optic_glass": make_pbr_mat("Sensor_Glass", (0.03, 0.05, 0.08), metallic=0.3, roughness=0.06, coat=0.95),
        "wire_red": make_pbr_mat("Wire_48V_Red", (0.86, 0.10, 0.08), roughness=0.35),
        "wire_yellow": make_pbr_mat("Wire_CAN_Yellow", (0.94, 0.76, 0.08), roughness=0.35),
        "tube_aqua": make_pbr_mat("Tube_Clean_Aqua", (0.28, 0.82, 0.96), roughness=0.18),
        "tube_amber": make_pbr_mat("Tube_Waste_Amber", (0.86, 0.52, 0.08), roughness=0.22),
        "tube_vac": make_pbr_mat("Duct_Vac_Dark", (0.18, 0.21, 0.25), metallic=0.25, roughness=0.38),
    }


def build_v2_cad():
    clear_scene()
    mats = build_materials()
    col = bpy.data.collections.new("SH_WR1_V2_HYBRID")
    bpy.context.scene.collection.children.link(col)

    # =========================================================================
    # 1. V2_STRUCTURAL_CHASSIS (SS316 Lower Wet Tub + Mid Deck + Starboard Pocket + IP65 Attic)
    # =========================================================================
    L = "V2_STRUCTURAL_CHASSIS"
    # Lower SS316 frame segments tailored strictly clear of wheels, castors, roller, hopper, and dry-vac shoe
    add_box_bounds("Frame_SS316_RearDeckPlate", (-0.312, -0.115, 0.045), (-0.145, 0.115, 0.055), L, col, mats["ss316"], bevel=0.002, mass_kg=4.2, spec="Passivated SS316 lower rear deck")
    add_box_bounds("Frame_SS316_BatteryTrayPlate", (-0.142, -0.138, 0.044), (-0.002, 0.138, 0.054), L, col, mats["ss316"], bevel=0.002, mass_kg=3.8, spec="SS316 battery sump tray")
    add_box_bounds("Frame_SS316_FrontCenterPlate", (0.182, -0.120, 0.048), (0.312, 0.062, 0.058), L, col, mats["ss316"], bevel=0.002, mass_kg=2.4, spec="SS316 front bridge clear of front castors")
    add_box_bounds("Frame_SS316_PortLowerRail", (-0.312, 0.122, 0.160), (-0.145, 0.155, 0.285), L, col, mats["ss316"], bevel=0.002, mass_kg=2.1, spec="Port wheel-arch inner spar above wheel")
    add_box_bounds("Frame_SS316_StarboardLowerRail", (-0.312, -0.162, 0.160), (-0.145, -0.122, 0.285), L, col, mats["ss316"], bevel=0.002, mass_kg=2.1, spec="Starboard lower spar")
    # Vertical structural columns (6061/SS316) — starboard front open above Z=0.300 for pocket!
    add_box_bounds("Frame_VertPillar_RL", (-0.312, 0.198, 0.098), (-0.292, 0.218, 0.752), L, col, mats["graphite"], bevel=0.002, mass_kg=1.4, spec="Rear-left vertical column")
    add_box_bounds("Frame_VertPillar_RR", (-0.312, -0.218, 0.098), (-0.292, -0.198, 0.752), L, col, mats["graphite"], bevel=0.002, mass_kg=1.4, spec="Rear-right vertical column")
    add_box_bounds("Frame_VertPillar_FL", (0.292, 0.198, 0.098), (0.312, 0.218, 0.752), L, col, mats["graphite"], bevel=0.002, mass_kg=1.4, spec="Front-left vertical column")
    add_box_bounds("Frame_VertPillar_MidPocket", (0.025, -0.078, 0.302), (0.048, -0.068, 0.752), L, col, mats["graphite"], bevel=0.002, mass_kg=1.2, spec="Starboard pocket inner structural column")

    # Mid Fluid & Pocket Floor Plate (Z = 0.290..0.300)
    add_box_bounds("Frame_MidDeck_MainFluidBay", (-0.310, -0.068, 0.290), (0.310, 0.120, 0.300), L, col, mats["ss316"], bevel=0.002, mass_kg=4.8, spec="Mid SS316 deck supporting 12L/14L/1.5L tanks")
    add_box_bounds("Frame_MidDeck_PortDryShelf", (-0.260, 0.122, 0.305), (-0.120, 0.216, 0.312), L, col, mats["alu6061"], bevel=0.002, mass_kg=0.8, spec="Port cyclone & HEPA support flange")
    add_box_bounds("Frame_MidDeck_StarboardPocketFloor", (0.050, -0.218, 0.290), (0.310, -0.074, 0.300), L, col, mats["ss316"], bevel=0.002, mass_kg=2.4, spec="Starboard pocket floor for LFT-01 mast & 5-tool rack")
    # Starboard Pocket Inner & Rear Walls (carved pocket Y = -0.220..-0.075, X = +0.050..+0.312)
    add_box_bounds("Frame_PocketBulkhead_Inner", (-0.290, -0.080, 0.302), (0.308, -0.072, 0.752), L, col, mats["alu6061"], bevel=0.002, mass_kg=3.4, spec="Pocket vertical partition isolating fluids from arm")
    add_box_bounds("Frame_PocketBulkhead_Rear", (-0.290, -0.218, 0.302), (0.048, -0.082, 0.752), L, col, mats["alu6061"], bevel=0.002, mass_kg=2.8, spec="Rear pocket bulkhead behind LFT-01 tower")

    # Upper Sealed IP65 Attic Bulkhead (Z = 0.755..0.768) w/ Open Starboard Mast Chimney (X=+0.050..+0.154, Y=-0.220..-0.078)
    add_box_bounds("Frame_UpperIP65Bulkhead_Main", (-0.312, -0.076, 0.755), (0.312, 0.218, 0.768), L, col, mats["alu6061"], bevel=0.002, mass_kg=3.4, spec="IP65 sealed attic floor (Port/Center)")
    add_box_bounds("Frame_UpperIP65Bulkhead_RearS", (-0.312, -0.218, 0.755), (0.048, -0.076, 0.768), L, col, mats["alu6061"], bevel=0.002, mass_kg=0.9, spec="IP65 attic floor (Starboard Rear)")
    add_box_bounds("Frame_UpperPocketRoof_FrontS", (0.155, -0.218, 0.755), (0.312, -0.076, 0.768), L, col, mats["alu6061"], bevel=0.002, mass_kg=0.5, spec="Pocket roof over 5-tool rack (open mast chimney behind X=+155mm)")
    add_box_bounds("Frame_AtticMastWall_Inner", (0.044, -0.082, 0.768), (0.158, -0.074, 0.986), L, col, mats["alu6061"], bevel=0.001, mass_kg=0.6, spec="Sealed IP65 chimney wall separating electronics from LFT-01 lift")
    add_box_bounds("Frame_AtticMastWall_Rear", (0.042, -0.218, 0.768), (0.049, -0.082, 0.986), L, col, mats["alu6061"], bevel=0.001, mass_kg=0.5, spec="Sealed IP65 chimney rear wall behind LFT-01")
    for tag, px, py in [("FL", 0.300, 0.206), ("FR", 0.300, -0.206), ("RL", -0.300, 0.206), ("RR", -0.300, -0.206)]:
        add_box_bounds(f"Frame_AtticPost_{tag}", (px - 0.009, py - 0.009, 0.769), (px + 0.009, py + 0.009, 0.985), L, col, mats["graphite"], bevel=0.0015, mass_kg=0.35, spec="Attic corner post")
        add_cyl(f"Frame_IP68Gland_{tag}", (px * 0.72, abs(py) * 0.55, 0.762), 0.011, 0.018, L, col, mats["ss316"], segs=14, mass_kg=0.05, spec="IP68 sealed cable gland")
    add_box_bounds("Frame_RoofColdPlate_Main", (-0.312, -0.076, 0.986), (0.312, 0.218, 0.996), L, col, mats["alu6061"], bevel=0.002, mass_kg=2.1, spec="Bonded Al roof cold-plate heatsink")
    add_box_bounds("Frame_RoofColdPlate_RearS", (-0.312, -0.218, 0.986), (0.048, -0.076, 0.996), L, col, mats["alu6061"], bevel=0.002, mass_kg=0.5, spec="Roof cold-plate starboard rear")
    add_box_bounds("Frame_RoofColdPlate_FrontS", (0.155, -0.218, 0.986), (0.312, -0.076, 0.996), L, col, mats["alu6061"], bevel=0.002, mass_kg=0.3, spec="Pocket roof trim cap")

    # Front & Rear Safety Bumpers (660 mm X envelope: -0.330..+0.330)
    add_box_bounds("Frame_SafetyBumper_Front", (0.316, -0.215, 0.036), (0.330, 0.215, 0.088), L, col, mats["rubber"], bevel=0.005, mass_kg=1.2, spec="Tactile E-stop front bumper (X=+330mm)")
    add_box_bounds("Frame_SafetyBumper_Rear", (-0.330, -0.215, 0.052), (-0.316, 0.215, 0.092), L, col, mats["rubber"], bevel=0.005, mass_kg=1.0, spec="Tactile rear bumper (X=-330mm)")

    # =========================================================================
    # 2. V2_SHELL_AND_PANELS (660 x 460 x 1,050 mm Cleanroom Shell — peelable)
    # =========================================================================
    L = "V2_SHELL_AND_PANELS"
    add_box_bounds("Shell_PortServiceDoor_F", (0.032, 0.222, 0.095), (0.314, 0.230, 0.752), L, col, mats["shell_door"], bevel=0.003, mass_kg=1.8, spec="Port front door w/ dry-vac shoe recess", explode=[0, 0.48, 0.05])
    add_box_bounds("Shell_PortServiceDoor_R", (-0.314, 0.222, 0.160), (-0.140, 0.230, 0.752), L, col, mats["shell_door"], bevel=0.003, mass_kg=1.6, spec="Port rear cyclone/HEPA access door", explode=[0, 0.48, 0.05])
    add_box_bounds("Shell_RearServiceDoor", (-0.326, -0.216, 0.105), (-0.316, 0.216, 0.752), L, col, mats["slate_shell"], bevel=0.003, mass_kg=2.2, spec="Rear hinged service door", explode=[-0.42, 0, 0.05])
    add_box_bounds("Shell_FrontArmorPanel", (0.316, -0.070, 0.095), (0.326, 0.216, 0.752), L, col, mats["slate_shell"], bevel=0.003, mass_kg=2.0, spec="Front bulkhead armor panel", explode=[0.42, 0, 0.05])
    add_box_bounds("Shell_StarboardRearFlank", (-0.314, -0.230, 0.160), (0.048, -0.222, 0.752), L, col, mats["shell_door"], bevel=0.003, mass_kg=1.8, spec="Starboard rear service panel", explode=[0, -0.48, 0.05])
    add_box_bounds("Shell_AtticHood_Port", (-0.316, 0.220, 0.769), (0.316, 0.230, 0.996), L, col, mats["slate_shell"], bevel=0.003, mass_kg=0.9, spec="Upper attic port shroud", explode=[0, 0.42, 0.16])
    add_box_bounds("Shell_AtticHood_StarboardRear", (-0.316, -0.230, 0.769), (0.048, -0.220, 0.996), L, col, mats["slate_shell"], bevel=0.003, mass_kg=0.6, spec="Upper attic starboard rear shroud", explode=[0, -0.42, 0.16])
    add_box_bounds("Shell_AtticHood_StarboardFront", (0.155, -0.230, 0.769), (0.316, -0.220, 0.996), L, col, mats["slate_shell"], bevel=0.003, mass_kg=0.3, spec="Upper pocket roof starboard shroud (clear of LFT-01 chimney)", explode=[0, -0.42, 0.16])
    add_box_bounds("Shell_AtticHood_Rear", (-0.326, -0.220, 0.769), (-0.316, 0.220, 0.996), L, col, mats["slate_shell"], bevel=0.003, mass_kg=0.8, spec="Upper attic rear shroud", explode=[-0.36, 0, 0.16])
    add_box_bounds("Shell_AtticHood_Front", (0.316, -0.220, 0.769), (0.326, 0.220, 0.996), L, col, mats["slate_shell"], bevel=0.003, mass_kg=0.9, spec="Upper attic front shroud", explode=[0.36, 0, 0.16])

    # =========================================================================
    # 3. V2_MOBILITY_ROCKER_DRIVE (2x 200W Planetary + 4.5:1 Rocker + 4x Twin Castors)
    # =========================================================================
    L = "V2_MOBILITY_ROCKER_DRIVE"
    for side, sy, sgn in [("Port_L", 0.195, 1.0), ("Starboard_R", -0.195, -1.0)]:
        # Ø150 x 45 mm drive tire touching Z=0.000 at X=-0.055, Y=±0.195
        add_cyl(f"DRV_WheelTire_{side}", (-0.055, sy, 0.075), 0.075, 0.044, L, col, mats["rubber"], rot=(math.pi / 2, 0, 0), segs=32, mass_kg=1.4, spec="Ø150x45mm wet-grip polyurethane tire")
        add_cyl(f"DRV_WheelHub_{side}", (-0.055, sy, 0.075), 0.046, 0.047, L, col, mats["hub_blue"], rot=(math.pi / 2, 0, 0), segs=24, mass_kg=0.6, spec="CNC drive hub")
        # 200W 48V 30:1 Planetary BLDC motor + encoder inboard of wheel
        add_cyl(f"DRV_Motor200W_{side}", (-0.055, sy - sgn * 0.050, 0.075), 0.033, 0.048, L, col, mats["graphite"], rot=(math.pi / 2, 0, 0), segs=20, mass_kg=2.1, spec="200W 48V 30:1 planetary BLDC gearmotor (15.66 N.m cont)")
        # 4.5:1 Rocker Suspension Beam + Preload Spring
        add_box_bounds(f"DRV_RockerBeam_{side}", (-0.115, min(sy - sgn * 0.055, sy - sgn * 0.035), 0.112), (0.005, max(sy - sgn * 0.055, sy - sgn * 0.035), 0.138), L, col, mats["ss316"], bevel=0.002, mass_kg=1.1, spec="4.5:1 preload rocker suspension arm (67.4% drive load share)")
        add_cyl(f"DRV_RockerSpring_{side}", (-0.025, sy - sgn * 0.045, 0.165), 0.014, 0.050, L, col, mats["pu_orange"], segs=14, mass_kg=0.3, spec="Rocker preload coil spring")

    # 4x Ø75 mm Twin-Wheel Swivel Castors (DRV-04 qty=4): FL (+0.230,+0.105), FR (+0.230,-0.165), RL (-0.225,+0.160), RR (-0.225,-0.160)
    castors = [
        ("FL", 0.230, 0.105),
        ("FR", 0.230, -0.165),
        ("RL", -0.225, 0.160),
        ("RR", -0.225, -0.160),
    ]
    for tag, cx, cy in castors:
        # Twin rollers Ø75 x 14 mm each (touching Z=0.000)
        add_cyl(f"DRV_TwinCastorWheelA_{tag}", (cx, cy + 0.012, 0.0375), 0.0375, 0.014, L, col, mats["rubber"], rot=(math.pi / 2, 0, 0), segs=24, mass_kg=0.25, spec="Ø75mm twin-wheel PU castor")
        add_cyl(f"DRV_TwinCastorWheelB_{tag}", (cx, cy - 0.012, 0.0375), 0.0375, 0.014, L, col, mats["rubber"], rot=(math.pi / 2, 0, 0), segs=24, mass_kg=0.25, spec="Ø75mm twin-wheel PU castor")
        add_box_bounds(f"DRV_TwinCastorYoke_{tag}", (cx - 0.022, cy - 0.024, 0.036), (cx + 0.022, cy + 0.024, 0.088), L, col, mats["ss316"], bevel=0.002, mass_kg=0.35, spec="SS316 swivel fork")
        add_cyl(f"DRV_TwinCastorPlate_{tag}", (cx, cy, 0.092), 0.028, 0.008, L, col, mats["ss316"], segs=18, mass_kg=0.15, spec="Swivel bearing plate")

    # =========================================================================
    # 4. V2_FLOOR_SCRUB_CYL_DECK (Ø100 x 320 mm Cylindrical Roller + 0.8L Hopper + 410mm V-Squeegee)
    # =========================================================================
    L = "V2_FLOOR_SCRUB_CYL_DECK"
    # Centered at X=+0.120, Y=-0.020 (Y in [-0.180, +0.140]) -> 22mm clear of front castors, 12mm clear of port dry vac shoe!
    add_cyl("FLR_CylindricalRoller_320mm", (0.120, -0.020, 0.050), 0.050, 0.316, L, col, mats["roller_bristle"], rot=(math.pi / 2, 0, 0), segs=28, mass_kg=2.2, spec="Ø100x320mm cylindrical scrub roller (1350 RPM)")
    add_box_bounds("FLR_RollerSwingCradle", (0.068, -0.186, 0.096), (0.172, 0.146, 0.114), L, col, mats["ss316"], bevel=0.002, mass_kg=1.8, spec="Spring-loaded swing-arm roller shroud")
    add_cyl("FLR_RollerDriveMotor_200W", (0.120, -0.155, 0.135), 0.024, 0.056, L, col, mats["graphite"], rot=(math.pi / 2, 0, 0), segs=16, mass_kg=1.1, spec="200W BLDC cylindrical brush motor")
    add_cyl("FLR_DeckLiftActuator_25mm", (0.120, -0.020, 0.155), 0.018, 0.078, L, col, mats["alu6061"], segs=16, mass_kg=0.7, spec="Motorized >=25mm threshold lift actuator")
    add_cyl("FLR_SprayBar_3Nozzle", (0.178, -0.020, 0.072), 0.006, 0.280, L, col, mats["ss316"], rot=(math.pi / 2, 0, 0), segs=12, mass_kg=0.25, spec="3-nozzle EO/HOCl floor spray bar")

    # Upstream 0.8L Debris Hopper + SS316 Detangling Comb (X = +0.006..+0.062)
    add_box_bounds("FLR_DebrisHopper_08L", (0.008, -0.170, 0.018), (0.062, 0.135, 0.090), L, col, mats["pu_orange"], bevel=0.003, mass_kg=0.8, spec="0.8L removable slide-out hair & debris hopper")
    add_box_bounds("FLR_SS316_CombLip", (0.062, -0.165, 0.036), (0.070, 0.130, 0.048), L, col, mats["ss316"], bevel=0.001, mass_kg=0.2, spec="SS316 detangling comb scraper")

    # Retractable Dual Edge Sweepers (FLR-03) inside front nose ahead of front castors (X_max <= +325mm)
    add_cyl("FLR_EdgeSweeper_Port", (0.280, 0.045, 0.016), 0.044, 0.012, L, col, mats["pu_orange"], segs=20, mass_kg=0.35, spec="Retractable front edge sweeper (stowed inside 660x460mm)")
    add_cyl("FLR_EdgeSweeper_Starboard", (0.280, -0.075, 0.016), 0.044, 0.012, L, col, mats["pu_orange"], segs=20, mass_kg=0.35, spec="Retractable front edge sweeper (stowed inside 660x460mm)")

    # Floating 410 mm Curved V-Squeegee (X = -0.295, Y = -0.205..+0.205, behind rear castors X = -0.225!)
    add_box_bounds("FLR_VSqueegeeWing_L", (-0.305, 0.002, 0.000), (-0.285, 0.204, 0.042), L, col, mats["squeegee_linatex"], rot=(0, 0, -0.14), bevel=0.002, mass_kg=0.6, spec="410mm curved V-squeegee blade (left)")
    add_box_bounds("FLR_VSqueegeeWing_R", (-0.305, -0.204, 0.000), (-0.285, -0.002, 0.042), L, col, mats["squeegee_linatex"], rot=(0, 0, 0.14), bevel=0.002, mass_kg=0.6, spec="410mm curved V-squeegee blade (right)")
    add_box_bounds("FLR_SqueegeeCarrierNeck", (-0.295, -0.055, 0.044), (-0.270, 0.055, 0.085), L, col, mats["ss316"], bevel=0.002, mass_kg=0.8, spec="Floating ±15 deg castered squeegee lift neck")
    add_cyl("FLR_Domel457_WetTurbine", (-0.095, 0.025, 0.702), 0.062, 0.082, L, col, mats["graphite"], segs=24, mass_kg=1.8, spec="Domel 457 48V 360W bypass wet recovery turbine (18 L/s @ 8.4 kPa)")

    # =========================================================================
    # 5. V2_PORT_SIDE_DRY_VAC (Port +Y 240mm Drop Shoe + Cyclone + H13 HEPA + Domel 758 + 3L Bin)
    # =========================================================================
    L = "V2_PORT_SIDE_DRY_VAC"
    # Stowed flush at Y=+0.158..+0.224, X=+0.032..+0.272 (ahead of port drive wheel X<=+0.020, outboard of FL castor Y<=+0.143)
    add_box_bounds("VAC_PortDropShoe_240mm", (0.032, 0.158, 0.008), (0.272, 0.222, 0.062), L, col, mats["graphite"], bevel=0.004, mass_kg=1.1, spec="240mm port dry-vac drop shoe (swings +35mm to 495mm corridor reach)")
    add_cyl("VAC_DropShoeBrushRoll_40W", (0.152, 0.190, 0.022), 0.015, 0.210, L, col, mats["pu_orange"], rot=(0, math.pi / 2, 0), segs=16, mass_kg=0.35, spec="40W dry carpet/tile brush roll")
    add_box_bounds("VAC_SplashShutterGate", (0.042, 0.152, 0.010), (0.262, 0.157, 0.058), L, col, mats["rubber"], bevel=0.001, mass_kg=0.2, spec="Wet-mode silicone splash seal gate")
    add_cyl("VAC_DropShoeLiftActuator", (0.152, 0.190, 0.095), 0.015, 0.060, L, col, mats["alu6061"], segs=14, mass_kg=0.4, spec="Dry shoe +25mm retract & +35mm swing actuator")
    # Vertical Cyclone + H13 HEPA + Domel 758 + 3.0L Dust Bin in port rear column (X=-0.245..-0.135, Y=+0.128..+0.214, Z=0.165..0.742)
    add_box_bounds("VAC_DryDustBin_3L", (-0.242, 0.128, 0.168), (-0.138, 0.214, 0.302), L, col, mats["cyclone_smoke"], bevel=0.003, mass_kg=0.7, spec="3.0L pull-out dry dust bin (above drive wheel)")
    add_cyl("VAC_CycloneSeparator", (-0.190, 0.171, 0.422), 0.046, 0.210, L, col, mats["cyclone_smoke"], segs=24, mass_kg=0.8, spec="Vertical cyclone pre-separator")
    add_cyl("VAC_H13_HEPA_Filter", (-0.190, 0.171, 0.585), 0.044, 0.092, L, col, mats["hepa_white"], segs=24, mass_kg=0.35, spec="Pleated H13 HEPA dry exhaust cartridge")
    add_cyl("VAC_Domel758_DryBlower", (-0.190, 0.171, 0.690), 0.048, 0.096, L, col, mats["alu6061"], segs=24, mass_kg=1.2, spec="Domel 758 48V 320W thru-flow dry blower (24 L/s @ 6.4 kPa)")

    # =========================================================================
    # 6. V2_POWER_48V_24V_PDU (48V 40Ah LiFePO4 + 48->24V 40A DC-DC + Regen Clamp + STO Relays)
    # =========================================================================
    L = "V2_POWER_48V_24V_PDU"
    add_box_bounds("PWR_BatteryPack_48V40Ah", (-0.138, -0.128, 0.058), (-0.008, 0.128, 0.236), L, col, mats["batt_blue"], bevel=0.004, mass_kg=16.5, spec="48.0V (15S) 40Ah LiFePO4 pack (1,920 Wh) + 100A Smart BMS")
    add_box_bounds("PWR_SmartBMS_Board", (-0.132, -0.090, 0.238), (-0.014, 0.090, 0.252), L, col, mats["pcb_green"], bevel=0.001, mass_kg=0.45, spec="15S 100A Smart BMS CAN telemetry")
    add_box_bounds("PWR_RegenBrakeClamp_5Ohm100W", (-0.230, -0.105, 0.236), (-0.155, -0.015, 0.282), L, col, mats["copper"], bevel=0.002, mass_kg=0.55, spec="5 Ohm 100W active regen clamp (<54.8V ZLAC protection)")
    add_box_bounds("PWR_AlbrightSW80_Contactor", (-0.230, 0.005, 0.210), (-0.155, 0.095, 0.282), L, col, mats["graphite"], bevel=0.002, mass_kg=0.75, spec="Albright SW80 100A main contactor + pre-charge & MIDI fuse")
    # Isolated 48V->24V 40A DC-DC + Dual G7SA Safety Relays inside sealed IP65 attic (Z = 0.772..0.845)
    add_box_bounds("PWR_IsoDCDC_48to24V_40A", (-0.220, -0.185, 0.772), (-0.085, -0.045, 0.838), L, col, mats["alu6061"], bevel=0.003, mass_kg=1.4, spec="Isolated 48V->24V 40A (960W) regulated converter for arm & fluidics")
    add_box_bounds("PWR_SafetyRelay_G7SA_STO", (-0.220, 0.045, 0.772), (-0.085, 0.175, 0.822), L, col, mats["pcb_red"], bevel=0.002, mass_kg=0.45, spec="Dual-channel G7SA Cat.3 STO safety relay board")

    # =========================================================================
    # 7. V2_FLUIDICS_AND_EO_TANKS (12L Clean + 14L Dirty + 2x1.5L Pods + EO/HOCl Cell + Manifold)
    # =========================================================================
    L = "V2_FLUIDICS_AND_EO_TANKS"
    add_hollow_tank("WAT_01_CleanTank_12L", (0.032, -0.065, 0.304), (0.252, 0.105, 0.644), 0.005, L, col, mats["tank_clean"], mass_kg=1.8, spec="12.0L Rotomolded HDPE Clean Water Tank")
    add_box_bounds("WAT_01_CleanLiquidLevel", (0.039, -0.058, 0.311), (0.245, 0.098, 0.575), L, col, mats["liquid_clean"], mass_kg=10.2, spec="Clean water working fill (~85%)")

    add_hollow_tank("WAT_02_DirtyTank_14L", (-0.212, -0.065, 0.304), (0.018, 0.114, 0.654), 0.005, L, col, mats["tank_dirty"], mass_kg=2.1, spec="14.0L Recovery Tank (>12L clean capacity)")
    add_box_bounds("WAT_02_DirtyLiquidLevel", (-0.205, -0.058, 0.311), (0.011, 0.107, 0.420), L, col, mats["liquid_dirty"], mass_kg=3.0, spec="Dirty recovery water level")
    add_cyl("WAT_02_MeshHairBasket", (-0.155, 0.025, 0.545), 0.036, 0.130, L, col, mats["ss316"], segs=16, mass_kg=0.35, spec="Removable SS316 hair strainer basket + float cutoff")

    add_hollow_tank("EXC_02_DescalerPod_1_5L", (-0.302, -0.065, 0.495), (-0.224, 0.098, 0.665), 0.004, L, col, mats["tank_acid"], mass_kg=0.45, spec="1.5L Acid Descaler Pod (FKM/PVDF wetted)")
    add_hollow_tank("WAT_05_BrinePod_1_5L", (-0.302, -0.065, 0.304), (-0.224, 0.030, 0.480), 0.004, L, col, mats["tank_brine"], mass_kg=0.45, spec="1.5L NaCl Brine Pod")
    add_box_bounds("WAT_05_EO_HOCl_ReactorCell", (-0.302, 0.038, 0.304), (-0.224, 0.112, 0.480), L, col, mats["ss316"], bevel=0.002, mass_kg=0.75, spec="Reverse-polarity RuO2-Ti EO/HOCl flow-through cell (150-200 ppm)")

    add_box_bounds("WAT_04_SolenoidManifold_4Way", (0.055, -0.055, 0.665), (0.215, 0.095, 0.725), L, col, mats["ss316"], bevel=0.002, mass_kg=1.2, spec="4-way PVDF/SS316 solenoid manifold + 24V dosing pumps")

    # =========================================================================
    # 8. V2_STARBOARD_ARM_7DOF (900/600mm Lift/Slide + 5-DOF QDD Arm + Hybrid J5 Hub)
    # =========================================================================
    L = "V2_STARBOARD_ARM_7DOF"
    # LFT-01 Mast Column (X=+0.052..+0.094, Y=-0.188..-0.112, Z=0.302..0.746)
    add_box_bounds("LFT_01_MastColumn", (0.054, -0.184, 0.302), (0.086, -0.116, 0.746), L, col, mats["ss316"], bevel=0.002, mass_kg=3.4, spec="LFT-01 900mm telescopic vertical lift column")
    add_box_bounds("LFT_01_RailHGR15_A", (0.086, -0.180, 0.305), (0.096, -0.168, 0.742), L, col, mats["graphite"], mass_kg=0.7, spec="Dual HGR15 profile rail A (>=250 N.m pitch rating)")
    add_box_bounds("LFT_01_RailHGR15_B", (0.086, -0.132, 0.305), (0.096, -0.120, 0.742), L, col, mats["graphite"], mass_kg=0.7, spec="Dual HGR15 profile rail B (>=120mm spaced carriages)")
    add_cyl("LFT_01_BallScrew_SFU2005", (0.091, -0.150, 0.525), 0.008, 0.435, L, col, mats["alu6061"], segs=12, mass_kg=0.6, spec="SFU2005 ball screw + 48V fail-safe EM brake")

    # Moving Arm Base Assembly (stowed at LFT-01=0, LFT-02=0, J1=0, J2=+74 deg, J3=-164 deg)
    add_box_bounds("LFT_01_TelescopicStage", (0.062, -0.172, 0.306), (0.084, -0.128, 0.742), L, col, mats["alu6061"], bevel=0.001, mass_kg=1.2, spec="Telescopic inner stage extending +900mm with LFT-01")
    add_box_bounds("LFT_01_CarriageBlock", (0.094, -0.188, 0.306), (0.118, -0.112, 0.390), L, col, mats["alu6061"], bevel=0.002, mass_kg=1.4, spec="LFT-01 lift carriage")
    add_box_bounds("LFT_02_SlideBoom", (0.098, -0.166, 0.328), (0.144, -0.134, 0.356), L, col, mats["ss316"], bevel=0.001, mass_kg=0.8, spec="Telescopic dual-rail slide beam extending +600mm")
    add_box_bounds("LFT_02_DualRailSlide", (0.096, -0.178, 0.322), (0.146, -0.122, 0.362), L, col, mats["arm_titanium"], bevel=0.002, mass_kg=1.5, spec="LFT-02 600mm dual-rail telescopic slide (LFT-02>=220mm interlock)")

    # J1 Yaw & J2 Shoulder Pitch at [0.112, -0.150, 0.388]
    j1_xyz = (0.112, -0.150, 0.372)
    j2_xyz = (0.112, -0.150, 0.388)
    add_cyl("ARM_J1_Yaw_DMJ8009P", j1_xyz, 0.044, 0.036, L, col, mats["arm_titanium"], segs=24, mass_kg=0.95, spec="DM-J8009P-2EC J1 Yaw (±120 deg, 24V regulated)")
    add_cyl("ARM_J2_Pitch_DMJ8009P", j2_xyz, 0.046, 0.056, L, col, mats["arm_titanium"], rot=(math.pi / 2, 0, 0), segs=24, mass_kg=1.1, spec="DM-J8009P-2EC J2 Pitch (-30..+95 deg + ARM-03 gas assist)")
    add_cyl("ARM_03_GasSpringAssist", (0.100, -0.182, 0.478), 0.011, 0.145, L, col, mats["arm_gold"], rot=(0, 0.20, 0), segs=12, mass_kg=0.35, spec="Suspa C16 ARM-03 >=18 N.m counterbalance gas strut")

    # J2 = +74 deg up -> J3 at ~[0.2016, -0.150, 0.7004] (>12 mm clear below Z=0.755 roof!)
    th2 = math.radians(74.0)
    L_upper = 0.325
    j3_xyz = (j2_xyz[0] + L_upper * math.cos(th2), -0.150, j2_xyz[2] + L_upper * math.sin(th2))
    # j3_xyz ~ (0.1906, -0.150, 0.7103) -> 45 mm clear under Z=0.755 pocket roof!
    upper_mid = tuple((j2_xyz[i] + j3_xyz[i]) * 0.5 for i in range(3))
    add_cyl("ARM_UpperArmLink_325mm", upper_mid, 0.024, L_upper, L, col, mats["alu6061"], rot=(0, math.pi / 2 - th2, 0), segs=18, mass_kg=1.8, spec="325mm upper arm boom")
    add_cyl("ARM_J3_Elbow_DMJ8009P", j3_xyz, 0.042, 0.052, L, col, mats["arm_titanium"], rot=(math.pi / 2, 0, 0), segs=24, mass_kg=1.0, spec="DM-J8009P-2EC J3 Elbow (-156..+75 deg)")

    # J3 = -166 deg from J2 -> global -90 deg straight down!
    th3_glob = math.radians(-90.0)
    L_fore = 0.15675
    j4_xyz = (j3_xyz[0], -0.150, j3_xyz[2] - L_fore)
    fore_mid = (j3_xyz[0], -0.150, j3_xyz[2] - L_fore * 0.5)
    add_cyl("ARM_ForearmLink_157mm", fore_mid, 0.021, L_fore, L, col, mats["alu6061"], segs=18, mass_kg=1.2, spec="156.75mm forearm link")
    add_cyl("ARM_J4_Roll_DMJ4340P", j4_xyz, 0.029, 0.054, L, col, mats["arm_gold"], segs=20, mass_kg=0.55, spec="DM-J4340P-2EC J4 Roll (regulated 24V, <=32V OVP safe)")

    L_wrist_tube = 0.12825
    j5_xyz = (j4_xyz[0], -0.150, j4_xyz[2] - L_wrist_tube)
    wrist_tube_mid = (j4_xyz[0], -0.150, j4_xyz[2] - L_wrist_tube * 0.5)
    add_cyl("ARM_WristTube_128mm", wrist_tube_mid, 0.019, L_wrist_tube, L, col, mats["alu6061"], segs=16, mass_kg=0.65, spec="128.25mm wrist roll shaft")
    add_cyl("ARM_J5_Pitch_DMJ8009P", j5_xyz, 0.036, 0.048, L, col, mats["arm_titanium"], rot=(math.pi / 2, 0, 0), segs=22, mass_kg=0.95, spec="DM-J8009P-2EC J5 Wrist Pitch (-110..+35 deg)")

    # Integrated J5 Hybrid Wrist Hub (Z ~ 0.425 down to 0.340, X ~ 0.190 -> clears LFT-01 X<=0.118 & Tools X>=0.232!)
    hub_z = j5_xyz[2] - 0.048
    add_cyl("ARM_J5_HybridHub_SEN01_TLS01", (j5_xyz[0], -0.150, hub_z), 0.028, 0.052, L, col, mats["ss316"], segs=20, mass_kg=0.85, spec="Upstream TLS-01 0.8 N.m spline + SEN-01 6-axis F/T + Viton 3-port bayonet")
    add_box_bounds("ARM_CAM02_GeminiE_Wrist", (j5_xyz[0] + 0.022, -0.172, hub_z - 0.012), (j5_xyz[0] + 0.036, -0.128, hub_z + 0.014), L, col, mats["optic_glass"], bevel=0.002, mass_kg=0.22, spec="CAM-02 Orbbec Gemini E wrist RGB-D")
    add_box_bounds("ARM_UtilityClamp_2F_JawL", (j5_xyz[0] - 0.022, -0.184, hub_z - 0.036), (j5_xyz[0] + 0.010, -0.174, hub_z - 0.008), L, col, mats["arm_gold"], bevel=0.001, mass_kg=0.15, spec="Permanent recessed 2F collar clamp (lids/doors)")
    add_box_bounds("ARM_UtilityClamp_2F_JawR", (j5_xyz[0] - 0.022, -0.126, hub_z - 0.036), (j5_xyz[0] + 0.010, -0.116, hub_z - 0.008), L, col, mats["arm_gold"], bevel=0.001, mass_kg=0.15, spec="Permanent recessed 2F collar clamp (lids/doors)")

    # =========================================================================
    # 9. V2_FIVE_TOOL_BAY_AND_BAFFLE (2-Tier Segregated 5-Tool Cassette in Starboard Pocket)
    # =========================================================================
    L = "V2_FIVE_TOOL_BAY_AND_BAFFLE"
    # Sloped SS316 Drip Baffle at Z = 0.470..0.478 (X = +0.226..+0.312, Y = -0.216..-0.084)
    add_box_bounds("TOOL_SS316_DripBaffle", (0.226, -0.216, 0.470), (0.312, -0.084, 0.478), L, col, mats["ss316"], rot=(0, 0.08, 0), bevel=0.001, mass_kg=0.65, spec="SS316 sloped drip baffle isolating dirty WC/urinal cups from clean shelf")
    # Lower Wet-Dip Tier (Z = 0.305..0.455): 2 Vortex EO/HOCl Rinse Cups + Tools 1 & 2
    add_cyl("TOOL_VortexCup1_Commode", (0.272, -0.182, 0.342), 0.026, 0.070, L, col, mats["tank_brine"], segs=18, mass_kg=0.25, spec="EO/HOCl Vortex self-wash basin #1")
    add_cyl("TOOL_01_CommodeBrush", (0.272, -0.182, 0.405), 0.020, 0.082, L, col, mats["tool_red"], segs=16, mass_kg=0.32, spec="Tool 1: Dedicated Western Commode Brush (J-neck)")
    add_cyl("TOOL_VortexCup2_Urinal", (0.272, -0.118, 0.342), 0.026, 0.070, L, col, mats["tank_brine"], segs=18, mass_kg=0.25, spec="EO/HOCl Vortex self-wash basin #2")
    add_cyl("TOOL_02_UrinalBrush", (0.272, -0.118, 0.405), 0.020, 0.082, L, col, mats["tool_amber"], segs=16, mass_kg=0.30, spec="Tool 2: Dedicated Urinal Porcelain Brush")

    # Upper Clean Dry-Indexed Shuttle Shelf (Z = 0.505..0.640): Tools 3, 4, 5
    add_box_bounds("TOOL_CleanShuttleRail", (0.285, -0.212, 0.508), (0.310, -0.088, 0.522), L, col, mats["alu6061"], bevel=0.001, mass_kg=0.45, spec="3-slot motorized upper shuttle shelf")
    add_cyl("TOOL_03_BasinBrush", (0.268, -0.190, 0.575), 0.018, 0.078, L, col, mats["tool_blue"], segs=16, mass_kg=0.26, spec="Tool 3: Dedicated Washbasin Radial Brush")
    add_cyl("TOOL_04_WallTileBrush", (0.268, -0.150, 0.575), 0.018, 0.078, L, col, mats["tool_green"], segs=16, mass_kg=0.28, spec="Tool 4: Dual-Pad Counter-Rotating Wall/Tile Brush")
    add_box_bounds("TOOL_05_MirrorWiper", (0.252, -0.122, 0.538), (0.284, -0.096, 0.625), L, col, mats["tool_cyan"], bevel=0.002, mass_kg=0.24, spec="Tool 5: Microfiber + Silicone Squeegee Mirror Head")

    # =========================================================================
    # 10. V2_COMPUTE_SENSORS_SAFETY (Orin Nano + PIB1 + 2x S2L LiDAR + Gemini 335 + mmWave + DPDP)
    # =========================================================================
    L = "V2_COMPUTE_SENSORS_SAFETY"
    add_box_bounds("CMP_PIB1_CarrierPCB", (-0.065, -0.020, 0.772), (0.095, 0.145, 0.782), L, col, mats["pcb_green"], bevel=0.001, mass_kg=0.35, spec="PIB1 6-layer MCU & CAN-FD safety carrier")
    add_box_bounds("CMP_JetsonOrinNano_8GB", (-0.045, 0.010, 0.786), (0.065, 0.115, 0.832), L, col, mats["pcb_black"], bevel=0.002, mass_kg=0.25, spec="NVIDIA Jetson Orin Nano 8GB (67 TOPS)")
    add_box_bounds("CMP_OrinHeatsink", (-0.042, 0.015, 0.834), (0.062, 0.110, 0.858), L, col, mats["alu6061"], bevel=0.001, mass_kg=0.32, spec="Thermal bridge to roof cold plate")
    # Dual Diagonal RPLIDAR S2L at FL (+0.285,+0.185,0.178) & RR (-0.285,-0.185,0.178)
    add_cyl("SEN_LiDAR_S2L_FL", (0.282, 0.182, 0.178), 0.028, 0.038, L, col, mats["optic_glass"], segs=22, mass_kg=0.20, spec="RPLIDAR S2L Front-Left (360 deg blind-spot-free diagonal pair)")
    add_cyl("SEN_LiDAR_S2L_RR", (-0.282, -0.182, 0.178), 0.028, 0.038, L, col, mats["optic_glass"], segs=22, mass_kg=0.20, spec="RPLIDAR S2L Rear-Right (360 deg blind-spot-free diagonal pair)")
    # Head Sensor Mast / Visor (Z = 0.997..1.050 -> total height 1,050 mm!)
    add_box_bounds("SEN_HeadVisorPod", (0.235, -0.095, 0.998), (0.318, 0.095, 1.050), L, col, mats["graphite"], bevel=0.006, mass_kg=0.65, spec="Head sensor crown (Z max = 1,050 mm)")
    add_box_bounds("SEN_CAM01_Gemini335", (0.304, -0.048, 1.012), (0.324, 0.048, 1.040), L, col, mats["optic_glass"], bevel=0.002, mass_kg=0.20, spec="CAM-01 Orbbec Gemini 335 Head RGB-D")
    add_box_bounds("SEN_mmWave_HLK_LD2410B", (0.312, -0.024, 0.950), (0.328, 0.024, 0.978), L, col, mats["pcb_green"], bevel=0.001, mass_kg=0.05, spec="24 GHz mmWave human presence radar (DPDP privacy gate)")
    add_box_bounds("SEN_EXC08_DPDP_LED", (0.314, -0.075, 1.000), (0.324, 0.075, 1.008), L, col, mats["led_cyan"], bevel=0.001, mass_kg=0.05, spec="EXC-08 hardware camera power-off DPDP privacy indicator")
    add_box_bounds("SAF_EStopBracket_L", (0.016, 0.196, 0.895), (0.064, 0.218, 0.935), L, col, mats["graphite"], bevel=0.001, mass_kg=0.08, spec="E-Stop L inner frame bracket")
    add_box_bounds("SAF_EStopBracket_R", (0.016, -0.218, 0.895), (0.064, -0.196, 0.935), L, col, mats["graphite"], bevel=0.001, mass_kg=0.08, spec="E-Stop R inner frame bracket")
    add_cyl("SAF_EStop_L", (0.040, 0.222, 0.915), 0.020, 0.014, L, col, mats["estop_red"], rot=(math.pi / 2, 0, 0), segs=18, mass_kg=0.12, spec="Dual-channel ISO 13850 E-Stop Left (flush <=230mm)")
    add_cyl("SAF_EStop_R", (0.040, -0.222, 0.915), 0.020, 0.014, L, col, mats["estop_red"], rot=(math.pi / 2, 0, 0), segs=18, mass_kg=0.12, spec="Dual-channel ISO 13850 E-Stop Right (flush <=230mm)")

    # =========================================================================
    # 11. V2_WIRING_AND_PLUMBING (Isolated Wet Squeegee Hose, Dry Vac Duct, 48V/24V Bus & Arm Dress)
    # =========================================================================
    L = "V2_WIRING_AND_PLUMBING"
    # Wet Squeegee 32mm Riser Hose -> WAT_02 Dirty Tank (strictly inside X=-0.275..-0.180, Y=+0.080)
    add_tube("PIPE_WetSqueegeeRiser_32mm", [(-0.275, 0.050, 0.060), (-0.275, 0.075, 0.285), (-0.230, 0.075, 0.635), (-0.155, 0.045, 0.650)], 0.014, L, col, mats["tube_amber"], spec="32mm ID wet recovery riser to 14L dirty tank")
    # Dry Vac 38mm Duct from Port Shoe -> Cyclone (strictly Y=+0.155..+0.205, X=+0.035..-0.190)
    add_tube("DUCT_PortDryVac_38mm", [(0.045, 0.190, 0.062), (0.038, 0.190, 0.240), (-0.120, 0.171, 0.295), (-0.145, 0.171, 0.420)], 0.017, L, col, mats["tube_vac"], spec="38mm rigid isolated dry-vac duct")
    # Clean Fluid Feed from WAT_01 -> Spray Bar & Manifold
    add_tube("PIPE_CleanToSprayBar", [(0.140, -0.020, 0.650), (0.195, -0.020, 0.680), (0.195, -0.020, 0.085)], 0.006, L, col, mats["tube_aqua"], spec="Clean EO/HOCl feed to floor spray bar")
    # 48V Main Power Bus Riser (Battery -> Contactor -> Attic DC-DC)
    add_tube("WIRE_48V_MainBus", [(-0.120, 0.020, 0.245), (-0.190, 0.045, 0.265), (-0.265, -0.040, 0.760), (-0.155, -0.105, 0.785)], 0.005, L, col, mats["wire_red"], spec="48V main bus (50A MIDI protected)")
    # Dynamic Drag-Chain Arm Harness (R50mm loop along LFT-01 to J2)
    add_tube("WIRE_ArmDragChain_CAN_Fluid", [(0.055, -0.115, 0.755), (0.042, -0.140, 0.560), (0.095, -0.150, 0.390)], 0.006, L, col, mats["wire_yellow"], spec="High-flex R50mm drag chain (CAN-FD + 24V + 3 wrist lines)")

    # =========================================================================
    # 12. V2_DOCKING_STATION_DCK02 (Utility-Closet Auto-Refill / Drain / RO / 48V 15A Charge)
    # =========================================================================
    L = "V2_DOCKING_STATION_DCK02"
    add_box_bounds("DCK_FloorBasePlate", (-0.520, -0.160, 0.000), (-0.360, 0.160, 0.020), L, col, mats["graphite"], bevel=0.003, mass_kg=0.0, spec="DCK-02 floor alignment ramp & base")
    add_box_bounds("DCK_ServicePylon", (-0.530, -0.145, 0.020), (-0.395, 0.145, 0.760), L, col, mats["slate_shell"], bevel=0.005, mass_kg=0.0, spec="DCK-02 janitor-closet utility pylon")
    add_cyl("DCK_RO_SoftenerCartridge", (-0.460, 0.085, 0.420), 0.038, 0.340, L, col, mats["tank_clean"], segs=20, mass_kg=0.0, spec="Inline RO/softener cartridge (300-800 ppm Indian hard water)")
    add_box_bounds("DCK_Charger_54_75V_15A", (-0.495, -0.095, 0.240), (-0.420, 0.015, 0.420), L, col, mats["alu6061"], bevel=0.002, mass_kg=0.0, spec="54.75V 15A LiFePO4 dock charger")
    add_box_bounds("DCK_ChargePad_L", (-0.395, 0.045, 0.135), (-0.382, 0.075, 0.175), L, col, mats["copper"], bevel=0.002, mass_kg=0.0, spec="Blind-mate 48V charge pad L")
    add_box_bounds("DCK_ChargePad_R", (-0.395, -0.075, 0.135), (-0.382, -0.045, 0.175), L, col, mats["copper"], bevel=0.002, mass_kg=0.0, spec="Blind-mate 48V charge pad R")
    add_cyl("DCK_RefillCoupler", (-0.388, 0.025, 0.235), 0.014, 0.024, L, col, mats["ss316"], rot=(0, math.pi / 2, 0), segs=16, mass_kg=0.0, spec="Self-sealing clean water blind-mate coupler (±10mm funnel)")
    add_cyl("DCK_DrainCoupler", (-0.388, -0.025, 0.235), 0.014, 0.024, L, col, mats["pu_orange"], rot=(0, math.pi / 2, 0), segs=16, mass_kg=0.0, spec="Self-sealing dirty drain coupler")

    return list(col.objects)


def verify_static_clearances(objs):
    """Verify overall robot bounds (660x460x1050 mm) and check pairwise solid overlaps."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    robot_min = [1e9, 1e9, 1e9]
    robot_max = [-1e9, -1e9, -1e9]
    boxes = {}
    for obj in objs:
        if obj.type != "MESH":
            continue
        eo = obj.evaluated_get(depsgraph)
        m = eo.to_mesh()
        wm = obj.matrix_world
        xs, ys, zs = [], [], []
        for v in m.vertices:
            wv = wm @ v.co
            xs.append(wv.x)
            ys.append(wv.y)
            zs.append(wv.z)
        eo.to_mesh_clear()
        bmin = (min(xs), min(ys), min(zs))
        bmax = (max(xs), max(ys), max(zs))
        boxes[obj.name] = (bmin, bmax, obj.get("cad_layer", ""))
        if obj.get("cad_layer") != "V2_DOCKING_STATION_DCK02":
            for i in range(3):
                robot_min[i] = min(robot_min[i], bmin[i])
                robot_max[i] = max(robot_max[i], bmax[i])

    dims_mm = [(robot_max[i] - robot_min[i]) * 1000.0 for i in range(3)]
    print(f"ROBOT_BOUNDS_MM: X=[{robot_min[0]*1000:.1f}, {robot_max[0]*1000:.1f}] "
          f"Y=[{robot_min[1]*1000:.1f}, {robot_max[1]*1000:.1f}] "
          f"Z=[{robot_min[2]*1000:.1f}, {robot_max[2]*1000:.1f}] "
          f"SIZE=({dims_mm[0]:.1f} x {dims_mm[1]:.1f} x {dims_mm[2]:.1f}) mm")
    assert dims_mm[0] <= 660.5 and dims_mm[1] <= 460.5 and dims_mm[2] <= 1050.5, f"Envelope exceeded: {dims_mm}"

    # Critical cross-subsystem clearance pairs (must have >= 0 mm gap / zero overlap!)
    check_pairs = [
        ("FLR_CylindricalRoller_320mm", "DRV_TwinCastorWheelA_FL"),
        ("FLR_CylindricalRoller_320mm", "DRV_TwinCastorWheelA_FR"),
        ("FLR_CylindricalRoller_320mm", "DRV_WheelTire_Port_L"),
        ("FLR_CylindricalRoller_320mm", "DRV_WheelTire_Starboard_R"),
        ("FLR_CylindricalRoller_320mm", "VAC_PortDropShoe_240mm"),
        ("FLR_DebrisHopper_08L", "DRV_WheelTire_Port_L"),
        ("FLR_DebrisHopper_08L", "FLR_CylindricalRoller_320mm"),
        ("FLR_VSqueegeeWing_L", "DRV_TwinCastorWheelA_RL"),
        ("FLR_VSqueegeeWing_R", "DRV_TwinCastorWheelA_RR"),
        ("VAC_PortDropShoe_240mm", "DRV_WheelTire_Port_L"),
        ("VAC_PortDropShoe_240mm", "DRV_TwinCastorWheelA_FL"),
        ("VAC_DryDustBin_3L", "DRV_WheelTire_Port_L"),
        ("WAT_01_CleanTank_12L", "WAT_02_DirtyTank_14L"),
        ("WAT_01_CleanTank_12L", "Frame_PocketBulkhead_Inner"),
        ("WAT_02_DirtyTank_14L", "VAC_CycloneSeparator"),
        ("ARM_J5_HybridHub_SEN01_TLS01", "LFT_01_MastColumn"),
        ("ARM_J5_HybridHub_SEN01_TLS01", "TOOL_01_CommodeBrush"),
        ("ARM_J5_HybridHub_SEN01_TLS01", "TOOL_02_UrinalBrush"),
        ("ARM_J3_Elbow_DMJ8009P", "Frame_UpperPocketRoof_FrontS"),
    ]
    failures = 0
    for a, b in check_pairs:
        ba, ma, _ = boxes[a]
        bb, mb, _ = boxes[b]
        dx = max(ba[0] - mb[0], bb[0] - ma[0], 0.0)
        dy = max(ba[1] - mb[1], bb[1] - ma[1], 0.0)
        dz = max(ba[2] - mb[2], bb[2] - ma[2], 0.0)
        if dx > 0 or dy > 0 or dz > 0:
            gap_mm = math.sqrt(dx * dx + dy * dy + dz * dz) * 1000.0
            print(f"  CLEAR (+{gap_mm:5.1f} mm): {a} <-> {b}")
        else:
            pen_mm = min(ma[0] - bb[0], mb[0] - ba[0], ma[1] - bb[1], mb[1] - ba[1], ma[2] - bb[2], mb[2] - ba[2]) * 1000.0
            print(f"  COLLISION (-{pen_mm:5.1f} mm): {a} <-> {b}")
            failures += 1
    assert failures == 0, f"{failures} critical static clearance failures!"
    return boxes


def export_all(objs, boxes):
    # 1. Export layered DXF in millimeters ($INSUNITS=4) excluding stationary dock
    depsgraph = bpy.context.evaluated_depsgraph_get()
    lines = [
        "0", "SECTION", "2", "HEADER",
        "9", "$ACADVER", "1", "AC1015",
        "9", "$INSUNITS", "70", "4",
        "0", "ENDSEC", "0", "SECTION", "2", "TABLES",
        "0", "TABLE", "2", "LAYER", "70", str(len(LAYER_ACI)),
    ]
    for lname, aci in LAYER_ACI.items():
        lines.extend(["0", "LAYER", "2", lname, "70", "0", "62", str(aci), "6", "CONTINUOUS"])
    lines.extend(["0", "ENDTAB", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES"])
    tri_count = 0
    for obj in objs:
        if obj.type != "MESH":
            continue
        layer = obj.get("cad_layer", "V2_STRUCTURAL_CHASSIS")
        if layer == "V2_DOCKING_STATION_DCK02":
            continue
        eo = obj.evaluated_get(depsgraph)
        mesh = eo.to_mesh()
        mesh.calc_loop_triangles()
        wm = obj.matrix_world
        verts = [(wm @ v.co) * 1000.0 for v in mesh.vertices]
        for tri in mesh.loop_triangles:
            v0, v1, v2 = verts[tri.vertices[0]], verts[tri.vertices[1]], verts[tri.vertices[2]]
            lines.extend([
                "0", "3DFACE", "8", layer,
                "10", f"{v0.x:.3f}", "20", f"{v0.y:.3f}", "30", f"{v0.z:.3f}",
                "11", f"{v1.x:.3f}", "21", f"{v1.y:.3f}", "31", f"{v1.z:.3f}",
                "12", f"{v2.x:.3f}", "22", f"{v2.y:.3f}", "32", f"{v2.z:.3f}",
                "13", f"{v2.x:.3f}", "23", f"{v2.y:.3f}", "33", f"{v2.z:.3f}",
            ])
            tri_count += 1
        eo.to_mesh_clear()
    lines.extend(["0", "ENDSEC", "0", "EOF"])
    dxf_path = os.path.join(OUT_DIR, "SH_WR1_V2_Hybrid.dxf")
    with open(dxf_path, "w", encoding="ascii") as f:
        f.write("\n".join(lines) + "\n")
    print(f"EXPORTED_DXF: {dxf_path} ({tri_count} 3DFACE, mm units)")

    # 2. Export GLB, OBJ (meters), and STL (mm, robot-only) before adding Blender stage props
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT_DIR, "SH_WR1_V2_Hybrid.glb"), export_format="GLB", export_yup=True)
    bpy.ops.wm.obj_export(filepath=os.path.join(OUT_DIR, "SH_WR1_V2_Hybrid.obj"))

    # Select only non-dock meshes for millimeter-scale STL export
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objs:
        if obj.type == "MESH" and obj.get("cad_layer") != "V2_DOCKING_STATION_DCK02":
            obj.select_set(True)
    bpy.ops.wm.stl_export(
        filepath=os.path.join(OUT_DIR, "SH_WR1_V2_Hybrid.stl"),
        export_selected_objects=True,
        global_scale=1000.0,
    )

    # 3. Export parts manifest JSON
    manifest = {}
    for obj in objs:
        n = obj.name
        layer = obj.get("cad_layer", "V2_STRUCTURAL_CHASSIS")
        off = list(obj["v2_explode"]) if "v2_explode" in obj else list(LAYER_EXPLODE.get(layer, [0.0, 0.0, 0.0]))
        bmin, bmax, _ = boxes[n]
        manifest[n] = {
            "layer": layer,
            "explode": off,
            "mass_kg": round(float(obj.get("mass_kg", 0.0)), 3),
            "spec": obj.get("spec", ""),
            "bounds_mm": {
                "min": [round(x * 1000.0, 1) for x in bmin],
                "max": [round(x * 1000.0, 1) for x in bmax],
            },
        }
    manifest_path = os.path.join(OUT_DIR, "sh_wr1_v2_parts_manifest.json")
    with open(manifest_path, "w") as f:
        json.dump(manifest, f, indent=2)

    # 4. Organize clean Outliner sub-collections & Blender studio lighting/shading, then save .blend
    root_col = bpy.data.collections.get("SH_WR1_V2_HYBRID")
    layer_cols = {}
    for idx, lname in enumerate(LAYER_ACI.keys(), 1):
        sub_col = bpy.data.collections.new(f"{idx:02d}_{lname}")
        root_col.children.link(sub_col)
        layer_cols[lname] = sub_col
    for obj in objs:
        lname = obj.get("cad_layer", "V2_STRUCTURAL_CHASSIS")
        if lname in layer_cols:
            for c in list(obj.users_collection):
                c.objects.unlink(obj)
            layer_cols[lname].objects.link(obj)

    stage_col = bpy.data.collections.new("00_CAD_STUDIO_STAGE")
    bpy.context.scene.collection.children.link(stage_col)
    world = bpy.data.worlds.new("SH_WR1_Studio")
    bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.10, 0.13, 0.18, 1.0)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 1.0

    tgt = bpy.data.objects.new("LookCenter", None)
    tgt.location = (0.02, 0.0, 0.52)
    stage_col.objects.link(tgt)
    for lname, loc, energy, size in [("StudioKey", (2.2, -2.4, 2.6), 360.0, 2.2), ("StudioFill", (-2.0, -2.0, 1.8), 220.0, 2.8), ("StudioRim", (-1.5, 2.2, 2.2), 240.0, 2.0)]:
        ld = bpy.data.lights.new(lname, "AREA")
        ld.energy = energy
        ld.size = size
        lo = bpy.data.objects.new(lname, ld)
        lo.location = loc
        stage_col.objects.link(lo)
        trk = lo.constraints.new("TRACK_TO")
        trk.target = tgt
        trk.track_axis = "TRACK_NEGATIVE_Z"
        trk.up_axis = "UP_Y"

    cam_data = bpy.data.cameras.new("Cam_CAD_ISO")
    cam_data.lens = 38.0
    cam_obj = bpy.data.objects.new("Cam_CAD_ISO", cam_data)
    cam_obj.location = (1.55, -1.65, 1.05)
    stage_col.objects.link(cam_obj)
    trk = cam_obj.constraints.new("TRACK_TO")
    trk.target = tgt
    trk.track_axis = "TRACK_NEGATIVE_Z"
    trk.up_axis = "UP_Y"
    bpy.context.scene.camera = cam_obj

    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                for space in area.spaces:
                    if space.type == "VIEW_3D":
                        space.shading.type = "MATERIAL"
                        space.shading.use_scene_lights = False
                        space.shading.use_scene_world = False
                        space.clip_start = 0.01

    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT_DIR, "SH_WR1_V2_Hybrid.blend"))
    print(f"EXPORTED_ALL: {len(manifest)} parts -> {OUT_DIR}")


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    objs = build_v2_cad()
    boxes = verify_static_clearances(objs)
    export_all(objs, boxes)


if __name__ == "__main__":
    main()
