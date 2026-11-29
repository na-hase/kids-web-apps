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
  const azureKey=typeof env.KOTOBA_AZURE_SPEECH_KEY==='string'?env.KOTOBA_AZURE_SPEECH_KEY.trim():'';
  const region=typeof env.KOTOBA_AZURE_SPEECH_REGION==='string'?env.KOTOBA_AZURE_SPEECH_REGION.trim().toLowerCase():'';
  if(!azureKey)return reply(503,'azure-key-missing');
  if(!region)return reply(503,'azure-region-missing');
  if(!/^[a-z][a-z0-9]{1,31}$/.test(region))return reply(503,'azure-region-invalid');
  if(data?.action==='status')return new Response(JSON.stringify({provider:'Azure Speech',configured:true}),{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
  const text=typeof data?.text==='string'?data.text.trim():'';
  if(!text||[...text].length>30||/[\u0000-\u001f\u007f]/.test(text))return reply(400,'invalid text');
  if(Date.now()<blockedUntil)return reply(429,'upstream-rate-limit',Math.ceil((blockedUntil-Date.now())/1000));
  if(active>=1||Date.now()-last<750)return reply(429,'busy',1);
  active++;last=Date.now();
  try{
    const audio=await synthesizeAzure(text,azureKey,region);
    return new Response(audio,{headers:{'X-Kotoba-Voice-Provider':'azure','Content-Type':'audio/mpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  }catch(e){const message=String(e?.message||'');if(/^(upstream|azure)-http-429$/.test(message)){const retry=retrySeconds(e.retryAfter);blockedUntil=Date.now()+retry*1000;return reply(429,'upstream-rate-limit',retry)}if(message==='azure-config'||message==='azure-http-401'||message==='azure-http-403')return reply(503,message);const code=/^(upstream|azure)-http-[1-5][0-9]{2}$/.test(message)?message:/^(azure-network|azure-format|azure-read|azure-empty-audio|azure-size|synthesis-timeout)$/.test(message)?message:/timed out/i.test(message)?'synthesis-timeout':/closed/i.test(message)?'socket-closed':'azure-synthesis-error';console.warn('kotoba voice:',code);return reply(502,code)}
  finally{active--}
}
