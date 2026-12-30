import bpy as b,math as m,sys
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.render.engine='CYCLES';s.cycles.samples=80;s.cycles.use_denoising=False
s.render.resolution_x=s.render.resolution_y=int(sys.argv[-1]);s.render.resolution_percentage=100
s.render.film_transparent=True;s.render.image_settings.color_mode='RGBA';s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
w=b.data.worlds.new('studio');s.world=w;w.use_nodes=True;bg=w.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.43,.52,.83,1);bg.inputs[1].default_value=.46
def mat(c,met=.1,r=.21):
 a=b.data.materials.new('finish');a.use_nodes=True;p=a.node_tree.nodes.get('Principled BSDF')
 for name,v in [('Base Color',(*c,1)),('Roughness',r),('Metallic',met),('Coat Weight',.38),('Coat Roughness',.12)]:p.inputs[name].default_value=v
 return a
blue=mat((.006,.022,.48),.46,.21);chrome=mat((.77,.85,1),.96,.14);milk=mat((.86,.93,1),.22);ink=mat((.006,.009,.105),.56);sky=mat((.16,.39,1),.32)
def group(loc,rot):
 o=b.data.objects.new('group',None);s.collection.objects.link(o);o.location=loc;o.rotation_euler=tuple(m.radians(q) for q in rot);return o
def finish(o,a,g=None,bevel=0):
 o.data.materials.append(a);o.parent=g
 for f in o.data.polygons:f.use_smooth=True
 if bevel:
  mod=o.modifiers.new('soft','BEVEL');mod.width=bevel;mod.segments=6
  o.modifiers.new('norm','WEIGHTED_NORMAL')
 return o
def mesh(points,faces,a,g,d=0):
 data=b.data.meshes.new('mesh');data.from_pydata(points,[],faces);o=b.data.objects.new('model',data);s.collection.objects.link(o);return finish(o,a,g,d)
def lathe(profile,a,g):
 n=112
 pts=[(x,r*m.cos(i*m.tau/n),r*m.sin(i*m.tau/n)) for x,r in profile for i in range(n)]
 faces=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(profile)-1) for i in range(n)]
 mesh(pts,faces,a,g)
def ring(x,r,d,a,g):
 lathe([(x+d*m.sin(i*m.tau/40),r+d*m.cos(i*m.tau/40)) for i in range(41)],a,g)
def ball(loc,r,a,g=None):
 b.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=r,location=loc);finish(b.context.object,a,g)
def poly(coords,y,t,a,g,d):
 n=len(coords);mesh([(x,j,z) for j in [y-t,y+t] for x,z in coords],[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],a,g,d)
def box(loc,size,a,g,d):
 b.ops.mesh.primitive_cube_add(size=2,location=loc);o=b.context.object;o.scale=size;b.ops.object.transform_apply(location=False,rotation=False,scale=True);finish(o,a,g,d)
s.cycles.samples=30;s.cycles.max_bounces=5;s.cycles.sample_clamp_indirect=2
def aim(o):o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for loc,power,size,width in [((-4,-5,7),790,5,3),((4,-3,6),610,4,1),((-1,4,4),1050,5,2),((4,2,-3),520,4,.55),((-4,-3,-4),235,3,.8)]:
 b.ops.object.light_add(type='AREA',location=loc);o=b.context.object;aim(o);o.data.energy=power;o.data.shape='RECTANGLE';o.data.size=size;o.data.size_y=width
b.ops.object.camera_add(location=(0,-15,0));s.camera=b.context.object;aim(s.camera);s.camera.data.type='ORTHO'
def render(name,scale):
 s.camera.data.ortho_scale=scale;s.render.filepath='/tmp/'+name+'.png';b.ops.render.render(write_still=True)
 for o in list(s.objects):
  if o.type in ['MESH','EMPTY']: b.data.objects.remove(o,do_unlink=True)
for name,col in [('azure',blue),('silver',chrome)]:
 ball((0,0,0),1,col);render(name,1.999)
g=group((0,0,0),(12,22,-18))
def arc(r):return [(r*m.cos(i*m.pi/64),-r*m.sin(i*m.pi/64)) for i in range(65)]
poly([(1.5,1)]+arc(1.5)+[(-1.5,1),(-.55,1)]+arc(.55)[::-1]+[(.55,1)],0,.465,blue,g,.125)
for x in [-1.025,1.025]:
 box((x,0,1.32),(.476,.465,.356),chrome,g,.105)
 box((x,0,.978),(.456,.45,.049),ink,g,.036)
poly([(-.31,-1.28),(-.31,-.78),(-.16,-.78),(0,-1.07),(.16,-.78),(.31,-.78),(.31,-1.28),(.18,-1.28),(.18,-.999),(.055,-1.23),(-.055,-1.23),(-.18,-.999),(-.18,-1.28)],-.475,.025,milk,g,.01)
render('magnet',4.45)
def oval(loc,scale,a,g):
 ball(loc,1,a,g);b.context.object.scale=scale
for i in range(6):
 skin=mat([(.96,.46,.245),(.33,.125,.065),(.85,.36,.16),(.56,.22,.093),(.94,.52,.33),(.93,.427,.193)][i],0,.52)
 hair=mat([(.047,.014,.008),(.013,.007,.013),(.76,.26,.027),(.017,.009,.008),(.13,.038,.015),(.035,.009,.005)][i],0,.42)
 cloth=mat([(.22,.07,.86),(.022,.3,.96),(.94,.085,.045),(.015,.47,.39),(.91,.35,.005),(.005,.09,.73)][i],.05,.4)
 g=group((0,0,0),(0,0,(-1 if i%2 else 1)*14))
 if i in [0,2,3]:oval((0,.13,.14),(.715,.535,.78),hair,g)
 oval((0,0,-.83),(.85,.47,.51),cloth,g)
 oval((0,0,-.34),(.26,.26,.34),skin,g)
 oval((0,0,.17),(.596,.53,.659),skin,g)
 for j in [-1,1]:
  ball((.57*j,0,.115),.115,skin,g)
  oval((.216*j,-.506,.167),(.052,.036,.08),ink,g)
  ball((.216*j-.01,-.542,.199),.014,milk,g)
  oval((.216*j,-.48,.342),(.093,.026,.025),hair,g)
  if i in [1,4]:
   b.ops.mesh.primitive_torus_add(major_radius=.176,minor_radius=.019,location=(.219*j,-.555,.158),rotation=(m.pi/2,0,0));finish(b.context.object,ink,g)
 if i in [1,4]:box((0,-.553,.18),(.055,.019,.018),ink,g,.01)
 oval((0,-.529,.039),(.069,.079,.057),skin,g)
 for k in range(-10,11):ball((k*.013,-.477+.014*(k/10)**2,-.137+.047*(k/10)**2),.017,hair,g)
 if i in [1,3]:
  for j in range(13):
   t=j/12*m.pi;ball((.504*m.cos(t),-.078,.508+.28*m.sin(t)),.189+.025*(j%3),hair,g)
  if i==3:ball((.21,.13,.87),.31,hair,g)
 else:
  oval((0,.08,.58),(.643,.533,.378),hair,g)
  oval((-.22,-.343,.664),(.4,.22,.209),hair,g);b.context.object.rotation_euler[1]=-.43
  oval((.33,-.26,.599),(.298,.21,.206),hair,g);b.context.object.rotation_euler[1]=.47
  if i==0:ball((-.15,.14,.928),.282,hair,g)
 render('face'+str(i),2.34)
