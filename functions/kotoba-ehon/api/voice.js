import { WorkerEdgeTTS } from './_edge-transport.js';
import { timingSafeEqual } from 'node:crypto';

const reply=(status,message)=>new Response(JSON.stringify({error:message}),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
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
  if(active>=1||Date.now()-last<750)return reply(429,'busy');
  active++;last=Date.now();
  try{
    const tts=new WorkerEdgeTTS({voice:'ja-JP-NanamiNeural',lang:'ja-JP',rate:'-12%',outputFormat:'audio-24khz-48kbitrate-mono-mp3',timeout:20000});
    const chunks=[];let size=0;
    for await(const chunk of tts.streamAudio(text)){
      if(!(chunk instanceof Uint8Array))continue;
      size+=chunk.byteLength;if(size>512000)throw Error('size');
      chunks.push(chunk);
    }
    if(size<500)throw Error('empty audio');
    return new Response(new Blob(chunks,{type:'audio/mpeg'}),{headers:{'Content-Type':'audio/mpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  }catch(e){const message=String(e?.message||'');const code=/^upstream-http-[1-5][0-9]{2}$/.test(message)?message:/^(connect-timeout|connect-network|frame-decode|socket-error|empty audio|size)$/.test(message)?message:/timed out/i.test(message)?'synthesis-timeout':/closed/i.test(message)?'socket-closed':'synthesis-error';console.warn('kotoba voice:',code);return reply(502,code)}
  finally{active--}
}
