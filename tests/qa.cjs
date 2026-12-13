// QA funcional de Aquiles contra el harness local. Uso: node qa.cjs <baseUrl> <outdir>
const { chromium } = require('playwright');
const base = process.argv[2], out = process.argv[3];
const results = [];
async function openDock(p) {
  await p.evaluate(() => { const c = document.querySelector('#carta'); window.scrollTo({ top: c.getBoundingClientRect().top + scrollY, behavior: 'instant' }); });
  await p.waitForTimeout(150); await p.click('#dock');
}
const check = (name, ok, info = '') => results.push((ok ? 'PASS ' : 'FAIL ') + name + (info ? ' — ' + info : ''));

async function newPage(b, opts = {}) {
  const ctx = await b.newContext({ viewport: { width: opts.w || 390, height: 844 }, timezoneId: 'America/Argentina/Buenos_Aires', reducedMotion: 'reduce' });
  if (!opts.cookieNote) await ctx.addInitScript(() => { try { localStorage.setItem('aq_cookie_choice', 'accepted'); } catch (e) {} }); // aviso ya respondido (se prueba aparte)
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
    const r = await p.evaluate(() => ({ label: document.querySelector('#moment-label b').textContent, groups: [...document.querySelectorAll('.menu-collection b')].map(x => x.textContent), status: document.querySelector('#statustxt').textContent }));
    check('Franja ' + hhmm + ' → ' + want, r.label === want, r.label + ' | grupos: ' + r.groups.join(',') + ' | ' + r.status);
    await p.context().close();
  }

  // 1b) Orden de la carta según la hora
  for (const [hhmm, tab, first] of [['08:30', 'Cafetería', 'Desayunos y meriendas'], ['13:00', 'Comidas', 'Milanesas'], ['17:00', 'Cafetería', 'Café'], ['21:30', 'Comidas', 'Entradas']]) {
    const [h, m] = hhmm.split(':').map(Number);
    const q = await newPage(b, { time: Date.UTC(2026, 11, 5, h + 3, m) });
    await q.goto(base + '/'); await q.waitForTimeout(300);
    const r = await q.evaluate(() => ({ tab: document.querySelector('.m-tab[aria-pressed="true"]').textContent, first: document.querySelector('.m-panel:not([hidden]) .m-cat b').textContent }));
    check('Carta a las ' + hhmm + ': ' + tab + ' / primero ' + first, r.tab === tab && r.first === first, JSON.stringify(r));
    await q.context().close();
  }
  {
    const q = await newPage(b, { time: Date.UTC(2026, 11, 5, 16, 0) });
    await q.goto(base + '/'); await q.waitForTimeout(300);
    await q.$eval('#menu', e => e.scrollIntoView({ block: 'start' })); await q.waitForTimeout(200);
    const bar = await (await q.$('.m-tabs')).boundingBox();
    const from = await (await q.$('.m-tab[aria-pressed="true"]')).boundingBox();
    const to = await (await q.$('.m-tab[data-tab="bebidas"]')).boundingBox();
    await q.mouse.move(from.x + from.width / 2, from.y + from.height / 2); await q.mouse.down();
    for (let k = 1; k <= 8; k++) await q.mouse.move(from.x + from.width / 2 + (to.x - from.x) * k / 8, from.y + from.height / 2);
    await q.mouse.up(); await q.waitForTimeout(500);
    const r = await q.evaluate(() => ({ tab: document.querySelector('.m-tab[aria-pressed="true"]').textContent, panel: document.querySelector('.m-panel:not([hidden])').getAttribute('data-panel') }));
    check('Arrastrar la marca dorada cambia de sección', r.tab === 'Bebidas' && r.panel === 'bebidas', JSON.stringify(r) + ' bar ' + Math.round(bar.width));
    await q.evaluate(() => document.querySelector('.m-panel:not([hidden]) .m-cat-head').click()); await q.waitForTimeout(450);
    await q.click('.m-cat.open .m-close'); await q.waitForTimeout(450);
    check('Botón "Cerrar" cierra la categoría', !(await q.$('.m-cat.open')));
    await q.evaluate(() => window.scrollTo({ top: document.querySelector('#menu').getBoundingClientRect().top + scrollY + 200, behavior: 'instant' })); await q.waitForTimeout(500);
    check('Dentro de la carta se oculta la barra superior', await q.evaluate(() => document.body.classList.contains('in-menu') && getComputedStyle(document.querySelector('.nav')).opacity === '0'));
    await q.context().close();
  }

  // 2) Pedido habitual (retiro / delivery) + WhatsApp
  let p = await newPage(b);
  await p.goto(base + '/'); await p.waitForTimeout(300);
  check('Sin errores JS al cargar', p.errs.length === 0, p.errs.join(' | '));
  const layout = await p.evaluate(() => {
    const rendered = new Set();
    document.querySelectorAll('#menu [data-row]').forEach(r => r.getAttribute('data-row').split(',').forEach(id => rendered.add(id)));
    const expected = MENU.reduce((n, c) => n + c.items.filter(i => !/^(salsa-|adicional-|recargo-)/.test(i.id)).length, 0);
    return { other: !!document.querySelector('[data-cat-other]'), rendered: rendered.size, expected, tabs: [...document.querySelectorAll('.m-tab')].map(t => t.textContent), height: document.querySelector('#menu').offsetHeight,
      milas: [...document.querySelectorAll('.m-cat')].filter(c => c.querySelector('[data-row="milanesa-napolitana"]') && c.querySelector('[data-row="mila-completa"]') && c.querySelector('[data-row="mila-entrana"]')).length };
  });
  check('Carta: todos los productos ubicados (sin "Otros")', !layout.other && layout.rendered === layout.expected, JSON.stringify(layout));
  check('Carta en 4 secciones y compacta (cerrada < 1600 px)', layout.tabs.slice().sort().join(',') === 'Bebidas,Cafetería,Comidas,Postres' && layout.height < 1600, layout.tabs.join(',') + ' · ' + layout.height + ' px');
  check('Milanesas juntas en una sola categoría', layout.milas === 1);
  await p.evaluate(() => { const c = [...document.querySelectorAll('.m-panel:not([hidden]) .m-cat')].find(x => x.querySelector('[data-ctl]')); c.querySelector('.m-cat-head').click(); });
  await p.waitForTimeout(450);
  const firstSimple = await p.$('#menu .m-cat.open [data-ctl] [data-add]');
  check('Hay producto simple con botón +', !!firstSimple);
  const simpleId = await firstSimple.getAttribute('data-add');
  await firstSimple.click(); await firstSimple.isVisible().catch(()=>{});
  await p.click(`#menu [data-ctl="${simpleId}"] [data-add]`);
  let st = await p.evaluate(id => ({ q: JSON.parse(sessionStorage.getItem('aq_cart'))[id], dock: document.querySelector('#dock').classList.contains('show'), dockn: document.querySelector('#dockn').textContent, lines: document.querySelectorAll('#tkitems li').length, total: document.querySelector('#tktotal').textContent, send: document.querySelector('#send').disabled, err: document.querySelector('#tkerr').textContent, feedback: !!document.querySelector('#cart-feedback') }), simpleId);
  check('Sin aviso flotante al agregar un producto', !st.feedback);
  check('Agregar 2 unidades', st.q === 2 && st.lines === 1, JSON.stringify(st));
  check('Dock visible con contador', st.dock && st.dockn === '2');
  check('Total calculado', /^\$/.test(st.total), st.total);
  check('Envío bloqueado sin nombre', st.send && st.err === 'Poné tu nombre para enviar.', st.err);
  await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(150);
  const dockTop = await p.$eval('#dock', e => e.classList.contains('show'));
  check('En el inicio no se muestra el botón de la comanda (aparece al llegar a la carta)', !dockTop);
  await openDock(p); await p.waitForTimeout(200);
  check('Abre hoja de comanda en móvil', await p.evaluate(() => document.querySelector('#tkwrap').classList.contains('open')));
  await p.click('#tk-close'); await p.waitForTimeout(300);
  check('Botón "Cerrar" de la comanda la cierra', await p.evaluate(() => !document.querySelector('#tkwrap').classList.contains('open')));
  await openDock(p); await p.waitForTimeout(200);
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
  await openDock(p); await p.click('#tkitems [data-dec]');
  check('Eliminar producto vacía comanda', await p.$eval('#tkitems', e => e.children.length) === 0 && !(await p.$eval('#dock', e => e.classList.contains('show'))));
  await p.mouse.click(195, 40); await p.waitForTimeout(200);
  check('Hoja se cierra tocando el fondo', !(await p.evaluate(() => document.querySelector('#tkwrap').classList.contains('open'))));

  // 3) Extras (salsa para pasta) y pizza (staged picker / family)
  const pastaBtn = await p.$('#menu [data-add="spaghetti"], #menu [data-add^="option-spaghetti"]');
  if (pastaBtn) {
    await p.evaluate(() => { const b = document.querySelector('#menu [data-add="spaghetti"],#menu [data-add^="option-spaghetti"]'); b.click(); });
    await openDock(p);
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
  // Variante con clics reales: abrir Milanesas, tocar + y elegir "Suprema"
  await p.evaluate(() => { const s = document.querySelector('#scrim.on'); if (s) s.click(); }); await p.waitForTimeout(600);
  await p.click('[data-tab="comidas"]');
  await p.evaluate(() => [...document.querySelectorAll('.m-cat-head')].find(h => /Milanesas/.test(h.textContent)).click());
  await p.waitForTimeout(450);
  await p.click('[data-pick="milanesa-napolitana"]');
  await p.click('[data-row="milanesa-napolitana"] .m-choices button:has-text("Suprema")');
  const supr = await p.evaluate(() => ({ q: JSON.parse(sessionStorage.getItem('aq_cart'))['option-milanesa-napolitana-1'], flag: (document.querySelector('[data-row="milanesa-napolitana"] .item-added') || {}).textContent || '', closed: document.querySelector('[data-row="milanesa-napolitana"] .m-choices').hidden }));
  check('Elegir variante con clics (Napolitana · Suprema)', supr.q === 1 && /En tu comanda/.test(supr.flag) && supr.closed, JSON.stringify(supr));
  const dup = await p.evaluate(() => { document.querySelector('[data-ctl="crumble"] [data-add]').click(); const r = document.querySelector('[data-row="crumble"]'); return { flag: !!r.querySelector('.item-added'), step: !!r.querySelector('.step') }; });
  check('Producto simple: la cantidad se ve una sola vez (sin "En tu comanda")', dup.step && !dup.flag, JSON.stringify(dup));
  const ticketHead = await p.$eval('.tk-head', e => e.textContent);
  check('Comanda sin número inventado', !/N[º°]/.test(ticketHead), ticketHead);
  check('Sin errores JS en flujo de carrito', p.errs.length === 0, p.errs.join(' | '));
  await p.screenshot({ path: out + '/qa-cart-390.png' });
  await p.context().close();

  // 4) Modo mesa
  p = await newPage(b);
  await p.goto(base + '/'); await p.waitForTimeout(200);
  const codes = await p.evaluate(() => Object.entries(CONFIG.mesas));
  const code7 = codes.find(([, n]) => n === 7)[0];
  check('30 mesas con código único de 4 dígitos', codes.length === 30 && new Set(codes.map(c => c[0])).size === 30 && codes.every(([c]) => /^\d{4}$/.test(c)));
  await p.goto(base + '/?mesa=' + code7); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('#menu [data-ctl] [data-add]').click());
  await openDock(p);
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
  for (const [q, want] of [['7', null], ['07', null], ['0000', null], ['abc', null], [code7, '07']]) {
    p = await newPage(b); await p.goto(base + '/?mesa=' + q); await p.waitForTimeout(200);
    const w = await p.$eval('#tkwhere', e => e.textContent);
    check('Parámetro mesa=' + q, want ? w.startsWith('Mesa ' + want) : !/^Mesa/.test(w), w);
    await p.context().close();
  }

  // 5) Imprimir QR
  p = await newPage(b);
  await p.addInitScript(() => { window.print = () => { window.__printed = true; }; });
  await p.goto(base + '/?imprimir-qr=1'); await p.waitForTimeout(600);
  await p.click('#qr-print');
  const qr = await p.evaluate(() => ({ n: document.querySelectorAll('.qr-card').length, first: decodeURIComponent((document.querySelector('.qr-card img') || {}).src || ''), table: document.querySelector('.qr-card strong').textContent, printed: !!window.__printed, code1: Object.keys(CONFIG.mesas).find(k => CONFIG.mesas[k] === 1) }));
  check('30 QR generados', qr.n === 30, qr.first);
  check('QR de la mesa 01 lleva su código, no el número', qr.table === '01' && (qr.first.split('data=')[1] || '').endsWith('?mesa=' + qr.code1), qr.first.split('data=')[1]);
  check('Botón "Imprimir" de la hoja de QR', qr.printed);
  await p.context().close();

  // 6) Asistente: intención local (sin red), Gemini simulado, cuota
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  let apiCalls = 0; p.on('request', r => { if (r.url().includes('/api/assistant')) apiCalls++; });
  await p.goto(base + '/'); await p.waitForTimeout(300);
  const ask = async (q) => { await p.fill('#assistant-input', q); await p.press('#assistant-input', 'Enter'); await p.waitForFunction(() => !document.querySelector('#assistant-submit').disabled, null, { timeout: 8000 }); await p.waitForTimeout(100); return p.$eval('#assistant-result', e => e.innerText); };
  let a = await ask('Quiero reservar una mesa');
  check('Intención local "reservar" sin llamar a la API', apiCalls === 0 && /WhatsApp/.test(a), a.replace(/\n/g, ' '));
  check('Botón reservar por WhatsApp', !!(await p.$('#assistant-result a[href*="wa.me"]')));
  a = await ask('¿Cuál es el horario?');
  check('Intención local "horario"', apiCalls === 0 && /07:00/.test(a), a);
  await p.waitForTimeout(500);
  check('Sin aviso de cookies', !(await p.$('#cookie-note')));
  a = await ask('¿Qué tienen para compartir?');
  check('Consulta IA (Gemini simulado) responde sin pedir aceptar nada', apiCalls === 1 && /Picada/.test(a) && !(await p.$('[data-consent]')), a.replace(/\n/g, ' '));
  const picks = await p.$$eval('#assistant-result .ai-rows .m-row h4', bs => bs.map(b => b.textContent));
  check('IDs inventados filtrados por el servidor', picks.length === 2, picks.join(', '));
  check('Respuesta sin saludo ("Hola" filtrado)', !/^\W*hola/i.test(a), a.slice(0, 60));
  check('Sugerencias del asistente con el mismo bloque que la carta', await p.evaluate(() => { const r = document.querySelector('#assistant-result .ai-rows .m-row'); return !!r && !!r.querySelector('.price') && !!r.querySelector('.round.add'); }));
  const addBtn = await p.$('#assistant-result .ai-rows [data-ctl] [data-add]');
  const addId = await addBtn.getAttribute('data-add');
  await addBtn.scrollIntoViewIfNeeded(); await p.waitForTimeout(100);
  const y0 = await p.evaluate(() => scrollY);
  await addBtn.click(); await p.waitForTimeout(150);
  const added = await p.evaluate(id => ({ q: (JSON.parse(sessionStorage.getItem('aq_cart') || '{}'))[id] || 0, step: (document.querySelector('#assistant-result [data-ctl="' + id + '"] .step b') || {}).textContent, y: scrollY }), addId);
  check('"+" del asistente agrega a la comanda (− 1 +) sin moverse de lugar', added.q === 1 && added.step === '1' && Math.abs(added.y - y0) < 5, JSON.stringify(added));
  await p.click('#assistant-result .ai-toggle'); await p.waitForTimeout(100);
  const mini = await p.evaluate(() => { const b = document.querySelector('#assistant-result'); return { min: b.classList.contains('is-min'), h: b.offsetHeight, rows: b.querySelector('.assistant-actions').offsetHeight }; });
  await p.click('#assistant-result .ai-toggle'); await p.waitForTimeout(100);
  const abierta = await p.evaluate(() => { const b = document.querySelector('#assistant-result'); return { min: b.classList.contains('is-min'), rows: b.querySelector('.assistant-actions').offsetHeight }; });
  check('Respuesta de la IA se achica y se vuelve a abrir', mini.min && mini.rows === 0 && mini.h < 90 && !abierta.min && abierta.rows > 0, JSON.stringify({ mini, abierta }));
  await p.waitForTimeout(1300);
  await p.evaluate(() => window.scrollTo(0, document.querySelector('#interior').offsetTop)); await p.waitForTimeout(400);
  const bajando = await p.$eval('#assistant-result', b => b.classList.contains('is-min'));
  await p.click('#assistant-result .ai-toggle').catch(() => {});
  await p.evaluate(() => { const b = document.querySelector('#assistant-result'); if (b.classList.contains('is-min')) b.querySelector('.ai-toggle').click(); }); await p.waitForTimeout(1300);
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(400);
  const subiendo = await p.$eval('#assistant-result', b => b.classList.contains('is-min'));
  check('Respuesta de la IA se achica sola al bajar y al subir', bajando && subiendo, JSON.stringify({ bajando, subiendo }));
  const firstX = await p.evaluate(() => { const t = document.querySelector('#interior .interior-gallery'); t.scrollLeft = 0; return Math.round(t.firstElementChild.getBoundingClientRect().left); });
  check('Primera tarjeta del carrusel separada del borde', firstX >= 12, String(firstX));
  const maps = await p.$$eval('a.maplink', as => as.map(a => a.href.includes('google.com/maps') && getComputedStyle(a).textDecorationStyle));
  check('Dirección con link a Google Maps en todos los equipos (3 lugares, subrayado de puntitos)', maps.length === 3 && maps.every(x => x === 'dotted'), JSON.stringify(maps));
  const heroBtn = await p.$eval('.hero-in .btn[href="#carta"]', e => e.className);
  check('"Ver la carta" de la portada en naranja', /btn-accent/.test(heroBtn), heroBtn);
  { const antes = apiCalls; a = await ask('hamburguesas');
    const ids = await p.$$eval('#assistant-result [data-row]', rs => rs.map(r => r.getAttribute('data-row')));
    check('Palabra suelta ("hamburguesas") responde con la carta sin usar la IA', apiCalls === antes && ids.some(x => /hamburguesa-aquiles/.test(x)), JSON.stringify({ calls: apiCalls - antes, ids })); }
  a = await ask('zzzzqqq xxxyyy');
  check('Sin coincidencias no llama a Gemini (no gasta cuota)', /No encontré/.test(a), a);
  for (const q of ['¿Qué pizzas tienen?', '¿Qué milanesas tienen?', '¿Qué postres tienen?', '¿Qué ensaladas tienen?']) a = await ask(q);
  const callsAntes = apiCalls;
  await p.fill('#assistant-input', 'ravioles'); await p.press('#assistant-input', 'Enter'); await p.waitForTimeout(600);
  const busca = await p.evaluate(() => ({ modo: document.querySelector('#assistant-form').classList.contains('is-search'), ph: document.querySelector('#assistant-input').placeholder, filas: document.querySelectorAll('#menu [data-row]').length, tip: !!document.querySelector('.search-tip') }));
  check('Sin consultas: el campo pasa a buscador de la carta (no llama a la IA)', busca.modo && /Buscá/.test(busca.ph) && busca.filas > 0 && busca.filas < 20 && busca.tip && apiCalls === callsAntes, JSON.stringify(busca));
  await p.reload(); await p.waitForTimeout(300);
  await p.fill('#assistant-input', '¿Qué vinos tienen para acompañar la carne?'); await p.press('#assistant-input', 'Enter'); await p.waitForTimeout(1500);
  const tras = await p.evaluate(() => document.querySelector('#assistant-form').classList.contains('is-search'));
  check('Cuota persiste tras recargar (pasa a buscador)', tras, String(tras));
  const cookies = await ctx.cookies();
  const c = cookies.find(x => x.name === 'aq_ai_session');
  check('Cookie HttpOnly/Secure/SameSite=Lax', !!c && c.httpOnly && c.secure && c.sameSite === 'Lax', c ? JSON.stringify({ path: c.path, httpOnly: c.httpOnly, secure: c.secure, sameSite: c.sameSite }) : 'sin cookie');
  // búsqueda local tras agotar cuota (usa norm)
  await p.fill('#assistant-input', 'cafe con leche'); await p.waitForTimeout(200);
  const found = await p.$$eval('#menu h4, #menu .variant-options b, #menu .variant-family-head b', e => e.map(x => x.textContent).filter(t => /caf[eé] con leche/i.test(t)));
  check('Buscador sin acentos encuentra "Café con leche"', found.length > 0, found.join(', '));
  check('Asistente sin errores JS', p.errs.length === 0, p.errs.join(' | '));
  await ctx.close();

  // 6b) Preguntas de ejemplo en la barra: se ven en blanco y la flecha manda la que se está viendo
  {
    const c4 = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const q4 = await c4.newPage(); let sent = null;
    q4.on('request', r => { if (r.url().includes('/api/assistant')) sent = r.postDataJSON(); });
    await q4.goto(base + '/'); await q4.waitForTimeout(400);
    const ej = await q4.$eval('#ask-rot', e => ({ txt: e.textContent, color: getComputedStyle(e).color, vis: getComputedStyle(e).visibility }));
    await q4.click('#assistant-submit');
    await q4.waitForFunction(() => !document.querySelector('#assistant-submit').disabled, null, { timeout: 8000 }); await q4.waitForTimeout(200);
    check('Pregunta de ejemplo visible en blanco y la flecha la manda', !!ej.txt && ej.vis === 'visible' && /rgb\(24[0-9], 2[23][0-9], 2[01][0-9]\)/.test(ej.color) && sent && sent.message === ej.txt, JSON.stringify({ ej, sent }));
    await q4.click('#assistant-input'); await q4.waitForTimeout(100);
    check('Al tocar la barra se oculta el ejemplo para escribir', await q4.$eval('#ask-rot', e => getComputedStyle(e).visibility) === 'hidden');
    await c4.close();
  }

  // 6c) Servidor: tamaño, CSP, HEAD, límites KV (cookie descartada = bypass)
  {
    const post = (body, headers = {}) => fetch(base + '/api/assistant', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
    let r = await post('{"message":"' + 'a'.repeat(3000) + '"}');
    check('API body > 2 KB → 413', r.status === 413, String(r.status));
    r = await post({ message: '¿Qué me recomendás para merendar?' });
    check('Pregunta general ("para merendar") llega a la IA', r.status === 200 && !/No encontré/.test((await r.json()).reply || ''), String(r.status));
    r = await post({ message: 'pizza', cookies: false });
    check('API con cookies:false → responde y borra la cookie', r.status === 200 && /Max-Age=0/.test(r.headers.get('set-cookie') || ''), r.status + ' ' + r.headers.get('set-cookie'));
    r = await post({ message: 'pizza' }, { origin: 'https://evil.example' });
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
      for (let i = 0; i < 151; i++) { r = await post({ message: 'pizza' }, { 'cf-connecting-ip': '203.0.113.9' }); last = r.status; if (r.status === 200) ok++; }
      check('Límite por IP: 150 OK sin cookie y la 151 → 429', ok === 150 && last === 429, ok + ' ok, última ' + last);
      r = await post({ message: 'pizza' }, { 'cf-connecting-ip': '203.0.113.10' });
      check('Otra IP sigue pudiendo', r.status === 200, String(r.status));
    }
  }

  // 6d) Robustez: salud, logs de errores, fotos propias y carta de respaldo si el JS se rompe
  {
    let r = await fetch(base + '/api/health'); const h = await r.json();
    check('/api/health OK con la carta cargada', r.status === 200 && h.ok && h.menuCategories > 0, JSON.stringify(h));
    r = await fetch(base + '/api/log', { method: 'POST', body: JSON.stringify({ t: 'error', m: 'prueba' }) });
    check('/api/log acepta reportes (204)', r.status === 204);
    r = await fetch(base + '/fotos/noche.webp');
    check('Fotos propias servidas por el Worker', r.status === 200 && r.headers.get('content-type') === 'image/webp' && (await r.arrayBuffer()).byteLength > 1000);
    r = await fetch(base + '/fotos/portada.mp4', { headers: { range: 'bytes=0-99' } });
    check('Video de portada responde por partes (206, para Safari)', r.status === 206 && r.headers.get('content-type') === 'video/mp4' && /^bytes 0-99\/\d+$/.test(r.headers.get('content-range') || '') && (await r.arrayBuffer()).byteLength === 100, r.status + ' ' + r.headers.get('content-range'));
    r = await fetch(base + '/fotos/portada.mp4', { headers: { range: 'bytes=999999999-' } });
    check('Rango inválido del video da 416', r.status === 416);
    r = await fetch(base + '/fotos/portada.mp4');
    check('Video completo con Accept-Ranges', r.status === 200 && r.headers.get('accept-ranges') === 'bytes' && (await r.arrayBuffer()).byteLength > 500000);
    const q = await newPage(b, { w: 1280 });
    await q.goto(base + '/'); await q.waitForTimeout(300);
    await q.$eval('#interior', e => e.scrollIntoView()); await q.waitForTimeout(600);
    const gal = await q.evaluate(() => ({ hidden: document.querySelector('#interior').hidden, ok: document.querySelectorAll('#interior img.ok').length }));
    check('Galería visible con fotos del local', !gal.hidden && gal.ok >= 3, JSON.stringify(gal));
    const hero = await q.evaluate(() => { const i = document.querySelector('.hero-bg img'), v = document.querySelector('.hero-bg video'); return { src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0, video: v && v.querySelector('source').getAttribute('src'), muted: v && v.muted, inline: v && v.playsInline, loop: v && v.loop, n: document.querySelectorAll('#interior .interior-photo').length }; });
    check('Portada con "menos movimiento": queda la foto, sin video', hero.src === '/fotos/portada-poster.webp' && hero.ok && hero.video === null, JSON.stringify(hero));
    {
      const cm = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
      const m = await cm.newPage(); await m.goto(base + '/'); await m.waitForTimeout(300);
      const v = await m.evaluate(() => { const v = document.querySelector('.hero-bg video'); return v && { src: v.querySelector('source').getAttribute('src'), muted: v.muted, inline: v.playsInline, loop: v.loop, poster: v.getAttribute('poster') }; });
      await m.evaluate(() => { sessionStorage.setItem('aq_cart', JSON.stringify({ 'cafe-leche': 2 })); sessionStorage.setItem('aq_cart_t', String(Date.now() - 4 * 3600e3)); });
      await m.reload(); await m.waitForTimeout(300);
      const viejo = await m.evaluate(() => sessionStorage.getItem('aq_cart'));
      await m.evaluate(() => { sessionStorage.setItem('aq_cart', JSON.stringify({ 'cafe-leche': 2 })); sessionStorage.setItem('aq_cart_t', String(Date.now() - 60e3)); });
      await m.reload(); await m.waitForTimeout(300);
      const reciente = await m.evaluate(() => JSON.parse(sessionStorage.getItem('aq_cart') || '{}')['cafe-leche']);
      check('Comanda de hace más de 3 h se borra; la reciente se mantiene', !viejo && reciente === 2, JSON.stringify({ viejo, reciente }));
      const fs = await m.$eval('#assistant-input', i => parseFloat(getComputedStyle(i).fontSize));
      check('Buscador con letra de 16 px o más (el iPhone no hace zoom)', fs >= 16, String(fs));
      let calls = 0; m.on('request', r => { if (r.url().includes('/api/assistant')) calls++; });
      await m.fill('#assistant-input', '¿Qué pastas tienen?'); await m.press('#assistant-input', 'Enter');
      await m.waitForSelector('#assistant-result .assistant-msg, #assistant-result p, #assistant-result .ai-rows', { timeout: 15000 }).catch(() => {});
      await m.waitForTimeout(800);
      const vacio = await m.$eval('#assistant-input', i => i.value);
      await m.fill('#assistant-input', '¿Qué pastas tienen?'); await m.press('#assistant-input', 'Enter'); await m.waitForTimeout(1200);
      check('Enter borra la pregunta y la misma pregunta no se manda dos veces', vacio === '' && calls === 1, JSON.stringify({ vacio, calls }));
      const gv = await m.evaluate(() => { const v = document.querySelector('#interior .gal-vid'); return v && { n: document.querySelectorAll('#interior .gal-vid').length, src: v.querySelector('source').getAttribute('src'), muted: v.muted, inline: v.playsInline, preload: v.getAttribute('preload') }; });
      check('Galería: video del salón mudo, en loop y que carga solo al verse', gv && gv.src === '/fotos/salon.mp4' && gv.n === 2 && gv.muted && gv.inline && gv.preload === 'none', JSON.stringify(gv));
      check('Portada: video mudo, en loop y dentro de la página (iPhone)', v && v.src === '/fotos/portada.mp4' && v.muted && v.inline && v.loop && v.poster === '/fotos/portada-poster.webp', JSON.stringify(v));
      await cm.close();
    }
    check('Galería con las 4 fotos del local', hero.n === 4, JSON.stringify(hero));
    check('Portada sin "Ahora · …" ni "es tu lugar"', !(await q.$('#hero-now')) && !/es tu lugar/.test(await q.$eval('.hero', e => e.textContent)));
    await q.screenshot({ path: out + '/qa-galeria.png', clip: await (await q.$('#interior')).boundingBox() });
    await q.context().close();
    const z = await newPage(b);
    let beacons = 0; z.on('request', rq => { if (rq.url().endsWith('/api/log')) beacons++; });
    await z.route(base + '/', async route => { const res = await route.fetch(); const body = (await res.text()).replace('function pulse(', 'function pulse( {'); await route.fulfill({ response: res, body }); });
    await z.goto(base + '/'); await z.waitForTimeout(2200);
    const fb = await z.evaluate(() => (document.querySelector('#menu .menu-fallback') || {}).textContent || '');
    check('JS roto → carta muestra aviso con WhatsApp (no queda en blanco)', /6446-4100/.test(fb), fb.slice(0, 60));
    check('JS roto → el error se reporta a /api/log', beacons >= 1, String(beacons));
    await z.context().close();
  }

  // 6b) Lo que usa Google para el resultado: ícono (múltiplo de 48 px) y nombre del sitio
  {
    const home = await (await fetch(base + '/')).text();
    const site = [...home.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1])).find(d => d['@type'] === 'WebSite');
    check('Nombre del sitio para Google: WebSite "Aquiles"', !!site && site.name === 'Aquiles' && /\/$/.test(site.url), JSON.stringify(site));
    const ico = (home.match(/<link rel="icon"[^>]*>/) || [''])[0];
    check('Primer ícono es de 48x48', /sizes="48x48"/.test(ico), ico);
    for (const path of ['/fotos/icono-48.png', '/favicon.ico']) {
      const r = await fetch(base + path); const buf = Buffer.from(await r.arrayBuffer());
      const wpx = buf.length > 24 ? buf.readUInt32BE(16) : 0, hpx = buf.length > 24 ? buf.readUInt32BE(20) : 0;
      check(path + ' sirve PNG cuadrado múltiplo de 48', r.status === 200 && r.headers.get('content-type') === 'image/png' && wpx === hpx && wpx % 48 === 0, r.status + ' ' + wpx + 'x' + hpx);
    }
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
