// Local harness: runs the Worker's fetch() under Node. Usage: node serve.mjs <worker.mjs> <port>
import http from 'node:http';
const [,, workerPath, port='8787'] = process.argv;
const worker = (await import(workerPath)).default;
const env = { GEMINI_API_KEY: process.env.FAKE_KEY || '' };
// KV=1 simula el binding AI_LIMITS en memoria (límites por IP y diarios)
if (process.env.KV === '1') {
  const store = new Map();
  env.AI_LIMITS = { get: async k => store.has(k) ? store.get(k) : null, put: async (k, v) => { if (process.env.KV_FLAKY === '1' && k.startsWith('day:')) throw new Error('KV PUT failed: 429 Too Many Requests'); store.set(k, String(v)); } };
}
// Optional fake upstream for Gemini so no real tokens are spent
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url).includes('generativelanguage.googleapis.com')) {
    const body = JSON.parse(init.body);
    globalThis.__lastGemini = body;
    return new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify({r:'¡Hola! Tenemos la Gran Picada Román y la Tabla Aquiles para compartir.',ids:['picada','tabla-aquiles','inventado'],act:'none'})}]}}],usageMetadata:{promptTokenCount:500,candidatesTokenCount:40,totalTokenCount:540}}),{status:200,headers:{'content-type':'application/json'}});
  }
  return realFetch(url, init);
};
http.createServer(async (req, res) => {
  const chunks=[]; for await (const c of req) chunks.push(c);
  const r = new Request('http://localhost:'+port+req.url, {method:req.method, headers:req.headers, body:['GET','HEAD'].includes(req.method)?undefined:Buffer.concat(chunks)});
  const out = await worker.fetch(r, env);
  const h={}; out.headers.forEach((v,k)=>h[k]=v);
  if (globalThis.__lastGemini && req.url.startsWith('/api/')) { h['x-debug-prompt-chars']=String(JSON.stringify(globalThis.__lastGemini).length); }
  res.writeHead(out.status, h); res.end(Buffer.from(await out.arrayBuffer()));
}).listen(port, ()=>console.log('listening', port));
