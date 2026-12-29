/* Water App – lectura rápida: Crew y puntaje se leen de la base de datos (servidor-datos/) y no de la hoja.
   Nunca es obligatoria: sin pase, sin respuesta en 4 segundos o con cualquier duda, BASE.lee devuelve undefined y api() le pregunta a la hoja como siempre. */
const BASE = (() => {
  const FN = ['appCrew', 'appJuego', 'appCrewPersonas', 'appCrewSeguidores'], H = 36e5;
  let P = null, malo = 0, pide = null, za = 0;   // P: { k: a qué sesión pertenece, t: cuándo se pidió, url, pase, exp }; sin url = todavía no está prendida para esta persona
  const llave = () => String(S.token || '').slice(-12);
  const guardado = () => { if (!P) P = ls.get('wa_base', null); return P && P.k === llave() ? P : null; };
  const guarda = x => { P = x; ls.set('wa_base', x); };
  /* el pase se pide siempre por detrás: nadie espera por él. Se renueva cada 12 horas para que nunca se venza en uso */
  function renovar() {
    if (pide || !S.token) return; const k = llave();
    pide = api('appBasePase', S.token).then(r => { if (r && k === llave()) guarda(r.ok ? { k, t: Date.now(), url: r.url, pase: r.pase, exp: r.exp } : { k, t: Date.now() }); }).catch(() => { malo = Date.now() + 6e4; }).finally(() => { pide = null; });
  }
  /* los zarpes no están en la base (dicen cuándo alguien no está en su casa): se muestran los que ya había y se piden aparte a la hoja, máximo una vez por minuto */
  function zarpes(r) {
    r.zarpes = CREW.zarpes(); if (Date.now() - za < 6e4) return; za = Date.now(); const k = llave();
    api('appZarpes', S.token).then(z => { if (z && z.ok && k === llave()) { CREW.ponZarpes(z.zarpes, true); ZARPES.pinta(); } }).catch(() => { za = 0; });
  }
  async function lee(fn, args) {
    if (!FN.includes(fn) || !S.token || args[0] !== S.token || Date.now() < malo) return;
    const p = guardado(); if (!p || Date.now() - p.t > (p.url ? 12 : 1) * H) renovar();
    if (!p || !p.url || p.exp < Date.now()) return;
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 4000);
    try {
      const r = await (await fetch(p.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ pase: p.pase, fn, args: args.slice(1) }), signal: ac.signal })).json();
      if (Date.now() < malo) return;   // mientras contestaba, un cambio no alcanzó a llegar a la base
      if (r.r) { if (fn === 'appCrew' && r.r.ok && !args[1] && !args[2]) zarpes(r.r); return r.r; }
      if (r.pase) { guarda({ k: p.k, t: 0 }); renovar(); } else malo = Date.now() + (r.vieja ? 10 : 1) * 6e4;
    } catch (e) { malo = Date.now() + 6e4; } finally { clearTimeout(t); }
  }
  /* la hoja guardó un cambio pero no logró pasarlo a la base: por 10 minutos se lee de la hoja, para que nadie deje de ver lo que acaba de hacer */
  const atrasada = () => { malo = Date.now() + 6e5; };
  return { lee, atrasada, salir: () => { guarda(null); malo = 0; za = 0; } };
})();
