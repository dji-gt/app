/* ============================================================
   VARIOS MODELOS DE UN SOLO
   Se eligen los modelos (y versiones) que hay en la tienda y se manda:
     - un solo mensaje de WhatsApp con todos,
     - una imagen con las fotos y precios de los elegidos,
     - o un catálogo en PDF (portada + una hoja por modelo).
   Usa lo de la página de Mensajes: CATALOGO, CATS, precio, segDe, fotoDe,
   cajaDe, envolver, FNT, rrect, pintarFoto, cargarImg, cfg, toast…
   Lo elegido se queda guardado en este equipo.
   ============================================================ */
(function(){
"use strict";
const LS_VM = 'dji_varios_v1';
const CATS_VM = ['drones', 'camaras', 'estabilizadores', 'microfonos', 'accesorios'];
const OPC = [['saludo', 'Saludo'], ['specs', 'Lo más importante'], ['incluye', 'Qué incluye'], ['seguro', 'Protection Plus'], ['cierre', 'Cierre']];
let vm = {sel:[], cat:'drones', opts:{saludo:true, specs:true, incluye:false, seguro:false, cierre:true}};
try{
  const d = JSON.parse(localStorage.getItem(LS_VM) || 'null');
  if(d && typeof d === 'object'){
    if(Array.isArray(d.sel)) vm.sel = d.sel.filter(x => typeof x === 'string');
    if(CATS_VM.includes(d.cat)) vm.cat = d.cat;
    if(d.opts && typeof d.opts === 'object') OPC.forEach(([k]) => { if(typeof d.opts[k] === 'boolean') vm.opts[k] = d.opts[k]; });
  }
}catch(e){}
const guardar = () => { try{ localStorage.setItem(LS_VM, JSON.stringify(vm)); }catch(e){} };

const prods = c => CATALOGO.filter(p => p.cat === c && !p.mensaje && p.versiones && p.versiones.length);
const elegida = v => vm.sel.includes(v.id);
// lo elegido, en el orden del catálogo: [{cat, items:[{p, vs:[v…]}]}]
function elegidos(){
  return CATS_VM.map(c => ({cat:c, items:prods(c).map(p => ({p, vs:p.versiones.filter(elegida)})).filter(it => it.vs.length)})).filter(g => g.items.length);
}
const nombreCat = c => (CATS[c] || {label:c}).label;
const titulo = G => G.length === 1 ? nombreCat(G[0].cat) : 'Modelos';
const promo = v => typeof promoDe === 'function' ? promoDe(v) : null;
const sinEmoji = t => String(t || '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').trim();

/* ---------------- mensaje ---------------- */
function mensajeVarios(){
  const G = elegidos(); if(!G.length) return '';
  const o = vm.opts, T = cfg.textos, nom = nombreSeguro(), L = [];
  if(o.saludo && T.saludo.trim()) L.push(T.saludo.trim(), '');
  if(G.length === 1){ const C = CATS[G[0].cat]; L.push(`${C.ic} *${C.label} que tenemos disponibles:*`, ''); }
  else L.push('✅ *Estos son los modelos que tenemos disponibles:*', '');
  let hayPP = false;
  G.forEach(g => {
    if(G.length > 1) L.push(`*${CATS[g.cat].ic} ${CATS[g.cat].label.toUpperCase()}*`);
    g.items.forEach((it, i) => {
      const p = it.p;
      L.push(`${NUM[i] || (i + 1) + '.'} *${p.nombre}*`);
      if(o.specs && p.clave) L.push(`✨ ${p.clave}`);
      it.vs.forEach(v => {
        const pr = precio(v), pm = promo(v), sg = segDe(v);
        L.push(`▪️ ${v.nombre}${pr != null ? ' — ' + (pm ? `~${fmtQ(pm.antes)}~ *${fmtQ(pr)}* 🖤` : `*${fmtQ(pr)}*`) : ''}`);
        if(o.incluye && v.resumen) L.push(`     _${v.resumen}_`);
        if(o.seguro && sg.plus != null){ L.push(`     🛡️ ${nom}: ${fmtQ(sg.plus)}`); hayPP = true; }
      });
      L.push('');
    });
  });
  if(hayPP && T.seguroCorto.trim()) L.push(`_${nom}: ${T.seguroCorto.trim()}._`, '');
  if(o.cierre) L.push('¿Cuál te interesa? Con gusto te paso más detalles o te lo apartamos 😊');
  return L.join('\n').trim();
}

/* ---------------- imagen con los elegidos ---------------- */
async function imagenVarios(){
  const G = elegidos(), items = G.flatMap(g => g.items); if(!items.length) return null;
  const key = 'vm#' + items.map(it => it.p.id + ':' + it.p.nombre + ':' + it.vs.map(v => v.id + '=' + precio(v) + v.nombre).join(',') + ':' + (fotoTile(it) || '').length).join('|');
  if(imgCache[key]) return imgCache[key];
  const n = items.length, W = 1200, pad = 40, gap = 24, top = 136;
  const cols = n === 1 ? 1 : (n === 2 || n === 4) ? 2 : 3;
  const tw = (W - 2 * pad - (cols - 1) * gap) / cols;
  const imgH = cols === 1 ? 440 : cols === 2 ? 330 : 250;
  const m = document.createElement('canvas').getContext('2d');
  const fN = cols === 3 ? 31 : 36, fV = cols === 3 ? 21 : 24, fP = cols === 3 ? 30 : 34;
  const tiles = items.map(it => {
    m.font = FNT('bold', fN); const tl = envolver(m, it.p.nombre, tw - 36, 2);
    m.font = FNT('600', fV);
    const vs = it.vs.map(v => ({v, l:envolver(m, v.nombre, tw - 36, 2), pr:precio(v)}));
    const h = 18 + imgH + 16 + tl.length * (fN + 8) + 6 + vs.reduce((a, x) => a + x.l.length * (fV + 6) + fP + 16, 0) + 12;
    return {it, tl, vs, h};
  });
  const filas = []; for(let i = 0; i < tiles.length; i += cols) filas.push(tiles.slice(i, i + cols));
  const altos = filas.map(f => Math.max(...f.map(t => t.h)));
  const H = Math.round(top + altos.reduce((a, h) => a + h, 0) + (filas.length - 1) * gap + 70);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#111318'; g.fillRect(0, 0, W, 100);
  g.fillStyle = '#2563eb'; g.fillRect(0, 100, W, 6);
  g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = FNT('bold', 42); g.textAlign = 'left';
  g.fillText(titulo(G) + ' disponibles', pad, 52);
  g.fillStyle = 'rgba(255,255,255,.65)'; g.font = FNT('600', 27); g.textAlign = 'right';
  g.fillText(n + (n === 1 ? ' modelo' : ' modelos'), W - pad, 54);
  const fotos = await Promise.all(tiles.map(t => { const f = fotoTile(t.it); return f ? cargarImg(f).catch(() => null) : null; }));
  let y = top;
  filas.forEach((f, fi) => {
    f.forEach((t, k) => {
      const x = pad + k * (tw + gap), cx = x + tw / 2;
      rrect(g, x, y, tw, altos[fi], 22); g.fillStyle = '#f4f5f7'; g.fill();
      rrect(g, x + 14, y + 14, tw - 28, imgH, 16); g.fillStyle = '#ffffff'; g.fill();
      pintarFoto(g, fotos[tiles.indexOf(t)], x + 14, y + 14, tw - 28, imgH, .9);
      let yy = y + 18 + imgH + 16;
      g.textAlign = 'center'; g.textBaseline = 'top';
      g.fillStyle = '#14171c'; g.font = FNT('bold', fN);
      t.tl.forEach(l => { g.fillText(l, cx, yy); yy += fN + 8; });
      yy += 6;
      t.vs.forEach(x2 => {
        g.fillStyle = '#5b6270'; g.font = FNT('600', fV);
        x2.l.forEach(l => { g.fillText(l, cx, yy); yy += fV + 6; });
        g.fillStyle = x2.pr != null ? '#2563eb' : '#8b93a1'; g.font = FNT('bold', x2.pr != null ? fP : fV + 2);
        g.fillText(x2.pr != null ? fmtQ(x2.pr) : 'Consultá el precio', cx, yy + 2); yy += fP + 16;
      });
    });
    y += altos[fi] + gap;
  });
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#8b93a1'; g.font = FNT('600', 22);
  g.fillText('Precios en quetzales, sujetos a cambio sin previo aviso', W / 2, H - 32);
  const url = c.toDataURL('image/jpeg', .9);
  imgCache[key] = url;
  return url;
}
// foto del modelo: si se eligió una sola versión, la de esa versión (combo)
const fotoTile = it => it.vs.length === 1 && it.p.versiones.length > 1 ? (fotoDe(it.p, it.vs[0]) || fotoDe(it.p)) : fotoDe(it.p, it.p.versiones.length === 1 ? it.vs[0] : null);

/* ---------------- catálogo en PDF ---------------- */
// PDF sencillo: cada hoja es una imagen JPEG de tamaño carta (no necesita librerías)
function armarPDF(hojas){
  const enc = new TextEncoder(), partes = [], offs = []; let pos = 0;
  const add = x => { const b = typeof x === 'string' ? enc.encode(x) : x; partes.push(b); pos += b.length; };
  const obj = (n, f) => { offs[n] = pos; add(n + ' 0 obj\n'); f(); add('\nendobj\n'); };
  add('%PDF-1.4\n%ÿÿ\n');
  const N = hojas.length, PW = 612, PH = 792;
  obj(1, () => add('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => add(`<< /Type /Pages /Kids [${hojas.map((_, i) => (3 + 3 * i) + ' 0 R').join(' ')}] /Count ${N} >>`));
  hojas.forEach((h, i) => {
    const a = 3 + 3 * i, cs = `q ${PW} 0 0 ${PH} 0 0 cm /Im${i} Do Q`;
    obj(a, () => add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im${i} ${a + 2} 0 R >> >> /Contents ${a + 1} 0 R >>`));
    obj(a + 1, () => add(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
    obj(a + 2, () => { add(`<< /Type /XObject /Subtype /Image /Width ${h.w} /Height ${h.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${h.jpg.length} >>\nstream\n`); add(h.jpg); add('\nendstream'); });
  });
  const total = 3 + 3 * N, xref = pos;
  let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for(let k = 1; k < total; k++) x += String(offs[k]).padStart(10, '0') + ' 00000 n \n';
  add(x + `trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(partes, {type:'application/pdf'});
}
function aJpg(c){
  const b = atob(c.toDataURL('image/jpeg', .86).split(',')[1]), u = new Uint8Array(b.length);
  for(let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return {jpg:u, w:c.width, h:c.height};
}
const mesAnio = () => { const t = new Date().toLocaleDateString('es-GT', {month:'long', year:'numeric'}); return t.charAt(0).toUpperCase() + t.slice(1); };

async function pdfVarios(){
  const G = elegidos(); if(!G.length) return null;
  const items = G.flatMap(g => g.items);
  const tit = G.length === 1 ? 'Catálogo de ' + nombreCat(G[0].cat) : 'Catálogo DJI';
  const W = 1275, H = 1650, pad = 80, PIE = 90, hojas = [], fecha = mesAnio(), nom = nombreSeguro();
  let numHoja = 0;
  const pie = g => {
    g.textBaseline = 'middle'; g.font = FNT('600', 21); g.fillStyle = '#8b93a1';
    g.textAlign = 'left'; g.fillText('Precios en quetzales, sujetos a cambio sin previo aviso.', pad, H - 48);
    g.textAlign = 'right'; g.fillText(`DJI Store Guatemala · Página ${numHoja}`, W - pad, H - 48);
  };
  const nueva = alta => {
    numHoja++;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#111318'; g.fillRect(0, 0, W, alta); g.fillStyle = '#2563eb'; g.fillRect(0, alta, W, 8);
    return {c, g};
  };
  const cerrar = h => { pie(h.g); hojas.push(aJpg(h.c)); };

  // --- portada: título y todos los modelos elegidos
  {
    const h = nueva(330), g = h.g;
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = FNT('bold', 76);
    g.fillText(tit, pad, 170);
    g.fillStyle = 'rgba(255,255,255,.7)'; g.font = FNT('600', 34);
    g.fillText(`DJI Store Guatemala · ${fecha}`, pad, 238);
    g.font = FNT('600', 28); g.fillText(`${items.length} ${items.length === 1 ? 'modelo disponible' : 'modelos disponibles'}`, pad, 290);
    const n = items.length, cols = n <= 4 ? 2 : 3, gap = 28, tw = (W - 2 * pad - (cols - 1) * gap) / cols;
    const filas = Math.ceil(n / cols), libre = H - 400 - PIE - 30;
    const th = Math.min(cols === 2 ? 470 : 380, (libre - (filas - 1) * gap) / filas);
    const imgH = Math.max(80, th - 130);
    const fotos = await Promise.all(items.map(it => { const f = fotoTile(it); return f ? cargarImg(f).catch(() => null) : null; }));
    items.forEach((it, i) => {
      const x = pad + (i % cols) * (tw + gap), y = 400 + Math.floor(i / cols) * (th + gap), cx = x + tw / 2;
      rrect(g, x, y, tw, th, 22); g.fillStyle = '#f4f5f7'; g.fill();
      pintarFoto(g, fotos[i], x + 16, y + 14, tw - 32, imgH, .92);
      g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#14171c'; g.font = FNT('bold', cols === 2 ? 36 : 30);
      g.fillText(envolver(g, it.p.nombre, tw - 30, 1)[0], cx, y + imgH + 62);
      const ps = it.vs.map(precio).filter(v => v != null);
      if(ps.length){ g.fillStyle = '#2563eb'; g.font = FNT('bold', cols === 2 ? 32 : 27); g.fillText((ps.length > 1 ? 'desde ' : '') + fmtQ(Math.min(...ps)), cx, y + imgH + 108); }
    });
    cerrar(h);
  }

  // --- una hoja por modelo (si no cabe, sigue en la siguiente)
  for(const it of items){
    const p = it.p, cat = nombreCat(p.cat).toUpperCase();
    let h = nueva(110), g = h.g, y;
    const cabecera = cont => {
      g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = FNT('bold', 32); g.fillText(tit, pad, 56);
      g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.65)'; g.font = FNT('600', 24); g.fillText(`DJI Store Guatemala · ${fecha}`, W - pad, 58);
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.fillStyle = '#2563eb'; g.font = FNT('800', 22); g.fillText(cat, pad, 178);
      g.fillStyle = '#14171c'; g.font = FNT('bold', cont ? 44 : 60); g.fillText(p.nombre + (cont ? ' (continuación)' : ''), pad, cont ? 232 : 246);
      return cont ? 280 : 270;
    };
    y = cabecera(false);
    // descripción
    g.font = FNT('500', 29); g.fillStyle = '#3b424d';
    envolver(g, sinEmoji(p.gancho), W - 2 * pad, 4).forEach(l => { g.fillText(l, pad, y + 30); y += 40; });
    y += 26;
    // foto + lo más destacado
    const foto = await (async () => { const f = fotoTile(it); return f ? cargarImg(f).catch(() => null) : null; })();
    const fw = 430, colX = pad + fw + 44, colW = W - pad - colX;
    rrect(g, pad, y, fw, fw, 26); g.fillStyle = '#f4f5f7'; g.fill();
    pintarFoto(g, foto, pad + 20, y + 20, fw - 40, fw - 40, .95);
    const puntos = (p.specs && p.specs.length ? p.specs : String(p.clave || '').split(/\s*·\s*/)).map(sinEmoji).filter(Boolean).slice(0, 8);
    let yy = y + 36;
    g.fillStyle = '#14171c'; g.font = FNT('bold', 32); g.fillText('Lo más destacado', colX, yy); yy += 22;
    g.font = FNT('500', 25);
    for(const s of puntos){
      const ls = envolver(g, s, colW - 34, 2);
      if(yy + ls.length * 33 + 12 > y + fw) break;
      g.fillStyle = '#2563eb'; g.beginPath(); g.arc(colX + 9, yy + 30, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3b424d'; ls.forEach((l, k) => g.fillText(l, colX + 30, yy + 38 + k * 33));
      yy += ls.length * 33 + 14;
    }
    y += fw + 34;
    if(p.idealSi){
      g.font = FNT('600', 27); g.fillStyle = '#14171c';
      const ls = envolver(g, 'Ideal si ' + sinEmoji(p.idealSi) + '.', W - 2 * pad, 2);
      ls.forEach(l => { g.fillText(l, pad, y + 26); y += 38; }); y += 14;
    }
    g.fillStyle = '#14171c'; g.font = FNT('bold', 34); g.fillText(it.vs.length > 1 ? 'Versiones disponibles' : 'Versión disponible', pad, y + 34); y += 58;
    // versiones
    for(const v of it.vs){
      const pr = precio(v), pm = promo(v), sg = segDe(v);
      const caja = cajaDe(v), piezas = caja ? caja.filter(x => x.img && !x.menor).slice(0, 8) : [];
      const inc = (v.incluye && v.incluye.length ? v.incluye.join(' · ') : v.resumen || '');
      g.font = FNT('bold', 32); const nl = envolver(g, v.nombre, W - 2 * pad - 380, 2);
      g.font = FNT('500', 23); const il = inc ? envolver(g, 'Incluye: ' + sinEmoji(inc), W - 2 * pad - 48, 4) : [];
      const pp = sg.plus != null ? `${nom}: ${fmtQ(sg.plus)}${sg.fee != null ? ` · reemplazo por uno nuevo: ${fmtQ(sg.fee)}` : ''}${cfg.textos.seguroCorto ? ' · ' + sinEmoji(cfg.textos.seguroCorto) : ''}` : '';
      g.font = FNT('600', 22); const pl = pp ? envolver(g, pp, W - 2 * pad - 48, 2) : [];
      const alto = 26 + nl.length * 40 + 10 + il.length * 31 + (piezas.length ? 150 : 0) + (pl.length ? pl.length * 30 + 14 : 0) + 22;
      if(y + alto > H - PIE - 10){ cerrar(h); h = nueva(110); g = h.g; y = cabecera(true); }
      const fotosP = await Promise.all(piezas.map(x => cargarImg(x.img).catch(() => null)));
      rrect(g, pad, y, W - 2 * pad, alto, 20); g.fillStyle = '#f4f5f7'; g.fill();
      let vy = y + 26;
      g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = '#14171c'; g.font = FNT('bold', 32);
      nl.forEach(l => { g.fillText(l, pad + 24, vy + 30); vy += 40; });
      g.textAlign = 'right';
      if(pr != null){
        g.fillStyle = '#2563eb'; g.font = FNT('bold', 44); g.fillText(fmtQ(pr), W - pad - 24, y + 64);
        if(pm){ g.fillStyle = '#8b93a1'; g.font = FNT('600', 22); const t = 'Antes ' + fmtQ(pm.antes); g.fillText(t, W - pad - 24, y + 96); }
      }else{ g.fillStyle = '#8b93a1'; g.font = FNT('600', 26); g.fillText('Consultá el precio', W - pad - 24, y + 58); }
      g.textAlign = 'left'; vy += 10;
      g.fillStyle = '#3b424d'; g.font = FNT('500', 23); il.forEach(l => { g.fillText(l, pad + 24, vy + 22); vy += 31; });
      if(piezas.length){
        const s = 104, gp = 14; vy += 12;
        piezas.forEach((x, k) => {
          const px = pad + 24 + k * (s + gp);
          rrect(g, px, vy, s, s, 12); g.fillStyle = '#fff'; g.fill();
          pintarFoto(g, fotosP[k], px + 6, vy + 6, s - 12, s - 12, .9);
          if(x.n > 1){ g.fillStyle = '#2563eb'; g.font = FNT('bold', 18); g.textAlign = 'right'; g.fillText('×' + x.n, px + s - 8, vy + 24); g.textAlign = 'left'; }
        });
        vy += s + 26;
      }
      if(pl.length){ g.fillStyle = '#1e40af'; g.font = FNT('600', 22); pl.forEach(l => { g.fillText(l, pad + 24, vy + 22); vy += 30; }); }
      y += alto + 18;
    }
    cerrar(h);
  }
  return {blob:armarPDF(hojas), nombre:`${tit} - DJI Store Guatemala.pdf`, hojas:hojas.length};
}

/* ---------------- pantalla ---------------- */
function estilos(){
  if(document.getElementById('vm-css')) return;
  const s = document.createElement('style'); s.id = 'vm-css';
  s.textContent = `
  .chip.vmchip{background:var(--accent);border-color:var(--accent);color:#fff}
  .vmbox{max-width:1180px;overflow:clip}
  .vm-barra{display:none}
  .vm-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0}
  .vm-col{padding:16px 20px 20px;min-width:0}
  .vm-col+.vm-col{border-left:1px solid var(--line);background:#fafbfc}
  .vm-paso{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:var(--accent);margin-bottom:10px}
  .vm-cats{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
  .vm-cat{border:1px solid var(--line);background:#fff;border-radius:30px;padding:7px 12px;font-size:13px;font-weight:700;color:var(--ink-2);cursor:pointer}
  .vm-cat i{font-style:normal;background:var(--accent);color:#fff;border-radius:20px;padding:0 7px;margin-left:5px;font-size:12px}
  .vm-cat.on{background:var(--black);border-color:var(--black);color:#fff}
  .vm-lista{display:flex;flex-direction:column;gap:8px}
  .vm-p{border:1.5px solid var(--line);border-radius:14px;background:#fff;padding:10px 12px;display:grid;grid-template-columns:24px 52px minmax(0,1fr);gap:4px 10px;align-items:center;cursor:pointer}
  .vm-p.on{border-color:var(--accent);background:var(--accent-bg)}
  .vm-ck{width:22px;height:22px;border-radius:7px;border:2px solid #c5ccd8;background:#fff;display:flex;align-items:center;justify-content:center;color:#fff;font-size:14px;font-weight:900}
  .vm-p.on .vm-ck{background:var(--accent);border-color:var(--accent)}
  .vm-p.parcial .vm-ck{background:#93b0f5;border-color:#93b0f5}
  .vm-p img,.vm-p .sf{width:52px;height:52px;border-radius:10px;object-fit:contain;background:#fff;border:1px solid var(--line)}
  .vm-p b{font-size:14.5px;display:block}
  .vm-p small{font-size:12px;color:var(--muted);font-weight:600}
  .vm-vs{grid-column:2/-1;display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
  .vm-v{border:1px solid var(--line);background:#fff;border-radius:20px;padding:5px 10px;font-size:12.5px;font-weight:650;color:var(--ink-2);cursor:pointer}
  .vm-v.on{background:var(--accent);border-color:var(--accent);color:#fff}
  .vm-mini{display:flex;gap:12px;margin-top:10px;font-size:13px}
  .vm-mini button{border:none;background:none;color:var(--accent-d);font-weight:700;cursor:pointer;padding:0}
  .vm-ops{display:flex;flex-wrap:wrap;gap:4px 16px;margin-bottom:10px}
  .vm-wa{border-radius:14px;overflow:hidden;border:1px solid var(--line)}
  .vm-wa .wa{min-height:160px;max-height:520px;overflow:auto}
  .vm-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
  .vm-acts .btn{flex:1 1 auto}
  .vm-pdf{margin-top:12px;border:1.5px dashed #c5ccd8;border-radius:14px;padding:12px 14px;background:#fff;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
  .vm-pdf div{flex:1 1 220px;font-size:13px;color:var(--ink-2);font-weight:600}
  .vm-pdf div b{display:block;font-size:14.5px;color:var(--ink)}
  .vm-vacio{border:1.5px dashed var(--line);border-radius:14px;padding:26px 16px;text-align:center;color:var(--muted);font-weight:650;background:#fff}
  @media(max-width:900px){
    .vm-body{grid-template-columns:1fr}
    .vm-col+.vm-col{border-left:none;border-top:1px solid var(--line)}
    .vm-col{padding:14px}
    .vm-barra{display:flex;position:sticky;bottom:-12px;z-index:5;align-items:center;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:var(--black);color:#fff;font-size:13.5px;font-weight:700}
    .vm-barra span{flex:1;min-width:0}
    .vm-barra .btn{padding:9px 12px;font-size:13px}
  }`;
  document.head.appendChild(s);
}
function armarModal(){
  if(document.getElementById('vmModal')) return;
  estilos();
  const d = document.createElement('div');
  d.className = 'modal'; d.id = 'vmModal';
  d.onclick = e => { if(e.target === d) cerrarVarios(); };
  d.innerHTML = `<div class="mbox vmbox">
    <div class="mhead"><b>🗂️ Varios modelos de un solo</b><button onclick="cerrarVarios()" title="Cerrar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <div class="vm-body">
      <section class="vm-col">
        <div class="vm-paso">1 · Elegí los modelos que hay</div>
        <div class="vm-cats" id="vmCats"></div>
        <div class="vm-lista" id="vmLista"></div>
        <div class="vm-mini"><button onclick="vmTodos(true)">Marcar todos</button><button onclick="vmTodos(false)">Quitar todos</button><button onclick="vmLimpiar()">Quitar todo lo elegido</button></div>
      </section>
      <section class="vm-col">
        <div class="vm-paso">2 · Mandalo por WhatsApp</div>
        <div class="vm-ops" id="vmOps"></div>
        <div class="vm-wa wacard"><div class="wa" id="vmWa"></div></div>
        <div class="vm-acts" id="vmActs"></div>
        <div class="vm-pdf"><div><b>📄 Catálogo en PDF</b>Portada con todos los elegidos y una hoja por modelo: características, versiones, qué incluye y precios.</div><button class="btn dark" id="vmPdfBtn" onclick="vmPDF(this)">📄 Hacer catálogo PDF</button></div>
      </section>
    </div>
    <div class="vm-barra" id="vmBarra"></div>
  </div>`;
  document.body.appendChild(d);
}
function pintar(){
  const G = elegidos(), cuenta = {};
  G.forEach(g => cuenta[g.cat] = g.items.length);
  const cats = CATS_VM.filter(c => prods(c).length);
  if(!cats.includes(vm.cat)) vm.cat = cats[0] || 'drones';
  document.getElementById('vmCats').innerHTML = cats.map(c => `<button class="vm-cat ${c === vm.cat ? 'on' : ''}" onclick="vmCat('${c}')">${CATS[c].ic} ${esc(CATS[c].label)}${cuenta[c] ? `<i>${cuenta[c]}</i>` : ''}</button>`).join('');
  document.getElementById('vmLista').innerHTML = prods(vm.cat).map(p => {
    const n = p.versiones.filter(elegida).length, f = fotoDe(p);
    const ps = p.versiones.map(precio).filter(x => x != null);
    return `<div class="vm-p ${n === p.versiones.length ? 'on' : n ? 'on parcial' : ''}" onclick="vmP('${p.id}')">
      <span class="vm-ck">${n ? '✓' : ''}</span>${f ? `<img src="${f}" alt="">` : `<span class="sf"></span>`}
      <div><b>${esc(p.nombre)}</b><small>${p.versiones.length} ${p.versiones.length === 1 ? 'versión' : 'versiones'}${ps.length ? ' · desde ' + fmtQ(Math.min(...ps)) : ''}</small></div>
      ${p.versiones.length > 1 && n ? `<div class="vm-vs">${p.versiones.map(v => `<button class="vm-v ${elegida(v) ? 'on' : ''}" onclick="event.stopPropagation();vmV('${v.id}')">${elegida(v) ? '✓ ' : ''}${esc(v.nombre)}${precio(v) != null ? ' · ' + fmtQ(precio(v)) : ''}</button>`).join('')}</div>` : ''}
    </div>`;
  }).join('') || `<div class="vm-vacio">No hay productos en esta categoría.</div>`;
  document.getElementById('vmOps').innerHTML = OPC.map(([k, l]) => `<label class="tg"><input type="checkbox" ${vm.opts[k] ? 'checked' : ''} onchange="vmOpt('${k}',this.checked)"><span class="sw"></span>${k === 'seguro' ? esc(nombreSeguro()) : l}</label>`).join('');
  const msg = mensajeVarios();
  const wa = document.getElementById('vmWa');
  if(!msg){
    wa.innerHTML = `<div class="vm-vacio">Marcá a la izquierda los modelos que tenemos y aquí sale el mensaje con la imagen.</div>`;
  }else{
    const hora = new Date().toLocaleTimeString('es-GT', {hour:'numeric', minute:'2-digit'});
    wa.innerHTML = `<div class="bubble"><img id="vmImgPrev" alt="" style="display:none"><div class="txt">${waHTML(msg)}</div><span class="meta">${hora} ${ICON.ticks}</span></div>`;
    const yo = ++turno;
    imagenVarios().then(src => { const im = document.getElementById('vmImgPrev'); if(src && im && yo === turno){ im.src = src; im.style.display = ''; } }).catch(() => {});
  }
  const hay = !!msg;
  document.getElementById('vmActs').innerHTML = `
    <button class="btn primary" ${hay ? '' : 'disabled'} onclick="vmCopiar(this)">${ICON.copy} Copiar mensaje</button>
    <button class="btn dark" ${hay ? '' : 'disabled'} onclick="vmCopiarImg(this)">${ICON.img} Copiar imagen</button>
    ${navigator.share ? `<button class="btn ghost" ${hay ? '' : 'disabled'} onclick="vmCompartir()">${ICON.share} Compartir</button>` : `<button class="btn ghost" ${hay ? '' : 'disabled'} onclick="vmBajarImg()">⬇️ Descargar imagen</button>`}`;
  document.getElementById('vmPdfBtn').disabled = !hay;
  // celular: abajo siempre a la mano
  const n = G.reduce((a, g) => a + g.items.length, 0);
  document.getElementById('vmBarra').innerHTML = `<span>${n ? `✓ ${n} ${n === 1 ? 'modelo elegido' : 'modelos elegidos'}` : 'Marcá los modelos que hay'}</span>
    <button class="btn primary" ${hay ? '' : 'disabled'} onclick="document.getElementById('vmWa').scrollIntoView({behavior:'smooth', block:'start'})">Ver mensaje ↓</button>
    <button class="btn ghost" ${hay ? '' : 'disabled'} onclick="vmPDF(this)">📄 PDF</button>`;
}
let turno = 0;
const bajar = (blob, nombre) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); };
// sin tildes: algunos navegadores no respetan el nombre del archivo si las lleva
const limpioNombre = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[\\/:*?"<>|]/g, '');

window.abrirVarios = function(){ armarModal(); pintar(); document.getElementById('vmModal').classList.add('show'); };
window.cerrarVarios = function(){ const m = document.getElementById('vmModal'); if(m) m.classList.remove('show'); };
window.vmCat = function(c){ vm.cat = c; guardar(); pintar(); };
window.vmP = function(pid){
  const p = getP(pid); if(!p) return;
  const algun = p.versiones.some(elegida);
  vm.sel = vm.sel.filter(id => !p.versiones.some(v => v.id === id));
  if(!algun) vm.sel.push(...p.versiones.map(v => v.id));
  guardar(); pintar();
};
window.vmV = function(vid){ const i = vm.sel.indexOf(vid); if(i >= 0) vm.sel.splice(i, 1); else vm.sel.push(vid); guardar(); pintar(); };
window.vmTodos = function(si){
  const ids = prods(vm.cat).flatMap(p => p.versiones.map(v => v.id));
  vm.sel = vm.sel.filter(id => !ids.includes(id)); if(si) vm.sel.push(...ids);
  guardar(); pintar();
};
window.vmLimpiar = function(){ vm.sel = []; guardar(); pintar(); };
window.vmOpt = function(k, v){ vm.opts[k] = !!v; guardar(); pintar(); };
window.vmCopiar = async function(btn){ const t = mensajeVarios(); if(!t) return; await copiarTexto(t); flash(btn, 'Copiado'); toast('Mensaje copiado — pegalo en WhatsApp', 'ok'); };
window.vmCopiarImg = async function(btn){
  if(!window.ClipboardItem || !navigator.clipboard || !navigator.clipboard.write){ toast('Este navegador no deja copiar imágenes. Usá Compartir o Descargar.', 'err'); return; }
  try{
    await navigator.clipboard.write([new ClipboardItem({'image/png': imagenVarios().then(f => { if(!f) throw new Error('sin foto'); return pngBlob(f); })})]);
    flash(btn, 'Copiada'); toast('Imagen copiada — pegala en WhatsApp con Ctrl+V', 'ok');
  }catch(e){ toast('No se pudo copiar la imagen', 'err'); }
};
window.vmBajarImg = async function(){ const f = await imagenVarios(); if(!f) return; bajar(await pngBlob(f), limpioNombre(titulo(elegidos()) + ' disponibles.png')); };
window.vmCompartir = async function(){
  const data = {text:mensajeVarios()};
  try{
    const f = await imagenVarios();
    if(f){ const file = new File([await pngBlob(f)], limpioNombre(titulo(elegidos()) + ' disponibles.png'), {type:'image/png'}); if(navigator.canShare && navigator.canShare({files:[file]})) data.files = [file]; }
    await navigator.share(data);
  }catch(e){ if(e && e.name !== 'AbortError') toast('No se pudo compartir', 'err'); }
};
window.vmPDF = async function(btn){
  if(!elegidos().length){ toast('Marcá al menos un modelo', 'err'); return; }
  const txt = btn.innerHTML; btn.disabled = true; btn.innerHTML = '⏳ Armando el catálogo…';
  try{
    const r = await pdfVarios();
    const file = new File([r.blob], limpioNombre(r.nombre), {type:'application/pdf'});
    window.__ultimoPDF = r;   // (para revisar)
    if(esMovil() && navigator.canShare && navigator.canShare({files:[file]})){
      try{ await navigator.share({files:[file]}); toast('📄 Catálogo listo', 'ok'); return; }
      catch(e){ if(e && e.name === 'AbortError') return; }
    }
    bajar(r.blob, limpioNombre(r.nombre));
    toast(`📄 Catálogo descargado (${r.hojas} ${r.hojas === 1 ? 'hoja' : 'hojas'}): mandalo por WhatsApp como documento`, 'ok');
  }catch(e){ console.error(e); toast('No se pudo hacer el catálogo', 'err'); }
  finally{ btn.disabled = false; btn.innerHTML = txt; }
};
document.addEventListener('keydown', e => { if(e.key === 'Escape') cerrarVarios(); });
// para revisar desde afuera
window.VariosModelos = {elegidos, mensajeVarios, imagenVarios, pdfVarios, estado:() => vm};
})();
