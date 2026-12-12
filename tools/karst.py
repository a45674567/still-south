"""Still South | Salt and shell.

Build with Blender 4.3+ from the repository root:
    blender -b -t 2 --factory-startup -P tools/karst.py
To publish hand edits from the arranged .blend model library:
    blender -b art/karst.blend -P tools/karst.py -- --export-only
"""
import math, sys
from pathlib import Path
import numpy as np
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

BASE = Path(__file__).resolve().parent.parent
ART = BASE / 'art' / 'karst.blend'
GLB = BASE / 'assets' / 'karst.glb'
F = np.float32
NAMES = ['arch'] + [f'spire{i}' for i in range(5)] + [f'stone{i}' for i in range(3)]


def publish():
    export_meshes(GLB,NAMES)
    # Reuse the full-size pigment and apply decimation to temporary copies.
    budgets = [300,280,240,190,156,104,72,52]
    originals = []
    try:
        for name,budget in zip(NAMES[1:],budgets):
            obj=bpy.data.objects[name]
            originals.append((obj,obj.data))
            obj.data=obj.data.copy()
            bpy.context.view_layer.objects.active=obj
            if name.startswith('stone'):
                # At this scale only the outer outline of a boulder reads on screen.
                import bmesh
                bm=bmesh.new()
                bm.from_mesh(obj.data)
                bmesh.ops.delete(bm,geom=list(bm.edges),context='EDGES_FACES')
                hull=bmesh.ops.convex_hull(bm,input=list(bm.verts),use_existing_faces=False)
                bmesh.ops.delete(bm,geom=hull['geom_interior'],context='VERTS')
                bmesh.ops.triangulate(bm,faces=list(bm.faces))
                assert all(v.is_manifold for v in bm.verts), "Open hull in "+name
                bm.to_mesh(obj.data)
                bm.free()
                for f in obj.data.polygons:
                    f.use_smooth=True
            mod=obj.modifiers.new("Distance silhouette",'DECIMATE')
            mod.ratio=min(1,budget/len(obj.data.polygons))
            mod.use_collapse_triangulate=True
            bpy.ops.object.modifier_apply(modifier=mod.name)
            # Match extents so a distant variant remains seated in the terrain.
            a,b=[np.array([v.co[:] for v in mesh.vertices])
                 for mesh in (obj.data, originals[-1][1])]
            aligned=(a-a.min(axis=0))*np.ptp(b,axis=0)/np.ptp(a,axis=0)+b.min(axis=0)
            obj.data.vertices.foreach_set("co",aligned.astype(F).ravel())
            obj.data.update()
            obj.data.set_sharp_from_angle(angle=math.radians(68))
            assert not obj.data.validate(verbose=True), 'Invalid distance mesh in '+name
        export_meshes(GLB.with_name('karst-low.glb'),NAMES[1:])
    finally:
        for obj,mesh in originals:
            temporary=obj.data
            obj.data=mesh
            bpy.data.meshes.remove(temporary)


def export_meshes(path,names):
    # The library is arranged as a landscape, while each runtime origin is at the sand.
    bpy.ops.object.select_all(action='DESELECT')
    objects = [bpy.data.objects[n] for n in names]
    origins = [o.location.copy() for o in objects]
    for o in objects:
        o.select_set(True)
        o.location = (0, 0, 0)
    bpy.context.view_layer.update()
    try:
        bpy.ops.export_scene.gltf(
            filepath=str(path), export_format='GLB', use_selection=True,
            export_yup=True, export_animations=False,
            export_vertex_color='ACTIVE', export_texcoords=False,
            export_extras=False, export_cameras=False, export_lights=False)
    finally:
        for o,pos in zip(objects, origins):
            o.location = pos
        bpy.context.view_layer.update()


def smax(a,b,d):
    return np.maximum(a,b) + .25/d * np.maximum(d-np.abs(a-b),0)**2


def smin(a,b,d):
    return -smax(-a,-b,d)


class Volume:
    """Positive inside. The volumes use Z-up, in metres."""
    def __init__(self, bounds, step, seed):
        self.random = np.random.default_rng(seed)
        self.step = step
        self.axes = [np.arange(a,b,step,dtype=F) for a,b in bounds]
        self.x,self.y,self.z = np.ix_(*self.axes)

    def noise(self, sx, sy=None, sz=None):
        # Interpolate separably. Starting with the shortest output axis reduces allocation.
        sizes = (sx, sy or sx, sz or sx)
        axes = [a * (self.step/s) + self.random.random() for a,s in
                zip([np.arange(len(axis),dtype=F) for axis in self.axes], sizes)]
        res = self.random.standard_normal([int(a[-1])+2 for a in axes],dtype=F)
        for i in sorted(range(3),key=lambda i:len(axes[i])):
            u = axes[i]
            ii = u.astype(np.int32)
            t = u - ii.astype(F)
            t = (t*(.84+.16*t*(3-2*t))).reshape([-1 if j==i else 1 for j in range(3)])
            lo = np.take(res,ii,axis=i)
            res = lo + (np.take(res,ii+1,axis=i)-lo)*t
        return res

    def surface(self, sdf):
        # Surface nets. Build one vertex in every cell crossed by the zero isosurface,
        # and one oriented quad around each edge that crosses it.
        # Eliminate edge saddles. A chequerboard sign pattern on a square
        # would otherwise create four faces that share the same edge.
        for _ in range(20):
            ambiguous = 0
            for i in range(3):
                u = np.moveaxis(sdf,i,0)
                a,b,c,d = u[:,:-1,:-1],u[:,:-1,1:],u[:,1:,:-1],u[:,1:,1:]
                ix = np.nonzero(((a>0)==(d>0))&((b>0)==(c>0))&((a>0)!=(b>0)))
                if not len(ix[0]):
                    continue
                ambiguous += len(ix[0])
                near = np.argmin([np.where(v[ix]>0,v[ix],np.inf) for v in (a,b,c,d)],axis=0)
                for j,v in enumerate((a,b,c,d)):
                    region = tuple(q[near==j] for q in ix)
                    v[region] = -np.abs(v[region])*.5
            # Check vertex saddles too, where two antipodal corners
            # in an otherwise empty (or solid) cell share only a vertex.
            cells = [sdf[i:i+sdf.shape[0]-1,j:j+sdf.shape[1]-1,k:k+sdf.shape[2]-1]
                     for i,j,k in np.ndindex(2,2,2)]
            index = sum((c>0).astype(np.uint8)<<i for i,c in enumerate(cells))
            lookup=np.zeros(256,dtype=bool)
            for i in range(4):
                mask=(1<<i)|(1<<(7-i))
                lookup[mask]=lookup[255-mask]=True
            ix = np.nonzero(lookup[index])
            if len(ix[0]):
                ambiguous += len(ix[0])
                near = np.argmin([np.where(v[ix]>0,v[ix],np.inf) for v in cells],axis=0)
                for j,v in enumerate(cells):
                    region = tuple(q[near==j] for q in ix)
                    v[region] = -np.abs(v[region])*.5
            if not ambiguous:
                break
        inside = sdf > 0
        def sl(t):
            return tuple(slice(d, d+l-1) for d,l in zip(t,sdf.shape))
        base = inside[sl((0,0,0))]
        active = np.zeros_like(base)
        corners = list(np.ndindex(2,2,2))
        for p in corners[1:]:
            active |= inside[sl(p)] != base
        coords = np.vstack(np.nonzero(active)).T.astype(np.int32)
        numbers = np.full(active.shape,-1,dtype=np.int32)
        numbers[active] = np.arange(len(coords),dtype=np.int32)
        fields = {p:sdf[sl(p)][active] for p in corners}
        shifts = np.zeros(coords.shape,dtype=F)
        totals = np.zeros(len(coords),dtype=F)
        faces = []
        for i,ei in enumerate(np.eye(3,dtype=np.int32)):
            for p in corners:
                if p[i]:
                    continue
                q = tuple(np.array(p)+ei)
                a,b = fields[p],fields[q]
                hit = (a>0)!=(b>0)
                frac = a[hit] / (a[hit]-b[hit])
                shifts[hit] += np.asarray(p,dtype=F)+frac[:,None]*ei[None,:]
                totals[hit] += 1
                if p == (0,0,0):
                    j,k = np.roll(ei,1),np.roll(ei,2)
                    quad = np.stack([numbers[tuple((coords[hit]-step).T)] for step in
                                     (0,j,j+k,k)],axis=-1)
                    neg = a[hit]<=0
                    quad[neg] = quad[neg,::-1]
                    faces.append(quad)
        verts = np.array([a[0] for a in self.axes]) + (coords + shifts/totals[:,None])*self.step
        return verts.tolist(), np.concatenate(faces).tolist()

    def trim(self,sdf):
        x,y,z = self.x,self.y,self.z
        # Cut the submerged foot cleanly and suppress clipped output at the other sides.
        for d,a in zip((x,y,z),self.axes):
            sdf = np.minimum(sdf,np.minimum(d-a[0],a[-1]-d)-self.step*.4)
        return sdf

    def karst(self, sdf, scale):
        # Differential erosion of softer beds, wind scoops, indurated nodules
        # and shallow pockets. Stretch horizontal scales along bedding planes.
        n = self.noise(.31*scale,.34*scale,.19*scale)
        sdf += .032*scale*n
        sdf -= np.maximum(0,-n-.70)**1.4 * .14*scale
        n = self.noise(.15*scale,.19*scale,.12*scale)
        sdf += n*.048*scale
        sdf -= np.clip(n-.84,0,1.2)*.132*scale
        # Narrow, steep joints split the windward face into ribs.
        seams = self.noise(.34*scale,.36*scale,1.48*scale)
        sdf -= np.maximum(.0,.25-np.abs(seams))*.39*scale
        return self.trim(sdf)

    def arch(self):
        x,y,z = self.x,self.y,self.z
        high = self.noise(2.65,1.75,2.20)
        low = self.noise(.86,.78,.98)
        # The old waterline falls across the opening, beneath a harder mantle.
        bed = z + .104*x -.042*y + .17*high + .072*low
        u = x + .26*high + .165*low
        v = y - .42*np.sin(x*.44+z*.32) + .32*high + .13*low
        shoulder = np.maximum(0,bed-9.7)
        left = -10.7 + .232*bed + .074*shoulder**2 + .31*np.sin(bed*1.21)
        right = 11.65 - .27*bed - .098*shoulder**2 + .24*np.cos(bed*1.62)
        rim = 12.12 + 1.34*np.exp(-((u+5.65)/1.7)**2) + .58*np.sin(.83*u+1)
        thick = 3.54 - bed*.072 + .51*np.sin(.84*u+1.8) + .27*np.cos(2.16*u)
        thick -= 1.48*np.exp(-((u-1.)/3.05)**2)
        ridge = smin(smin(u-left,right-u,.3),rim-bed,.95)
        sdf = smin(ridge,thick-np.abs(v),.75)
        # Buttresses and remnant isolated fingers of harder stone
        for cx,cy,w,d,h,tilt in [
            (-9,-.4,1.66,2.48,10.37,.14), (-7.55,-1.86,1.28,1.73,12.32,.19),
            (-9.38,1.96,1.81,1.66,6.75,.03), (7.52,-2.28,1.18,1.54,10.23,-.125),
            (9.44,1.29,1.68,1.85,8.82,-.07), (10.58,-.79,1.55,1.49,5.92,-.094),
            (5.86,1.12,.86,1.32,12.28,.04)
        ]:
            finger = (1 - np.sqrt(((u-cx-tilt*bed)/w)**2 + ((v-cy)/d)**2))*min(w,d)
            finger -= .56*(bed/h)**3
            sdf = smax(sdf,smin(finger,h-bed,.32),.49)
        # Underside is smoother where the surf used to reach. Keep the walkable core clear.
        water = 5.6 - .126*bed - np.abs(u-.04*bed-.84*np.sin(.35*bed)) + .08*v**2
        vault = 9.13 + .12*u - .092*(u-.56)**2 + .67*np.sin(.92*u+1.23) + .15*v*v
        sdf = smin(sdf,-smin(water,vault-z-.24*high,.92),.48)
        sdf = np.minimum(sdf,np.maximum(np.abs(x)-4, z-5.2))
        # Eroded inner wall and holes in the outer rim
        for px,pz,rx,rz in [(-7.33,10.2,.41,.82),(7.22,6.74,.59,1.03),
                            (-8.75,2.51,.61,.85),(4.31,10.31,.54,.23)]:
            window = (np.sqrt(((u-px)/rx)**2+((bed-pz)/rz)**2)-1)*min(rx,rz)
            sdf = smin(sdf,window,.18)
        for lvl,amount,depth in [(1.6,.28,.42),(3,.28,.21),(6.1,.16,.16),(10,.24,.19),(11.2,.33,.22)]:
            sdf -= amount*np.exp(-((bed-lvl)/depth)**2)
        sdf += self.noise(.64,.57,1.26)*.185
        return self.karst(sdf,1.53)

    def spire(self,which,h):
        # Lateral profile stations normalize to exposed height. Changing tilt as
        # well as width avoids the profile of a lathed stone.
        x,y,z = self.x,self.y,self.z
        profiles = [
            [(0,1.14),(.22,.75),(.34,.64),(.42,.81),(.67,.68),(.82,.54),(.96,.34),(1,.19)],
            [(0,1.25),(.2,.95),(.57,.68),(.67,.65),(.76,.97),(.89,1.07),(.96,.81),(1,.62)],
            [(0,1.10),(.21,.94),(.31,.76),(.56,.73),(.84,.53),(.91,.31),(1,.19)],
            [(0,.85),(.13,.75),(.42,.56),(.51,.68),(.73,.54),(.88,.56),(1,.35)],
            [(0,.90),(.19,.72),(.37,.69),(.6,.72),(.81,.56),(.95,.37),(1,.24)]]
        k = (.96,.94,.81,.71,.59)[which]
        a,b = np.array(profiles[which],dtype=F).T
        high = self.noise(.72*k,.74*k,1.5*k)
        medium = self.noise(.39*k,.47*k,.56*k)
        bed = z + (.113*x-.056*y+.046*medium+.067*high)*k
        u = x + high*.18*k + .09*k*medium + [.06,-.082,.04,-.135,.17][which]*bed
        v = y + self.noise(.76*k,.64*k,1.4*k)*.135*k + .087*medium*k
        r = np.interp(bed/h,a,b).astype(F)*k
        d = np.sqrt((u-[0,0,.32,0,0][which])**2+(v*1.23)**2)
        sdf = smin(r-d,h-bed,.15*k)
        pieces = [
            [(.42,.15,.37,.54),(-.39,-.25,.24,.85),(-.6,.18,.3,.62)],
            [(-.31,.3,.65,.38),(.29,-.12,.39,.72)],
            [(-.52,-.18,.55,.81),(-.71,.12,.33,.52),(.18,.21,.42,.96)],
            [(-.47,.24,.32,.42),(.23,-.09,.38,.77)],
            [(-.46,.13,.47,.56),(.36,.15,.43,.68)]]
        for px,py,w,frac in pieces[which]:
            finger = w - np.sqrt((u-px)**2 + (v-py)**2) - .115*bed/h
            sdf = smax(sdf,smin(finger,frac*h-bed,.13),.19)
        sdf -= np.maximum(.0, self.noise(.78*k,.82*k,.22*k)+.29)*k*.065
        return self.karst(sdf,k*.74)

    def stone(self,which,dim):
        x,y,z = self.x,self.y,self.z
        w,d,h=dim
        p=[3.65,2.28,3.01][which]
        tilt=[.13,-.39,.23][which]
        sdf = (1 - (np.abs(x/w)**p+np.abs((y+.18*x)/d)**p+
                    np.abs((z+tilt*x)/h)**p)**(1/p))*h
        sdf += self.noise(w*.36,d*.4,h*.73)*h*.149
        return self.karst(sdf,h*.73)


def retain_main(obj):
    """Remove isolated grains left by subtractive carving."""
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    import bmesh
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    unseen=set(bm.verts)
    main=set()
    while unseen:
        nxt={unseen.pop()}
        connected=set(nxt)
        while nxt:
            nxt={e.other_vert(v) for v in nxt for e in v.link_edges if e.other_vert(v) in unseen}
            connected.update(nxt)
            unseen.difference_update(nxt)
        if len(connected)>len(main):
            main=connected
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in main],context='VERTS')
    assert all(v.is_manifold for v in bm.verts), 'Unresolved surface saddle in '+obj.name
    bm.to_mesh(obj.data)
    bm.free()


def pigment(obj,seed):
    # Direct surface normals, hemispherical accessibility, salt deposits and iron bands.
    geo=obj.data
    geo.update()
    rng = np.random.default_rng(seed)
    tree=BVHTree.FromPolygons([v.co for v in geo.vertices],[list(f.vertices) for f in geo.polygons])
    turns = ((5**.5-1)/2)*math.tau
    count=36
    rays=[Vector((math.sin(turns*i)*math.sqrt(1-t*t),math.cos(turns*i)*math.sqrt(1-t*t),t))
          for i in range(count) for t in [1-(i+.5)*2/count]]
    size=2.85 if obj.name=='arch' else .69
    access=[]
    for v in geo.vertices:
        oc=0.
        origin = v.co+v.normal*.009
        for ray in rays:
            dot = v.normal.dot(ray)
            if dot>0:
                hit=tree.ray_cast(origin,ray,size)[3]
                if hit is not None:
                    oc += dot*(1.-hit/size)
        access.append(1.-min(1.,oc*4/count))
    x,y,z=np.array([v.co[:] for v in geo.vertices]).T
    up=np.array([v.normal.z for v in geo.vertices])
    p = z + .104*x - .042*y + np.sin(x*3+y*2+z)*.064 + np.sin(y*10+x*8)*.016
    strata=.46*np.sin(p*7) + .31*np.sin(p*13) + .16*np.sin(p*19) + .07*np.sin(p*32)
    variation=np.sin(x*3+z*.7-y)*.5 + .34*np.sin(y*4-x*2.4+z*.8) + .16*np.sin(x*9+y*9)
    chalk=np.clip(.35+.33*variation+.18*strata+.22*up+np.maximum(0,.45-z)*.6,0,1)
    pale=np.array([.90,.80,.64])
    iron=np.array([.646,.479,.331])
    srgb=iron+(pale-iron)*chalk[:,None]
    # Oxidation streaks sit below the lip. Floury calcite collects at protrusions.
    stain=np.clip((np.sin(x*12-y*9+z+variation)+np.sin(y*5+x*3.3)+.47*np.sin(x*21+y*31+z)-.96)*.19,0,.35)
    srgb *= (1 - stain[:,None]*np.array([.48,.8,.95]))
    srgb *= (.574+.426*np.array(access))[:,None]
    srgb *= (.96+.065*strata+.032*rng.normal(size=len(up)))[:,None]
    # Ground contact shadow and a warm sand gradient
    srgb *= np.clip(.73+.81*z,.65,1.)[:,None]
    color=geo.color_attributes.new(name="Shell", type='BYTE_COLOR', domain='POINT')
    colors=np.column_stack((np.clip(srgb,.01,.99)**2.2,np.ones(len(up)))).astype(F)
    color.data.foreach_set('color',colors.ravel())
    geo.color_attributes.active_color=color


def sculpt(name,field,sdf,budget,mat):
    verts,faces=field.surface(sdf)
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    retain_main(obj)
    # A single smoothing pass removes grid kinks without losing the nodules.
    mod=obj.modifiers.new("Salt abrasion",'SMOOTH')
    mod.factor=.49
    mod.iterations=2
    bpy.ops.object.modifier_apply(modifier=mod.name)
    mod=obj.modifiers.new("Runtime topology",'DECIMATE')
    mod.ratio=min(1,budget/(len(obj.data.polygons)*2))
    mod.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier=mod.name)
    assert not obj.data.validate(verbose=True), 'Invalid decimated mesh in '+name
    pigment(obj,131+NAMES.index(name))
    for f in obj.data.polygons:
        f.use_smooth=True
    obj.data.set_sharp_from_angle(angle=math.radians(36))
    obj.data.materials.append(mat)
    obj.select_set(False)
    pos=np.array([v.co[:] for v in obj.data.vertices])
    print(name,'tris',len(obj.data.polygons),'limits',pos.min(axis=0).round(2),pos.max(axis=0).round(2),flush=True)
    return obj


def make_library():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat=bpy.data.materials.new("Calcarenite • iron and shell")
    mat.use_backface_culling=True
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    pigment=nodes.new('ShaderNodeVertexColor')
    pigment.layer_name="Shell"
    pigment.location=(-470,310)
    bsdf=nodes.get("Principled BSDF")
    bsdf.inputs['Roughness'].default_value=.91
    mat.node_tree.links.new(pigment.outputs['Color'],bsdf.inputs['Base Color'])
    field=Volume([(-13.6,14.1),(-6,6),(-1.61,16.55)],.115,812)
    sculpt("arch",field,field.arch(),27500,mat)
    locations = [(-8.95,-12,0),(7.95,-13,0),(3.16,-6,0),(-5.9,-14,0),
                 (-3.18,-12,0),(5,-15,0),(-4.85,-17.5,0),(1,-20,0)]
    for i,h in enumerate([5.8,4.6,3.3,2.6,1.6]):
        scale=[1,.94,.81,.71,.59][i]
        field=Volume([(-2.3,2.3),(-1.6,1.6),(-.68,h+.69)],.051*scale,110+i)
        piece=sculpt(f"spire{i}",field,field.spire(i,h),[3810,3400,3150,2410,2130][i],mat)
        piece.location=locations[i]
    for i,dim in enumerate([(1.46,.88,1.08),(.91,.72,.59),(.56,.44,.38)]):
        field=Volume([(-2,2),(-1.5,1.5),(-dim[2]*.71,dim[2]*1.66)],.041*dim[0],231+i)
        piece=sculpt(f"stone{i}",field,field.stone(i,dim),[1320,960,660][i],mat)
        piece.location=locations[i+5]
    bpy.ops.mesh.primitive_plane_add(size=110)
    ground = bpy.context.object
    ground.name='Sand • preview'
    sand=bpy.data.materials.new("Sand")
    sand.diffuse_color=(.51,.31,.17,1.)
    ground.data.materials.append(sand)
    scene=bpy.context.scene
    bpy.ops.object.camera_add(location=(-1.5,-33,1.7))
    camera=bpy.context.object
    camera.name="Survey"
    camera.rotation_euler=(Vector((0,-3.,6.3))-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.lens=35
    scene.camera=camera
    bpy.ops.object.light_add(type='SUN',location=(6,-6,16))
    sun=bpy.context.object
    sun.rotation_euler=Vector((.81,.54,-.37)).to_track_quat('-Z','Y').to_euler()
    sun.data.energy=5.2
    sun.data.angle=.0698
    sun.data.color=(1,.823,.651)
    scene.world=bpy.data.worlds.new("Western sky")
    scene.world.color=(.18,.29,.51)
    scene.render.engine='CYCLES'
    scene.render.resolution_x=1100
    scene.render.resolution_y=640
    scene.render.resolution_percentage=100
    scene.cycles.samples=8
    scene.cycles.max_bounces=1
    scene.cycles.use_denoising=False
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.shading.color_type='VERTEX'
            space.shading.show_cavity=True
            space.overlay.show_overlays=False
            space.region_3d.view_perspective='CAMERA'
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(ART),compress=True)


if __name__=='__main__':
    if '--export-only' not in sys.argv:
        make_library()
    publish()
    if '--proof' in sys.argv:
        bpy.context.scene.render.filepath=str(BASE.parent/'karst.png')
        bpy.ops.render.render(write_still=True)
