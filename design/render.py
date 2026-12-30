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
g=group((-.02,0,.25),(0,-22,-34))
lathe([(-2.22,0),(-2.21,.29),(-2.16,.41),(-2.08,.47),(-2,.49),(-1.53,.49),(-1.5,0)],blue,g)
ring(-1.58,.5,.063,chrome,g);ring(-1.46,.53,.06,ink,g)
lathe([(-1.47,0),(-1.47,.54),(-1.38,.58),(-1.22,.59),(-.88,.63),(-.53,.7),(-.17,.79),(.23,.93),(.64,1.1),(1.06,1.33),(1.33,1.5),(1.4,1.5),(1.41,1.36),(.97,1.1),(.4,.76),(-.3,.48),(-.7,0)],blue,g)
ring(1.3,1.46,.1,ink,g);ring(1.41,1.49,.128,chrome,g);ring(1.47,1.35,.056,milk,g)
lathe([(1.49,1.37),(1.45,1.32),(1.34,1.22),(1.15,1.06),(.91,.91),(.63,.78),(.38,.7),(.14,.64),(.03,.56),(0,0)],milk,g)
lathe([(0,0),(.06,.41),(.8,.34),(.94,.32),(1,.28),(1,.01)],blue,g);ring(.94,.285,.04,chrome,g)
poly([(-1.05,-.32),(-.45,-.34),(-.44,-.82),(-.13,-2.03),(-.68,-2.16),(-1.1,-.82)],0,.25,blue,g,.115)
poly([(-.65,-.66),(-.22,-.66),(-.17,-1.07),(-.54,-1.07)],0,.16,chrome,g,.062)
ring(-1.22,.583,.016,chrome,g)
bubble=group((-1.72,-.4,1.52),(-12,12,16))
box((0,0,0),(.77,.28,.535),blue,bubble,.27)
poly([(-.2,-.37),(.18,-.72),(.23,-.34)],0,.1,blue,bubble,.055)
for x in [-.37,0,.37]:ball((x,-.29,0),.115,milk,bubble)
cur=group((1.74,-1.55,-1.53),(-9,-13,-18))
poly([(-.56,.79),(-.32,-.54),(-.008,-.24),(.25,-.75),(.57,-.58),(.27,-.11),(.7,-.11)],0,.135,blue,cur,.058)
for pos,r,a in [((-2.5,0,-1.33),.19,chrome),((.74,.1,-2.28),.12,blue),((-.38,0,2.25),.115,chrome),((2.63,0,-.56),.11,blue)]:ball(pos,r,a)
for pos,r,a in [((-2.69,0,.42),.21,sky),((2.56,0,1.83),.28,blue)]:
 coords=[(r*m.cos(i*m.pi/4)*(1 if i%2==0 else .32),r*m.sin(i*m.pi/4)*(1 if i%2==0 else .32)) for i in range(8)]
 poly(coords,0,.046,a,group(pos,(8,10,16)),.021)
def aim(o):o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for loc,power,size,width in [((-4,-5,7),840,5,3),((4,-3,6),620,4,1),((-1,4,4),1050,5,2),((4,2,-3),500,4,.55),((-4,-3,-4),245,3,.8)]:
 b.ops.object.light_add(type='AREA',location=loc);o=b.context.object;aim(o);o.data.energy=power;o.data.shape='RECTANGLE';o.data.size=size;o.data.size_y=width
b.ops.object.camera_add(location=(0,-15,0));s.camera=b.context.object;aim(s.camera);s.camera.data.type='ORTHO';s.camera.data.ortho_scale=6.05
s.cycles.max_bounces=5
s.cycles.sample_clamp_indirect=2
for name,parent in [('horn',g),('message',bubble),('cursor',cur),('spark',None)]:
 for obj in s.objects:
  if obj.type=='MESH':obj.hide_render=(obj.parent!=parent if parent else obj.parent in [g,bubble,cur])
 s.render.filepath='/tmp/'+name+'.png';b.ops.render.render(write_still=True)
