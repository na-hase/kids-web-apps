import { synthesize } from './_edge-transport.js';
import { synthesizeAzure } from './_azure-voice.js';
import { timingSafeEqual } from 'node:crypto';

const reply=(status,message,retry)=>new Response(JSON.stringify({error:message}),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(retry?{'Retry-After':String(retry)}:{})}});
let blockedUntil=0;
function retrySeconds(value){if(value&&/^\d+$/.test(value))return Math.max(1,Math.min(Number(value),Number.MAX_SAFE_INTEGER/1000));const date=value?Date.parse(value):NaN;return Number.isFinite(date)?Math.max(1,Math.ceil((date-Date.now())/1000)):60}
let active=0;
let last=0;
export async function onRequestPost({request,env}){
  const key=env.KOTOBA_TTS_KEY;
  if(typeof key!=='string'||!/^[-_A-Za-z0-9]{16,128}$/.test(key))return reply(503,'not configured');
  const provided=request.headers.get('Authorization')||'';
  const expected='Bearer '+key;
  const encoder=new TextEncoder(),a=encoder.encode(provided),b=encoder.encode(expected);
  if(a.length!==b.length||!timingSafeEqual(a,b))return reply(401,'unauthorized');
  const origin=request.headers.get('Origin');
  if(origin&&origin!==new URL(request.url).origin)return reply(403,'origin');
  if(!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||''))return reply(415,'json required');
  let data;
  try{
    const reader=request.body?.getReader();
    if(!reader)return reply(400,'body required');
    let total=0,parts=[];
    for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>1024){await reader.cancel();return reply(413,'too large')}parts.push(value)}
    data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await new Blob(parts).arrayBuffer()));
  }catch(e){return reply(400,'invalid json')}
  const text=typeof data?.text==='string'?data.text.trim():'';
  if(!text||[...text].length>30||/[\u0000-\u001f\u007f]/.test(text))return reply(400,'invalid text');
  const provider=env.KOTOBA_AZURE_SPEECH_KEY||env.KOTOBA_AZURE_SPEECH_REGION?'azure':'edge';
  if(Date.now()<blockedUntil)return reply(429,'upstream-rate-limit',Math.ceil((blockedUntil-Date.now())/1000));
  if(active>=1||Date.now()-last<750)return reply(429,'busy',1);
  active++;last=Date.now();
  try{
    const audio=provider==='azure'?await synthesizeAzure(text,env.KOTOBA_AZURE_SPEECH_KEY,env.KOTOBA_AZURE_SPEECH_REGION):await synthesize(text);
    return new Response(audio,{headers:{'Content-Type':'audio/mpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  }catch(e){const message=String(e?.message||'');if(/^(upstream|azure)-http-429$/.test(message)){const retry=retrySeconds(e.retryAfter);blockedUntil=Date.now()+retry*1000;return reply(429,'upstream-rate-limit',retry)}if(message==='azure-config'||message==='azure-http-401'||message==='azure-http-403')return reply(503,'azure-config');const code=/^(upstream|azure)-http-[1-5][0-9]{2}$/.test(message)?message:/^(library-init-type|library-init-error|connect-timeout|connect-network|frame-decode|socket-error|socket-accept|socket-send|socket-closed|synthesis-timeout|empty-audio|size)$/.test(message)?message:/timed out/i.test(message)?'synthesis-timeout':/closed/i.test(message)?'socket-closed':'synthesis-error';console.warn('kotoba voice:',code);return reply(502,code)}
  finally{active--}
}
