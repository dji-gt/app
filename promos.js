/* ============================================================
   Promociones con fecha (las usan "Precios para las mesas" y "Mensajes").
   - Solo valen entre "desde" y "hasta" (fecha de cada equipo). Al pasar "hasta"
     todo vuelve solo al precio normal: no hay que cambiar nada.
   - Cada producto: m = versión en Mensajes · t = tarjeta de las mesas
     (k = lado de la tarjeta, si tiene 2 modelos) · v = nombre de la versión en la tarjeta
     · antes = precio normal (PVP) · ahora = precio de la promoción.
   ============================================================ */
(function(){
  "use strict";
  // Ahora no hay promociones. (Black Friday 2026 terminó: del 27 al 30 de noviembre.)
  // Para una nueva: {nombre, desde:"AAAA-MM-DD", hasta:"AAAA-MM-DD", items:[{m, t, k, v, antes, ahora}]}
  const PROMOS = [];

  const dos = n => String(n).padStart(2, "0");
  const Promo = {
    lista: PROMOS,
    // la fecha de hoy en este equipo (AAAA-MM-DD); las pruebas la pueden cambiar
    hoy(){ const d = new Date(); return d.getFullYear() + "-" + dos(d.getMonth() + 1) + "-" + dos(d.getDate()); },
    actual(){ const h = Promo.hoy(); return PROMOS.find(p => h >= p.desde && h <= p.hasta) || null; },
    _de(x, p){ return x ? {nombre:p.nombre, hasta:p.hasta, antes:x.antes, ahora:x.ahora} : null; },
    // versión de Mensajes (id) → {nombre, hasta, antes, ahora} o null
    version(id){ const p = Promo.actual(); return p ? Promo._de(p.items.find(x => x.m === id), p) : null; },
    // versión de una tarjeta de las mesas (tarjeta, lado, nombre de la versión)
    tarjeta(tid, k, nombre){
      const p = Promo.actual(); if(!p) return null;
      return Promo._de(p.items.find(x => x.t === tid && (x.k || 0) === (k || 0) && x.v.test(String(nombre || ""))), p);
    },
    // "lunes 30 de noviembre"
    fechaTexto(f){
      const [y, m, d] = String(f).split("-").map(Number);
      return new Date(y, m - 1, d).toLocaleDateString("es-GT", {weekday:"long", day:"numeric", month:"long"}).replace(",", "");
    }
  };
  window.Promo = Promo;
})();
