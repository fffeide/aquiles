// QA funcional de Aquiles contra el harness local. Uso: node qa.cjs <baseUrl> <outdir>
const { chromium } = require('playwright');
const base = process.argv[2], out = process.argv[3];
const results = [];
const check = (name, ok, info = '') => results.push((ok ? 'PASS ' : 'FAIL ') + name + (info ? ' — ' + info : ''));

async function newPage(b, opts = {}) {
  const ctx = await b.newContext({ viewport: { width: opts.w || 390, height: 844 }, timezoneId: 'America/Argentina/Buenos_Aires', reducedMotion: 'reduce' });
  if (opts.time) await ctx.addInitScript(`(()=>{const T=${opts.time};const D=Date;class FD extends D{constructor(...a){super(...(a.length?a:[T]))}static now(){return T}};globalThis.Date=FD})()`);
  const p = await ctx.newPage();
  p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message));
  p.on('console', m => { if (/Content Security Policy/i.test(m.text())) p.errs.push('CSP: ' + m.text().slice(0, 160)); });
  p.popups = [];
  ctx.on('page', pg => p.popups.push(pg));
  await ctx.route(/^https?:\/\/(?!localhost)/, r => r.abort()); // sin red externa: imágenes/fuentes
  return p;
}

(async () => {
  const b = await chromium.launch();

  // 1) Franjas horarias (hora de Buenos Aires = UTC-3)
  const slots = [['08:00', 'Desayuno'], ['12:00', 'Almuerzo'], ['16:00', 'Merienda'], ['21:00', 'Cena'], ['00:30', 'Cena'], ['03:00', 'Toda la carta'], ['06:59', 'Toda la carta'], ['07:00', 'Desayuno']];
  for (const [hhmm, want] of slots) {
    const [h, m] = hhmm.split(':').map(Number);
    const t = Date.UTC(2026, 11, 5, h + 3, m); // BA -> UTC
    const p = await newPage(b, { time: t });
    await p.goto(base + '/'); await p.waitForTimeout(300);
    const r = await p.evaluate(() => ({ label: document.querySelector('#moment-label').textContent, groups: [...document.querySelectorAll('.menu-collection b')].map(x => x.textContent), status: document.querySelector('#statustxt').textContent }));
    check('Franja ' + hhmm + ' → ' + want, r.label === want, r.label + ' | grupos: ' + r.groups.join(',') + ' | ' + r.status);
    await p.context().close();
  }

  // 2) Pedido habitual (retiro / delivery) + WhatsApp
  let p = await newPage(b);
  await p.goto(base + '/'); await p.waitForTimeout(300);
  check('Sin errores JS al cargar', p.errs.length === 0, p.errs.join(' | '));
  const firstSimple = await p.$('#menu .menu-collection.open [data-ctl] [data-add]');
  check('Hay producto simple con botón +', !!firstSimple);
  const simpleId = await firstSimple.getAttribute('data-add');
  await firstSimple.click(); await firstSimple.isVisible().catch(()=>{});
  await p.click(`#menu [data-ctl="${simpleId}"] [data-add]`);
  let st = await p.evaluate(id => ({ q: JSON.parse(sessionStorage.getItem('aq_cart'))[id], dock: document.querySelector('#dock').classList.contains('show'), dockn: document.querySelector('#dockn').textContent, lines: document.querySelectorAll('#tkitems li').length, total: document.querySelector('#tktotal').textContent, send: document.querySelector('#send').disabled, err: document.querySelector('#tkerr').textContent, feedback: document.querySelector('#cart-feedback').textContent }), simpleId);
  check('Agregar 2 unidades', st.q === 2 && st.lines === 1, JSON.stringify(st));
  check('Dock visible con contador', st.dock && st.dockn === '2');
  check('Total calculado', /^\$/.test(st.total), st.total);
  check('Envío bloqueado sin nombre', st.send && st.err === 'Falta tu nombre.', st.err);
  await p.click('#dock'); await p.waitForTimeout(200);
  check('Abre hoja de comanda en móvil', await p.evaluate(() => document.querySelector('#tkwrap').classList.contains('open')));
  await p.click('#tkitems [data-dec]');
  st = await p.evaluate(id => JSON.parse(sessionStorage.getItem('aq_cart'))[id], simpleId);
  check('Restar unidad', st === 1);
  await p.fill('#in-name', 'Prueba');
  check('Retiro habilitado con nombre', !(await p.$eval('#send', e => e.disabled)));
  await p.click('#seg [data-mode="delivery"]');
  check('Delivery pide dirección', await p.$eval('#f-addr', e => getComputedStyle(e).display !== 'none') && await p.$eval('#send', e => e.disabled), await p.$eval('#tkerr', e => e.textContent));
  await p.fill('#in-addr', 'Calle Falsa 123');
  check('Delivery habilitado con dirección', !(await p.$eval('#send', e => e.disabled)));
  let waUrl = null; p.on('popup', pg => { waUrl = pg.url(); });
  await p.evaluate(() => { window.__open = window.open; window.open = (u) => { window.__wa = u; return null; }; });
  await p.click('#send');
  waUrl = await p.evaluate(() => window.__wa);
  const waText = waUrl ? decodeURIComponent(waUrl.split('text=')[1]) : '';
  check('WhatsApp con pedido', !!waUrl && waUrl.startsWith('https://wa.me/5491164464100') && /Delivery/.test(waText) && /Calle Falsa 123/.test(waText) && /Total: \$/.test(waText), waText.replace(/\n/g, ' / '));
  // persistencia de carrito tras recarga
  await p.reload(); await p.waitForTimeout(300);
  check('Carrito persiste en la pestaña', await p.$eval('#tkitems', e => e.children.length) === 1);
  // eliminar
  await p.click('#dock'); await p.click('#tkitems [data-dec]');
  check('Eliminar producto vacía comanda', await p.$eval('#tkitems', e => e.children.length) === 0 && !(await p.$eval('#dock', e => e.classList.contains('show'))));
  await p.mouse.click(195, 40); await p.waitForTimeout(200);
  check('Hoja se cierra tocando el fondo', !(await p.evaluate(() => document.querySelector('#tkwrap').classList.contains('open'))));

  // 3) Extras (salsa para pasta) y pizza (staged picker / family)
  await p.evaluate(() => { const h = [...document.querySelectorAll('.menu-collection-head')].find(x => /Comidas/.test(x.textContent)); if (!h.parentElement.classList.contains('open')) h.click(); });
  const pastaBtn = await p.$('#menu [data-add="spaghetti"], #menu [data-add^="option-spaghetti"]');
  if (pastaBtn) {
    await p.evaluate(() => { const b = document.querySelector('#menu [data-add="spaghetti"],#menu [data-add^="option-spaghetti"]'); b.click(); });
    await p.click('#dock');
    const sel = await p.$('#tkitems select[data-extra-for]');
    check('Selector de salsa en comanda', !!sel);
    if (sel) {
      const before = await p.$eval('#tktotal', e => e.textContent);
      await sel.selectOption('salsa-fileto');
      const after = await p.$eval('#tktotal', e => e.textContent);
      check('Salsa suma al total', before !== after, before + ' → ' + after);
    }
  } else check('Spaghetti visible en la franja actual', false, 'no encontrado');
  const pizza = await p.evaluate(() => { const b = document.querySelector('#menu [data-add^="pizza-"]'); if (!b) return null; b.click(); return b.getAttribute('data-add'); });
  check('Pizza se agrega', !!pizza && await p.evaluate(id => !!JSON.parse(sessionStorage.getItem('aq_cart'))[id], pizza), pizza || 'sin botón (franja sin pizzas)');
  const variant = await p.evaluate(() => { const b = document.querySelector('#menu [data-add^="option-"]'); if (!b) return null; b.click(); return b.getAttribute('data-add'); });
  check('Variante (option-*) se agrega', !!variant, variant);
  check('Sin errores JS en flujo de carrito', p.errs.length === 0, p.errs.join(' | '));
  await p.screenshot({ path: out + '/qa-cart-390.png' });
  await p.context().close();

  // 4) Modo mesa
  p = await newPage(b);
  await p.goto(base + '/?mesa=7'); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('#menu [data-ctl] [data-add]').click());
  await p.click('#dock');
  const mesa = await p.evaluate(() => {
    const vis = s => { const e = document.querySelector(s); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; };
    return { where: document.querySelector('#tkwhere').textContent, help: vis('#table-help'), name: vis('#f-name'), addr: vis('#f-addr'), note: vis('#f-note'), seg: vis('#seg'), send: vis('#send'), total: vis('.tk-total'), dock: document.querySelector('#dock-label').textContent };
  });
  check('Mesa 07 reconocida', mesa.where === 'Mesa 07', mesa.where);
  check('Mesa: texto de ayuda visible', mesa.help);
  check('Mesa: sin nombre/dirección/notas/WhatsApp/segmento', !mesa.name && !mesa.addr && !mesa.note && !mesa.send && !mesa.seg, JSON.stringify(mesa));
  check('Mesa: dock "Mostrar comanda al mozo"', mesa.dock === 'Mostrar comanda al mozo', mesa.dock);
  check('Mesa: sin errores JS', p.errs.length === 0, p.errs.join(' | '));
  await p.screenshot({ path: out + '/qa-mesa-390.png' });
  await p.context().close();
  for (const [q, want] of [['31', '30'], ['0', '01'], ['abc', null], ['007', null]]) {
    p = await newPage(b); await p.goto(base + '/?mesa=' + q); await p.waitForTimeout(200);
    const w = await p.$eval('#tkwhere', e => e.textContent);
    check('Parámetro mesa=' + q, want ? w.startsWith('Mesa ' + want) : !/^Mesa/.test(w), w);
    await p.context().close();
  }

  // 5) Imprimir QR
  p = await newPage(b);
  await p.addInitScript(() => { window.print = () => { window.__printed = true; }; });
  await p.goto(base + '/?imprimir-qr=1'); await p.waitForTimeout(1000);
  const qr = await p.evaluate(() => ({ n: document.querySelectorAll('.qr-card').length, first: decodeURIComponent((document.querySelector('.qr-card img') || {}).src || ''), printed: !!window.__printed }));
  check('30 QR generados', qr.n === 30, qr.first);
  check('QR apunta a ?mesa=01', /\?mesa=01$/.test(qr.first.split('data=')[1] || ''));
  await p.context().close();

  // 6) Asistente: intención local (sin red), Gemini simulado, cuota
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  let apiCalls = 0; p.on('request', r => { if (r.url().includes('/api/assistant')) apiCalls++; });
  await p.goto(base + '/'); await p.waitForTimeout(300);
  const ask = async (q) => { await p.fill('#assistant-input', q); await p.press('#assistant-input', 'Enter'); await p.waitForFunction(() => !document.querySelector('#assistant-submit').disabled, null, { timeout: 8000 }); await p.waitForTimeout(100); return p.$eval('#assistant-result', e => e.innerText); };
  let a = await ask('Quiero reservar una mesa');
  check('Intención local "reservar" sin llamar a la API', apiCalls === 0 && /3430-0731/.test(a), a.replace(/\n/g, ' '));
  check('Botón reservar por WhatsApp', !!(await p.$('#assistant-result a[href*="wa.me"]')));
  a = await ask('¿Cuál es el horario?');
  check('Intención local "horario"', apiCalls === 0 && /07:00/.test(a), a);
  a = await ask('¿Qué tienen para compartir?');
  check('Antes de la IA pide aceptar la cookie (sin llamar a la API)', apiCalls === 0 && /cookie técnica/.test(a) && !!(await p.$('[data-consent="accept"]')), a.replace(/\n/g, ' '));
  await p.click('[data-consent="accept"]');
  await p.waitForFunction(() => !document.querySelector('#assistant-submit').disabled && /Picada/.test(document.querySelector('#assistant-result').innerText), null, { timeout: 8000 });
  a = await p.$eval('#assistant-result', e => e.innerText);
  check('Consulta IA (Gemini simulado) responde tras aceptar', apiCalls === 1 && /Picada/.test(a), a.replace(/\n/g, ' '));
  const actionBtns = await p.$$eval('#assistant-result .assistant-actions button', bs => bs.map(b => b.textContent));
  check('IDs inventados filtrados por el servidor', actionBtns.length === 2, actionBtns.join(', '));
  a = await ask('zzzzqqq xxxyyy');
  check('Sin coincidencias no llama a Gemini (no gasta cuota)', /No encontré/.test(a), a);
  for (let i = 0; i < 3; i++) a = await ask('¿Qué pizzas tienen?');
  a = await ask('¿Qué pastas tienen?');
  check('Quinta consulta IA bloqueada (cuota 4)', /límite/.test(a), a);
  await p.reload(); await p.waitForTimeout(300);
  a = await ask('¿Qué vinos tienen?');
  check('Cuota persiste tras recargar', /límite/.test(a), a);
  const cookies = await ctx.cookies();
  const c = cookies.find(x => x.name === 'aq_ai_session');
  check('Cookie HttpOnly/Secure/SameSite=Lax', !!c && c.httpOnly && c.secure && c.sameSite === 'Lax', c ? JSON.stringify({ path: c.path, httpOnly: c.httpOnly, secure: c.secure, sameSite: c.sameSite }) : 'sin cookie');
  // búsqueda local tras agotar cuota (usa norm)
  await p.fill('#assistant-input', 'cafe con leche'); await p.waitForTimeout(200);
  const found = await p.$$eval('#menu h4, #menu .variant-options b, #menu .variant-family-head b', e => e.map(x => x.textContent).filter(t => /caf[eé] con leche/i.test(t)));
  check('Buscador sin acentos encuentra "Café con leche"', found.length > 0, found.join(', '));
  check('Asistente sin errores JS', p.errs.length === 0, p.errs.join(' | '));
  await ctx.close();

  // 6b) "Ahora no" no llama a la API
  {
    const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const q = await c2.newPage(); let calls = 0; q.on('request', r => { if (r.url().includes('/api/assistant')) calls++; });
    await q.goto(base + '/'); await q.waitForTimeout(300);
    await q.fill('#assistant-input', '¿Qué pizzas tienen?'); await q.press('#assistant-input', 'Enter'); await q.waitForTimeout(200);
    await q.click('[data-consent="decline"]'); await q.waitForTimeout(150);
    check('"Ahora no" no consulta la IA', calls === 0 && /buscador/.test(await q.$eval('#assistant-result', e => e.innerText)));
    await c2.close();
  }

  // 6c) Servidor: consentimiento, tamaño, CSP, HEAD, límites KV (cookie descartada = bypass)
  {
    const post = (body, headers = {}) => fetch(base + '/api/assistant', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
    let r = await post({ message: 'pizza' });
    check('API sin consent → 403 consent_required', r.status === 403 && (await r.json()).code === 'consent_required');
    r = await post('{"message":"' + 'a'.repeat(3000) + '","consent":true}');
    check('API body > 2 KB → 413', r.status === 413, String(r.status));
    r = await post({ message: 'pizza', consent: true }, { origin: 'https://evil.example' });
    check('API con Origin ajeno → 403', r.status === 403);
    r = await fetch(base + '/');
    const csp = r.headers.get('content-security-policy') || '';
    check('HTML con CSP y frame-ancestors none', /frame-ancestors 'none'/.test(csp) && /connect-src 'self'/.test(csp), csp.slice(0, 80));
    const page = await (await fetch(base + '/')).text();
    check('Sin placeholder ni dominio ajeno en la página servida', !page.includes('__SITE_URL__') && page.includes('<link rel="canonical" href="' + base + '/">'));
    r = await fetch(base + '/', { method: 'HEAD' });
    check('HEAD / → 200 sin cuerpo', r.status === 200 && (await r.text()) === '');
    if (process.env.KV === '1') {
      let last = 0, ok = 0;
      for (let i = 0; i < 41; i++) { r = await post({ message: 'pizza', consent: true }, { 'cf-connecting-ip': '203.0.113.9' }); last = r.status; if (r.status === 200) ok++; }
      check('Límite por IP: 40 OK sin cookie y la 41 → 429', ok === 40 && last === 429, ok + ' ok, última ' + last);
      r = await post({ message: 'pizza', consent: true }, { 'cf-connecting-ip': '203.0.113.10' });
      check('Otra IP sigue pudiendo', r.status === 200, String(r.status));
    }
  }

  // 6d) Robustez: salud, logs de errores, fotos propias y carta de respaldo si el JS se rompe
  {
    let r = await fetch(base + '/api/health'); const h = await r.json();
    check('/api/health OK con la carta cargada', r.status === 200 && h.ok && h.menuCategories > 0, JSON.stringify(h));
    r = await fetch(base + '/api/log', { method: 'POST', body: JSON.stringify({ t: 'error', m: 'prueba' }) });
    check('/api/log acepta reportes (204)', r.status === 204);
    r = await fetch(base + '/fotos/salon.webp');
    check('Fotos propias servidas por el Worker', r.status === 200 && r.headers.get('content-type') === 'image/webp' && (await r.arrayBuffer()).byteLength > 1000);
    const q = await newPage(b, { w: 1280 });
    await q.goto(base + '/'); await q.waitForTimeout(300);
    await q.$eval('#interior', e => e.scrollIntoView()); await q.waitForTimeout(600);
    const gal = await q.evaluate(() => ({ hidden: document.querySelector('#interior').hidden, ok: document.querySelectorAll('#interior img.ok').length }));
    check('Galería visible con 3 fotos del local', !gal.hidden && gal.ok === 3, JSON.stringify(gal));
    await q.screenshot({ path: out + '/qa-galeria.png', clip: await (await q.$('#interior')).boundingBox() });
    await q.context().close();
    const z = await newPage(b);
    let beacons = 0; z.on('request', rq => { if (rq.url().endsWith('/api/log')) beacons++; });
    await z.route(base + '/', async route => { const res = await route.fetch(); const body = (await res.text()).replace('function pulse(', 'function pulse( {'); await route.fulfill({ response: res, body }); });
    await z.goto(base + '/'); await z.waitForTimeout(2200);
    const fb = await z.evaluate(() => (document.querySelector('#menu .menu-fallback') || {}).textContent || '');
    check('JS roto → carta muestra aviso con teléfono (no queda en blanco)', /3430-0731/.test(fb), fb.slice(0, 60));
    check('JS roto → el error se reporta a /api/log', beacons >= 1, String(beacons));
    await z.context().close();
  }

  // 7) Desbordes horizontales en anchos móviles y desktop
  for (const w of [320, 375, 390, 430, 768, 1280]) {
    p = await newPage(b, { w });
    await p.goto(base + '/'); await p.waitForTimeout(300);
    const ov = await p.evaluate(() => { const W = document.documentElement.clientWidth; const bad = [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1) && getComputedStyle(e).position !== 'fixed' && !e.closest('.marq'); }).slice(0, 4).map(e => e.tagName + '.' + e.className + '#' + e.id); return { sw: document.documentElement.scrollWidth, W, bad }; });
    check('Sin scroll horizontal a ' + w + 'px', ov.sw <= ov.W, JSON.stringify(ov));
    if (w === 375 || w === 1280) await p.screenshot({ path: out + '/qa-' + w + '-full.png', fullPage: true });
    await p.context().close();
  }

  console.log(results.join('\n'));
  console.log('\n' + results.filter(r => r.startsWith('PASS')).length + '/' + results.length + ' PASS');
  await b.close();
})().catch(e => { console.log(results.join('\n')); console.error(e); process.exit(1); });
