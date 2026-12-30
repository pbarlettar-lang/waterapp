/* Water App – lectura rápida: Crew, el puntaje y (cuando se prenda la etapa 2) mapa, rutas, cursos y mar se leen de la base de datos (servidor-datos/) y no de la hoja.
   Nunca es obligatoria: sin pase, sin respuesta en 4 segundos o con cualquier duda, BASE.lee devuelve undefined y api() le pregunta a la hoja como siempre. */
const BASE = (() => {
  const FN = ['appCrew', 'appJuego', 'appCrewPersonas', 'appCrewSeguidores', 'appJuegoTabla', 'appPuntos', 'appRutas', 'appRuta', 'appCursos', 'appMar'], H = 36e5;
  const solo = {}, completa = { appPuntos: r => PUNTOS.completa(r), appRutas: r => TRAZOS.completa(r) }; let hoja = '';   // solo: consultas que por ahora contesta la hoja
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
  /* a los administradores les falta lo que nunca sale de la hoja (nombre completo, qué reportaron): el mapa se pinta ya, y eso llega después */
  function falta(fn) {
    const k = llave(); hoja = fn; const p = api(fn, S.token); hoja = '';   // api llama a lee de una vez: con hoja puesta, esta va a la hoja
    p.then(r => { if (r && r.ok && k === llave()) completa[fn](r); }).catch(() => {});
  }
  async function lee(fn, args) {
    if (hoja === fn || Date.now() < (solo[fn] || 0) || (fn === 'appMar' && args[1])) return;
    if (!FN.includes(fn) || !S.token || args[0] !== S.token || Date.now() < malo) return;
    const p = guardado(); if (!p || Date.now() - p.t > (p.url ? 12 : 1) * H) renovar();
    if (!p || !p.url || p.exp < Date.now()) return;
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 4000);
    try {
      const r = await (await fetch(p.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ pase: p.pase, fn, args: args.slice(1) }), signal: ac.signal })).json();
      if (Date.now() < malo) return;   // mientras contestaba, un cambio no alcanzó a llegar a la base
      if (r.r) { if (fn === 'appCrew' && r.r.ok && !args[1] && !args[2]) zarpes(r.r); if (r.r.parcial) { delete r.r.parcial; setTimeout(falta, 0, fn); } return r.r; }
      if (r.solo) { if (fn !== 'appRuta') solo[fn] = Date.now() + 6e5; return; }
      if (r.pase) { guarda({ k: p.k, t: 0 }); renovar(); } else malo = Date.now() + (r.vieja ? 10 : 1) * 6e4;
    } catch (e) { malo = Date.now() + 6e4; } finally { clearTimeout(t); }
  }
  /* la hoja guardó un cambio pero no logró pasarlo a la base: por 10 minutos se lee de la hoja, para que nadie deje de ver lo que acaba de hacer */
  const atrasada = () => { malo = Date.now() + 6e5; };
  return { lee, atrasada, salir: () => { guarda(null); malo = 0; za = 0; for (const k in solo) delete solo[k]; } };
})();
