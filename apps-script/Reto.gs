/**
 * Water App – Daily challenge: una pregunta al día y la racha de días seguidos (app/reto.js).
 *
 * Pestaña "Reto diario" (se crea sola): un renglón por persona, no uno por respuesta, para que siempre se lea rápido.
 *   "Primer día": número de día (juegoDia_). "Días": una letra por día desde ahí: S acertó, N falló, - no respondió.
 * Puntos: acertar 2, responder sin acertar 1, y 5 más por cada 7 días seguidos. La racha cuenta responder, no acertar.
 * El total no se guarda: retoJuego_ lo calcula para Juego.gs.
 * Sin señal, la app guarda la respuesta y la manda después: se aceptan los últimos RETO_VIEJO días, nunca uno futuro ni uno ya respondido.
 * El celular dice si acertó. Mientras el reto dé pocos puntos eso basta; si llega a dar premios por sí solo, calificar aquí.
 *
 * API (lista "permitidas" de WhatsApp.gs): appReto.
 */
const RETO_PUNTOS = { si: 2, no: 1, semana: 5 }, RETO_VIEJO = 7;
const retoHoja_ = () => hoja_('Reto diario', ['Código', 'Primer día', 'Días', 'Última respuesta']);
const retoFilas_ = sh => { const n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, 4).getValues(); };

/** resp: [[día, id de la pregunta, 1 o 0], …]. Guarda lo que falte y devuelve la historia: { desde, d }. */
function appReto(token, resp) {
  return conSesion_(token, u => {
    const yo = String(u.codigo), hoy = juegoDia_(Date.now());
    const R = (Array.isArray(resp) ? resp : []).slice(0, 10).filter(p => Array.isArray(p) && Number.isInteger(p[0]) && p[0] <= hoy && p[0] > hoy - RETO_VIEJO).sort((a, b) => a[0] - b[0]);
    const mia = F => F.findIndex(r => String(r[0]) === yo), sale = r => ({ ok: true, hoy: hoy, desde: r ? Number(r[1]) : 0, d: r ? String(r[2]) : '' });
    if (!R.length) { const F = retoFilas_(retoHoja_()), i = mia(F); return sale(F[i]); }
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const sh = retoHoja_(), F = retoFilas_(sh), i = mia(F), m = {};
      if (i >= 0) String(F[i][2]).split('').forEach((c, k) => { if (c !== '-') m[Number(F[i][1]) + k] = c; });
      R.forEach(p => { if (!m[p[0]]) m[p[0]] = p[2] ? 'S' : 'N'; });
      const D = Object.keys(m).map(Number), a = Math.min.apply(null, D), b = Math.max.apply(null, D); let d = ''; for (let x = a; x <= b; x++) d += m[x] || '-';
      const fila = [yo, a, d, hoy_()]; if (i >= 0) sh.getRange(i + 2, 1, 1, 4).setValues([fila]); else sh.appendRow(fila);
      SpreadsheetApp.flush(); return sale(fila);
    } finally { lock.releaseLock(); }
  });
}

/** Lo llama juegoTodos_: un aporte por día respondido. pon(código, { k, n, f, a }); a: días seguidos, solo cuando completa una semana. */
function retoJuego_(pon) {
  retoFilas_(retoHoja_()).forEach(r => {
    let n = 0; String(r[2]).split('').forEach((c, k) => {
      if (c === '-') { n = 0; return; } n++; const sem = n % 7 === 0;
      const e = { k: 'reto', n: (c === 'S' ? RETO_PUNTOS.si : RETO_PUNTOS.no) + (sem ? RETO_PUNTOS.semana : 0), f: (Number(r[1]) + k) * 864e5 + 18e6 }; if (sem) e.a = n; pon(String(r[0]), e);
    });
  });
}
