// Bundle with esbuild and three 0.180.0. Keep three-license.txt alongside field.js.
import * as T from 'three'
export async function mount(canvas){
 const gl=canvas.getContext("webgl2",{alpha:true,antialias:true,powerPreference:"low-power"})
 if(!gl)return
 const loader=new T.TextureLoader()
 const maps=await Promise.all(['/azure.webp','/silver.webp'].map(url=>loader.loadAsync(url)))
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
 renderer.setSize(560,560,false)
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-2.25,2.25,2.25,-2.25,.1,20)
 cam.position.z=8
 const root=new T.Group();scene.add(root)
 const [blue,silver]=maps.map(map=>{map.colorSpace=T.SRGBColorSpace;return new T.MeshMatcapMaterial({matcap:map})})
 const white=new T.MeshBasicMaterial({color:0xffffff}),edge=new T.MeshBasicMaterial({color:0x10246a})
 function part(shape,depth,r,material,x=0,y=0,z=0){
 const geometry=new T.ExtrudeGeometry(shape,{depth:depth-2*r,curveSegments:48,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:8})
 geometry.translate(0,0,-depth/2+r)
 const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);root.add(mesh)
 }
 const u=new T.Shape()
 u.moveTo(1.39,.88);u.lineTo(1.39,0);u.absarc(0,0,1.39,0,-Math.PI,true)
 u.lineTo(-1.39,.88);u.lineTo(-.66,.88);u.lineTo(-.66,0);u.absarc(0,0,.66,-Math.PI,0,false);u.lineTo(.66,.88);u.closePath()
 part(u,.94,.11,blue)
 for(const side of [-1,1]){
 const cap=(w,h)=>{let a=new T.Shape();a.moveTo(-w,h);a.lineTo(-w,-h);a.lineTo(w,-h);a.lineTo(w,h);a.closePath();return a}
 part(cap(.38,.26),.94,.095,silver,1.025*side,1.335)
 part(cap(.408,.023),.91,.04,edge,1.025*side,.984)
 }
 const letter=new T.Shape([[-.31,-1.28],[-.31,-.78],[-.16,-.78],[0,-1.07],[.16,-.78],[.31,-.78],[.31,-1.28],[.18,-1.28],[.18,-.999],[.055,-1.23],[-.055,-1.23],[-.18,-.999],[-.18,-1.28]].map(([x,y])=>new T.Vector2(x,y)))
 part(letter,.022,.005,white,0,0,.48)
 return {
 paint(x,y){root.rotation.set(.30+y*.29,-.24+x*.42,-.35+x*.23,'YXZ');renderer.render(scene,cam)},
 dispose(){root.children.forEach(o=>o.geometry.dispose());[blue,silver,edge,white,...maps,renderer].forEach(m=>m.dispose())}
 }
}
