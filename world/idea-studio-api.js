// Idea Studio: server-side OpenAI generation. API keys never reach the browser.
const json=(body,status=200)=>Response.json(body,{status,headers:{"cache-control":"no-store","x-content-type-options":"nosniff"}});
export function createIdeaStudioHandler({env=process.env,fetchImpl=fetch,timeoutMs=25000}={}){
 const windows=new Map();
 return async request=>{
  const url=new URL(request.url);
  if(url.pathname==="/api/idea-studio/status") return json({configured:Boolean(env.OPENAI_API_KEY),model:env.OPENAI_MODEL||"gpt-4.1-mini"});
  if(url.pathname!=="/api/idea-studio/generate") return json({error:"Not found"},404);
  if(request.method!=="POST") return json({error:"Use POST"},405);
  const origin=request.headers.get("origin"); if(origin&&origin!==url.origin)return json({error:"Same-origin requests only"},403);
  const key=request.headers.get("x-forwarded-for")?.split(",")[0]?.trim().slice(0,80)||"local";
  const now=Date.now(); for(const [k,v] of windows)if(v.until<now)windows.delete(k);
  const w=windows.get(key)||{count:0,until:now+60000}; if(w.count>=12)return json({error:"Please wait a moment before generating again."},429);w.count++;windows.set(key,w);
  let body;try{body=await request.json()}catch{return json({error:"Send valid JSON"},400)}
  const prompt=String(body?.prompt||"").trim().slice(0,5000),mode=body?.mode==="nano"?"nano":"idea";
  if(!prompt)return json({error:"Write an idea or specification first."},400);
  if(!env.OPENAI_API_KEY)return json({error:"OPENAI_API_KEY is not configured on the HappyBearLandia server. Demo mode remains available."},503);
  const system=mode==="nano"
   ?"You are a speculative nanotechnology systems designer writing fictional Deus Ex-inspired nano-machine concepts. Keep it clearly fictional, non-actionable, and safe: no real-world weaponization, pathogens, uncontrolled replication, or human-harm instructions. Return strict JSON with comments (4 short diverse community comments, each {name,role,text,sentiment}), behaviors (5-8 visual particle directives each {label,action,parameter,value,description}; action must be one of attract, orbit, pulse, disperse, assemble, flow, shield; parameter must be speed, cohesion, radius, pulse, density, direction; value must be a number 0.1..3), and summary (one sentence). Make behaviors directly reflect the user's text."
   :"You are a thoughtful civic design community moderator. Return strict JSON with comments (4 short diverse comments, each {name,role,text,sentiment}), behaviors (5 visual particle directives each {label,action,parameter,value,description}; action one of attract, orbit, pulse, disperse, assemble, flow, shield; parameter one of speed, cohesion, radius, pulse, density, direction; value number 0.1..3), and summary (one sentence). Comments should explore benefits, tradeoffs, and a constructive question without pretending they are real users.";
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
   const response=await fetchImpl("https://api.openai.com/v1/chat/completions",{method:"POST",signal:controller.signal,headers:{"authorization":`Bearer ${env.OPENAI_API_KEY}`,"content-type":"application/json"},body:JSON.stringify({model:env.OPENAI_MODEL||"gpt-4.1-mini",temperature:.7,response_format:{type:"json_object"},messages:[{role:"system",content:system},{role:"user",content:prompt}]})});
   if(!response.ok)return json({error:"AI generation is temporarily unavailable. Please try again."},502);
   const data=await response.json(),raw=data.choices?.[0]?.message?.content;
   let result;try{result=JSON.parse(raw)}catch{return json({error:"The AI returned an unreadable response. Try again."},502)}
   const actions=new Set(["attract","orbit","pulse","disperse","assemble","flow","shield"]),params=new Set(["speed","cohesion","radius","pulse","density","direction"]);
   const behaviors=(Array.isArray(result.behaviors)?result.behaviors:[]).slice(0,8).map((b,i)=>({id:i,label:String(b.label||"Directive").slice(0,60),action:actions.has(b.action)?b.action:"pulse",parameter:params.has(b.parameter)?b.parameter:"pulse",value:Math.max(.1,Math.min(3,Number(b.value)||1)),description:String(b.description||"").slice(0,180)}));
   const comments=(Array.isArray(result.comments)?result.comments:[]).slice(0,6).map(c=>({name:String(c.name||"Community member").slice(0,40),role:String(c.role||"Participant").slice(0,40),text:String(c.text||"").slice(0,500),sentiment:["support","question","concern","idea"].includes(c.sentiment)?c.sentiment:"idea"}));
   return json({summary:String(result.summary||"A shared concept is taking shape.").slice(0,300),comments,behaviors,model:env.OPENAI_MODEL||"gpt-4.1-mini"});
  }catch{return json({error:"AI generation timed out or could not connect."},502)}finally{clearTimeout(timer)}
 };
}
