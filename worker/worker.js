// La carta se lee del HTML. Si falla, el sitio sigue funcionando: solo la IA queda deshabilitada
// (antes un throw acá tiraba abajo el Worker entero). scripts/build-worker.mjs valida esto antes de publicar.
let MENU = [], MENU_ERROR = null;
try {
  const menuMatch = html.match(/var MENU = (\[[^\r\n]*\]);/);
  if (!menuMatch) throw new Error("No se encontró 'var MENU = [...];' en una sola línea.");
  MENU = JSON.parse(menuMatch[1]);
} catch (error) {
  MENU_ERROR = String(error && error.message || error);
}
const ASSET_MAP = typeof ASSETS === "undefined" ? {} : ASSETS;
// Cachés por isolate: decodificar fotos y reescribir el dominio una sola vez (el plan gratis da 10 ms de CPU por pedido).
const assetBytes = new Map();
function assetBody(path) {
  if (!assetBytes.has(path)) {
    const b64 = ASSET_MAP[path].b64;
    let bytes;
    if (typeof Uint8Array.fromBase64 === "function") bytes = Uint8Array.fromBase64(b64);
    else {
      const bin = atob(b64); bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    }
    assetBytes.set(path, bytes);
  }
  return assetBytes.get(path);
}
const pageBySite = new Map();
const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    r: { type: "STRING", description: "Respuesta directa, sin saludo, máximo 180 caracteres." },
    ids: { type: "ARRAY", items: { type: "STRING" }, description: "Hasta 6 IDs exactos de la carta." },
    act: { type: "STRING", enum: ["none", "reserva", "delivery"] }
  },
  required: ["r", "ids", "act"]
};
const DEFAULT_MODEL = "gemini-3.5-flash-lite"; // se puede cambiar sin tocar código con la variable GEMINI_MODEL
const SESSION_LIMIT = 5;
const SESSION_MS = 12 * 60 * 60 * 1000;

const SECURITY_HEADERS = {"strict-transport-security":"max-age=31536000; includeSubDomains","x-content-type-options":"nosniff","referrer-policy":"strict-origin-when-cross-origin","x-frame-options":"DENY","permissions-policy":"camera=(), microphone=(), geolocation=()"};
function json(data,status=200,headers={}) {
  return new Response(JSON.stringify(data),{status,headers:{...SECURITY_HEADERS,"content-type":"application/json; charset=utf-8","cache-control":"no-store",...headers}});
}
function normalizeText(value) {
  return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
}
const INTENT_RULES = [
  {re:/\b(almorz\w*|almuerz\w*|mediodia)\b/,cats:["Milanesas y supremas","Especialidades · Ternera","Pastas","Ensaladas"]},
  {re:/\b(cena|cenar|ceno|noche)\b/,cats:["Entradas","Tablas y picadas","Brasas · Parrilladas","Pizzas"]},
  {re:/\b(tacc|celiac\w*|gluten\w*)\b/,cats:["Platos celíacos"]},
  {re:/\b(dulc\w*|postr\w*|tort\w*|brownie\w*|helad\w*|flan\w*|cheesecake\w*|chocotorta\w*|panqueque\w*|mousse\w*)\b/,cats:["Pastelería","Tentaciones","Tentaciones heladas"]},
  {re:/\b(cafe\w*|capuccino\w*|infusion\w*|meriend\w*|merend\w*|desayun\w*|medialun\w*|acompan\w*)\b/,cats:["Cafetería","Pastelería","Desayunos y meriendas","Sandwiches y tostados","Licuados y batidos"]},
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
const STOP_WORDS = new Set(["mis","tus","sus","nos","familia","primo","primos","amigo","amigos","hijo","hijos","nene","nenes","chico","chicos","novia","novio","pareja","somos","persona","personas","quiero","queria","quisiera","comer","ir","que","qué","tienen","tenes","hay","con","para","por","una","uno","unos","unas","algo","de","del","la","el","los","las","me","recomendas","recomendás","cual","cuál","opciones","opcion","quiero","saber","en","y","o","un","es","sin","tacc"]);
const TIME_DEFAULT_CATS = [
  [7, 11, ["Desayunos y meriendas", "Cafetería", "Pastelería"]],
  [11, 15, ["Milanesas y supremas", "Pastas", "Especialidades · Ternera"]],
  [15, 19, ["Cafetería", "Pastelería", "Sandwiches y tostados"]],
  [19, 31, ["Entradas", "Tablas y picadas", "Brasas · Parrilladas", "Pizzas"]]
];
function timeDefaultCats() {
  let h = 20;
  try { h = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Argentina/Buenos_Aires", hour: "numeric", hourCycle: "h23" }).format(new Date())); } catch (e) {}
  if (h < 7) h += 24;
  const slot = TIME_DEFAULT_CATS.find(([a, b]) => h >= a && h < b);
  return slot ? slot[2] : TIME_DEFAULT_CATS[3][2];
}
const EXTRA_ID = /^(salsa-|adicional-|recargo-)/;
function findRelevantMenu(message) {
  const q=normalizeText(message);
  const detailQuery=/ingrediente|que lleva|que tiene|contiene|descripcion|descripci[oó]n|alergen|intoleran|apto|sin tacc|gluten/i.test(q);
  const celiacQuery=/\b(tacc|celiac\w*|gluten\w*)\b/.test(q);
  const intents=INTENT_RULES.filter(rule=>rule.re.test(q));
  let preferredList=celiacQuery?["Platos celíacos"]:intents.flatMap(rule=>rule.cats);
  if(!celiacQuery&&/\bacompan\w*\b.*\bcafe\b/.test(q)){
    preferredList=preferredList.concat(["Pastelería","Desayunos y meriendas","Sandwiches y tostados"]);
  }
  // Plural → singular ("hamburguesas" → "hamburguesa", "guarniciones" → "guarnicion") para que coincida con el nombre.
  const singular=t=>t.length>5&&/ones$/.test(t)?t.slice(0,-2):t.length>4&&/[^aeiou]es$/.test(t)&&!/(ses|ces)$/.test(t)?t.slice(0,-2):t.length>3&&/[aeiou]s$/.test(t)?t.slice(0,-1):t;
  const terms=[...new Set(q.split(/[^a-z0-9]+/).filter(term=>term.length>2&&!STOP_WORDS.has(term)).map(singular))];
  const hits=t=>MENU.some(c=>c.items.some(i=>normalizeText(i.name+" "+(i.desc||"")+" "+c.cat).includes(t)));
  // "¿Qué me recomendás?", "algo rico para comer": sin pistas concretas, lo típico de la hora. Texto sin sentido: nada.
  if(!preferredList.length&&!terms.some(hits)&&(!terms.length||/recomend|suger|comer|hambre|rico|antoj|probar|pedir/.test(q)))preferredList=timeDefaultCats();
  const preferred=new Set(preferredList);
  const scored=[];
  for(const category of MENU){
    category.items.forEach((item,pos)=>{
      if(EXTRA_ID.test(item.id))return;
      const name=normalizeText(item.name),desc=normalizeText(item.desc||""),cat=normalizeText(category.cat);
      let score=preferred.has(category.cat)?2:0;
      const nameTerms=[];
      for(const term of terms){
        if(name===term)score+=12;
        else if(name.includes(term))score+=7;
        if(name.includes(term)||cat.includes(term))nameTerms.push(term);
        if(desc.includes(term))score+=2;
        if(cat.includes(term))score+=2;
      }
      if(score>0)scored.push({score,pos,nameTerms,rank:preferredList.indexOf(category.cat),category:category.cat,item:{id:item.id,name:item.name,...(detailQuery?{description:item.desc||""}:{}),price:item.price}});
    });
  }
  // Empates: primero lo que está más arriba en cada categoría, alternando categorías (no alfabético).
  scored.sort((a,b)=>b.score-a.score||a.pos-b.pos||a.rank-b.rank);
  // Si la pregunta nombra varias cosas ("milanesa, rabas y hamburguesas"), cada una tiene lugar:
  // primero hasta 3 por cosa nombrada, después el resto por puntaje.
  const picked=[],seen=new Set();
  for(const term of terms){
    let n=0;
    for(const x of scored){if(n>=3)break;if(x.nameTerms.includes(term)&&!seen.has(x.item.id)){picked.push(x);seen.add(x.item.id);n++}}
  }
  for(const x of scored){if(picked.length>=12)break;if(!seen.has(x.item.id)){picked.push(x);seen.add(x.item.id)}}
  return picked.slice(0,12).map(x=>({category:x.category,...x.item}));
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
const CLEAR_SESSION_COOKIE = "aq_ai_session=; Path=/api/assistant; Max-Age=0; HttpOnly; Secure; SameSite=Lax";
async function sessionCookie(count,expires,secret) {
  const signature=await signSession(count,expires,secret);
  return "aq_ai_session="+count+"."+expires+"."+signature+"; Path=/api/assistant; Max-Age=43200; HttpOnly; Secure; SameSite=Lax";
}
const SYSTEM_BASE = [
  "Sos el asistente de la carta de Aquiles (restaurante y café en Villa Martelli). Respondé en español rioplatense, con voseo, directo y cálido.",
  "NUNCA saludes: no empieces con 'Hola', '¡Hola!', 'Buenas', 'Qué tal' ni similares, y no te presentes. Arrancá directamente con la respuesta.",
  "Estilo: una o dos oraciones cortas (máximo 180 caracteres). Nombrá los productos tal como figuran en la carta. No repitas precios: la web los muestra debajo de tu respuesta, cada uno con un botón para agregarlo a la comanda.",
  "No expliques cómo usar la web ni digas 'tocá el botón' o 'buscalo en la carta'.",
  "No tenés memoria: respondé solo la pregunta actual usando únicamente los productos que adjunta el servidor (son resultados de buscar en toda la carta).",
  "No inventes platos, ingredientes, precios, promociones, disponibilidad ni servicios. Si los resultados no alcanzan, decilo en una oración y sugerí escribirle a Aquiles por WhatsApp al 11 6446-4100.",
  "La categoría Platos celíacos identifica las opciones marcadas así en la carta. No garantices ausencia de contaminación cruzada ni declares aptos otros productos.",
  "Si piden una recomendación muy amplia, sugerí 2 o 3 opciones concretas de los resultados en lugar de hacer preguntas.",
  "Datos del local (solo si los preguntan): Av. Bartolomé Mitre 298, Villa Martelli. Todos los días de 07:00 a 01:00. Reservas e info por WhatsApp al 11 6446-4100.",
  "En ids poné hasta 6 IDs exactos de los productos que mencionás (si piden varias cosas, al menos uno de cada una), en el mismo orden. act: 'reserva' si quieren reservar, 'delivery' si preguntan por envío, si no 'none'.",
  "Ejemplos de tono (no copies los productos):",
  "Pregunta: algo para compartir → r: 'Para compartir, la Gran Picada Román o la Tabla Aquiles, que trae rabas, aros de cebolla y milanesitas de muzzarella.'",
  "Pregunta: tienen milanesas? → r: 'Sí: con guarnición, napolitana, a la suiza o a la Maryland, de ternera o suprema.'",
  "Devolvé únicamente JSON con r, ids y act."
].join(String.fromCharCode(10));

// ---------- Límites del lado del servidor (además de la cookie de 5 consultas) ----------
// Requieren el binding KV "AI_LIMITS" (namespace aquiles-ai-sessions). Sin binding, el Worker
// funciona igual pero solo con el límite de la cookie (y lo avisa en los logs).
const IP_DAILY_LIMIT = 150;      // consultas a Gemini por IP por día (alto: el Wi-Fi del local comparte IP)
const GLOBAL_DAILY_LIMIT = 2000; // tope total de consultas a Gemini por día, para acotar el costo
const MAX_BODY_BYTES = 2048;
const DAY_TTL = 2 * 24 * 60 * 60;

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function baDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
}
// Devuelve null si se puede seguir, o una Response 429. Incrementa los contadores antes de llamar a Gemini.
async function checkServerLimits(request, env, secret) {
  if (!env.AI_LIMITS) {
    console.warn(JSON.stringify({ event: "aquiles_ai_limits_unbound" }));
    return null;
  }
  const day = baDate();
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const ipKey = "ip:" + day + ":" + (await sha256Hex(secret + "|" + ip)).slice(0, 32); // la IP no se guarda en claro
  const dayKey = "day:" + day;
  let ipCount = 0, dayCount = 0;
  try {
    [ipCount, dayCount] = (await Promise.all([env.AI_LIMITS.get(ipKey), env.AI_LIMITS.get(dayKey)])).map(v => Number(v) || 0);
  } catch (error) {
    // Si KV falla, no bloqueamos al cliente: queda el límite de la cookie. Se registra para revisarlo.
    console.error(JSON.stringify({ event: "aquiles_kv_error", op: "get", message: String(error && error.message || error).slice(0, 200) }));
    return null;
  }
  if (dayCount >= GLOBAL_DAILY_LIMIT) {
    console.warn(JSON.stringify({ event: "aquiles_ai_global_limit", day, dayCount }));
    return json({ error: "El asistente alcanzó el máximo de consultas de hoy. Podés seguir usando el buscador de la carta.", remaining: 0 }, 429);
  }
  if (ipCount >= IP_DAILY_LIMIT) return json({ error: "Llegaste al límite de consultas de IA de hoy. Podés seguir usando el buscador de la carta.", remaining: 0 }, 429);
  // KV admite 1 escritura por segundo por clave (y 1.000/día en el plan gratis): si dos consultas llegan juntas,
  // una escritura puede fallar. Nunca dejamos que eso rompa la respuesta.
  const results = await Promise.allSettled([
    env.AI_LIMITS.put(ipKey, String(ipCount + 1), { expirationTtl: DAY_TTL }),
    env.AI_LIMITS.put(dayKey, String(dayCount + 1), { expirationTtl: DAY_TTL })
  ]);
  const failed = results.filter(r => r.status === "rejected");
  if (failed.length) console.warn(JSON.stringify({ event: "aquiles_kv_error", op: "put", failed: failed.length, message: String(failed[0].reason && failed[0].reason.message || failed[0].reason).slice(0, 200) }));
  return null;
}

// CSP: el sitio usa scripts/estilos inline y onload/onerror en <img>, por eso 'unsafe-inline'.
// Microsoft Clarity (mapas de calor y grabaciones de sesión) solo se habilita si existe la variable CLARITY_ID.
const CLARITY_HOSTS = "https://*.clarity.ms https://c.bing.com";
const cspFor = (clarity) => {
  const extra = clarity ? " " + CLARITY_HOSTS : "";
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com" + extra, // Web Analytics de Cloudflare (lo inyecta el panel)
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "img-src 'self' data: https://images.unsplash.com https://api.qrserver.com https://raw.githubusercontent.com" + extra,
    "connect-src 'self' https://cloudflareinsights.com" + extra,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    "upgrade-insecure-requests"
  ].join("; ");
};
const CSP = cspFor(false);
const HTML_HEADERS = { ...SECURITY_HEADERS, "content-security-policy": CSP, "content-type": "text/html; charset=utf-8" };
const HTML_HEADERS_CLARITY = { ...SECURITY_HEADERS, "content-security-policy": cspFor(true), "content-type": "text/html; charset=utf-8" };

// Clarity se activa cargando la variable CLARITY_ID (el ID del proyecto, ej. "abc123xyz0") en Cloudflare:
// Workers & Pages → este Worker → Settings → Variables and Secrets. Sin la variable, el sitio queda igual que antes.
function clarityId(env) {
  const id = String(env.CLARITY_ID || "").trim();
  return /^[a-z0-9]{6,20}$/i.test(id) ? id : "";
}
function withClarity(page, id) {
  if (!id) return page;
  const tag = '<script>(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};'
    + 't=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;'
    + 'y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","' + id + '");'
    // Sin cookies: Clarity mide igual pero no guarda cookies en el navegador del cliente (sesión por página).
    + 'clarity("consentv2",{ad_Storage:"denied",analytics_Storage:"denied"});</script>\n';
  const note = '  <span class="foot-privacy" style="flex-basis:100%;font-size:12px;opacity:.7">Usamos Microsoft Clarity para ver cómo se usa este sitio y mejorarlo. '
    + '<a href="https://privacy.microsoft.com/privacystatement" target="_blank" rel="noopener">Privacidad de Microsoft</a>.</span>\n';
  return page.replace("</head>", tag + "</head>").replace("\n</div></footer>", "\n" + note + "</div></footer>");
}

// Saca un saludo inicial ("Hola", "¡Hola!", "Buenas", "Hola, ¿cómo estás?") si el modelo lo agrega igual.
function stripGreeting(text) {
  let t = String(text || "").trim();
  const re = /^[¡!]*\s*(hola+|buenas(?: tardes| noches| días)?|buen día|qué tal|que tal|hey)\b[^.!?,:]*[.!?,:]*\s*(¿[^?]*\?\s*)?/i;
  for (let i = 0; i < 2 && re.test(t); i++) t = t.replace(re, "").trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : String(text || "").trim();
}

async function handleAssistant(request, env) {
  if (request.method !== "POST") return json({ error: "Método no permitido." }, 405);
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) return json({ error: "Origen no permitido." }, 403);
  if (!env.GEMINI_API_KEY) return json({ error: "El asistente con IA todavía está en configuración." }, 503);
  if (MENU_ERROR) {
    console.error(JSON.stringify({ event: "aquiles_menu_error", message: MENU_ERROR }));
    return json({ error: "El asistente no está disponible por el momento. Podés usar el buscador de la carta." }, 503);
  }
  if (Number(request.headers.get("Content-Length") || 0) > MAX_BODY_BYTES) return json({ error: "La consulta es demasiado larga." }, 413);
  let body;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return json({ error: "La consulta es demasiado larga." }, 413);
    body = JSON.parse(raw);
  } catch (e) { return json({ error: "Solicitud inválida." }, 400); }
  if (!body || typeof body !== "object") return json({ error: "Solicitud inválida." }, 400);
  const message = String(body.message || "").trim().slice(0, 240);
  if (!message) return json({ error: "Escribí qué te gustaría comer." }, 400);
  const secret = env.SESSION_SECRET || env.GEMINI_API_KEY;
  let session;
  // Si el usuario rechazó la cookie, no se guarda (y se borra la que hubiera). El cupo queda en el
  // límite diario por IP (KV) y en el contador de la pestaña.
  const useCookie = body.cookies !== false;
  if (useCookie) {
    try { session = await readSession(request, secret); } catch (e) { return json({ error: "No pudimos validar la sesión del asistente." }, 500); }
  } else session = { count: 0, expires: Date.now() + SESSION_MS };
  if (session.count >= SESSION_LIMIT) return json({ error: "Llegaste al límite de " + SESSION_LIMIT + " consultas de IA de esta visita.", remaining: 0 }, 429);
  const menuContext = findRelevantMenu(message);
  if (!menuContext.length) {
    return json({ reply: "No encontré una coincidencia clara en la carta. ¿Me decís qué plato, ingrediente o tipo de comida estás buscando?", ids: [], act: "none", remaining: SESSION_LIMIT - session.count });
  }
  const limited = await checkServerLimits(request, env, secret);
  if (limited) return limited;
  const systemPrompt = SYSTEM_BASE + "\n\nResultados concretos encontrados en la carta oficial:\n" + JSON.stringify(menuContext);
  const contents = [{ role: "user", parts: [{ text: message }] }];
  const model = env.GEMINI_MODEL || DEFAULT_MODEL;
  const geminiBody = JSON.stringify({
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents,
    generationConfig: { temperature: 0.3, maxOutputTokens: 320, responseMimeType: "application/json", responseSchema: RESPONSE_SCHEMA }
  });
  // Un reintento ante saturación o fallas pasajeras de Gemini (429/500/503), que son la causa más común de "la IA no anda".
  let upstream, data;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        body: geminiBody
      });
      data = await upstream.json().catch(() => ({}));
    } catch (e) {
      upstream = null; data = {};
    }
    const transient = !upstream || [429, 500, 503].includes(upstream.status);
    if (!transient || attempt === 2) break;
    await new Promise(r => setTimeout(r, 800));
  }
  if (!upstream) return json({ error: "No pudimos conectar con el asistente. Probá de nuevo en un ratito." }, 502);
  if (!upstream.ok) {
    console.error(JSON.stringify({ event: "aquiles_gemini_error", status: upstream.status, model, message: String(data.error?.message || "").slice(0, 300) }));
    const busy = upstream.status === 429 || upstream.status === 503;
    return json({ error: busy ? "El asistente está con mucha demanda. Probá de nuevo en un minuto o buscá en la carta." : "El asistente no está disponible por el momento (" + upstream.status + "). Probá de nuevo más tarde o buscá en la carta." }, 502);
  }
  const nextCount = session.count + 1;
  const cookie = useCookie ? await sessionCookie(nextCount, session.expires, secret) : CLEAR_SESSION_COOKIE;
  const usage = data.usageMetadata || {};
  console.log(JSON.stringify({ event: "aquiles_gemini_usage", promptTokens: usage.promptTokenCount || 0, candidateTokens: usage.candidatesTokenCount || 0, totalTokens: usage.totalTokenCount || 0, menuChars: JSON.stringify(menuContext).length, menuItems: menuContext.length }));
  const raw = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("").trim();
  let parsed;
  try { parsed = JSON.parse(raw); } catch (e) { return json({ error: "No pude preparar una respuesta. Probá de nuevo.", remaining: SESSION_LIMIT - nextCount }, 502, { "set-cookie": cookie }); }
  const validIds = Array.isArray(parsed.ids) ? parsed.ids.filter(id => MENU.some(c => c.items.some(i => i.id === id))).slice(0, 6) : [];
  const act = ["none", "reserva", "delivery"].includes(parsed.act) ? parsed.act : "none";
  return json({ reply: stripGreeting(parsed.r || "No pude procesar la consulta, probá buscando en la carta.").slice(0, 260), ids: validIds, act, remaining: SESSION_LIMIT - nextCount }, 200, { "set-cookie": cookie });
}

async function handle(request, env) {
  const url = new URL(request.url);
  if (url.pathname === "/api/assistant") return handleAssistant(request, env);
  // Errores de JavaScript reportados por los navegadores (ver el script del <head>). Quedan en Workers Logs.
  if (url.pathname === "/api/log") {
    if (request.method !== "POST") return json({ error: "Método no permitido." }, 405);
    const origin = request.headers.get("Origin");
    if (origin && origin !== url.origin) return new Response(null, { status: 204 });
    if (Number(request.headers.get("Content-Length") || 0) > 2048) return new Response(null, { status: 204 });
    const raw = (await request.text()).slice(0, 1024);
    let d = {};
    try { d = JSON.parse(raw); } catch (e) { d = { t: "unparsable" }; }
    console.error(JSON.stringify({ event: "aquiles_client_error", type: String(d.t || "").slice(0, 20), message: String(d.m || "").slice(0, 200), line: Number(d.l) || 0, col: Number(d.c) || 0, page: String(d.p || "").slice(0, 40), ua: (request.headers.get("User-Agent") || "").slice(0, 120) }));
    return new Response(null, { status: 204, headers: SECURITY_HEADERS });
  }
  // Chequeo de salud para un monitor de uptime. No llama a Gemini ni gasta cuota.
  if (url.pathname === "/api/health") {
    const ok = !MENU_ERROR && MENU.length > 0;
    return json({ ok, menuCategories: MENU.length, menuError: MENU_ERROR, aiConfigured: !!env.GEMINI_API_KEY, aiLimitsBound: !!env.AI_LIMITS, model: env.GEMINI_MODEL || DEFAULT_MODEL }, ok ? 200 : 503, { "cache-control": "no-store" });
  }
  const read = request.method === "GET" || request.method === "HEAD";
  // Dominio público: el que se configure en SITE_URL (ej. https://www.aquiles.com.ar) o, si no hay, el dominio desde
  // el que se pide la página. index.html usa __SITE_URL__ en canonical y datos estructurados.
  const site = (env.SITE_URL || url.origin).replace(/\/+$/, "");
  const clarity = clarityId(env);
  const pageKey = site + "|" + clarity;
  if (!pageBySite.has(pageKey)) pageBySite.set(pageKey, withClarity(html.split("__SITE_URL__").join(site), clarity));
  const page = pageBySite.get(pageKey);
  const out = (body, init) => new Response(request.method === "HEAD" ? null : body, init);
  if (read && url.pathname === "/robots.txt") return out("User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: " + site + "/sitemap.xml\n", { headers: { ...SECURITY_HEADERS, "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
  if (read && url.pathname === "/sitemap.xml") return out('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' + site + '/</loc><lastmod>2026-12-05</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url></urlset>', { headers: { ...SECURITY_HEADERS, "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
  // Ícono para los navegadores que piden /favicon.ico directo.
  if (read && url.pathname === "/favicon.ico" && ASSET_MAP["/fotos/icono-32.png"]) url.pathname = "/fotos/icono-32.png";
  const asset = read && ASSET_MAP[url.pathname];
  if (asset) {
    // Range (206): Safari en iPhone no reproduce un <video> si el servidor no responde por partes.
    const body = assetBody(url.pathname), size = body.length;
    const headers = { ...SECURITY_HEADERS, "content-type": asset.type, "cache-control": "public, max-age=604800", "accept-ranges": "bytes" };
    const range = request.headers.get("range");
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      let start = m && m[1] !== "" ? Number(m[1]) : NaN, end = m && m[2] !== "" ? Number(m[2]) : size - 1;
      if (m && m[1] === "" && m[2] !== "") { start = Math.max(0, size - Number(m[2])); end = size - 1; }
      if (!m || !(start >= 0) || start >= size || end < start) return new Response(null, { status: 416, headers: { ...headers, "content-range": "bytes */" + size } });
      end = Math.min(end, size - 1);
      return out(body.subarray(start, end + 1), { status: 206, headers: { ...headers, "content-range": "bytes " + start + "-" + end + "/" + size, "content-length": String(end - start + 1) } });
    }
    return out(body, { headers: { ...headers, "content-length": String(size) } });
  }
  if (read && (url.pathname === "/" || url.pathname === "/index.html")) return out(page, { headers: { ...(clarity ? HTML_HEADERS_CLARITY : HTML_HEADERS), "cache-control": "no-cache" } });
  return out(notFoundHtml, { status: 404, headers: { ...HTML_HEADERS, "cache-control": "no-store" } });
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (error) {
      console.error(JSON.stringify({ event: "aquiles_unhandled", message: String(error && error.message || error), path: new URL(request.url).pathname }));
      return json({ error: "Error interno. Probá de nuevo en un ratito." }, 500);
    }
  }
};
