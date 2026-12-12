"""Author the Still South gum grove. Run with Blender 4.3 from the project root."""
import bpy, math, os, random, sys
from math import pi, sin, cos
from mathutils import Vector as V
import numpy as np
from scipy.ndimage import map_coordinates, distance_transform_edt
from PIL import Image, ImageDraw
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEMP = ROOT.parent / 'test' / 'gum'
TEMP.mkdir(parents=True,exist_ok=True)
os.chdir(ROOT)
bpy.ops.wm.read_factory_settings(use_empty=True)
LOW = '--low' in sys.argv
branches_for_lod = []
rng=random.Random(1917)
r=rng.uniform
Z=V((0,0,1))

def bark():
    # Warp sparse low frequency domains to produce lifted skins, with a rusty
    # seam at the peeled boundary. UV wrapped in both axes.
    gen=np.random.default_rng(2781)
    h,w=1024,512
    y,x=np.mgrid[0:h,0:w]
    def noise(ys,xs,xx=x,yy=y):
        return map_coordinates(gen.normal(size=(ys,xs)), [yy/h*ys,xx/w*xs],mode='grid-wrap')
    xx=x+noise(6,4)*10+noise(17,12)*4+noise(27,28)*2+noise(55,180)*.9
    yy=y+noise(9,8)*18+noise(35,19)*7+noise(71,64)*3
    def n(ys,xs):
        return noise(ys,xs,xx,yy)
    z=n(4,10)+n(8,18)*.65+n(18,38)*.35+n(40,94)*.14+n(100,150)*.085
    stripe=n(14,155)*8+n(25,30)*4+n(46,308)*5+n(4,45)*8
    t=n(6,6)
    col=np.zeros((h,w,3))
    for m,c in [(-1e6,[213,199,171]),(-.55,[192,177,151]),(.05,[214,202,181]),(.56,[230,215,192]),(1.13,[177,143,112]),(1.43,[118,87,68]),(1.55,[151,111,80]),(2,[92,67,55])]:
        col[z>m]=np.array(c)
        col[np.abs(z-m)<.015]-=24
    p=gen.normal(size=z.shape)
    col += (stripe+t*11+p*7)[...,None]
    col[...,2]+=n(9,10)*6
    col-=np.maximum(0,n(8,70)-1.65)[...,None]*55
    Image.fromarray(np.clip(col,15,250).astype(np.uint8)).save(TEMP/'skin.png')

def sprays():
    # Branchlets with independent stem and pendulous falcate leaves. Coverage
    # is padded under alpha edges for sampling without bright fringing.
    im=Image.new('RGBA',(2048,2048))
    d=ImageDraw.Draw(im)
    for q in range(4):
        ox,oy=1024*(q%2),1024*(q//2)
        def point(x,y):
            return round(ox+x),round(oy+y)
        def leaf(x,y,a,l,b):
            lean=r(-.45,.45)
            w=r(.042,.088)*l
            def p(t,s):
                bend=a+lean*t
                tw=w*(sin(t*pi)**.7)*s
                return point(x+l*t*sin(bend)+tw*cos(bend),y+l*t*cos(bend)-tw*sin(bend))
            hue=rng.choice([(124,134,91),(135,144,101),(152,155,102),(117,133,112),(121,133,99),(158,152,102),(111,119,79)])
            if q==3: hue=rng.choice([(157,147,76),(167,159,96),(138,135,73),(163,145,79),(130,134,76)])
            for s in [-1,1]:
                bright=r(.78,1.14)*b
                col=tuple(min(243,round(c*bright)) for c in hue)+(255,)
                d.polygon([p(i/8,s) for i in range(9)]+[p(i/8,-s*.06) for i in range(8,-1,-1)],fill=col)
        # Fan from tangent elbow, fork into drooping leaf tips.
        n=[7,9,6,8][q]
        for i in range(n):
            angle=1.45*(2*i/(n-1)-1)+r(-.14,.14)
            xx=498+r(298,338)*sin(angle)
            yy=528-r(260,377)*cos(angle)+r(-76,78)
            if q==1: yy+=r(0,100)
            def stem(t):
                return 512+(xx-512)*t,540+(yy-540)*t-sin(pi*t)*74
            d.line([point(*stem(j/8)) for j in range(9)],(99,75,49,255),6)
            for k in range(6):
                u,v=stem(r(.16,.98))
                dx=r(35,123)*(1 if k%2 else -1)
                dx=min(868-u,max(150-u,dx))
                dy=r(32,173)
                b=r(.72,1.09)
                d.line([point(u,v),point(u+dx*.7,v+dy*.23),point(u+dx,v+dy)],(125,91,52,255),4)
                for j in range(7):
                    t=r(.09,1)
                    leaf(u+dx*(t**.7),v+dy*t*t,r(-.82,.82)+.35*dx/140,r(102,188),b)
    im=im.resize((1024,1024),Image.Resampling.LANCZOS)
    data=np.array(im)
    ids=distance_transform_edt(data[:,:,3]<26,return_distances=False,return_indices=True)
    data[:,:,:3]=data[ids[0],ids[1],:3]
    Image.fromarray(data).save(TEMP/'sprays.png')

def material(name,png,mask=False):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    tree=mat.node_tree
    bs=tree.nodes.get("Principled BSDF")
    bs.inputs["Roughness"].default_value=.94
    bs.inputs["Specular IOR Level"].default_value=.13
    tex=tree.nodes.new('ShaderNodeTexImage')
    tex.image=bpy.data.images.load(str(TEMP/png))
    tex.image.pack()
    tex.location=(-650,160)
    col=tree.nodes.new('ShaderNodeVertexColor')
    col.layer_name='Wash'
    col.location=(-650,-240)
    mix=tree.nodes.new('ShaderNodeMixRGB')
    mix.location=(-310,210)
    mix.inputs[0].default_value=1
    mix.blend_type='MULTIPLY'
    tree.links.new(tex.outputs[0],mix.inputs[1])
    tree.links.new(col.outputs[0],mix.inputs[2])
    tree.links.new(mix.outputs[0],bs.inputs["Base Color"])
    if mask:
        mat.use_backface_culling=False
        mat.blend_method='CLIP'
        mat.alpha_threshold=.35
        cut=tree.nodes.new('ShaderNodeMath')
        cut.operation='GREATER_THAN'
        cut.inputs[1].default_value=.35
        cut.location=(-300,-110)
        tree.links.new(tex.outputs[1],cut.inputs[0])
        tree.links.new(cut.outputs[0],bs.inputs['Alpha'])
    return mat

class Batch:
    def __init__(self):
        self.verts=[];self.faces=[];self.uv=[];self.c=[]
    def vert(self,p,u,v,c):
        self.verts.append(tuple(p)); self.uv.append((u,v)); self.c.append(c)
    def build(self,parent,mat,name):
        if not self.faces:return
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts,[],self.faces)
        mesh.update()
        mesh.materials.append(mat)
        attr=mesh.color_attributes.new(name='Wash',type='BYTE_COLOR',domain='POINT')
        for i,c in enumerate(self.c):attr.data[i].color=(*c,1)
        uv=mesh.uv_layers.new()
        for l in mesh.loops:uv.data[l.index].uv=self.uv[l.vertex_index]
        for p in mesh.polygons:p.use_smooth=True
        ob=bpy.data.objects.new(name,mesh)
        ob.parent=parent
        bpy.context.collection.objects.link(ob)
        return ob

def branch(path,sides=6,width=1,burn=1,rough=.08,scar=False):
    if LOW:
        branches_for_lod.append((path, sides, width, burn))
    # Parallel-transport frame keeps a continuous bark grain through elbows.
    pts=[V(p[:3]) for p in path]
    lens=[a[3] for a in path]
    angle=r(0,6.28);total=r(0,5)
    u0=r(0,1)
    rings=[]
    for i,(point,rad) in enumerate(zip(pts,lens)):
        direction=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        if i==0: normal=direction.orthogonal().normalized()
        else:
            normal=(normal-direction*normal.dot(direction)).normalized()
            total+=(point-pts[i-1]).length/4
        tangent=direction.cross(normal).normalized()
        ring=[]
        # Dark, water stained lower trunk.
        base=max(.28,min(1,.23+.45*point.z))
        shade=(.33+.63*min(1,rad/.132))*base*burn
        for j in range(sides+1):
            a=angle+j*2*pi/sides
            v=point+(normal*cos(a)+tangent*sin(a))*rad*(1+rough*(sin(a*3+.35*i)+.6*sin(a*5+.55*i)+.5*sin(a*2+i*.8)))
            k=shade*(.89+.1*cos(a*2+i*.6)+.06*sin(a*3))
            if i==len(pts)-1 and rad>.036 and lens[0]<.24:
                v+=direction*rad*(.73*sin(j*6.94)+.48*cos(j*2.8))
            wood.vert(v,u0+width*j/sides,total,(k,k*(.86+.14*base),k*(.8+.2*base)))
            ring.append(v)
            if i and j:
                now=len(wood.verts)-1
                wood.faces.append((now-sides-2,now-sides-1,now,now-1))
        if sides>4:
            wood.verts[-1]=wood.verts[-sides-1]
        rings.append(ring)
    wood.faces.append(tuple(range(len(wood.verts)-sides-1,len(wood.verts)-1)))
    if scar:
        # Lifted strips curling away in the prevailing wind.
        for _ in range(max(1,len(path)//2)):
            j=rng.randrange(sides)
            i=rng.randrange(1,len(path)-1)
            a=rings[i][j]
            out=(a-pts[i]).normalized()
            across=out.cross(Z).normalized()
            l=r(.15,.75)
            w=r(.009,.044)
            tint=r(.11,.39)
            for k in range(4):
                t=k/3
                p=a+out*(t*.11+sin(t*pi)*.055)-Z*l*t+across*.045*sin(t*2*pi)
                for s in [-1,1]:
                    wood.vert(p+across*s*w*(1-.77*t),s*.09,.31*t,(tint,tint*.57,tint*.35))
                if k:
                    n=len(wood.verts)
                    wood.faces.append((n-4,n-3,n-1,n-2))

def spray(p,w,ang,b):
    # Two-plane bent spray. Most leaf blades hang downward.
    q=rng.choice([0,0,1,1,2,2,3])
    right=V((cos(ang),sin(ang),r(-.24,.24)))
    up=V((-sin(ang),cos(ang),0))*r(-.83,.83)+Z*r(.63,1.1)
    tint=(b*r(.84,1.1),b,b*r(.78,1.08))
    idx=len(leaves.verts)
    for x in [-.5,0,.5]:
        for z in [-.46,.54]:
            v=p+(right*x+up*z+V((-sin(ang),cos(ang),-.22))*abs(x)*.3)*w
            leaves.vert(v,((q%2)+.5+.99*x)*.5,((1-q//2)+.46+.99*z)*.5,tint)
    for j in [idx,idx+2]:
        leaves.faces.append((j,j+2,j+3,j+1))

def reach(p,delta,rad,seg=5,sides=5,drop=False):
    path=[]
    for i in range(seg+1):
        t=i/seg
        dl=p+delta*t+Z*(sin(t*pi)*delta.length*(.23 if drop else .086))
        if i and i<seg:
            dl+=V((r(-1,1),r(-1,1),r(-1,1)))*delta.length*.053
        path.append((*dl,rad*(1-.9*t)*r(.87,1.13)))
    branch(path,sides,.4)
    return [V(a[:3]) for a in path]

def tufts(p,scale,theta,dead=False):
    # asymmetric rounded masses of alternating live and spent branchlets.
    lift=r(.63,1.22)
    n=3 if not dead else 2
    for i in range(n):
        th=theta+r(-1.86,1.86)
        delta=V((cos(th),sin(th),lift+r(-.58,.4)))*r(.66,1.43)*scale
        if dead:delta*=.68
        limb=reach(p,delta,.048*scale,4,5)
        bare=dead or r(0,1)<.096
        for k in range(2):
            a=th+(1 if k else -1)*r(.35,1.7)
            off=V((cos(a),sin(a),r(-.52,.88)))*r(.52,.98)*scale
            shoot=reach(limb[-2-k],off,.021*scale,3,3,True)
            if not bare:
                spray(shoot[-1],r(1.22,1.81)*scale,a+r(-.42,.42),r(.48,.94))
                if r(0,1)<.57:spray(shoot[-2],r(1.03,1.61)*scale,a+1.56,r(.38,.75))
        if not bare:
            spray(limb[-1],r(1.5,1.94)*scale,th,r(.78,1.13))
            spray(limb[-1],r(1.21,1.63)*scale,th+1.52,r(.76,1.08))

def knot(p,rad,theta,w,h,shear):
    """Raised elliptical scar and sunken remnant from a lost branch."""
    outward=V((cos(theta),sin(theta),0))
    along=V((-sin(theta),cos(theta),0))
    n=13
    for i,(size,bump,tint) in enumerate([(1.22,-.18,.55),(.95,.011,.85),(.73,.068,.89),(.64,.115,.63),(.49,.092,.16),(.38,.085,.057),(.001,.077,.029)]):
        for j in range(n):
            t=2*pi*j/n
            q=size*(1+.064*sin(3*t)+.053*sin(7*t))
            x=w*cos(t)*q
            z=h*sin(t)*q
            depth=math.sqrt(max(0,rad**2-x**2))+bump+shear*z+.013*sin(t*5)
            point=V(p)+outward*depth+along*x+Z*z
            col=(tint,tint*(.6+.25*size),tint*(.34+.46*size))
            wood.vert(point,.42+x*.7,.58+z*.28,col)
        if i:
            a=len(wood.verts)-2*n
            for j in range(n):
                k=(j+1)%n
                wood.faces.append((a+j,a+k,a+k+n,a+j+n))
    
def simplify():
    """Retain each authored crown and simplify its twig geometry for distance."""
    global wood, leaves
    old=leaves
    wood=Batch()
    leaves=Batch()
    for path,sides,width,burn in branches_for_lod:
        rad=path[0][3]
        if sides<5 and (old.verts or sides<4):continue
        if sides==7 and width==.53:continue
        # Keep every primary elbow. Later branch roots depend on those exact
        # locations, so blindly skipping samples can detach a whole limb.
        if sides>=7:
            sub=path
            sides=6 if sides==14 else (4 if rad>.2 else 3)
        else:
            # A terminal twig is already close to a cone at this scale.
            # Collapse its final ring, keeping the tip for the crown cards.
            root,tip=V(path[0][:3]),V(path[-1][:3])
            direction=(tip-root).normalized()
            normal=direction.orthogonal().normalized()
            tangent=direction.cross(normal)
            start=len(wood.verts)
            for j in range(3):
                t=2*pi*j/3
                q=root-direction*.025+(normal*cos(t)+tangent*sin(t))*rad*1.39
                wood.vert(q,j*.15,.15,(.46,.43,.4))
            wood.vert(tip,.24,.56,(.33,.31,.28))
            for j in range(3):
                wood.faces.append((start+j,start+(j+1)%3,start+3))
            continue
        for i,p in enumerate(sub):
            direction=(V(sub[min(i+1,len(sub)-1)][:3])-V(sub[max(i-1,0)][:3])).normalized()
            if i==0: normal=direction.orthogonal().normalized()
            else:normal=(normal-direction*normal.dot(direction)).normalized()
            tangent=direction.cross(normal)
            shade=burn*min(.97,.46+p[3]*4)*min(1,.28+max(p[2],0)*.46)
            for j in range(sides+1):
                t=2*pi*j/sides
                q=V(p[:3])+(normal*cos(t)+tangent*sin(t))*p[3]*1.1
                wood.vert(q,width*j/sides,p[2]*.35,(shade,shade*.93,shade*.87))
                if i and j:
                    m=len(wood.verts)-1
                    wood.faces.append((m-sides-2,m-sides-1,m,m-1))
    branches_for_lod.clear()
    # Keep a regular subset of the individual sprays with a little extra
    # width to represent the finer shoots lost at this distance.
    for i in range(0,len(old.verts),6):
        if i%18==6:continue
        p=(V(old.verts[i+2])+V(old.verts[i+3]))/2
        k=len(leaves.verts)
        for j in (0,4,5,1):
            q=p+(V(old.verts[i+j])-p)*1.23
            leaves.vert(q,*old.uv[i+j],old.c[i+j])
        leaves.faces.append((k,k+1,k+2,k+3))

def place(name,main,arms,dead=False):
    global wood,leaves
    wood=Batch();leaves=Batch()
    ob=bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(ob)
    branch(main,14,1.56,1,.10,True)
    # Pendulous pale, cinnamon and iron-coloured bark ribbons. Anchors sink
    # into the trunk so every raised section remains attached.
    curl=random.Random(name+'shedding')
    for a,z in [(-1.93,4),(-1.8,4),(-.68,5),(.85,4),(1.65,3),(2.41,4),(-2.72,6),(-.11,6)]:
        o=V((cos(a),sin(a),0))
        side=V((-o.y,o.x,0))
        anchor=V(main[z][:3])+o*(main[z][3]-.11)
        L=curl.uniform(.49,1.2)
        W=curl.uniform(.014,.045)
        twist=curl.uniform(-2.3,2.3)
        tint=curl.choice([.55,.79,.92,.34])
        for step in range(9):
            t=step/8
            angle=twist*t+sin(5.6*t)*.45
            b=anchor-Z*(L*t)+o*(.24*(t**.33)+sin(5.8*t)*.054)+side*sin(4*t)*.061
            for sg in [-1,1]:
                d=(side*cos(angle)+o*sin(angle))*W*sg*(1-.92*t**2)
                wood.vert(b+d,.5+sg*.055,.45+t*.34,(tint,tint*.61,tint*.36))
            if step:
                end=len(wood.verts)
                wood.faces.append((end-4,end-3,end-1,end-2))
    # Low flared buttresses curling across the ground.
    a,b,c,d=main[1]
    for i in range(8):
        t=i*2*pi/8+r(-.28,.28)
        f=V((cos(t),sin(t),0))
        pos=V((a,b,0))
        path=[(*V(main[2][:3]).lerp(V(main[3][:3]),.37),d*.22)]
        for u,h,k in [(.33,.77,.38),(.67,.39,.45),(1.18,.16,.35),(1.9,.045,.21),(3.22,-.21,.03)]:
            v=pos+f*u*d+Z*h*d*1.16+V((-sin(t),cos(t),0))*r(-.19,.19)*d
            path.append((*v,d*k))
        branch(path,7,.53,.85,.12)
    if name=='gum0':
        knot((-.145,.11,1.48),.444,-1.09,.152,.308,-.028)
        knot((.45,.12,2.91),.41,-2.01,.081,.161,-.46)
    if name=='gum1':
        knot((.22,-.128,1.44),.338,-1.87,.112,.215,.005)
    if name=='gum3':
        knot((.116,.32,1.62),.37,-.88,.147,.34,-.2)
    for arm,scale in arms:
        branch(arm,9 if arm[0][3]>.2 else 7,.74,1,.082,len(arm)>4)
        last=V(arm[-1][:3])
        prev=V(arm[-3][:3])
        delta=(last-prev)
        a=math.atan2(delta.y,delta.x)
        if scale:
            tufts(last,scale,a,dead)
            p=V(arm[-2][:3])
            for side in [-1,1]:
                th=a+side*r(.67,1.38)
                root=p if side==-1 else prev
                z=r(-.3,1.22)
                v=V((cos(th),sin(th),z))*scale*r(1.18,1.78)
                limb=reach(root,v,.068*scale,5,6)
                if side==-1 or not dead:tufts(limb[-1],scale*r(.73,.96),th,dead)
        # Loose spurs of spent wood.
        for j in range(2):
            th=a+r(-2.4,2.4)
            off=V((cos(th),sin(th),r(-.72,.46)))*r(.41,1.32)
            limb=reach(V(arm[rng.randrange(1,len(arm)-1)][:3]),off,.042,4,4)
            reach(limb[-3],off*.36+V((-.18,.14,.22)),.021,3,3)
    if LOW:simplify()
    wood.build(ob,skin,name+'_bark')
    leaves.build(ob,foliage,name+'_sprays')
    print(name,'tris',sum(len(f)-2 for f in wood.faces+leaves.faces),'sprays',len(leaves.verts)//(4 if LOW else 6),'height',max(v[2] for v in wood.verts+leaves.verts))
    return ob

bark();sprays()
if LOW:
    for name in ['skin','sprays']:
        file=TEMP/(name+'.png')
        im=Image.open(file)
        im.resize((im.width//2,im.height//2),Image.Resampling.LANCZOS).save(file)
skin=material('Ghost gum | molting bark','skin.png')
foliage=material('Ghost gum | weeping branchlets','sprays.png',True)

hero=[(0,0,-.42,.78),(0,0,0,.71),(-.07,.06,.42,.6),(-.18,.1,1.27,.46),(-.06,.14,1.97,.43),(.37,.13,2.79,.42),(.76,.09,3.28,.45),(.94,-.07,3.96,.37),(1.07,-.29,4.7,.32),(1.4,-.32,5.1,.27),(1.7,-.27,5.92,.24),(1.63,-.1,6.6,.18),(1.81,.07,7.22,.16)]
branches=[
([hero[6][:3]+(.32,),(1.38,.28,3.8,.264),(1.98,.47,4.11,.24),(2.91,.39,4.44,.21),(3.42,.32,4.52,.18),(4.11,.26,4.98,.14),(4.42,.4,5.54,.097),(4.86,.6,6.12,.079),(5.77,.56,6.49,.056)],1.17),
([(3.26,.34,4.49,.14),(3.92,-.24,4.5,.12),(4.77,-.81,4.32,.09),(5.48,-.97,4.6,.071),(6.18,-.86,4.74,.038)],.84),
([(4.39,.4,5.49,.09),(4.39,.9,5.94,.085),(4.37,1.7,6.51,.058),(4.17,2.63,6.65,.039)],1),
([(1.71,-.23,5.94,.197),(2.44,-.42,6.42,.13),(2.86,-.26,6.9,.101),(3.41,-.37,7.39,.077),(4.28,-.36,7.78,.052)],1.03),
([hero[-1],(2.07,.29,7.99,.13),(1.99,.47,8.67,.105),(2.14,.68,9.17,.083),(2.74,.63,9.58,.048)],1.02),
([(1.66,-.06,6.72,.137),(1.12,.28,7.48,.115),(.94,.49,8.06,.086),(.22,.58,8.44,.063),(-.26,.42,8.83,.051)],1.17),
([(.92,-.05,3.97,.24),(.84,-.68,4.42,.19),(.63,-1.43,5.15,.158),(.9,-1.74,5.8,.112),(1.39,-2.18,6.06,.084),(2.03,-2.6,6.19,.046)],.96),
([(.65,-1.37,5.1,.108),(.37,-1.86,5.77,.091),(-.32,-2.04,6.55,.062),(-1.21,-2.55,6.68,.041)],.81),
([(.38,.12,2.79,.27),(-.26,.27,3.41,.236),(-.92,.44,3.89,.19),(-1.43,.58,4.61,.151),(-1.91,.73,5.07,.126),(-2.23,1.09,5.72,.099),(-2.18,1.35,6.4,.088),(-2.64,1.45,7.22,.051)],1.19),
([(-1.51,.55,4.67,.122),(-2.31,.43,4.8,.111),(-3.1,.33,4.77,.081),(-3.86,.61,5.12,.061),(-4.3,.56,5.54,.04)],.93),
([(-.93,.47,3.86,.131),(-1.27,1.14,4.07,.103),(-1.32,2.02,4.37,.084),(-1.13,2.61,5.17,.066),(-1.32,3.31,5.92,.04)],1.02),
([(1.12,-.27,4.73,.208),(1.14,.46,5.4,.166),(1.23,1.21,5.77,.143),(1.09,1.94,6.39,.121),(1.67,2.72,6.96,.081),(2.14,3.31,7.93,.049)],1.07),
([(.01,.14,2.09,.155),(-.5,-.18,2.53,.108),(-.74,-.68,2.55,.096),(-1.04,-1.27,2.92,.071),(-1.1,-1.57,3.29,.057)],0),
([(2.76,.43,4.38,.092),(2.95,.91,4.82,.076),(3.14,1.17,5.53,.05),(3.04,1.42,5.89,.025)],0)
]
grove=[place('gum0',hero,branches)]

tall=[(0,0,-.36,.55),(0,0,0,.5),(.06,-.06,.61,.39),(.27,-.16,1.65,.32),(.34,-.26,2.32,.299),(.13,-.17,3.2,.282),(-.36,.02,4.11,.25),(-.52,.04,4.98,.23),(-.44,.17,5.51,.18),(-.07,.29,6.31,.16),(.09,.43,7.36,.121)]
branches=[
([tall[-1],(.58,.55,8.27,.098),(.78,.84,8.81,.077),(.69,1.15,9.23,.04)],.95),
([(-.16,.21,6.18,.132),(-.86,.06,6.89,.095),(-1.56,-.22,7.17,.07),(-1.92,-.43,7.83,.054),(-1.86,-.88,8.34,.037)],.96),
([(-.31,.03,4.06,.171),(-.82,-.23,4.48,.157),(-1.38,-.41,4.76,.121),(-1.98,-.73,5.52,.092),(-2.43,-1.06,5.85,.063),(-3.29,-1.41,5.91,.051)],.81),
([(-1.38,-.41,4.76,.094),(-1.74,.31,5.39,.073),(-1.94,1.01,5.98,.068),(-2.58,1.62,6.49,.034)],1.03),
([(-.41,.17,5.57,.129),(-.18,1.18,6.09,.109),(.07,1.72,6.65,.077),(-.26,2.55,6.81,.042)],.86),
([(.34,-.24,2.22,.211),(.71,-.38,2.75,.169),(.99,-.42,3.58,.159),(1.1,-.36,4.43,.142),(1.57,-.11,5.02,.116),(1.85,.35,5.97,.089),(2.53,.42,6.41,.075),(3.06,.58,6.37,.041)],1.02),
([(1.09,-.37,4.37,.112),(1.25,-.92,4.83,.107),(1.32,-1.45,5.88,.086),(1.56,-1.66,6.76,.073),(1.46,-2.08,7.31,.046)],.96),
([(1.64,-.02,5.09,.085),(2.19,.65,5.49,.077),(2.24,1.49,5.74,.063),(2.91,2.33,5.51,.034)],.73),
([(-.47,.09,5.07,.138),(-.89,-.54,5.66,.083),(-.99,-1.26,5.83,.071),(-.83,-2.01,6.31,.042)],.68)]
grove.append(place('gum1',tall,branches))

low=[(0,0,-.21,.47),(0,0,0,.45),(.19,.01,.53,.33),(.21,.07,1.11,.28),(-.08,.22,1.57,.246),(-.78,.37,2.12,.214),(-1.61,.37,2.45,.17),(-2.12,.26,3.09,.139)]
arms=[
([low[-1],(-2.19,.28,3.86,.113),(-2.58,.1,4.56,.082),(-3.15,-.33,4.81,.037)],.88),
([(-1.58,.37,2.47,.112),(-2.38,.58,2.71,.107),(-3.07,.87,2.51,.091),(-3.72,1.01,2.62,.066),(-4.22,1.12,2.92,.043)],.76),
([(-.74,.33,2.06,.151),(-1.03,.86,2.9,.107),(-1.26,1.72,3.23,.091),(-1.82,2.08,3.98,.069),(-2.41,2.2,4.17,.047)],.73),
([(-.09,.21,1.58,.164),(.14,.41,2.37,.132),(.03,.36,3.11,.112),(.01,.13,4.17,.092),(-.22,-.04,4.52,.062),(-.83,-.08,4.94,.039)],.86),
([(.21,.03,.79,.207),(.51,-.23,1.42,.169),(1.06,-.56,2.12,.133),(1.23,-.72,2.8,.094),(1.02,-1.09,3.48,.081),(.92,-1.63,3.75,.039)],.71),
([(1.05,-.51,2.1,.119),(1.56,.01,2.81,.082),(1.77,.62,3.34,.062),(1.71,.86,3.91,.033)],.66),
([(-.79,.38,2.12,.156),(-1.19,-.39,2.6,.098),(-1.6,-1.33,2.91,.083),(-2.25,-1.72,3.12,.041)],.72)]
grove.append(place('gum2',low,arms))

snag=[(0,0,-.5,.62),(0,0,.04,.56),(.12,.22,1.05,.39),(.11,.43,2.21,.34),(-.18,.61,3.31,.316),(-.81,.47,4.03,.245),(-.83,.21,4.96,.216),(-.69,.05,5.71,.196),(-.27,-.18,6.93,.138),(-.43,-.2,7.38,.076)]
arms=[
([(-.82,.25,4.99,.167),(-1.31,.43,5.51,.129),(-1.81,.39,5.91,.091),(-2.23,.64,6.77,.073),(-2.46,.58,7.53,.043)],.74),
([(-.76,.51,4.02,.142),(-1.58,.28,4.63,.12),(-2.24,-.34,4.91,.088),(-3.17,-.46,4.91,.059),(-3.67,-.59,5.36,.038)],.92),
([(-.17,.56,3.25,.221),(.63,.42,3.93,.164),(1.29,.32,4.31,.127),(1.84,.38,5.42,.099),(1.89,.91,6.44,.078),(2.43,.88,6.97,.043)],.69),
([(1.29,.32,4.31,.104),(2.01,-.23,4.51,.092),(2.67,-.49,4.59,.062),(3.16,-.66,4.31,.031)],0),
([(-.69,.08,5.68,.154),(-.26,-.71,6.13,.123),(.37,-1.07,6.41,.08),(.53,-1.61,7.14,.046)],.82),
([(.08,.35,2.09,.15),(.38,1.23,2.51,.13),(.74,1.99,2.81,.12),(1.04,2.23,3.43,.088)],0)]
grove.append(place('gum3',snag,arms,True))
out='gum-low.glb' if LOW else 'gum.glb'
bpy.ops.export_scene.gltf(filepath=str(ROOT/'assets'/out),export_format='GLB',export_vertex_color='ACTIVE',export_yup=True)
for ob,x in zip(grove,[0,16,30,43]):ob.location.x=x
if not LOW:bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/gum.blend'),compress=True)
