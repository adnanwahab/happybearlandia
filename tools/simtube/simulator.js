(function(){
'use strict';
var $=function(id){return document.getElementById(id)};
var params=new URLSearchParams(location.search),sims=SimTube.sims;
var sim=sims.find(function(s){return s.id===params.get('id')})||sims[0];
function limit(n,lo,hi,def){return Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):def}
var state={population:limit(Number(params.get('population')||500),50,2500,500),speed:limit(Number(params.get('speed')||1),.1,4,1),interaction:limit(Number(params.get('interaction')||50),0,100,50),color:['rainbow','heat','mono'].includes(params.get('color'))?params.get('color'):'rainbow',frame:limit(Number(params.get('t')||0),0,3600,0)};
var playing=true,last=0,ticks=[],drawCount=0,engine='unity',canvas=$('simCanvas');
function toast(message){var el=$('toast');el.textContent=message;el.style.display='block';clearTimeout(el._hide);el._hide=setTimeout(function(){el.style.display='none'},2600)}
function stamp(f){var s=Math.floor(f/60);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function slug(){return 'simtube-'+sim.id+'-'+Math.floor(state.frame)+'f'}
function snapshot(){return SimTubeExport.makeScene(sim,{population:state.population,speed:state.speed,interaction:state.interaction/100,color:state.color,frame:state.frame})}
function updateControls(){['population','speed','interaction'].forEach(function(k){$(k).value=state[k]});$('colorMode').value=state.color;$('populationValue').textContent=state.population.toLocaleString();$('speedValue').textContent=state.speed.toFixed(1)+'×';$('interactionValue').textContent=Math.round(state.interaction)+'%'}
function updateUrl(){var p=new URLSearchParams({id:sim.id,population:String(state.population),speed:String(state.speed),interaction:String(state.interaction),color:state.color,t:String(Math.round(state.frame))});try{history.replaceState(null,'',location.pathname+'?'+p)}catch(e){}}
function pause(p){playing=p;$('playPause').textContent=p?'Ⅱ':'▶';$('playPause').title=p?'Pause':'Play';$('runningLabel').textContent=p?'● RUNNING':'Ⅱ PAUSED';$('runningLabel').style.color=p?'#64d9b6':'#e5b472'}
function resize(){var r=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2),w=Math.max(280,Math.round(r.width*dpr)),h=Math.max(158,Math.round(r.height*dpr));if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;delete canvas._life}}
function updateMetrics(){var t=stamp(state.frame);$('timeDisplay').textContent=t;$('metricTime').textContent=t;$('seek').value=Math.round(state.frame);$('frameLabel').textContent='FRAME '+String(Math.floor(state.frame)).padStart(5,'0');$('metricFrame').textContent=Math.floor(state.frame).toLocaleString();$('metricEntities').textContent=state.population.toLocaleString()}
function chart(){var c=$('metricChart'),r=c.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(!w||!h)return;if(c.width!==w||c.height!==h){c.width=w;c.height=h}var ctx=c.getContext('2d');ctx.clearRect(0,0,w,h);ctx.strokeStyle='#65d9be';ctx.lineWidth=2*dpr;ctx.beginPath();ticks.forEach(function(v,i){var x=i*w/Math.max(1,ticks.length-1),y=h*.85-Math.min(1,v/40)*h*.7;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});ctx.stroke()}
function loop(now){requestAnimationFrame(loop);if(last){var dt=Math.min(90,now-last);ticks.push(dt);if(ticks.length>70)ticks.shift();if(playing){state.frame+=state.speed*dt/16.6667;if(state.frame>3600){state.frame%=3600;delete canvas._life}}}last=now;if(!canvas.width)resize();SimTube.draw(canvas,sim,state.frame,state.population,state.interaction/100,state.color);if(++drawCount%2===0){updateMetrics();chart()}}
function downloadGLB(){try{SimTubeExport.download(SimTubeExport.glb(snapshot()),slug()+'.glb','model/gltf-binary');toast('3D snapshot downloaded')}catch(error){console.error(error);toast('GLB export failed: '+error.message)}}
async function share(){updateUrl();try{await navigator.clipboard.writeText(location.href);toast('Link copied')}catch(e){prompt('Copy simulator URL',location.href)}}
function openEngine(which){engine=which;var info=SimTubeExport.engineInfo[which];$('modalTitle').textContent='Open in '+info.name;$('modalDescription').textContent=info.description;var scene=snapshot();$('modalStats').textContent=scene.objects.length+' objects · '+scene.id+' · '+scene.elapsed_model_seconds+'s';var ol=document.createElement('ol');info.steps.forEach(function(s){var li=document.createElement('li');li.textContent=s;ol.append(li)});$('modalSteps').replaceChildren(ol);$('downloadEngine').textContent='↓ Download '+info.name+' kit';$('engineDialog').showModal()}
function boot(){
 document.title=sim.title+' · SimTube';$('breadcrumbCategory').textContent=sim.category;$('breadcrumbTitle').textContent=sim.title;$('simTitle').textContent=sim.title;$('creatorAvatar').textContent=sim.creator.charAt(0);$('creatorName').textContent=sim.creator;$('playCount').textContent=sim.views+' plays';$('simCategory').textContent=sim.category;$('simDesc').textContent=sim.desc;$('seedValue').textContent='#'+sim.seed;$('metricSeed').textContent=sim.seed;
 var kinds={city:'Urban growth / procedural map',traffic:'Road-network visualization',flock:'Swarm-inspired particle art',space:'Orbital particle art',eco:'Ecosystem-inspired art',life:'Cellular automaton',ocean:'Flow-field particle art',particles:'Attractor particle art',voting:'Opinion-cluster visualization'};$('modelClass').textContent=kinds[sim.id]||'Procedural visualization';
 sims.filter(function(s){return s.id!==sim.id}).forEach(function(s){var c=document.createElement('canvas');c.width=260;c.height=150;SimTube.draw(c,s,85,350,.65,'rainbow');var a=document.createElement('a');a.className='recommendation';a.href='./simulator.html?id='+encodeURIComponent(s.id);var img=new Image();img.alt='';img.src=c.toDataURL('image/jpeg',.77);var box=document.createElement('span'),title=document.createElement('strong'),meta=document.createElement('small');title.className='rec-title';title.textContent=s.title;meta.textContent=s.creator+' · '+s.views+' plays';box.append(title,meta);a.append(img,box);$('relatedSims').append(a)});
 ['population','speed','interaction'].forEach(function(k){$(k).addEventListener('input',function(e){state[k]=Number(e.target.value);updateControls();updateUrl()})});
 $('colorMode').addEventListener('change',function(e){state.color=e.target.value;updateControls();updateUrl()});
 $('resetParams').onclick=function(){Object.assign(state,{population:500,speed:1,interaction:50,color:'rainbow'});updateControls();updateUrl();toast('Parameters restored')};
 $('playPause').onclick=function(){pause(!playing)};$('restart').onclick=function(){state.frame=0;delete canvas._life;updateMetrics();updateUrl();toast('Simulation restarted')};
 $('seek').addEventListener('input',function(e){state.frame=Number(e.target.value);pause(false);delete canvas._life;updateMetrics();updateUrl()});
 $('capture').onclick=function(){canvas.toBlob(function(blob){if(blob)SimTubeExport.download(blob,slug()+'.png','image/png')},'image/png')};
 $('fullscreen').onclick=async function(){try{if(document.fullscreenElement)await document.exitFullscreen();else await $('playerShell').requestFullscreen();resize()}catch(e){toast('Fullscreen unavailable')}};
 $('saveScene').onclick=function(){SimTubeExport.download(JSON.stringify(snapshot(),null,2)+'\n',slug()+'.json','application/json');toast('Scene JSON downloaded')};
 $('downloadGlb').onclick=downloadGLB;$('downloadModalGlb').onclick=downloadGLB;
 $('shareLink').onclick=share;$('copyTopLink').onclick=share;
 $('remix').onclick=function(){pause(false);$('population').focus();$('population').scrollIntoView({behavior:'smooth',block:'center'});toast('Adjust controls, then share or export')};
 document.querySelectorAll('[data-engine]').forEach(function(btn){btn.onclick=function(){openEngine(btn.dataset.engine)}});
 $('closeModal').onclick=function(){$('engineDialog').close()};$('engineDialog').onclick=function(e){if(e.target===$('engineDialog'))$('engineDialog').close()};
 $('downloadEngine').onclick=function(){try{var zip=SimTubeExport.kit(snapshot(),engine);SimTubeExport.download(zip,slug()+'-'+engine+'-kit.zip','application/zip');toast(SimTubeExport.engineInfo[engine].name+' package downloaded')}catch(error){console.error(error);toast('Export failed: '+error.message)}};
 canvas.addEventListener('pointerdown',function(e){if(sim.id!=='life')return;var r=canvas.getBoundingClientRect(),cell=Math.max(4,Math.round(canvas.width/95)),x=Math.floor((e.clientX-r.left)*canvas.width/r.width/cell),y=Math.floor((e.clientY-r.top)*canvas.height/r.height/cell);if(canvas._life&&canvas._life[y])canvas._life[y][x]=1});
 window.addEventListener('keydown',function(e){if(e.target.closest('input,button,select,dialog'))return;if(e.code==='Space'){e.preventDefault();pause(!playing)}else if(e.key==='r')$('restart').click();else if(e.key==='f')$('fullscreen').click()});
 if(window.ResizeObserver)new ResizeObserver(resize).observe($('playerShell'));window.addEventListener('resize',resize);
 updateControls();pause(true);resize();updateMetrics();requestAnimationFrame(loop)
}
boot();
})();