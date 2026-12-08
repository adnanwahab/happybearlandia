// SimTube static snapshot exporter: GLB geometry and portable ZIP editor kits.
// Exports do not include the live Canvas simulation engine.
(function(){
'use strict';
const enc=s=>new TextEncoder().encode(String(s)),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function color(h,mode){if(mode==='mono')return [.65,.76,.9];if(mode==='heat')return [.96,.25+(h%120)/500,.12];let t=((h%360)+360)%360/60,c=.7,q=c*(1-Math.abs(t%2-1)),v=t<1?[c,q,0]:t<2?[q,c,0]:t<3?[0,c,q]:t<4?[0,q,c]:t<5?[q,0,c]:[c,0,q];return v.map(x=>x+.24)}
function makeScene(sim,p){
let objects=[],id=sim.id,seed=sim.seed,t=(p.frame||0)*.009,a=clamp(p.interaction||.5,0,1),rand=n=>SimTube.rand(n);
function add(kind,position,scale,h,name){objects.push({name:name||'Object '+(objects.length+1),kind,position:position.map(x=>+x.toFixed(3)),scale:scale.map(x=>+Math.max(.025,x).toFixed(3)),color:color(h,p.color)})}
if(id==='city'||id==='traffic'){
add('box',[0,-.2,0],[30,.35,22],215,'Terrain');
for(let y=0;y<11;y++)for(let x=0;x<16;x++){
let r=rand(x*67+y*29+seed),px=(x-7.5)*1.7,pz=(y-5)*1.8;
if(x%5===0||y%4===0){add('box',[px,0,pz],[1.65,.05,1.74],220,'Road '+x+'-'+y);if(id==='traffic'&&r>.38)add('box',[px+Math.sin(t+x+y)*.55,.18,pz],[.3,.22,.24],r*320,'Car '+x+'-'+y)}
else if(id==='city'&&r<clamp(.3+t*.02+a*.45,0,.94)){let h=.4+r*5;add('box',[px,h/2,pz],[1.15,h,1.15],180+100*r,'Building '+x+'-'+y)}
else if(id==='traffic'&&r>.81)add('box',[px,.4,pz],[1,.8,1],185,'Depot '+x+'-'+y)
}
}else if(id==='life'){
let cols=25,rows=17,grid=Array.from({length:rows},(_,y)=>Array.from({length:cols},(_,x)=>rand(seed+x*13+y*53)>.74?1:0));
for(let n=0;n<Math.min(40,Math.floor((p.frame||0)/12));n++){let old=grid;grid=old.map((row,y)=>row.map((v,x)=>{let count=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)count+=old[(y+dy+rows)%rows][(x+dx+cols)%cols];return count===3||(v&&count===2)?1:0}))}
add('box',[0,-.1,0],[20,.1,14],200,'Grid');for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(grid[y][x])add('box',[(x-12)*.65,.24,(y-8)*.65],[.6,.4,.6],x*20+y*10,'Cell '+x+'-'+y)
}else{
let n=Math.min(460,Math.max(50,Math.round(p.population||500)));
for(let i=0;i<n;i++){
let r=rand(i*17+seed),q=rand(i*37+seed),ang=r*20+t*(.3+q),radius=.5+r*14,x,y,z;
if(id==='space'){x=Math.cos(ang+r*8)*radius;z=Math.sin(ang+r*8)*radius*.7;y=(q-.5)*3}
else if(id==='voting'){let c=[[-7,-4],[7,-4],[-7,4],[7,4]][i%4];x=c[0]+Math.cos(ang+i)*q*4;z=c[1]+Math.sin(ang+i)*q*4;y=q*3}
else if(id==='ocean'){x=((r*25+t*2)%25)-12.5;z=(q-.5)*15;y=.5*Math.sin(x*.3+t)}
else if(id==='eco'){x=(r-.5)*25;z=(q-.5)*17;y=.4+Math.sin(x*.2+z*.2+t)*1.5}
else{x=Math.cos(ang)*radius*.85;z=Math.sin(ang+t*.18)*radius*.7;y=2+Math.sin(ang*2+i)*1.5}
let sz=id==='eco'?.16+q*.24:.08+q*.12;add('sphere',[x,y,z],[sz,sz,sz],id==='voting'?i%4*90:r*310+t*4,'Particle '+(i+1))
}if(id==='eco')add('box',[0,-.8,0],[29,.12,20],130,'Ground')
}
return {format:'simtube-snapshot-v1',id,title:sim.title,category:sim.category,creator:sim.creator,seed,settings:p,elapsed_model_seconds:+((p.frame||0)/60).toFixed(3),objects,notes:'Stylized static 3D approximation; live simulation logic not included.'}
}
function glb(scene){
let pos=[],normal=[],col=[],indices=[],mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];
function face(a,b,c,h){let u=b.map((v,i)=>v-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1,base=pos.length/3;for(let p of [a,b,c]){pos.push(...p);normal.push(...n.map(x=>x/l));col.push(...h);for(let j=0;j<3;j++){mn[j]=Math.min(mn[j],p[j]);mx[j]=Math.max(mx[j],p[j])}}indices.push(base,base+1,base+2)}
for(let o of scene.objects){let p=o.position,s=o.scale.map(x=>x/2),h=o.color;
if(o.kind==='sphere'){let v=[[0,1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,-1,0]].map(d=>d.map((x,i)=>p[i]+x*s[i]));for(let f of [[0,1,2],[0,2,3],[0,3,4],[0,4,1],[5,2,1],[5,3,2],[5,4,3],[5,1,4]])face(v[f[0]],v[f[1]],v[f[2]],h)}
else{let v=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(d=>d.map((x,i)=>p[i]+x*s[i]));for(let f of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]){face(v[f[0]],v[f[1]],v[f[2]],h);face(v[f[0]],v[f[2]],v[f[3]],h)}}
}
let arrays=[new Float32Array(pos),new Float32Array(normal),new Float32Array(col),new Uint32Array(indices)],offset=[],length=0;
for(let x of arrays){offset.push(length);length=(length+x.byteLength+3)&~3}
let bin=new Uint8Array(length);arrays.forEach((a,i)=>bin.set(new Uint8Array(a.buffer),offset[i]));
let json={asset:{version:'2.0',generator:'SimTube'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:scene.title}],meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},indices:3,material:0,mode:4}]}],materials:[{pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.9},doubleSided:true}],buffers:[{byteLength:length}],bufferViews:arrays.map((a,i)=>({buffer:0,byteOffset:offset[i],byteLength:a.byteLength,target:i===3?34963:34962})),accessors:arrays.map((a,i)=>({bufferView:i,componentType:i===3?5125:5126,count:i===3?indices.length:a.length/3,type:i===3?'SCALAR':'VEC3',...(i===0?{min:mn,max:mx}:{})}))};
let payload=enc(JSON.stringify(json)),jsonLen=(payload.length+3)&~3,bytes=new Uint8Array(12+8+jsonLen+8+length),dv=new DataView(bytes.buffer);
dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,bytes.length,true);dv.setUint32(12,jsonLen,true);dv.setUint32(16,0x4e4f534a,true);
bytes.fill(32,20,20+jsonLen);bytes.set(payload,20);
let b=20+jsonLen;dv.setUint32(b,length,true);dv.setUint32(b+4,0x004e4942,true);bytes.set(bin,b+8);return bytes
}
let crcTable;function crc32(bytes){if(!crcTable)crcTable=Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=(i&1)?0xedb88320^(i>>>1):i>>>1;return i>>>0});let n=0xffffffff;for(let b of bytes)n=crcTable[(n^b)&255]^(n>>>8);return (n^0xffffffff)>>>0}
function zip(files){let chunks=[],centers=[],offset=0;
for(let [name,item] of files){let fn=enc(name),bytes=typeof item==='string'?enc(item):item,crc=crc32(bytes),head=new Uint8Array(30+fn.length),v=new DataView(head.buffer);
v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint32(14,crc,true);v.setUint32(18,bytes.length,true);v.setUint32(22,bytes.length,true);v.setUint16(26,fn.length,true);head.set(fn,30);chunks.push(head,bytes);
let cen=new Uint8Array(46+fn.length),c=new DataView(cen.buffer);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint32(16,crc,true);c.setUint32(20,bytes.length,true);c.setUint32(24,bytes.length,true);c.setUint16(28,fn.length,true);c.setUint32(42,offset,true);cen.set(fn,46);centers.push(cen);offset+=head.length+bytes.length
}
let sz=centers.reduce((n,b)=>n+b.length,0),end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,centers.length,true);e.setUint16(10,centers.length,true);e.setUint32(12,sz,true);e.setUint32(16,offset,true);
let all=new Uint8Array(offset+sz+22),j=0;for(let bytes of [...chunks,...centers,end]){all.set(bytes,j);j+=bytes.length}return all
}
function download(content,name,mime){let blob=content instanceof Blob?content:new Blob([content],{type:mime||'application/octet-stream'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
const unity=[
'// Put this file under Assets/SimTube/Editor/SimTubeImporter.cs',
'// Unity Editor menu: Tools > SimTube > Import scene snapshot',
'using System;',
'using System.IO;',
'using UnityEngine;',
'using UnityEditor;',
'[Serializable] public class SimItem { public string name,kind; public float[] position,scale,color; }',
'[Serializable] public class SimScene { public string id,title; public SimItem[] objects; }',
'public static class SimTubeImporter {',
' [MenuItem("Tools/SimTube/Import scene snapshot")]',
' public static void Import() {',
'  var path=Path.Combine(Application.dataPath,"SimTube/scene.json");',
'  if(!File.Exists(path)) { Debug.LogError("SimTube: missing "+path); return; }',
'  var scene=JsonUtility.FromJson<SimScene>(File.ReadAllText(path));',
'  if(scene==null || scene.objects==null) return;',
'  var root=new GameObject("SimTube: "+scene.id);',
'  foreach(var it in scene.objects) {',
'    var go=GameObject.CreatePrimitive(it.kind=="sphere"?PrimitiveType.Sphere:PrimitiveType.Cube);',
'    go.name=it.name; go.transform.SetParent(root.transform,false);',
'    go.transform.localPosition=new Vector3(it.position[0],it.position[1],it.position[2]);',
'    go.transform.localScale=new Vector3(it.scale[0],it.scale[1],it.scale[2]);',
'    var shader=Shader.Find("Universal Render Pipeline/Lit")??Shader.Find("Standard");',
'    if(shader!=null) { var mat=new Material(shader); var col=new Color(it.color[0],it.color[1],it.color[2]);',
'      if(mat.HasProperty("_BaseColor"))mat.SetColor("_BaseColor",col);',
'      if(mat.HasProperty("_Color"))mat.SetColor("_Color",col);',
'      go.GetComponent<Renderer>().sharedMaterial=mat; }',
'  }',
'  Selection.activeObject=root;',
'  Debug.Log("SimTube imported "+scene.objects.Length+" static scene objects.");',
' }',
'}'
].join('\n');
const unreal=[
'# Enable Python Editor Script Plugin, then Tools > Execute Python Script',
'import json, os, unreal',
'base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))',
'with open(os.path.join(base,"scene.json"), encoding="utf8") as f: scene=json.load(f)',
'editor=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)',
'cube=unreal.EditorAssetLibrary.load_asset("/Engine/BasicShapes/Cube.Cube")',
'sphere=unreal.EditorAssetLibrary.load_asset("/Engine/BasicShapes/Sphere.Sphere")',
'for it in scene["objects"]:',
'    p,s=it["position"],it["scale"]',
'    pos=unreal.Vector(p[0]*100,p[2]*100,p[1]*100)',
'    actor=editor.spawn_actor_from_class(unreal.StaticMeshActor,pos,unreal.Rotator(0,0,0))',
'    if actor is None: continue',
'    actor.static_mesh_component.set_static_mesh(sphere if it["kind"]=="sphere" else cube)',
'    actor.set_actor_scale3d(unreal.Vector(s[0],s[2],s[1]))',
'    actor.set_actor_label("SimTube "+it["name"])',
'    actor.set_folder_path("SimTube/"+scene["id"])',
'unreal.log("SimTube static scene import complete; materials may be assigned manually.")'
].join('\n');
const godotProject='config_version=5\n[application]\nconfig/name="SimTube Scene"\nrun/main_scene="res://main.tscn"\n';
const godot=[
'[gd_scene load_steps=2 format=3]',
'[ext_resource type="PackedScene" path="res://scene.glb" id="1"]',
'[node name="SimTube" type="Node3D"]',
'[node name="Snapshot" parent="." instance=ExtResource("1")]',
'[node name="Camera3D" type="Camera3D" parent="."]',
'transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 28, 20, 29)',
'current = true',
'[node name="Sun" type="DirectionalLight3D" parent="."]',
'rotation = Vector3(-0.65, -0.75, 0)'
].join('\n');
const blender=[
'# Open Blender > Scripting, then execute this script',
'import bpy, os',
'path=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),"scene.glb")',
'bpy.ops.import_scene.gltf(filepath=path)',
'print("SimTube imported static geometry; no live physics included")'
].join('\n');
const viewer=[
'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SimTube GLB viewer</title>',
'<style>body{margin:0;background:#081321;color:white;font:14px system-ui}#info{position:absolute;top:12px;left:12px;z-index:2}</style>',
'<div id="info">SimTube 3D Snapshot · Drag to orbit · Scroll to zoom</div>',
'<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.173.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.173.0/examples/jsm/"}}</script>',
'<script type="module">',
'import * as THREE from "three";',
'import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";',
'import {OrbitControls} from "three/addons/controls/OrbitControls.js";',
'const scene=new THREE.Scene();scene.background=new THREE.Color("#081321");',
'const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,1000);camera.position.set(27,20,30);',
'const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);document.body.append(renderer.domElement);',
'const orbit=new OrbitControls(camera,renderer.domElement);orbit.target.set(0,0,0);orbit.update();',
'scene.add(new THREE.HemisphereLight(0xffffff,0x253451,2));',
'const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(12,19,9);scene.add(light);',
'new GLTFLoader().load("./scene.glb",g=>scene.add(g.scene),undefined,e=>document.getElementById("info").textContent=e.message);',
'addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});',
'function animate(){requestAnimationFrame(animate);orbit.update();renderer.render(scene,camera)}animate();',
'</script></html>'
].join('\n');
const engineInfo={
unity:{name:'Unity',description:'Download a Unity C# snapshot importer and editable 3D scene.',steps:['Unzip and copy Assets/SimTube into an existing Unity project.','Open Unity and choose Tools > SimTube > Import scene snapshot.','The imported geometry is editable; live physics is not included.']},
unreal:{name:'Unreal Engine',description:'Download an Unreal Editor Python snapshot importer.',steps:['Unzip and enable Python Editor Script Plugin in Unreal Engine.','Run scripts/import_unreal.py through Tools > Execute Python Script.','The objects become static actors. Appearance may require manual materials.']},
godot:{name:'Godot 4',description:'Open a Godot project containing a GLB snapshot.',steps:['Unzip the ZIP into a folder.','Import project.godot through Godot Project Manager.','Open main.tscn to explore the static scene.']},
blender:{name:'Blender',description:'Import editable 3D mesh data into Blender.',steps:['Unzip the package.','In Blender choose File > Import > glTF 2.0, then scene.glb.','The included Python script is an optional import shortcut.']},
threejs:{name:'Three.js',description:'Open a Three.js GLB viewer for your generated scene.',steps:['Unzip and host folder over HTTP, for example python3 -m http.server 8080.','Open viewer.html in a browser.','The viewer loads Three.js from a CDN; geometry is a static export.']}
};
function kit(scene,engine){
if(!engineInfo[engine])throw Error('Unknown editor: '+engine);
const s=JSON.stringify(scene,null,2)+'\n';
const guide='# SimTube '+scene.title+'\n\nStatic 3D scene snapshot. No live simulation behaviors are included.\n\n'+engineInfo[engine].steps.map((x,i)=>(i+1)+'. '+x).join('\n')+'\n';
const items=[['scene.json',s],['scene.glb',glb(scene)],['README.md',guide]];
switch(engine){
case 'unity':items.push(['Assets/SimTube/scene.json',s],['Assets/SimTube/Editor/SimTubeImporter.cs',unity]);break;
case 'unreal':items.push(['scripts/import_unreal.py',unreal]);break;
case 'godot':items.push(['project.godot',godotProject],['main.tscn',godot]);break;
case 'blender':items.push(['scripts/import_blender.py',blender]);break;
case 'threejs':items.push(['viewer.html',viewer]);break;
}
return zip(items);
}
window.SimTubeExport={makeScene,glb,zip,download,kit,engineInfo};
})();
