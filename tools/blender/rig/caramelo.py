"""Original quadruped concept-to-rig prototype; no external input.
Rebuild from repo root: blender -b -t 4 --python tools/blender/rig/caramelo.py
Blender Z-up/-Y forward -> glTF Y-up/+Z forward. Feet rest on Z=0.
"""
import math
from pathlib import Path
import bpy
from mathutils import Vector, Quaternion

bpy.ops.wm.read_factory_settings(use_empty=True)
ROOT = Path(__file__).resolve().parents[3]
OUTPUT = ROOT / "assets/characters/caramelo/caramelo-rig.raw.glb"
OUTPUT.parent.mkdir(parents=True, exist_ok=True)
scene = bpy.context.scene
scene.unit_settings.system='METRIC'
scene.unit_settings.scale_length=1
scene.render.fps=24

def material(name,hex_color):
    rgb=[int(hex_color[i:i+2],16)/255 for i in (0,2,4)]
    def lin(x):return x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4
    rgba=tuple(map(lin,rgb))+(1,)
    m=bpy.data.materials.new(name);m.diffuse_color=rgba;m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=rgba
    shader.inputs['Roughness'].default_value=.77
    return m
COAT=material("Caramelo dourado","C17A3F")
CREAM=material("Peito creme","EFD3A4")
DARK=material("Orelhas e olhos","53392D")
arm=bpy.data.armatures.new("CarameloSkeleton")
rig=bpy.data.objects.new("CarameloRig",arm);scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
B={}
def bone(name,h,t,parent=None):
    b=arm.edit_bones.new(name);b.head=h;b.tail=t
    if parent:b.parent=arm.edit_bones[parent]
    B[name]=(Vector(h),Vector(t));return b
bone("root",(0,0,0),(0,0,.13))
bone("pelvis",(0,.20,.37),(0,.09,.40),"root")
bone("spine",(0,.09,.40),(0,-.105,.40),"pelvis")
bone("chest",(0,-.105,.40),(0,-.225,.44),"spine")
bone("neck",(0,-.225,.44),(0,-.325,.59),"chest")
bone("head",(0,-.325,.59),(0,-.495,.63),"neck")
bone("jaw",(0,-.375,.555),(0,-.535,.525),"head")
bone("ear.L",(-.105,-.305,.70),(-.135,-.31,.81),"head")
bone("ear.R",(.125,-.305,.707),(.165,-.31,.59),"head")
for i,(h,t) in enumerate(zip([(0,.295,.435),(0,.395,.48),(.028,.48,.555),(.065,.505,.65)],[(0,.395,.48),(.028,.48,.555),(.065,.505,.65),(.065,.465,.72)])):
    bone(f"tail.{i+1:02}",h,t,"pelvis" if i==0 else f"tail.{i:02}")
for side,s in [('L',-1),('R',1)]:
    points=[(s*.106,-.17,.405),(s*.119,-.173,.202),(s*.111,-.184,.066),(s*.111,-.25,.042)]
    for i,part in enumerate(['upper','lower','paw']):
        bone(f"front.{side}.{part}",points[i],points[i+1],"chest" if i==0 else f"front.{side}.{['upper','lower','paw'][i-1]}")
    points=[(s*.109,.199,.402),(s*.12,.14,.228),(s*.122,.285,.105),(s*.12,.209,.042)]
    for i,part in enumerate(['upper','lower','paw']):
        bone(f"hind.{side}.{part}",points[i],points[i+1],"pelvis" if i==0 else f"hind.{side}.{['upper','lower','paw'][i-1]}")
bpy.ops.object.mode_set(mode='OBJECT')
# Geometry is a set of stylized, overlapping smooth pieces. Each vertex is skinned;
# main torso transitions blend between three spinal weights; limbs use rigid/soft
# groups near joints. This is a prototype skin, not production topology.
parts=[]
def weights(o,bone_name,blends=None):
    if blends:
        groups={n:o.vertex_groups.new(name=n) for n in blends}
        for v in o.data.vertices:
            p=o.matrix_world@v.co
            vweights=blends_for_torso(p.y)
            for n,w in vweights.items():
                if w>0:groups[n].add([v.index],w,'REPLACE')
    else:
        o.vertex_groups.new(name=bone_name).add(list(range(len(o.data.vertices))),1,'REPLACE')
def blends_for_torso(y):
    if y>=.09:
        t=min(1,(y-.09)/.18);return {'spine':1-t,'pelvis':t,'chest':0}
    t=min(1,(.09-y)/.28);return {'spine':1-t,'chest':t,'pelvis':0}
def ellipsoid(name,center,scale,mat,bone_name,rot=None,seg=20,rings=12,blend=False):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings,location=center)
    o=bpy.context.object;o.name=name;o.scale=scale
    if rot:o.rotation_mode='QUATERNION';o.rotation_quaternion=rot
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=True
    weights(o,bone_name,['pelvis','spine','chest'] if blend else None)
    parts.append(o); return o
def limb(name,bone_name,radius,mat):
    a,b=B[bone_name];v=b-a
    return ellipsoid(name,(a+b)*.5,(radius,radius,v.length*.64),mat,bone_name,v.to_track_quat('Z','Y'),seg=14,rings=9)
ellipsoid('Torso fino',(0,0,.388),(.145,.288,.159),COAT,'spine',blend=True)
ellipsoid('Garupa',(0,.197,.396),(.142,.147,.153),COAT,'pelvis')
ellipsoid('Peito',(0,-.18,.39),(.146,.145,.177),COAT,'chest')
ellipsoid('Mancha creme original',(0,-.276,.371),(.084,.055,.123),CREAM,'chest',seg=16,rings=10)
ellipsoid('Pescoço',(0,-.252,.511),(.112,.118,.139),COAT,'neck',Quaternion((1,0,0),.30))
ellipsoid('Cabeça',(0,-.358,.615),(.143,.145,.136),COAT,'head')
ellipsoid('Focinho',(0,-.478,.568),(.089,.105,.084),COAT,'head')
ellipsoid('Mento',(0,-.474,.529),(.075,.085,.031),COAT,'jaw',seg=14,rings=8)
ellipsoid('Nariz',(0,-.56,.593),(.059,.037,.040),DARK,'head',seg=16,rings=10)
for side,s in [('L',-1),('R',1)]:
    ellipsoid('Olho brilhante '+side,(s*.109,-.43,.654),(.028,.037,.038),DARK,'head',seg=14,rings=9)
    ellipsoid('Brilho '+side,(s*.119,-.453,.670),(.008,.008,.009),CREAM,'head',seg=8,rings=6)
ellipsoid('Orelha erguida',(-.119,-.306,.751),(.055,.056,.111),DARK,'ear.L',Quaternion((0,1,0),-.31),seg=16,rings=9)
ellipsoid('Ponta orelha dobrada',(-.137,-.338,.815),(.046,.073,.037),DARK,'ear.L',Quaternion((1,0,0),.22),seg=14,rings=9)
ellipsoid('Orelha caída',(.159,-.314,.644),(.054,.056,.115),DARK,'ear.R',Quaternion((0,1,0),-.26),seg=16,rings=9)
for side,s in [('L',-1),('R',1)]:
    for typ in ['front','hind']:
        u=f'{typ}.{side}.upper';l=f'{typ}.{side}.lower';p=f'{typ}.{side}.paw'
        limb('Perna proximal '+u,u,.059 if typ=='front' else .077,COAT)
        limb('Canela '+l,l,.037 if typ=='front' else .042,COAT)
        limb('Tarso '+p,p,.036,COAT)
        a,b=B[p]
        ellipsoid('Pata '+p,(b.x,b.y+.021,.043),(.049,.072,.043),COAT,p,seg=14,rings=9)
for i,r in enumerate([.055,.041,.028,.016],start=1):
    limb(f'Cauda {i}',f'tail.{i:02}',r,COAT)
# Join into one skin; each vertex group is carried along.
bpy.ops.object.select_all(action='DESELECT')
for o in parts:o.select_set(True)
bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join()
mesh=bpy.context.object;mesh.name="CarameloSkin"
bpy.context.scene.cursor.location=(0,0,0)
bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
mesh.parent=rig
mod=mesh.modifiers.new('Caramelo native skeleton','ARMATURE');mod.object=rig
mesh.data.calc_loop_triangles()
print('MESH',len(mesh.data.loop_triangles),'tris',len(mesh.data.materials),'materials',len(arm.bones),'bones',len(mesh.data.vertices),'vertices')
# Armature action helper: input rotations in armature-rest world axes, converted
# to each bone space. Use same joint names in every action.
def pitch(pb,angle,axis=(1,0,0)):
    q=pb.bone.matrix_local.to_quaternion()
    return q.inverted() @ Quaternion(axis,angle) @ q
def roll(pb,angles):
    x,y,z=angles
    q=pb.bone.matrix_local.to_quaternion()
    return q.inverted() @ Quaternion((0,0,1),z) @ Quaternion((0,1,0),y) @ Quaternion((1,0,0),x) @ q
for pb in rig.pose.bones:pb.rotation_mode='QUATERNION'
rig.animation_data_create()
def action(name,end,fn):
    a=bpy.data.actions.new(name);a.use_fake_user=True;rig.animation_data.action=a
    frames=sorted(set([1,end]+list(range(1,end+1,3))))
    for f in frames:
        t=(f-1)/(end-1)
        rots,bob=fn(t)
        for pb in rig.pose.bones:
            pb.rotation_quaternion=roll(pb,rots.get(pb.name,(0,0,0)))
            pb.location=(0,0,0)
            if pb.name=='root':pb.location=pb.bone.matrix_local.to_3x3().inverted()@Vector((0,0,bob))
            pb.keyframe_insert(data_path='rotation_quaternion',frame=f,group=pb.name)
            if pb.name=='root':pb.keyframe_insert(data_path='location',frame=f,group=pb.name)
    return a
def idle(t):
    u=2*math.pi*t
    return ({'head':(.018*math.sin(u),0,.035*math.sin(u)),'spine':(.012*math.sin(u),0,0),'tail.01':(0,0,.13*math.sin(u)),'tail.02':(0,0,.18*math.sin(u-.4)),'ear.R':(.035*math.sin(u+.4),0,0)},.003*(1-math.cos(u)))
def gait(t,amp,bend,bob,offsets):
    u=2*math.pi*t;rot={}
    for (typ,side),off in offsets.items():
        phase=u+off;s=math.sin(phase)
        rot[f'{typ}.{side}.upper']=(amp*s,0,0)
        rot[f'{typ}.{side}.lower']=(-bend*max(0,math.cos(phase)),0,0)
        rot[f'{typ}.{side}.paw']=(.15*max(0,math.cos(phase)),0,0)
    rot['head']=(.04*math.cos(2*u),0,0)
    rot['tail.01']=(.08*math.sin(2*u),0,.16*math.sin(u))
    rot['tail.02']=(0,0,.12*math.sin(u-.3))
    rot['ear.R']=(.09*math.sin(2*u),0,0)
    return rot,bob*(1-math.cos(2*u))/2
walkOffsets={('front','L'):0,('hind','L'):math.pi/2,('front','R'):math.pi,('hind','R'):3*math.pi/2}
trotOffsets={('front','L'):0,('hind','R'):0,('front','R'):math.pi,('hind','L'):math.pi}
runOffsets={('front','L'):0,('front','R'):.55,('hind','L'):math.pi,('hind','R'):math.pi+.55}
actions=[action('idle',49,idle),
action('walk',31,lambda t:gait(t,.24,.22,.012,walkOffsets)),
action('trot',25,lambda t:gait(t,.38,.40,.026,trotOffsets)),
action('run',19,lambda t:gait(t,.60,.62,.07,runOffsets))]
def bark(t):
    burst=math.sin(math.pi*t)**2
    return ({'head':(-.13*burst,0,0),'neck':(-.08*burst,0,0),'jaw':(.45*burst,0,0),'ear.L':(.12*burst,0,0),'tail.01':(0,0,.18*math.sin(4*math.pi*t))},.015*burst)
def sniff(t):
    a=math.sin(math.pi*t)**2
    return ({'neck':(.54*a,0,0),'head':(.36*a,0,.08*math.sin(6*math.pi*t)*a),'front.L.upper':(.08*a,0,0),'front.R.upper':(.08*a,0,0),'tail.02':(0,0,.16*math.sin(4*math.pi*t))},0)
def jump(t):
    a=math.sin(math.pi*t)**2
    return ({'front.L.upper':(-.45*a,0,0),'front.R.upper':(-.45*a,0,0),'hind.L.lower':(.32*a,0,0),'hind.R.lower':(.32*a,0,0),'head':(-.13*a,0,0)},.025*a)
def land(t):
    a=math.sin(math.pi*t)**2
    return ({'front.L.lower':(-.30*a,0,0),'front.R.lower':(-.30*a,0,0),'hind.L.upper':(.15*a,0,0),'hind.R.upper':(.15*a,0,0),'head':(.12*a,0,0)},-.023*a)
def react(t):
    a=math.sin(math.pi*t)**2
    return ({'head':(-.11*a,0,.23*a),'ear.R':(-.20*a,0,0),'tail.01':(-.11*a,0,.23*a)},0)
def carry(t):
    u=2*math.pi*t
    return ({'jaw':(.12,0,0),'head':(-.05+.02*math.sin(u),0,0),'tail.01':(0,0,.14*math.sin(u))},0)
actions.extend([action('bark',19,bark),action('sniff',37,sniff),action('jump',25,jump),action('land',16,land),action('react',25,react),action('carry',37,carry)])
rig.animation_data.action=actions[0]
scene.frame_start=1;scene.frame_end=49;scene.frame_set(1)
bpy.ops.object.select_all(action='DESELECT');mesh.select_set(True);rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(OUTPUT),export_format='GLB',use_selection=True,export_yup=True,
    export_animations=True,export_animation_mode='ACTIONS',export_skins=True,export_optimize_animation_size=True,
    export_optimize_animation_keep_anim_armature=True,export_anim_slide_to_zero=True)
print("GLB saved",OUTPUT,OUTPUT.stat().st_size)
