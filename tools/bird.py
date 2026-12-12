"""Rebuild the honeyeater, editable pivots and sapling in Blender 4.3."""
import bpy, math as m, random, os
from mathutils import Vector as V
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(757)
R=random.uniform
verts=[]; colors=[]; faces=[]
def clip(v):return max(0,min(1,v))
def fade(x,a,b):
    v=clip((x-a)/(b-a))
    return v*v*(3-2*v)
def blend(a,b,k): return [x+(y-x)*k for x,y in zip(a,b)]
def color(c): return [((x/255+.055)/1.055)**2.4 for x in c]+[1]
def tube(rows, paint, n=12, sub=2, at=None):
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
            g=random.uniform(.915,1.085)
            colors.append(color([min(255,g*e) for e in rgb]))
            if i:
                u=start+j; v=start+(j+1)%n
                faces.append((u-n,v-n,v,u))
        if i==0: faces.append(tuple(start+j for j in reversed(range(n))))
        if i==len(path)-1: faces.append(tuple(start+j for j in range(n)))
def oval(x,z,y,rx,rz,ry,col,n=10,steps=6,ang=0):
    rows=[]
    for i in range(steps+1):
        t=m.pi*(i+.03)/(steps+.06)
        rows.append((x-m.cos(ang)*rx*m.cos(t), z-m.sin(ang)*rx*m.cos(t), ry*m.sin(t),rz*m.sin(t),y))
    tube(rows,col,n,1,ang)
mat=bpy.data.materials.new("Bark and feather")
mat.use_nodes=True
nt=mat.node_tree
paint=nt.nodes.new("ShaderNodeVertexColor"); paint.layer_name="Pigment";paint.location=(-510,300)
shader=nt.nodes.get('Principled BSDF')
nt.links.new(paint.outputs[0],shader.inputs['Base Color'])
shader.inputs['Roughness'].default_value=.8
def part(name,pivot,parent=None):
    pivot=V(pivot)
    mesh=bpy.data.meshes.new(name);mesh.from_pydata([V(p)-pivot for p in verts],[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    for p in mesh.polygons: p.use_smooth=True
    layer=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
    for j,c in enumerate(colors): layer.data[j].color=c
    mesh.materials.append(mat)
    verts.clear();faces.clear();colors.clear()
    obj.parent=parent
    obj.location=pivot-parent.location if parent else pivot
    return obj

# A plain grey-brown coat and buff breast with a pale throat.
coal=(46,39,38); night=(20,19,20); slate=(101,96,90); buff=(205,196,173); honey=(221,171,43)
def breast(x,y,z,c,b,k):
    coat=blend((149,140,123),slate,fade(b,-.39,.37))
    coat=blend(coat,buff,fade(b,.12,-.84))
    return blend(coat,(238,229,204),fade(b,-.66,-1)*fade(k,3,8))
tube([(-.068,.021,.005,.004,0),(-.054,.029,.014,.012,0),(-.038,.043,.024,.023,0),(-.027,.052,.032,.032,0),(-.011,.064,.035,.037,0),(.003,.071,.035,.04,0),(.017,.079,.032,.034,0),(.024,.087,.027,.026,0),(.027,.098,.021,.02,0),(.029,.107,.01,.01,0)],breast,24,3,.65)
# Bifurcated tail, pale-edged vanes.
for i in range(-3,4):
    y=i*.0033
    x=-.146-.004*abs(i)
    tube([(-.038,.044,.003,.004,y*.43),(-.073,.02,.005,.0035,y),(-.117,-.012,.005,.003,1.42*y),(x,-.038-.003*abs(i),.004,.002,1.72*y),(x-.003,-.041-.003*abs(i),.0005,.0004,1.76*y)],
        lambda x,y,z,c,b,k:blend((68,63,56),(158,136,96),abs(c)**5*.65+fade(k,2.89,4)*.33),8,1,-2.5)
for sign in [-1,1]:
    y=.012*sign
    xb=.012*sign-.003
    yb=.0007*sign
    zb=.0016*sign-.00058
    tube([(-.002+sign*.003,.04,.004,.004,y),(-.011+sign*.007,.021,.0027,.0025,y*.57),(xb-.003,.003+zb,.002,.002,yb-.002),(xb,.002+zb,.002,.002,yb-.002)],coal,7,2)
    for j in [-1,0,1]:
        toeX=xb+.002*j
        tube([(xb-.003,.002+zb,.0014,.0014,-.002+yb),(toeX,.002+zb,.0013,.0013,-.004+yb),(toeX+.003,.0002+zb,.001,.001,-.006+yb),(toeX+.003,-.005+zb,.00085,.00085,-.007+yb),(toeX+.004,-.008+zb,.0001,.0001,-.005+yb)],night,6,1)
    tube([(xb-.004,.0025+zb,.0016,.0016,yb),(xb-.005,.002+zb,.0011,.0011,yb+.004),(xb-.007,-.002+zb,.0008,.0008,yb+.006),(xb-.008,-.006+zb,.0003,.0003,yb+.006)],night,6,2)
bird=part("Honeyeater",(0,0,0))

# Dark mask, orbital markings, fine decurved bill and catchlight.
def face(x,y,z,c,b,k):
    mask=fade(z,.104,.111)*fade(z,.119,.114)*fade(x,.006,.024)
    colour=blend((157,150,138),(92,88,85),fade(z,.109,.13))
    colour=blend(colour,buff,fade(z,.109,.092))
    colour=blend(colour,(225,212,186),fade(z,.112,.117)*fade(z,.124,.118)*fade(x,.01,.03))
    return blend(colour,(47,42,39),mask)
tube([(-.002,.104,.001,.002,0),(.004,.107,.016,.016,0),(.012,.108,.021,.021,0),(.026,.109,.024,.024,0),(.036,.108,.023,.022,0),(.047,.108,.018,.018,0),(.053,.108,.012,.012,0),(.057,.108,.005,.005,0)],face,26,3,0)
tube([(.048,.110,.008,.006,0),(.058,.11,.0057,.005,0),(.068,.11,.004,.0034,0),(.078,.109,.0025,.0022,0),(.086,.107,.0013,.0013,0),(.089,.105,.0003,.0004,0)],
    lambda x,y,z,c,b,k:blend(night,(69,63,59),fade(b,.1,.98)),10,2)
for sign in [-1,1]:
    y=sign*.0218
    for r,d,c in [(.0056,0,(112,91,63)),(.005,.00054,(31,23,17)),(.004,.001,(14,14,15))]:
        oval(.037,.113,y+sign*d,r,r,.003,c,12,8)
    oval(.0385,.1145,sign*.02548,.00082,.00082,.00056,(255,254,245),8,4)
    oval(.0362,.1115,sign*.02561,.0003,.0003,.0002,(160,159,150),6,4)
    oval(.0615,.111,sign*.00491,.0015,.0005,.00035,(10,9,8),6,4,-.06)
    # The pale ear patch.
    oval(.0215,.1058,sign*.0233,.0068,.0016,.0012,(210,203,184),9,6,.19)
head=part("Crown",(.024,0,.097),bird)
for sign,name in [(1,"Port"),(-1,"Starboard")]:
    # Flight feathers, ochre margins, scalloped coverts.
    oval(-.011,.072,sign*.028,.043,.022,.010,(128,116,92),14,9,.613)
    for i in range(10):
        a=.47+.045*i
        l=.139-.0067*i
        x=.020-.001*i; z=.086+.00004*i; y=sign*(.028+.00068*i)
        x2=x-l*m.cos(a); z2=z-l*m.sin(a)
        dark=blend((90,76,50),slate,i/10)
        def wing(px,py,pz,c,b,k):
            out=blend(dark,honey,clip((abs(b)**2.5+.46)*fade(i,7,2)))
            return blend(out,(231,193,93),fade(k,2.65,3.8)*.41)
        tube([(x,z,.002,.003,y),(x-.023,z-.016,.0037,.0058,y+sign*.002),
            (x-.044,z-.033,.0026,.0064,y),(x2,z2,.001,.0046,y*.67),(x2-.004,z2-.003,.00013,.0002,y*.61)],wing,8,1,a+m.pi)
    for j in range(2):
        for i in range(7):
            a=.38+.105*i
            x=-.019+.003*i+.018*j;z=.086-.0049*i+.002*j
            def covert(x,y,z,c,b,k):
                return blend((110,98,86),(171,152,114),max(fade(k,1.55,0),abs(b)**3*.81))
            oval(x,z,sign*(.035+.002*j+.003*m.sin(i*.63)),.025-j*.004,.006,.0025,covert,8,6,a)
    part(name,(.018,sign*.022,.088),bird)

# Branches are continuous rings through non-planar paths in metres.
def branch(rows,dark=False,n=9):
    prev=V((0,1,0))
    for i,(x,z,y,r) in enumerate(rows):
        def point(k):
            a,b,c,_=rows[max(0,min(k,len(rows)-1))]
            return V((a,c,b))
        t=(point(i+1)-point(i-1)).normalized()
        side=(prev-t*prev.dot(t)).normalized();up=t.cross(side);prev=side
        start=len(verts)
        for j in range(n):
            a=2*m.pi*j/n
            radius=r*R(.89,1.11)
            verts.append(point(i)+radius*(side*m.cos(a)+up*m.sin(a)))
            stain=.36*m.sin(3*a+i*.44)+.1*m.cos(7*a)+R(-.14,.13)+.23+.36*dark
            colors.append(color(blend((201,183,151) if not dark else (126,109,93),(69,55,47),clip(stain))))
            if i:
                u=start+j;v=start+(j+1)%n
                faces.append((u-n,v-n,v,u))
        if i==0: faces.append(tuple(start+j for j in reversed(range(n))))
        if i==len(rows)-1: faces.append(tuple(start+j for j in range(n)))
trunk=[(.51,-.6,.16,.10),(.50,.04,.15,.083),(.464,.29,.152,.066),(.449,.51,.09,.063),(.462,.72,.084,.057),(.512,.78,.12,.054),(.545,1,.13,.046),(.49,1.21,.076,.043),(.47,1.272,.067,.04),(.418,1.32,.059,.039),(.384,1.51,.048,.035),(.394,1.588,.045,.032),(.344,1.78,.09,.03),(.305,1.857,.089,.027),(.158,1.991,.11,.022),(.045,2.032,.086,.02),(-.091,2.14,.091,.017),(-.137,2.22,.065,.014),(-.25,2.32,.09,.012),(-.329,2.47,.177,.009),(-.38,2.54,.19,.007)]
branch(trunk,n=14)
branch([(.392,1.541,.05,.019),(.306,1.613,.041,.017),(.256,1.629,.039,.014),(.156,1.628,.023,.013),(.106,1.653,.011,.010),(.058,1.655,.005,.008),(0,1.644,0,.006),(-.054,1.639,-.004,.0055),(-.122,1.654,-.013,.005),(-.19,1.645,.042,.0037),(-.222,1.654,.067,.0014)],True,11)
branch([(.157,1.627,.023,.008),(.17,1.724,.037,.007),(.142,1.817,.018,.006),(.162,1.873,.041,.004),(.138,1.949,.037,.0011)],True)
branch([(-.12,1.653,-.013,.004),(-.15,1.709,-.03,.0025),(-.149,1.769,-.041,.0006)],True,6)
def offshoot(root,dx,dz,dy,r,level):
    x,z,y=root[:3]; rows=[(x,z,y,r)]
    for i in range(1,6):
        x+=dx*.2+R(-.15,.15)*abs(dz)
        z+=dz*.2+R(-.14,.14)*abs(dx)
        y+=dy*.2+R(-.14,.14)*abs(dx)
        rows.append((x,z,y,r*(1-.155*i)))
    branch(rows,level<2,6+level)
    if level:
        for j in [3,5]:
            v=R(.39,.78); a=R(.37,1.45)*(-1 if j==3 else 1)
            offshoot(rows[j],v*(dx*m.cos(a)-dz*m.sin(a)),v*(dz*m.cos(a)+dx*m.sin(a)),R(-.13,.13),r*.48,level-1)
    elif R(0,1)<.4:
        for j in [-1,1]:
            a=j*R(.18,1.39);l=R(.016,.043)
            oval(x+l*m.cos(a),z+l*m.sin(a),y,l,.006,.0014,(147,137,65),6,4,a)
for idx,dx,dz,dy,r,n in [(4,.42,.22,-.04,.03,2),(7,-.685,-.036,.03,.026,3),(9,.47,.33,-.17,.018,2),(12,.21,.41,.16,.017,3),(14,.08,.33,.19,.012,2),(16,-.41,-.12,.18,.012,2),(18,.13,.43,.08,.009,2),(20,-.15,.24,.19,.006,1)]:
    offshoot(trunk[idx],dx,dz,dy,r,n)
for i in range(34):
    x,z,y,r=random.choice(trunk[1:17]);a=R(-2.8,-.5)
    depth=r*R(.84,1)
    oval(x+m.cos(a)*depth,z+R(-r,r),y+m.sin(a)*depth,r*.24,r*.101,r*.21,(99,77,64),6,4,R(.8,1.8))
part("PaleSapling",(0,0,0))
bird.location.z=1.65
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/bird.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('assets/bird.glb'),export_format='GLB',export_animations=False,export_vertex_color='ACTIVE',export_yup=True,export_texcoords=False)
