"""Run from repository root with blender -b -t 6 -P design/flappie.py."""
import bpy as b, math as m, os
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=12
s.cycles.use_denoising=False
s.render.resolution_x=s.render.resolution_y=720
s.render.resolution_percentage=100
s.render.film_transparent=True
s.render.image_settings.file_format='WEBP'
s.render.image_settings.quality=94
s.world=b.data.worlds.new('Sky')
s.world.color=(.55,.47,.54)
def mat(name,color):
 a=b.data.materials.new(name); a.use_nodes=True
 n=a.node_tree.nodes; link=a.node_tree.links.new
 p=n.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=.94
 p.inputs['Sheen Weight'].default_value=.18
 noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=92
 bump=n.new('ShaderNodeBump');bump.inputs['Distance'].default_value=.05;bump.inputs['Strength'].default_value=.8
 link(noise.outputs[0],bump.inputs['Height']);link(bump.outputs[0],p.inputs['Normal'])
 return a
fur=mat('Fluweel',(.38,.26,.18));pink=mat('Roos',(.86,.29,.39));inner=mat('Poeder',(.92,.61,.53));bow=mat('Framboos',(.32,.009,.065));cream=mat('Room',(1,.87,.68));nose=mat('Neus',(.19,.105,.061));ink=mat('Garen',(.043,.012,.007))
def ball(name,x,y,z,w,d,h,a=fur,r=0,parent=None):
 b.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20)
 o=b.context.object;o.name=name;o.parent=parent;o.location=(x,y,z);o.scale=(w,d,h);o.rotation_euler.y=r;o.data.materials.append(a)
 for f in o.data.polygons:f.use_smooth=True
 return o
def group(name,pos):
 o=b.data.objects.new(name,None);s.collection.objects.link(o);o.location=pos;return o
head=group('Kop',(0,0,2.52));head.rotation_euler.y=-.095
def face(*args):return ball(*args,parent=head)
def stitch(points,r=.014):
 for a,c in zip(points,points[1:]):
  v=Vector(c)-Vector(a);o=face('Steek',*((Vector(a)+Vector(c))/2),r,r,v.length/2+r*.45,ink)
  o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
ball('Buik',0,0,1.01,.72,.59,.79)
ball('Staart',0,.6,.67,.15,.21,.18)
ball('Rand',0,-.08,1.64,.573,.61,.175,pink).rotation_euler.x=.29
ball('Doekje',0,-.08,1.7,.58,.612,.17,inner).rotation_euler.x=.29
for i in range(-2,3):ball('Stip',i*.14,-.673+i*i*.018,1.52,.021,.015,.022,pink)
face('Hoofd',0,0,0,.91,.77,.989)
face('Snuit',0,-.65,-.397,.45,.255,.388,cream)
face('Neus',0,-.905,-.325,.212,.133,.149,nose)
stitch([(0,-.904,-.435),(0,-.889,-.575)])
stitch([(i*.052,-.889+.001*i*i,-.575+.006*i*i) for i in range(-4,5)])
eyes=[];closed=[]
for k in [-1,1]:
 ear=face('Hangoor',k*1.075,.07,-.816,.404,.15,1.32,fur,-k*.246)
 for v in ear.data.vertices:v.co.x*=1-.39*v.co.z
 lining=face('Binnenoor',k*1.075,-.011,-.816,.367,.09,1.27,inner,-k*.246)
 for v in lining.data.vertices:v.co.x*=1-.39*v.co.z
 eyes.extend([face('Oog',k*.356,-.701,-.144,.058,.031,.083,ink),face('Licht',k*.356-.012,-.732,-.119,.016,.009,.017,cream)])
 closed.append(face('Dicht',k*.356,-.724,-.164,.093,.019,.016,ink,-k*.16))
 face('Wenkbrauw',k*.48,-.58,.366,.053,.019,.012,nose,k*.37)
 arm=ball('Pootje',k*.862,-.234,1.028,.255,.275,.578,fur,-k*.437)
 for v in arm.data.vertices:v.co.x*=1-.35*v.co.z
 ball('Been',k*.597,-.405,.485,.337,.564,.317,fur,k*.28)
 ball('Voet',k*.852,-.832,.456,.484,.391,.38,fur,k*.23)
 ball('Zool',k*.852,-1.035,.467,.442,.206,.328,pink,k*.23)
 face('Lus',-.705+k*.099,-.425,.51+k*.13,.134,.097,.191,bow,-.633)
face('Knoop',-.705,-.512,.51,.099,.085,.093,bow)
for o in closed:o.hide_render=True
# Soft contact shading baked into vertex colours for mobile devices.
from mathutils.bvhtree import BVHTree
b.context.view_layer.update()
points=[];faces=[]
objects=[o for o in s.objects if o.type=='MESH' and not o.hide_render]
for obj in objects:
 base=len(points)
 points.extend(obj.matrix_world @ v.co for v in obj.data.vertices)
 faces.extend([[base+i for i in f.vertices] for f in obj.data.polygons])
tree=BVHTree.FromPolygons(points,faces)
rays=[]
for i in range(32):
 z=(i+.5)/32
 r=m.sqrt(1-z*z)
 rays.append(Vector((r*m.cos(i*2.4),r*m.sin(i*2.4),z)))
for obj in objects:
 colors=obj.data.color_attributes.new(name='Soft',type='FLOAT_COLOR',domain='POINT')
 normal=obj.matrix_world.to_3x3().inverted().transposed()
 for v in obj.data.vertices:
  p=obj.matrix_world @ v.co
  n=(normal @ v.normal).normalized()
  rot=n.to_track_quat('Z','Y')
  occlusion=0
  for ray in rays:
   dist=tree.ray_cast(p+n*.004,rot @ ray,.36)[3]
   if dist!=None:occlusion+=(1-dist/.36)*ray.z
  a=1-.78*occlusion/16
  colors.data[v.index].color=(a,a,a,1)
b.ops.export_scene.gltf(filepath=os.path.abspath('public/Flappie.glb'),export_format='GLB',use_renderable=True,export_vertex_color="ACTIVE")
if "--model-only" in __import__("sys").argv: __import__("sys").exit(0)
def aim(o):o.rotation_euler=(Vector((0,0,1.68))-o.location).to_track_quat('-Z','Y').to_euler()
for pos,power,tint in [((-3,-4,6),520,(1,.82,.68)),((3,1,5),660,(1,.73,.68)),((2,-4,3),160,(.72,.8,1))]:
 b.ops.object.light_add(type='AREA',location=pos);o=b.context.object;o.data.energy=power;o.data.size=3;o.data.color=tint;aim(o)
b.ops.object.camera_add(location=(.45,-10,3.8));s.camera=b.context.object;aim(s.camera);s.camera.data.type='ORTHO';s.camera.data.ortho_scale=3.99
for mode in ['flappie','rust']:
 if mode=='rust':
  for o in eyes+closed:o.hide_render=not o.hide_render
  head.rotation_euler.x=.21;head.rotation_euler.y=.18
 s.render.filepath=os.path.abspath('public/'+mode+'.webp');b.ops.render.render(write_still=True)
