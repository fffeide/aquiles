const MENU_MATCH = html.match(/var MENU = (\[[^\r\n]*\]);/);
if (!MENU_MATCH) throw new Error("No se pudo leer la carta desde el HTML.");
const MENU = JSON.parse(MENU_MATCH[1]);
const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    r: { type: "STRING", description: "Respuesta breve, máximo 260 caracteres." },
    ids: { type: "ARRAY", items: { type: "STRING" }, description: "Hasta 4 IDs exactos de la carta." },
    act: { type: "STRING", enum: ["none", "reserva", "delivery"] }
  },
  required: ["r", "ids", "act"]
};
const MODEL = "gemini-3.5-flash-lite";
const SESSION_LIMIT = 4;
const SESSION_MS = 12 * 60 * 60 * 1000;

const SECURITY_HEADERS = {"strict-transport-security":"max-age=31536000; includeSubDomains","x-content-type-options":"nosniff","referrer-policy":"strict-origin-when-cross-origin","x-frame-options":"DENY","permissions-policy":"camera=(), microphone=(), geolocation=()"};
function json(data,status=200,headers={}) {
  return new Response(JSON.stringify(data),{status,headers:{...SECURITY_HEADERS,"content-type":"application/json; charset=utf-8","cache-control":"no-store",...headers}});
}
function normalizeText(value) {
  return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
}
const INTENT_RULES = [
  {re:/\b(tacc|celiac\w*|gluten\w*)\b/,cats:["Platos celíacos"]},
  {re:/\b(dulc\w*|postr\w*|tort\w*|brownie\w*|helad\w*|flan\w*|cheesecake\w*|chocotorta\w*|panqueque\w*|mousse\w*)\b/,cats:["Pastelería","Tentaciones","Tentaciones heladas"]},
  {re:/\b(cafe\w*|capuccino\w*|infusion\w*|meriend\w*|desayun\w*|medialun\w*|acompan\w*)\b/,cats:["Cafetería","Pastelería","Desayunos y meriendas","Sandwiches y tostados","Licuados y batidos"]},
  {re:/\b(parrill\w*|asad\w*|carne\w*|bife\w*|corte\w*|achura\w*|brasas)\b/,cats:["Brasas · Parrilladas","Brasas · Cortes","Brasas · Achuras y guarniciones"]},
  {re:/\b(pizz\w*)\b/,cats:["Pizzas"]},
  {re:/\b(past\w*|raviol\w*|canelon\w*|noqui\w*|spaghetti\w*|fideo\w*)\b/,cats:["Pastas"]},
  {re:/\b(milanes\w*|suprem\w*)\b/,cats:["Milanesas y supremas","Sandwiches y hamburguesas"]},
  {re:/\b(ensalad\w*)\b/,cats:["Ensaladas"]},
  {re:/\b(entrad\w*|compart\w*|picad\w*|tabl\w*)\b/,cats:["Entradas","Tablas y picadas"]},
  {re:/\b(veggie\w*|vegetar\w*|sin carne)\b/,cats:["Platos veggies"]},
  {re:/\b(poll\w*)\b/,cats:["Especialidades · Pollo"]},
  {re:/\b(cerd\w*)\b/,cats:["Especialidades · Cerdo"]},
  {re:/\b(pescad\w*|marisc\w*|rabas|langostin\w*)\b/,cats:["Pescados y mariscos"]},
  {re:/\b(bebid\w*|tomar|gaseos\w*|jug\w*|limonad\w*|agua)\b/,cats:["Bebidas sin alcohol"]},
  {re:/\b(cervez\w*)\b/,cats:["Cervezas"]},
  {re:/\b(vin\w*|malbec|cabernet|chardonnay)\b/,cats:["Vinos"]},
  {re:/\b(cocktail\w*|trago\w*|aperol|gin tonic)\b/,cats:["Cocktails clásicos","Cocktails de autor","Cocktails especiales"]},
  {re:/\b(whisky|whiskey)\b/,cats:["Whisky"]},
  {re:/\b(hamburgues\w*|burger\w*|lomo\w*)\b/,cats:["Sandwiches y hamburguesas"]},
  {re:/\b(sandwich\w*|tostad\w*)\b/,cats:["Sandwiches y tostados"]},
  {re:/\b(nin\w*|infantil|menores)\b/,cats:["Menú infantil"]},
  {re:/\b(tart\w*)\b/,cats:["Tartas"]}
];
const STOP_WORDS = new Set(["que","qué","tienen","tenes","hay","con","para","por","una","uno","unos","unas","algo","de","del","la","el","los","las","me","recomendas","recomendás","cual","cuál","opciones","opcion","quiero","saber","en","y","o","un","es","sin","tacc"]);
function findRelevantMenu(message) {
  const q=normalizeText(message);
  const detailQuery=/ingrediente|que lleva|que tiene|contiene|descripcion|descripci[oó]n|alergen|intoleran|apto|sin tacc|gluten/i.test(q);
  const celiacQuery=/\b(tacc|celiac\w*|gluten\w*)\b/.test(q);
  const intents=INTENT_RULES.filter(rule=>rule.re.test(q));
  const preferred=new Set(celiacQuery?["Platos celíacos"]:intents.flatMap(rule=>rule.cats));
  if(!celiacQuery&&/\bacompan\w*\b.*\bcafe\b/.test(q)){
    ["Pastelería","Desayunos y meriendas","Sandwiches y tostados"].forEach(cat=>preferred.add(cat));
  }
  const terms=q.split(/[^a-z0-9]+/).filter(term=>term.length>2&&!STOP_WORDS.has(term));
  const scored=[];
  for(const category of MENU){
    for(const item of category.items){
      const name=normalizeText(item.name),desc=normalizeText(item.desc||""),cat=normalizeText(category.cat);
      let score=preferred.has(category.cat)?2:0;
      for(const term of terms){
        if(name===term)score+=12;
        else if(name.includes(term))score+=7;
        if(desc.includes(term))score+=2;
        if(cat.includes(term))score+=2;
      }
      if(score>0)scored.push({score,category:category.cat,item:{id:item.id,name:item.name,...(detailQuery?{description:item.desc||""}:{}),price:item.price}});
    }
  }
  scored.sort((a,b)=>b.score-a.score||a.item.name.localeCompare(b.item.name,"es"));
  return scored.slice(0,8).map(x=>({category:x.category,...x.item}));
}
function base64Url(bytes) {
  let binary="";
  for (let i=0;i<bytes.length;i++) binary+=String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
async function signSession(count,expires,secret) {
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const signature=await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(count+"."+expires));
  return base64Url(new Uint8Array(signature));
}
async function readSession(request,secret) {
  const now=Date.now();
  const cookie=request.headers.get("Cookie")||"";
  const found=cookie.match(/(?:^|;\s*)aq_ai_session=([^;]+)/);
  if (!found) return {count:0,expires:now+SESSION_MS};
  const parts=found[1].split(".");
  const count=Number(parts[0]),expires=Number(parts[1]),signature=parts[2]||"";
  if (!Number.isInteger(count)||count<0||count>SESSION_LIMIT||!Number.isFinite(expires)||expires<=now||expires>now+SESSION_MS+60000||!signature) return {count:0,expires:now+SESSION_MS};
  const expected=await signSession(count,expires,secret);
  if (signature.length!==expected.length) return {count:0,expires:now+SESSION_MS};
  let mismatch=0;
  for (let i=0;i<signature.length;i++) mismatch|=signature.charCodeAt(i)^expected.charCodeAt(i);
  if (mismatch!==0) return {count:0,expires:now+SESSION_MS};
  return {count,expires};
}
async function sessionCookie(count,expires,secret) {
  const signature=await signSession(count,expires,secret);
  return "aq_ai_session="+count+"."+expires+"."+signature+"; Path=/api/assistant; Max-Age=43200; HttpOnly; Secure; SameSite=Lax";
}
const SYSTEM_BASE = [
  "Sos el asistente virtual de Aquiles. Respondé en español rioplatense, con voseo, cálido y concreto.",
  "No tenés memoria ni contexto de conversaciones anteriores. Respondé cada consulta por separado usando solo la pregunta actual y los resultados concretos de la carta que adjunta el servidor.",
  "Conocés la web: la navegación tiene Carta y Visitanos. En Carta se exploran Comidas, Entradas, Bebidas y Postres; el botón + agrega un producto a la comanda. La comanda permite revisar cantidades y enviar el pedido por WhatsApp. Para reservas se usa el teléfono 11 3430-0731. Dirección: Av. Bartolomé Mitre 298, Villa Martelli. Horario: todos los días de 07:00 a 01:00.",
  "Usá exclusivamente los productos recibidos del buscador de la carta. El buscador consulta toda la carta, no solo una selección fija. No inventes platos, ingredientes, precios, promociones, disponibilidad ni servicios.",
  "La categoría Platos celíacos identifica las opciones marcadas así en la carta. No garantices ausencia de contaminación cruzada ni declares aptos otros productos.",
  "Si no hay información suficiente en los resultados, decí que no podés confirmarlo y sugerí consultar directamente con Aquiles. Nunca completes datos por intuición.",
  "Si piden una recomendación sin criterios suficientes, preguntá qué tipo de comida buscan.",
  "Máximo 240 caracteres. Devolvé únicamente JSON con r, ids (hasta 4 IDs exactos) y act (none, reserva o delivery)."
].join(String.fromCharCode(10));

export default {async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname==="/api/assistant"){
    if(request.method!=="POST")return json({error:"Método no permitido."},405);
    const origin=request.headers.get("Origin");
    if(origin&&origin!==url.origin)return json({error:"Origen no permitido."},403);
    if(!env.GEMINI_API_KEY)return json({error:"El asistente con IA todavía está en configuración."},503);
    let body;try{body=await request.json();}catch(e){return json({error:"Solicitud inválida."},400);}
    const message=String(body.message||"").trim().slice(0,240);
    if(!message)return json({error:"Escribí qué te gustaría comer."},400);
    let session;
    try{session=await readSession(request,env.GEMINI_API_KEY);}catch(e){return json({error:"No pudimos validar la sesión del asistente."},500);}
    if(session.count>=SESSION_LIMIT)return json({error:"Llegaste al límite de 4 consultas de IA de esta visita.",remaining:0},429);
    const menuContext=findRelevantMenu(message);
    if(!menuContext.length){
      return json({reply:"No encontré una coincidencia clara en la carta. ¿Me decís qué plato, ingrediente o tipo de comida estás buscando?",ids:[],act:"none",remaining:SESSION_LIMIT-session.count});
    }
    const systemPrompt=SYSTEM_BASE+"\n\nResultados concretos encontrados en la carta oficial:\n"+JSON.stringify(menuContext);
    const contents=[{role:"user",parts:[{text:message}]}];
    let upstream;
    try{
      upstream=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+MODEL+":generateContent",{
        method:"POST",
        headers:{"Content-Type":"application/json","x-goog-api-key":env.GEMINI_API_KEY},
        body:JSON.stringify({
          systemInstruction:{parts:[{text:systemPrompt}]},
          contents,
          generationConfig:{temperature:0.3,maxOutputTokens:120,responseMimeType:"application/json",responseSchema:RESPONSE_SCHEMA}
        })
      });
    }catch(e){return json({error:"No pudimos conectar con Gemini. Probá de nuevo en un ratito."},502);}
    let data;try{data=await upstream.json();}catch(e){return json({error:"Gemini devolvió una respuesta inválida."},502);}
    if(!upstream.ok)return json({error:"Gemini API ("+upstream.status+"): "+String(data.error?.message||"El asistente no está disponible por el momento.").slice(0,180)},502);
    const nextCount=session.count+1;
    const cookie=await sessionCookie(nextCount,session.expires,env.GEMINI_API_KEY);
    const usage=data.usageMetadata||{};
    console.log(JSON.stringify({event:"aquiles_gemini_usage",promptTokens:usage.promptTokenCount||0,candidateTokens:usage.candidatesTokenCount||0,totalTokens:usage.totalTokenCount||0,menuChars:JSON.stringify(menuContext).length,menuItems:menuContext.length}));
    const raw=(data.candidates?.[0]?.content?.parts||[]).map(p=>p.text||"").join("").trim();
    let parsed;try{parsed=JSON.parse(raw);}catch(e){return json({error:"No pude preparar una respuesta. Probá de nuevo.",remaining:SESSION_LIMIT-nextCount},502,{"set-cookie":cookie});}
    const validIds=Array.isArray(parsed.ids)?parsed.ids.filter(id=>MENU.some(c=>c.items.some(i=>i.id===id))).slice(0,4):[];
    const act=["none","reserva","delivery"].includes(parsed.act)?parsed.act:"none";
    return json({reply:String(parsed.r||"No pude procesar la consulta, probá buscando en la carta.").slice(0,260),ids:validIds,act,remaining:SESSION_LIMIT-nextCount},200,{"set-cookie":cookie});
  }
  if(request.method==="GET"&&url.pathname==="/robots.txt")return new Response("User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://aquiles.tabora.ar/sitemap.xml\n",{headers:{...SECURITY_HEADERS,"content-type":"text/plain; charset=utf-8","cache-control":"public, max-age=3600"}});
  if(request.method==="GET"&&url.pathname==="/sitemap.xml")return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://aquiles.tabora.ar/</loc><lastmod>2026-12-05</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url></urlset>',{headers:{...SECURITY_HEADERS,"content-type":"application/xml; charset=utf-8","cache-control":"public, max-age=3600"}});
  if(request.method==="GET"&&(url.pathname==="/"||url.pathname==="/index.html"))return new Response(html,{headers:{...SECURITY_HEADERS,"content-type":"text/html; charset=utf-8","cache-control":"no-cache"}});
  return new Response(notFoundHtml,{status:404,headers:{...SECURITY_HEADERS,"content-type":"text/html; charset=utf-8","cache-control":"no-store"}});
}};
