import { test, expect } from 'bun:test';
import { mkdtemp, readFile, readdir, rm, utimes, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createFlightRecorder, expireFlightSegments, readFlightHistory } from './flight-recorder.js';
import { createMiniSymphonyHandler } from '../../../ops/mini-symphony/api.js';

const uuid='11111111-1111-4111-8111-111111111111';
test('segments rotate, preserve sequence across crash/restart and paginate in event order',async()=>{
 const root=await mkdtemp(path.join(tmpdir(),'flight-rotate-'));
 try{
  let now=Date.parse('2026-11-17T10:00:00Z');
  let recorder=await createFlightRecorder({root,sessionId:uuid,now:()=>now,maxSegmentBytes:430});
  for(let i=0;i<8;i++)await recorder.record({taskId:'SHE-1',phase:'git',action:`git.status`,status:'completed',details:{count:i}});
  // Simulate process loss after the append completed: no stop marker or close.
  const segments=await readdir(path.join(root,'telemetry/flight-recorder'));
  expect(segments.length).toBeGreaterThan(1);
  recorder=await createFlightRecorder({root,sessionId:uuid,now:()=>now,maxSegmentBytes:430});
  await recorder.record({taskId:'SHE-1',phase:'worker',action:'retry',status:'observed'});await recorder.close();
  const first=await readFlightHistory(root,{now,limit:4});
  expect(first.events.map(e=>e.seq)).toEqual([0,1,2,3]);expect(first.pagination.hasMore).toBe(true);expect(first.coverage.complete).toBe(false);expect(first.coverage.reasonCodes).toContain('recording_started_after_window_start');
  const second=await readFlightHistory(root,{now,limit:20,cursor:first.pagination.nextCursor});
  expect(second.events.map(e=>e.seq)).toEqual([4,5,6,7,8]);expect(second.pagination.hasMore).toBe(false);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('a session running 25 hours retains only the rolling detail window, not task/session state',async()=>{
 const root=await mkdtemp(path.join(tmpdir(),'flight-retain-'));
 try{
  let now=Date.parse('2026-11-16T08:00:00Z');
  const sessionDir=path.join(root,'telemetry/sessions',uuid);await import('node:fs/promises').then(fs=>fs.mkdir(sessionDir,{recursive:true}));
  await Bun.write(path.join(sessionDir,'session.json'),'retained');
  let recorder=await createFlightRecorder({root,sessionId:uuid,now:()=>now});
  await recorder.record({phase:'coordinator',action:'started'});await recorder.close();
  now+=25*60*60*1000;
  recorder=await createFlightRecorder({root,sessionId:uuid,now:()=>now});
  await recorder.record({phase:'coordinator',action:'still-running'});await recorder.close();
  const history=await readFlightHistory(root,{now});
  expect(history.events.map(e=>e.action)).toEqual(['still-running']);
  expect(await readFile(path.join(sessionDir,'session.json'),'utf8')).toBe('retained');
  expect((await readdir(path.join(root,'telemetry/flight-recorder'))).length).toBe(1);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('redacts sensitive content and reports incomplete coverage for corrupted segment',async()=>{
 const root=await mkdtemp(path.join(tmpdir(),'flight-redact-'));
 try{
  const now=Date.parse('2026-11-17T12:00:00Z');const recorder=await createFlightRecorder({root,sessionId:uuid,now:()=>now});
  await recorder.record({phase:'codex',action:'codex.item.completed',status:'failed',error:'Bearer secret-token github_pat_12345678901234567890 prompt: private instruction',details:{tool:'command_execution',prompt:'do not persist',runnable:3},artifacts:[{kind:'trace',path:'/Users/person/private.trace'},{kind:'log',path:'logs/SHE-1.log'},{kind:'pull_request',url:'https://github.com/example/game/pull/42'}]});await recorder.close();
  const dir=path.join(root,'telemetry/flight-recorder'),files=await readdir(dir);
  const raw=(await readFile(path.join(dir,files[0]),'utf8'));
  expect(raw).not.toContain('secret-token');expect(raw).not.toContain('private instruction');expect(raw).not.toContain('do not persist');expect(raw).not.toContain('/Users/person');expect(raw).toContain('logs/SHE-1.log');expect(raw).toContain('https://github.com/example/game/pull/42');expect(raw).toContain('"runnable":3');
  await Bun.write(path.join(dir,'bad-2026-11-17T1200-000.jsonl'),'not json\n');
  const history=await readFlightHistory(root,{now});expect(history.events).toHaveLength(1);expect(history.coverage.complete).toBe(false);expect(history.pagination.truncated).toBe(true);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('empty history never claims coverage; full-window coverage requires continuous observations',async()=>{
 const root=await mkdtemp(path.join(tmpdir(),'flight-coverage-'));
 try{
  const now=Date.parse('2026-11-18T00:00:00Z');
  const empty=await readFlightHistory(root,{now});
  expect(empty.events).toHaveLength(0);expect(empty.coverage.complete).toBe(false);expect(empty.coverage.storageComplete).toBe(true);expect(empty.coverage.reason).toBe('no_flight_events');expect(empty.pagination.truncated).toBe(false);
  const dir=path.join(root,'telemetry/flight-recorder');await import('node:fs/promises').then(fs=>fs.mkdir(dir,{recursive:true}));
  const from=now-24*60*60*1000, rows=Array.from({length:25},(_,seq)=>({schemaVersion:1,timestamp:new Date(from+seq*60*60*1000).toISOString(),sessionId:uuid,taskId:null,seq,phase:'waiting',action:'heartbeat',status:'observed',durationMs:null,error:null,artifactReferences:[],details:{}}));
  await Bun.write(path.join(dir,`${uuid}-coverage.jsonl`),rows.map(JSON.stringify).join('\n')+'\n');
  const complete=await readFlightHistory(root,{now,maxObservationGapMs:60*60*1000});
  expect(complete.coverage.available).toBe(true);expect(complete.coverage.windowComplete).toBe(true);expect(complete.coverage.complete).toBe(true);expect(complete.coverage.coveredFrom).toBe(new Date(from).toISOString());expect(complete.coverage.coveredTo).toBe(new Date(now).toISOString());
 }finally{await rm(root,{recursive:true,force:true});}
});

test('retention deletes only expired recorder segments and history endpoint is read-only/paginated',async()=>{
 const root=await mkdtemp(path.join(tmpdir(),'flight-api-'));
 try{
  const now=Date.parse('2026-11-17T12:00:00Z'),dir=path.join(root,'telemetry/flight-recorder');await import('node:fs/promises').then(fs=>fs.mkdir(dir,{recursive:true}));
  const expired=path.join(dir,`${uuid}-2026-11-16T11-000.jsonl`),fresh=path.join(dir,`${uuid}-2026-11-17T11-000.jsonl`);
  const line=i=>JSON.stringify({schemaVersion:1,timestamp:new Date(now-1000+i).toISOString(),sessionId:uuid,taskId:null,seq:i,phase:'test',action:'case',status:'completed',durationMs:0,error:null,artifactReferences:[],details:{}})+'\n';
  await Bun.write(expired,line(0));await Bun.write(fresh,line(1));
  await utimes(expired,new Date(now-25*3600000),new Date(now-25*3600000));
  expect(await expireFlightSegments(dir,{now})).toBe(1);expect(await stat(fresh)).toBeTruthy();
  const handle=createMiniSymphonyHandler({sources:[{id:'fixture',name:'Fixture',root}],now:()=>now});
  const req=new Request('http://localhost/api/mini-symphony/history?project=fixture&limit=1');
  const page=await handle(req,{localAddress:'127.0.0.1'});expect(page.status).toBe(200);const payload=await page.json();expect(payload.events[0].seq).toBe(1);expect(payload.coverage.complete).toBe(false);expect(payload.coverage.storageComplete).toBe(true);
  const post=await handle(new Request(req.url,{method:'POST'}),{localAddress:'127.0.0.1'});expect(post.status).toBe(405);
  const invalid=await handle(new Request(`${req.url}&cursor=invalid`),{localAddress:'127.0.0.1'});expect(invalid.status).toBe(400);
 }finally{await rm(root,{recursive:true,force:true});}
});
