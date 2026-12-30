"""Original maquete geométrica de Caramelo. Sem mesh/rig final nem entradas externas.
Uso: blender -b -t 4 --python assets/reference/caramelo-concept.py
"""
from pathlib import Path
import math
import bpy
from mathutils import Vector

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def mat(name, hex_color, rough=.82):
    rgb = tuple(int(hex_color[i:i+2], 16)/255 for i in (0,2,4))
    def linear(x):
        return x/12.92 if x < .04045 else ((x + .055)/1.055)**2.4
    color=tuple(linear(x) for x in rgb)+(1,)
    m=bpy.data.materials.new(name)
    m.diffuse_color=color
    m.use_nodes=True
    b=m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value=color
    b.inputs["Roughness"].default_value=rough
    return m
coat=mat("Caramelo","B96C35")
light=mat("Focinho","D89449")
chest=mat("Peito claro","F2D8A9")
dark=mat("Orelhas","68402E")
nose=mat("Nariz","352B28",.55)
eye=mat("Íris","4A3224",.48)
scar=mat("Lenço azul (ch02)","467C9E")
ground=mat("Areia","E7D4AC")
base=mat("Mineral","A6B69A")

def ellipsoid(name, p, s, m, parent=None, rot=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, location=p)
    o=bpy.context.object
    o.name=name
    o.scale=s
    if rot: o.rotation_euler=rot
    o.data.materials.append(m)
    for poly in o.data.polygons: poly.use_smooth=True
    if parent:o.parent=parent
    return o

def tapered(name,p1,p2,r1,r2,m,parent):
    p1,p2=Vector(p1),Vector(p2)
    v=p2-p1
    bpy.ops.mesh.primitive_cone_add(vertices=12,radius1=r1,radius2=r2,depth=v.length,location=(p1+p2)*.5)
    o=bpy.context.object
    o.name=name
    o.rotation_euler=v.to_track_quat("Z","Y").to_euler()
    o.data.materials.append(m)
    for poly in o.data.polygons:poly.use_smooth=True
    o.parent=parent
    return o

def dog(label,x,heading,scarf=False):
    root=bpy.data.objects.new(label,None)
    bpy.context.collection.objects.link(root)
    ellipsoid("Torso esguio",(0,0,.37),(.15,.30,.155),coat,root)
    ellipsoid("Garupa",(0,-.205,.39),(.145,.15,.15),coat,root)
    ellipsoid("Peito",(0,.185,.375),(.148,.145,.177),coat,root)
    ellipsoid("Marca clara",(0,.286,.36),(.093,.055,.126),chest,root)
    ellipsoid("Pescoço",(0,.245,.505),(.108,.12,.15),coat,root,(-.3,0,0))
    ellipsoid("Crânio",(0,.34,.625),(.148,.167,.145),light,root)
    ellipsoid("Focinho",(0,.485,.575),(.091,.112,.081),light,root)
    ellipsoid("Nariz",(0,.575,.60),(.063,.041,.042),nose,root)
    for sign in (-1,1):
        ellipsoid("Olho",(sign*.10,.425,.661),(.036,.039,.042),eye,root)
        ellipsoid("Brilho",(sign*.116,.45,.679),(.010,.009,.010),chest,root)
        # Patas dianteiras, duas partes com leves desvios de joelho
        a=(sign*.108,.17,.38);b=(sign*.112,.175,.19);c=(sign*.112,.19,.047)
        ellipsoid("Escápula",a,(.073,.075,.11),coat,root)
        tapered("Anterior braço",a,b,.057,.038,coat,root)
        tapered("Anterior antebraço",b,c,.037,.031,light,root)
        ellipsoid("Pata anterior",(sign*.112,.215,.045),(.048,.075,.043),light,root)
        a=(sign*.108,-.205,.39);b=(sign*.12,-.145,.23);c=(sign*.12,-.29,.10);d=(sign*.12,-.252,.045)
        ellipsoid("Coxa",a,(.086,.10,.12),coat,root)
        tapered("Posterior coxa",a,b,.065,.047,coat,root)
        tapered("Posterior canela",b,c,.043,.031,light,root)
        tapered("Posterior tarso",c,d,.029,.040,light,root)
        ellipsoid("Pata posterior",(sign*.12,-.224,.04),(.049,.070,.038),light,root)
    # Uma orelha levantada e a outra pendente
    ellipsoid("Orelha esquerda erguida",(-.116,.293,.755),(.06,.058,.13),dark,root,(.12,-.32,-.12))
    ellipsoid("Ponta dobrada",(-.133,.322,.84),(.050,.074,.045),dark,root,(.20,.30,-.15))
    ellipsoid("Orelha direita caída",(.151,.31,.655),(.054,.063,.118),dark,root,(.14,-.32,-.20))
    # Cauda curva segmentada e afunilada
    tail=[((0,-.285,.42),.064),((0,-.39,.45),.052),((.03,-.48,.53),.04),((.06,-.52,.635),.025),((.06,-.49,.70),.004)]
    for (p1,r1),(p2,r2) in zip(tail,tail[1:]):tapered("Cauda",p1,p2,r1,r2,coat,root)
    if scarf:
        ellipsoid("Lenço", (0,.255,.505),(.122,.115,.04),scar,root,(-.16,0,0))
        ellipsoid("Ponta do lenço",(.05,.315,.464),(.05,.025,.09),scar,root,(.30,0,-.25))
    root.rotation_euler.z=heading
    root.location.x=x
    return root

for label,x,yaw,scarf in [('Frente',-1.5,math.pi,False),('3/4',0,math.radians(226),True),('Perfil',1.55,math.radians(90),False)]:
    dog(label,x,yaw,scarf)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=.68,depth=.055,location=(x,0,-.035))
    bpy.context.object.data.materials.append(base)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.066))
bpy.context.object.data.materials.append(ground)

def point(o,target):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()

bpy.ops.object.camera_add(location=(0,-5.3,2.6))
cam=bpy.context.object;point(cam,(0,0,.36));cam.data.type='ORTHO';cam.data.ortho_scale=5.0
bpy.context.scene.camera=cam
bpy.ops.object.light_add(type='AREA', location=(-3,-4,6))
l=bpy.context.object; l.data.energy=750; l.data.shape='DISK';l.data.size=5;point(l,(0,0,0))
bpy.ops.object.light_add(type='AREA',location=(3,1,3.5))
l=bpy.context.object;l.data.energy=300;l.data.size=4;point(l,(0,0,0))
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=48
scene.cycles.use_denoising=False
scene.world.color=(.45,.45,.45)
scene.render.resolution_x=1200;scene.render.resolution_y=600;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='JPEG'; scene.render.image_settings.quality=87
scene.render.filepath=str(Path(__file__).resolve().with_name('caramelo-concept.jpg'))
bpy.ops.render.render(write_still=True)
