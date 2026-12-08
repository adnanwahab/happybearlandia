// Run: node --test test/simtube.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const prefix='tools/simtube/';
test('SimTube and simulator details are linked through the normal static routes',()=>{
 const server=read('server.js'),routes=read('routes.html');
 assert.match(server,/under\(pathname,\s*["']\/tools["']\)/);
 assert.ok(routes.includes('/tools/simtube/'));
 for(const name of ['index.html','simulator.html','sim-core.js','sim-export.js','simulator.js','simulator.css'])assert.ok(fs.existsSync(path.join(root,prefix+name)),name);
 const page=read(prefix+'simulator.html');
 for(const name of ['simulator.css','sim-core.js','sim-export.js','simulator.js'])assert.ok(page.includes('./'+name),name);
 for(const id of ['unity','unreal','godot','blender','threejs'])assert.ok(page.includes('data-engine="'+id+'"'),id);
});
test('All nine simulator scenes generate valid GLB headers and five ZIP editor kits',()=>{
 const context=vm.createContext({window:{},TextEncoder,console});
 vm.runInContext(read(prefix+'sim-core.js'),context,{filename:'sim-core.js'});
 context.SimTube=context.window.SimTube;
 vm.runInContext(read(prefix+'sim-export.js'),context,{filename:'sim-export.js'});
 const sims=context.SimTube.sims,exporter=context.window.SimTubeExport;
 assert.equal(sims.length,9);
 for(const sim of sims){
  const scene=exporter.makeScene(sim,{population:96,interaction:.72,frame:145,color:'rainbow',speed:1});
  assert.ok(scene.objects.length>0,sim.id);
  assert.equal(scene.id,sim.id);
  const glb=exporter.glb(scene),dv=new DataView(glb.buffer,glb.byteOffset,glb.byteLength);
  assert.equal(dv.getUint32(0,true),0x46546c67,sim.id);
  assert.equal(dv.getUint32(4,true),2,sim.id);
  assert.equal(dv.getUint32(8,true),glb.length,sim.id);
  for(const engine of ['unity','unreal','godot','blender','threejs']){
   const zip=exporter.kit(scene,engine),view=new DataView(zip.buffer,zip.byteOffset,zip.byteLength);
   assert.equal(view.getUint32(0,true),0x04034b50,sim.id+'/'+engine);
   assert.equal(view.getUint32(zip.length-22,true),0x06054b50,sim.id+'/'+engine);
   assert.ok(zip.length>glb.length,sim.id+'/'+engine);
  }
 }
});
