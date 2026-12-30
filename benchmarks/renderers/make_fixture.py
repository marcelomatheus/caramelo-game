"""Original, synthetic benchmark proxy. Run with Blender 4.3+: blender -b -t 1 --python make_fixture.py"""
import bpy, os, math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
arm = bpy.data.armatures.new('FixtureRig'); rig = bpy.data.objects.new('FixtureRig', arm)
bpy.context.collection.objects.link(rig); bpy.context.view_layer.objects.active=rig; rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
bones = [('body',(0,0,0.85),(0,0,1.25))]
for name,x,y in [('fl',-.32,-.54),('fr',.32,-.54),('bl',-.32,.54),('br',.32,.54)]:
    bones.append((name,(x,y,.9),(x,y,.1)))
for name,head,tail in bones:
    b=arm.edit_bones.new(name); b.head=head; b.tail=tail
    if name!='body': b.parent=arm.edit_bones['body']
bpy.ops.object.mode_set(mode='OBJECT')
mat=bpy.data.materials.new('Caramel proxy'); mat.diffuse_color=(0.78,0.36,0.10,1)
mat.use_nodes=True; mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.78,.36,.10,1)
parts=[]
def part(loc,scale,bone):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,location=loc)
    o=bpy.context.object; o.scale=scale; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat)
    g=o.vertex_groups.new(name=bone); g.add(list(range(len(o.data.vertices))),1,'REPLACE')
    parts.append(o)
part((0,0,1.04),(.45,.78,.4),'body')
part((0,-.78,1.28),(.29,.36,.3),'body')
part((0,-1.0,1.20),(.21,.25,.16),'body')
for name,x,y in [('fl',-.32,-.54),('fr',.32,-.54),('bl',-.32,.54),('br',.32,.54)]:
    part((x,y,.5),(.13,.15,.46),name)
bpy.ops.object.select_all(action='DESELECT')
for o in parts:o.select_set(True)
bpy.context.view_layer.objects.active=parts[0]; bpy.ops.object.join()
mesh=bpy.context.object; mesh.name='DogProxy'; mesh.parent=rig
mod=mesh.modifiers.new('Skeletal fixture','ARMATURE'); mod.object=rig
for name in ['fl','fr','bl','br']:
    pb=rig.pose.bones[name]; pb.rotation_mode='XYZ'
    sign=1 if name in ['fl','br'] else -1
    for frame,val in [(1,0),(7,.45*sign),(13,0),(19,-.45*sign),(25,0)]:
        pb.rotation_euler=(val,0,0); pb.keyframe_insert('rotation_euler',frame=frame)
rig.animation_data.action.name='run'
bpy.context.scene.frame_start=1; bpy.context.scene.frame_end=25; bpy.context.scene.render.fps=24
bpy.ops.export_scene.gltf(filepath=os.path.join(os.path.dirname(__file__),'public','dog-proxy.glb'),export_format='GLB',export_animations=True)
