# 300 lower splash shield / belly pan section under the CKP (original, simple). Meters, three.js coords: x right, y up, z forward.
# Exported centred at the origin; the stage places it and adds the 4 interactive push-pin retainers procedurally.
import bpy, bmesh, sys
from mathutils import Vector
out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'c300_bellypan.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
m = bpy.data.materials.new('panPlastic'); m.use_nodes = True
b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0.03, 0.032, 0.034, 1); b.inputs['Roughness'].default_value = 0.9
def V(x, y, z): return (x, -z, y)  # three (y-up) -> blender (z-up); export_yup flips back
def box(c, s, bev=0.006):
    bpy.ops.mesh.primitive_cube_add(location=V(*c)); o = bpy.context.object
    o.scale = (s[0] / 2, s[2] / 2, s[1] / 2); bpy.ops.object.transform_apply(scale=True)
    if bev: md = o.modifiers.new('b', 'BEVEL'); md.width = bev; md.segments = 2
    o.data.materials.append(m); return o
parts = [box((0, 0, 0), (0.52, 0.012, 0.46), 0.01)]
for k in range(5): parts.append(box((0, -0.01, -0.16 + k * 0.08), (0.46, 0.012, 0.02), 0.003))   # moulded stiffening ribs
parts.append(box((0, 0.012, 0.225), (0.52, 0.03, 0.012), 0.004))                                   # turned-up front lip
for x in (-0.255, 0.255): parts.append(box((x, 0.012, 0), (0.012, 0.03, 0.46), 0.004))             # side flanges
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); parts[0].name = 'bellyPan300'
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_yup=True)
