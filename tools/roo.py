"""Build the western grey in metre units with Blender 4.3 (run from project root)."""
import bpy, math as m, random, os
from mathutils import Vector as V
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(357)
verts=[]; colors=[]; weights=[]; faces=[]
bones={}
def bone(name, parent, x,z,y=0): bones[name]=(parent,(x,y,z))
bone("Hip",None,0,.65)
bone("Spine","Hip",0,.65)
bone("Neck","Spine",.25,1.10)
bone("Head","Neck",.335,1.345)
bone("Tail","Hip",-.106,.592)
bone("Tip","Tail",-.59,.166)
def clip(v): return max(0,min(1,v))
def fade(x,a,b):
    v=clip((x-a)/(b-a))
    return v*v*(3-2*v)
def blend(a,b,k): return [x+(y-x)*k for x,y in zip(a,b)]
def color(c): return [((x/255+.055)/1.055)**2.4 for x in c]+[1]
def skin(a,b,k): return {a:1-k,b:k}
def tube(rows, paint, bind, n=12, sub=2, at=None):
    # Centripetal profiles, longitudinal rings with smoothly turning tangents.
    path=[]
    for i in range(len(rows)-1):
        a,b,c,d=[rows[max(0,min(len(rows)-1,i+j))] for j in [-1,0,1,2]]
        for j in range(sub):
            t=j/sub
            path.append([v+.5*t*(w-u+t*(2*u-5*v+4*w-z+t*(3*(v-w)+z-u))) for u,v,w,z in zip(a,b,c,d)])
    path.append(rows[-1])
    for i,ring in enumerate(path):
        x,z,r,s,y=ring
        if at is None:
            lo=path[max(i-1,0)]; hi=path[min(i+1,len(path)-1)]
            a=m.atan2(hi[1]-lo[1],hi[0]-lo[0])
        else: a=at
        start=len(verts)
        for j in range(n):
            c=m.cos(2*m.pi*j/n); b=m.sin(2*m.pi*j/n)
            p=(x-b*s*m.sin(a),y+c*r,z+b*s*m.cos(a))
            verts.append(p)
            k=i/sub
            rgb=paint(*p,c,b,k) if callable(paint) else paint
            g=random.uniform(.942,1.058)
            colors.append(color([min(255,g*e) for e in rgb]))
            weights.append(bind(k) if callable(bind) else {bind:1})
            if i:
                u=start+j; v=start+(j+1)%n
                faces.append((u-n,v-n,v,u))
        if i==0: faces.append(tuple(start+j for j in reversed(range(n))))
        if i==len(path)-1: faces.append(tuple(start+j for j in range(n)))
def oval(x,z,y,rx,rz,ry,col,bind,n=10,steps=6,ang=0):
    rows=[]
    for i in range(steps+1):
        t=m.pi*(i+.03)/(steps+.06)
        rows.append((x-m.cos(ang)*rx*m.cos(t), z-m.sin(ang)*rx*m.cos(t), ry*m.sin(t),rz*m.sin(t),y))
    tube(rows,col,bind,n,1,ang)
coat=(145,112,86); pale=(228,204,163); shadow=(86,67,57); dark=(50,43,41)
def body(x,y,z,c,b,k):
    col=blend(coat,shadow,fade(b,.35,1)*.8)
    col=blend(col,pale,fade(-b,.37,.89)*(.72+.28*fade(z,.9,1.1)))
    return blend(col,coat,.12*fade(z,.78,.88))
def spine(k):
    return skin('Hip','Spine',fade(k,2.5,6)) if k<8 else skin('Spine','Neck',fade(k,8.5,11))
tube([(-.068,.425,.013,.014,0),(-.064,.46,.096,.095,0),(-.045,.52,.159,.168,0),(-.014,.616,.177,.221,0),(.021,.705,.169,.218,0),(.067,.788,.148,.191,0),(.126,.871,.134,.159,0),(.183,.944,.14,.154,0),(.209,1.019,.138,.147,0),(.227,1.075,.117,.121,0),(.247,1.14,.095,.098,0),(.281,1.23,.082,.088,0),(.312,1.316,.084,.091,0),(.332,1.379,.055,.065,0),(.341,1.406,.012,.01,0)],body,spine,22)
tube([(-.045,.67,.10,.112,0),(-.165,.577,.128,.128,0),(-.275,.443,.103,.107,0),(-.408,.298,.09,.087,0),(-.566,.178,.071,.072,0),(-.74,.092,.058,.06,0),(-.91,.049,.045,.046,0),(-1.122,.034,.032,.033,.02),(-1.30,.023,.021,.021,.054),(-1.404,.024,.014,.014,.078),(-1.43,.027,.005,.005,.08)],lambda x,y,z,c,b,k:blend(body(x,y,z,c,b,k),dark,fade(k,6,10)),lambda k:skin('Hip','Tail',fade(k,0,2)) if k<3 else skin('Tail','Tip',fade(k,3,5)),14)
def face(x,y,z,c,b,k):
    col=blend((150,115,82),shadow,fade(b,.24,.89))
    stripe=fade(z,1.306,1.34)*fade(z,1.369,1.34)*fade(abs(y),.041,.082)
    col=blend(col,pale,max(.86*stripe,fade(-b,.24,.83)))
    mask=fade(m.hypot(x-.410,(z-1.378)*1.56),.046,.018)
    col=blend(col,dark,mask)
    return blend(col,(77,64,59),fade(x,.456,.565))
tube([(.216,1.365,.008,.009,0),(.239,1.37,.059,.063,0),(.284,1.368,.086,.095,0),(.346,1.359,.103,.108,0),(.391,1.352,.092,.094,0),(.43,1.343,.077,.073,0),(.479,1.315,.059,.056,0),(.53,1.301,.046,.043,0),(.552,1.301,.037,.032,0),(.561,1.302,.01,.01,0)],face,'Head',20,3,0)
oval(.547,1.313,0,.026,.022,.042,(44,38,36),'Head',12,8,-.28)
for i,name in [(1,"L"),(-1,"R")]:
    def E(n): return n+name
    ear=E("Ear"); arm=E("Arm"); fore=E("Wrist"); hand=E("Hand")
    thigh=E("Thigh"); shin=E("Shin"); foot=E("Foot")
    bone(ear,"Head",.29,1.435,.053*i)
    bone(arm,"Spine",.22,1.005,.113*i)
    bone(fore,arm,.165,.842,.128*i)
    bone(hand,fore,.347,.777,.075*i)
    bone(thigh,"Hip",0,.65,.135*i)
    bone(shin,thigh,.183,.464,.128*i)
    bone(foot,shin,-.168,.088,.106*i)
    oval(.408,1.378,.080*i,.023,.019,.014,(36,29,23),'Head',12,6,.18)
    oval(.411,1.378,.089*i,.015,.014,.009,(18,15,13),'Head')
    oval(.415,1.384,.097*i,.003,.003,.002,(250,246,231),'Head',6,4)
    oval(.552,1.317,.039*i,.01,.004,.003,(19,16,16),'Head',8,4,-.6)
    oval(.526,1.282,.041*i,.025,.002,.005,(57,43,37),'Head',8,4,-.05)
    def earcolor(x,y,z,c,b,k):
        rim=blend((175,141,110),dark,fade(z,1.523,1.681))
        return blend(rim,(75,54,48),fade(-b,.48,.85)*fade(k,0,2)*fade(k,6.8,5))
    tube([(.286,1.416,.022,.021,.053*i),(.273,1.468,.027,.023,.063*i),(.26,1.511,.043,.028,.077*i),(.241,1.564,.045,.027,.098*i),(.223,1.606,.034,.02,.114*i),(.209,1.647,.021,.012,.125*i),(.202,1.664,.011,.008,.129*i),(.2,1.667,.002,.002,.13*i)],earcolor,ear,12,2)
    # Forelimb with pronated wrist and dark fingers.
    def armw(k): return skin(arm,fore,fade(k,2.65,4.15)) if k<5 else skin(fore,hand,fade(k,5.4,6.75))
    tube([(.23,1.066,.012,.012,.089*i),(.215,1.002,.058,.062,.116*i),(.19,.925,.047,.048,.126*i),(.163,.849,.036,.036,.128*i),(.198,.826,.032,.034,.12*i),(.301,.79,.022,.024,.091*i),(.345,.778,.019,.022,.075*i),(.365,.745,.024,.023,.066*i),(.365,.706,.021,.017,.063*i),(.36,.692,.007,.006,.06*i)],lambda x,y,z,c,b,k:blend(coat,dark,fade(k,4,8)),armw,10,2)
    for j in range(-1,2): oval(.361+.005*j, .687+.004*j, (.061+.011*j)*i, .023,.005,.0055, dark,hand,6,4,1.24)
    # Powerful thigh and long lower leg.
    oval(.067,.592,.128*i,.233,.157,.125,lambda x,y,z,c,b,k:blend(blend(coat,pale,fade(z,.52,.43)*.5),shadow,fade(z,.71,.824)*.5),thigh,18,14,-.76)
    tube([(.209,.499,.05,.052,.127*i),(.165,.449,.084,.076,.125*i),(.108,.38,.075,.064,.12*i),(.02,.311,.053,.05,.118*i),(-.09,.187,.032,.035,.113*i),(-.169,.097,.028,.036,.106*i),(-.171,.071,.021,.019,.106*i),(-.165,.062,.005,.005,.106*i)],lambda x,y,z,c,b,k:blend(coat,(95,75,62),fade(k,2,6)*.8),shin,12,2)
    tube([(-.197,.084,.012,.012,.106*i),(-.167,.079,.028,.029,.106*i),(-.104,.062,.026,.025,.109*i),(.018,.044,.027,.024,.112*i),(.081,.032,.037,.028,.115*i),(.15,.025,.036,.024,.119*i),(.212,.021,.02,.017,.123*i),(.23,.02,.005,.007,.124*i)],lambda x,y,z,c,b,k:blend((102,78,65),dark,fade(k,2,6)),foot,10,2)
    oval(.217,.017,.124*i,.043,.012,.012,(38,30,26),foot,8,5,-.09)
    oval(.192,.014,.15*i,.027,.011,.009,dark,foot,8,5,-.09)

rig=bpy.data.armatures.new("Western grey")
obj=bpy.data.objects.new("Western grey",rig)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active=obj
bpy.ops.object.mode_set(mode='EDIT')
for name,(parent,head) in bones.items():
    b=rig.edit_bones.new(name); b.head=head; b.tail=V(head)+V((0,0,.065))
    if parent: b.parent=rig.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
mesh=bpy.data.meshes.new("Grey")
mesh.from_pydata(verts,[],faces)
mesh.update()
roo=bpy.data.objects.new("Grey",mesh); bpy.context.collection.objects.link(roo)
for p in mesh.polygons: p.use_smooth=True
for name in bones: roo.vertex_groups.new(name=name)
for i,w in enumerate(weights):
    for k,v in w.items():
        if v>0: roo.vertex_groups[k].add([i],v,'REPLACE')
layer=mesh.color_attributes.new(name='Fur', type='BYTE_COLOR',domain='POINT')
for j,c in enumerate(colors): layer.data[j].color=c
mat=bpy.data.materials.new("Saltbush grey")
mat.use_nodes=True
nt=mat.node_tree
paint=nt.nodes.new("ShaderNodeVertexColor"); paint.layer_name="Fur";paint.location=(-510,300)
shader=nt.nodes.get('Principled BSDF')
nt.links.new(paint.outputs[0],shader.inputs['Base Color'])
shader.inputs['Roughness'].default_value=.91
mesh.materials.append(mat)
roo.parent=obj
roo.modifiers.new("Posture",'ARMATURE').object=obj
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/roo.blend'),compress=True)
# A second, compatible mesh on the same armature is used for distant animals.
distant=roo.copy()
distant.name="GreyFar"
distant.data=mesh.copy()
distant.data.name="GreyFar"
bpy.context.collection.objects.link(distant)
bpy.context.view_layer.objects.active=distant
lod=distant.modifiers.new("Distant silhouette","DECIMATE")
lod.ratio=.168
lod.use_collapse_triangulate=True
bpy.ops.object.modifier_move_up(modifier=lod.name)
bpy.ops.object.modifier_apply(modifier=lod.name)
distant.data.validate()
distant.data.update()
bpy.ops.export_scene.gltf(filepath=os.path.abspath('assets/roo.glb'),export_format='GLB',export_animations=False,export_vertex_color='ACTIVE',export_yup=True,export_texcoords=False)
print(len(verts),'vertices')
