/* Water App · Aprende: cursos cortos, examen y estrellas, y el top (#/aprende).
   Usa ic, esc, ls, api, cab, toast, track y S de index.html. Los textos en inglés van en /i18n-en.js.
   Para agregar un curso: súmalo a CURSOS aquí y su id a CURSOS_IDS en apps-script/Cursos.gs.
   En cada pregunta la primera respuesta es la correcta; en pantalla salen en desorden. */
const APRENDE = (() => {
  const N_EXAMEN = 5;
  const estrellasPor = ok => Math.max(0, ok - 2);   // 3 de 5 = 1 estrella, 4 = 2, 5 = 3

  /* ---------- dibujos ---------- */
  const cielo = '#bfe6f2', mar = '#1f94bd', mar2 = '#14708f', arena = '#ecd9b0', tinta = '#10303d', coral = '#f5797c';
  const dib = (alt, k) => `<svg viewBox="0 0 320 180" role="img" aria-label="${alt}" style="display:block;width:100%;border-radius:18px;background:${cielo}">${k}</svg>`;
  const agua = (y, c) => `<path d="M0 ${y}q20-9 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V180H0z" fill="${c}"/>`;
  const gente = (x, y, c) => `<circle cx="${x}" cy="${y - 17}" r="7" fill="#8a5a3c"/><path d="M${x - 9} ${y + 6}v-9a9 9 0 0118 0v9z" fill="${c}"/>`;
  const lancha = (x, y, k) => `<g transform="translate(${x} ${y})">${k || ''}<path d="M-74 0H80C74 20 58 30 40 30H-58C-66 30-72 18-74 0z" fill="#fff"/><path d="M-72 8H77L73 16H-69z" fill="${coral}"/></g>`;
  const chalecos = [-44, -16, 12, 40].map(x => gente(x, -4, '#ff8a3c')).join('');
  const bandera = (x, c, signo) => `<path d="M${x} 40v108" stroke="${tinta}" stroke-width="5" stroke-linecap="round"/><path d="M${x + 2} 42q16-9 32 0t32 0v38q-16 9-32 0t-32 0z" fill="${c}"/>${signo}`;

  const D = {
    muelle: dib('Gente haciendo fila en un muelle junto a una lancha', `${agua(118, mar)}<path d="M0 98h138v10H0zM16 108h9v60h-9zM66 108h9v60h-9zM116 108h9v60h-9z" fill="#a9764a"/>${gente(30, 92, '#22b5e3')}${gente(64, 92, coral)}${gente(98, 92, '#7cab3f')}${lancha(232, 112)}<path d="M150 60h30M172 51l10 9-10 9" fill="none" stroke="${tinta}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>${agua(144, mar2)}`),
    chaleco: dib('Chaleco salvavidas naranja abrochado', `${agua(140, mar)}<path d="M118 30c0 22 14 34 26 36v84h-40c-6 0-10-4-10-10V66c0-18 8-32 24-36zM202 30c0 22-14 34-26 36v84h40c6 0 10-4 10-10V66c0-18-8-32-24-36z" fill="#ff8a3c"/><path d="M144 66v84M176 66v84" stroke="#d9641c" stroke-width="3"/><path d="M94 92h132M94 122h132" stroke="${tinta}" stroke-width="8"/><rect x="146" y="84" width="28" height="16" rx="4" fill="#fff"/><rect x="146" y="114" width="28" height="16" rx="4" fill="#fff"/><path d="M104 58h22M194 58h22" stroke="#fff" stroke-width="6"/>`),
    bordo: dib('Todos con chaleco dentro de la lancha', `<circle cx="270" cy="40" r="18" fill="#ffd666"/>${agua(120, mar)}${lancha(156, 110, chalecos)}${agua(142, mar2)}`),
    banderas: dib('Banderas verde, amarilla y roja en la playa', `<path d="M0 104h320v76H0z" fill="${mar}"/><path d="M0 132q80-18 160 0t160 0v48H0z" fill="${arena}"/>${bandera(38, '#58b947', '')}${bandera(132, '#ffd02e', '')}${bandera(226, '#e5484d', '')}`),
    corriente: dib('Vista desde arriba: la corriente va mar adentro y la salida es nadar paralelo a la playa', `<path d="M0 0h320v142H0z" fill="${mar}"/><path d="M0 136q80-12 160 0t160 0v44H0z" fill="${arena}"/><path d="M136 138c4-40-6-74-18-138h84c-12 64-22 98-18 138z" fill="${mar2}"/><g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"><path d="M14 104q14-9 28 0t28 0 28 0M222 104q14-9 28 0t28 0 28 0M10 74q14-9 28 0t28 0 28 0M226 74q14-9 28 0t28 0 28 0"/></g><path d="M160 118V92M151 100l9-10 9 10M160 40V16M151 25l9-10 9 10" fill="none" stroke="${coral}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="160" cy="64" r="8" fill="#ffd9b8" stroke="${tinta}" stroke-width="2"/><path d="M174 64h62M226 54l12 10-12 10M252 80l-22 44M226 110l3 15 14-6" fill="none" stroke="#c9f58a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
    ayuda: dib('Radio en el canal 16 y teléfono marcando 146', `${agua(146, mar)}<path d="M98 26v26" stroke="${tinta}" stroke-width="7" stroke-linecap="round"/><rect x="62" y="48" width="72" height="104" rx="12" fill="${tinta}"/><rect x="72" y="60" width="52" height="34" rx="5" fill="#c9f58a"/><text x="98" y="86" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="800" font-size="26" fill="${tinta}">16</text><path d="M78 110h40M78 122h40M78 134h40" stroke="#5d7f8c" stroke-width="4" stroke-linecap="round"/><rect x="190" y="30" width="70" height="122" rx="13" fill="#fff" stroke="${tinta}" stroke-width="5"/><text x="225" y="86" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="800" font-size="30" fill="${tinta}">146</text><circle cx="225" cy="122" r="14" fill="#58b947"/>`)
  };

  /* ---------- cursos ---------- */
  const CURSOS = [{
    id: 'seguro', titulo: 'Seguro en el agua', sub: '6 lecciones · 3 minutos', portada: 'bordo',
    lecciones: [
      ['muelle', 'Antes de subir', 'Sal solo desde un muelle autorizado. Si va más gente de la permitida, no te subas. Y cuéntale a alguien en tierra a qué hora vuelves.'],
      ['chaleco', 'Chaleco puesto', 'Abrochado durante todo el recorrido, desde que subes hasta que bajas. Tenerlo cerca no basta.'],
      ['bordo', 'Ya a bordo', 'Hazle caso a la tripulación y deja el alcohol para tierra. No te lances al agua cerca de otras lanchas, aunque estén quietas.'],
      ['banderas', 'Mira la bandera', 'Verde: mar en calma. Amarilla: entra con precaución. Roja: no entres al agua. Si hay rayos, sal del agua y de la playa.'],
      ['corriente', 'Si la corriente te lleva', 'No nades contra ella. Mantén la calma, nada paralelo a la playa y, cuando salgas, vuelve en diagonal. Si no puedes, flota y pide ayuda con los brazos.'],
      ['ayuda', 'Pide ayuda', 'Guardacostas contesta en el 146 y en el canal 16 del radio. Si alguien se ahoga, busca al salvavidas y lánzale algo que flote. No te metas sin flotador.']
    ],
    preguntas: [
      ['Llegas al muelle y la lancha va con más gente de la permitida. ¿Qué haces?', ['No me subo', 'Me subo si el viaje es corto', 'Me subo si tengo chaleco'], 'El sobrecupo pone en riesgo a todos, aunque el viaje sea corto.'],
      ['¿Cuándo te quitas el chaleco en la lancha?', ['Cuando ya me bajé', 'Cuando el mar está en calma', 'Cuando ya se ve la playa'], 'El chaleco va puesto durante todo el recorrido.'],
      ['¿Desde dónde debes salir en lancha?', ['Desde un muelle autorizado', 'Desde donde cobren menos', 'Desde cualquier playa'], 'La DIMAR pide salir solo desde los muelles habilitados.'],
      ['Hay una lancha fondeada, quieta. ¿Te lanzas al agua a su lado?', ['No, puede ser peligroso', 'Sí, porque está quieta', 'Sí, si sé nadar bien'], 'La DIMAR pide no lanzarse cerca de lanchas, en movimiento o fondeadas.'],
      ['La bandera de la playa está roja. ¿Qué haces?', ['No entro al agua', 'Entro solo hasta la cintura', 'Entro con un flotador'], 'Roja es restricción total: viento muy fuerte y olas grandes.'],
      ['¿Qué significa la bandera amarilla?', ['Hay que tener precaución', 'El mar está en calma', 'La playa está cerrada'], 'Amarilla: brisa y olas moderadas. Se entra con cuidado.'],
      ['Una corriente te lleva mar adentro. ¿Hacia dónde nadas?', ['Paralelo a la playa', 'Derecho hacia la playa', 'Mar adentro, con la corriente'], 'La corriente es angosta: de lado sales de ella sin agotarte.'],
      ['¿A qué número llamas si hay una emergencia en el mar?', ['146', '110', '119'], 'El 146 es la línea de Guardacostas de la Armada de Colombia.'],
      ['¿En qué canal del radio se pide auxilio?', ['Canal 16', 'Canal 6', 'Canal 60'], 'El canal 16 de VHF es el de llamada y emergencias.'],
      ['Alguien se está ahogando y no hay salvavidas. ¿Qué haces primero?', ['Le lanzo algo que flote y pido ayuda', 'Me lanzo a sacarlo', 'Espero a que salga solo'], 'Quien entra sin flotador puede terminar ahogándose también.']
    ],
    fuentes: 'DIMAR: recomendaciones de temporada 2026-2027 y Resolución 0094 de 2020 (banderas). NOAA: corrientes de resaca.'
  }];
  const curso = id => CURSOS.find(c => c.id === id);

  /* ---------- estrellas: se guardan en el celular y en la cuenta ---------- */
  const clave = () => 'wa_estrellas_' + (S.datos && S.datos.usuario.codigo || '');
  const mias = () => ls.get(clave(), {});            // { idCurso: aciertos }
  const de = id => estrellasPor(mias()[id] || 0);
  const total = () => CURSOS.reduce((n, c) => n + de(c.id), 0);
  let NUBE = null, tabTop = 'cap';
  async function sincronizar() {
    try {
      const r = await api('appCursos', S.token); if (!r || !r.ok) return;
      const m = mias(); let faltan = 0;
      for (const c of CURSOS) {
        const a = m[c.id] || 0, b = r.mios[c.id] || 0;
        if (a > b && estrellasPor(a)) { const g = await api('appExamen', S.token, c.id, a); if (g && g.ok) faltan++; }
        m[c.id] = Math.max(a, b);
      }
      ls.set(clave(), m);
      NUBE = faltan ? await api('appCursos', S.token) : r;
    } catch (e) { /* sin señal: quedan en el celular y se envían después */ }
  }

  /* ---------- piezas ---------- */
  const estrella = (t, on, cls) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" aria-hidden="true"${cls ? ` class="${cls}"` : ''}><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z" fill="${on ? '#f5c451' : '#555'}"/></svg>`;
  const fila = (n, t, cls) => `<span role="img" aria-label="${n} de 3 estrellas" style="display:inline-flex;gap:${t > 30 ? 10 : 3}px">${[0, 1, 2].map(i => estrella(t, i < n, cls && i < n ? cls : '')).join('')}</span>`;
  const css = document.createElement('style');
  css.textContent = `.apOp{display:block;width:100%;text-align:left;background:var(--card);border:2px solid transparent;border-radius:16px;padding:15px 16px;min-height:56px;font-size:17px;font-weight:600;line-height:1.3;color:var(--sand);cursor:pointer}
.apOp:disabled{cursor:default;opacity:.55}.apOp.si{border-color:var(--lime);opacity:1}.apOp.no{border-color:var(--red);opacity:1}
.apSeg{display:flex;gap:5px;flex:1}.apSeg i{flex:1;height:7px;border-radius:9px;background:#4a4a4a}.apSeg i.on{background:var(--aqua)}
.apPop{animation:apPop .5s cubic-bezier(.3,1.6,.5,1) both}.apPop:nth-child(2){animation-delay:.18s}.apPop:nth-child(3){animation-delay:.36s}
@keyframes apPop{from{transform:scale(0) rotate(-40deg)}to{transform:none}}@media (prefers-reduced-motion:reduce){.apPop{animation:none}}`;
  document.head.appendChild(css);
  const barra = (i, n) => `<header class="top" style="gap:14px"><button class="ib back" id="apAtras" aria-label="Volver">${ic('back')}</button><span class="apSeg" role="img" aria-label="${i + 1} de ${n}">${Array.from({ length: n }, (_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span></header>`;
  const tabs = t => `<div role="tablist" class="row" style="background:var(--card);border-radius:999px;padding:4px;gap:0;margin-bottom:16px">${[['', 'Cursos'], ['top', 'Top']].map(x => `<a role="tab" aria-selected="${t === x[0]}" class="ch ${t === x[0] ? 'on' : ''}" href="#/aprende${x[0] ? '/' + x[0] : ''}" style="flex:1;justify-content:center;border:none">${x[1]}</a>`).join('')}</div>`;

  /* ---------- pantallas ---------- */
  const lista = () => `${cab('Aprende', 'herramientas', `<span class="row" style="gap:6px;font-weight:800;font-size:18px">${estrella(24, true)}<span>${total()}</span></span>`)}<div class="pad">${tabs('')}<div class="list">
${CURSOS.map(c => `<a class="cd" href="#/aprende/${c.id}" style="display:block;padding:0;overflow:hidden;color:var(--sand);text-decoration:none">${D[c.portada].replace('border-radius:18px', 'border-radius:0')}<span class="row" style="padding:14px 16px;justify-content:space-between"><span><strong style="display:block;font-size:19px">${c.titulo}</strong><span class="mut" style="font-size:14px">${c.sub}</span></span>${fila(de(c.id), 24)}</span></a>`).join('')}</div>
<p class="mut" style="font-size:13px;line-height:1.45;margin:16px 0 0">Son cursos para aprender. No reemplazan una licencia ni un certificado oficial.</p></div>`;

  const top = () => {
    const l = NUBE && NUBE.top ? NUBE.top.filter(x => tabTop === 'todos' || x.cap) : null;
    const filas = !l ? `<div class="empty" id="apVacio">Cargando el top…</div>` : !l.length ? `<div class="empty">Aún no hay nadie aquí.<br><span>Haz un curso y estrena el top.</span></div>`
      : `<div class="list" style="gap:8px">${l.slice(0, 20).map(x => { const pos = 1 + l.filter(y => y.estrellas > x.estrellas).length; return `<div class="cd row" style="padding:10px 14px;gap:12px;border:2px solid ${x.yo ? 'var(--aqua)' : 'transparent'}"><span class="disp" style="width:30px;text-align:center;font-size:${pos < 4 ? 24 : 17}px;color:${pos < 4 ? 'var(--gold)' : 'var(--muted)'}">${pos}</span><span style="flex:1;min-width:0"><strong translate="no" style="display:block;overflow-wrap:anywhere">${esc(x.nombre)}</strong>${tabTop === 'todos' && x.cap ? '<span class="mut" style="font-size:13px">Capitán</span>' : ''}</span><span class="row" style="gap:5px;font-weight:800;font-size:17px">${x.estrellas}${estrella(20, true)}</span></div>`; }).join('')}</div>`;
    const vis = !!(NUBE && NUBE.visible);
    return `${cab('Aprende', 'herramientas')}<div class="pad">${tabs('top')}
<div class="row" style="gap:8px;margin-bottom:14px">${[['cap', 'Capitanes'], ['todos', 'Todos']].map(x => `<button class="ch ${tabTop === x[0] ? 'on' : ''}" data-top="${x[0]}" aria-pressed="${tabTop === x[0]}">${x[1]}</button>`).join('')}</div>
${filas}
${NUBE ? `<button class="cd row" id="apVis" role="switch" aria-checked="${vis}" style="width:100%;margin-top:16px;border:none;color:inherit;text-align:left;cursor:pointer;gap:12px"><span style="flex:1"><strong style="display:block">Aparecer en el top</strong><span class="mut" style="font-size:14px">${vis ? 'Todos en la app ven tu nombre y tus estrellas.' : 'Ahora nadie ve tu nombre.'}</span></span><span aria-hidden="true" style="width:52px;height:30px;border-radius:99px;background:${vis ? 'var(--lime)' : '#666'};padding:3px;display:flex;justify-content:${vis ? 'flex-end' : 'flex-start'}"><i style="width:24px;height:24px;border-radius:50%;background:#fff"></i></span></button>` : ''}
<p class="mut" style="font-size:13px;line-height:1.45;margin:14px 0 0">Las estrellas muestran lo aprendido en los cursos, no la experiencia en el mar.</p></div>`;
  };

  let E = null;   // curso abierto: { id, paso, ex: { q, i, ok, elegida } }
  const mezclar = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const nuevoExamen = c => ({ i: 0, ok: 0, elegida: null, q: mezclar(c.preguntas).slice(0, N_EXAMEN).map(p => ({ t: p[0], ops: mezclar(p[1]), ok: p[1][0], por: p[2] })) });

  const leccion = c => { const l = c.lecciones[E.paso], n = c.lecciones.length, fin = E.paso === n - 1; return `${barra(E.paso, n)}<div class="pad">${D[l[0]]}
<h1 class="t" style="margin:20px 0 10px">${l[1]}</h1><div style="font-size:18px;line-height:1.5">${l[2].split(/(?<=[.?]) /).map(f => `<p style="margin:0 0 8px">${f}</p>`).join('')}</div>
<button class="btn w" id="apSig" style="margin-top:14px;min-height:54px;font-size:15px">${fin ? 'Hacer el examen' : 'Siguiente'}</button>
${fin ? `<details class="det" style="margin-top:12px"><summary>Fuentes</summary><p class="mut" style="margin:0;font-size:14px;line-height:1.5">${c.fuentes}</p></details>` : ''}</div>`; };

  const pregunta = () => { const x = E.ex, q = x.q[x.i], r = x.elegida; return `${barra(x.i, N_EXAMEN)}<div class="pad">
<h1 style="margin:10px 0 18px;font-size:23px;line-height:1.3">${q.t}</h1><div class="list" style="gap:10px">${q.ops.map((o, k) => `<button class="apOp ${r == null ? '' : o === q.ok ? 'si' : k === r ? 'no' : ''}" data-op="${k}" ${r == null ? '' : 'disabled'}>${o}</button>`).join('')}</div>
<div aria-live="polite">${r == null ? '' : `<p style="margin:18px 0 0;font-size:17px;line-height:1.45"><strong style="display:block;color:${q.ops[r] === q.ok ? 'var(--lime)' : 'var(--coral)'}">${q.ops[r] === q.ok ? '¡Correcto!' : 'No era esa.'}</strong><span>${q.por}</span></p>`}</div>
${r == null ? '' : `<button class="btn w" id="apSig" style="margin-top:18px;min-height:54px;font-size:15px">${x.i === N_EXAMEN - 1 ? 'Ver mis estrellas' : 'Siguiente'}</button>`}</div>`; };

  const resultado = () => { const n = estrellasPor(E.ex.ok); return `<div class="pad" style="text-align:center;padding-top:calc(56px + env(safe-area-inset-top))"><div>${fila(n, 78, 'apPop')}</div>
<h1 class="t" style="margin:26px 0 8px;font-size:30px">${['¡Casi!', '¡Buen comienzo!', '¡Muy bien!', '¡Perfecto!'][n]}</h1><p style="margin:0;font-size:18px">${E.ex.ok} de ${N_EXAMEN} correctas</p>
<p class="mut" style="margin:10px 0 26px;font-size:16px;line-height:1.45">${n === 3 ? 'Ganaste todas las estrellas de este curso.' : n ? 'Repite el examen cuando quieras: cuenta tu mejor resultado.' : 'Con 3 correctas ganas tu primera estrella.'}</p>
<div class="list">${n < 3 ? `<button class="btn w" id="apOtra" style="min-height:54px;font-size:15px">Repetir el examen</button>` : ''}<a class="btn w ${n < 3 ? 'sec' : ''}" href="#/aprende/top" style="min-height:54px;font-size:15px">Ver el top</a><a href="#/aprende" style="padding:12px;color:var(--sand)">Volver a los cursos</a></div></div>`; };

  const abierto = arg => arg === 'top' || !!curso(arg);   // aquí se esconde la burbuja del Capitán: taparía los botones
  const vista = arg => {
    const c = curso(arg);
    if (!c) { E = null; return arg === 'top' ? top() : lista(); }
    if (!E || E.id !== arg) E = { id: arg, paso: 0, ex: null };
    return !E.ex ? leccion(c) : E.ex.i < N_EXAMEN ? pregunta() : resultado();
  };
  const montar = arg => {
    const c = curso(arg), pintar = subir => { $('#aprende').innerHTML = vista(arg); montar(arg); if (subir !== false) window.scrollTo(0, 0); };
    if (!c) {
      const aqui = () => location.hash.replace(/^#\/?/, '') === (arg ? 'aprende/' + arg : 'aprende');
      const eventos = () => {
        document.querySelectorAll('[data-top]').forEach(b => b.onclick = () => { tabTop = b.dataset.top; $('#aprende').innerHTML = vista(arg); eventos(); });
        const v = $('#apVis'); if (v) v.onclick = async () => { v.disabled = true;
          try { const r = await api('appCursosVisible', S.token, !NUBE.visible); if (!r.ok) throw new Error(r.error); NUBE = await api('appCursos', S.token); } catch (e) { toast(e.message); }
          if (aqui()) { $('#aprende').innerHTML = vista(arg); eventos(); } };
      };
      eventos();
      sincronizar().then(() => { if (!aqui()) return; if (NUBE || arg !== 'top') { $('#aprende').innerHTML = vista(arg); eventos(); } else { const v = $('#apVacio'); if (v) v.textContent = 'No pudimos cargar el top. Revisa tu señal.'; } });
      return;
    }
    const at = $('#apAtras'); if (at) at.onclick = () => { if (E.ex) { E.ex = null; pintar(); } else if (E.paso) { E.paso--; pintar(); } else location.hash = '#/aprende'; };
    document.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { const x = E.ex, q = x.q[x.i]; if (x.elegida != null) return; x.elegida = +b.dataset.op; if (q.ops[x.elegida] === q.ok) x.ok++; pintar(false); const s = $('#apSig'); s.focus({ preventScroll: true }); s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    const s = $('#apSig'); if (s) s.onclick = () => {
      if (!E.ex) { if (E.paso < c.lecciones.length - 1) E.paso++; else E.ex = nuevoExamen(c); return pintar(); }
      E.ex.i++; E.ex.elegida = null;
      if (E.ex.i === N_EXAMEN) { const m = mias(); if (E.ex.ok > (m[c.id] || 0)) { m[c.id] = E.ex.ok; ls.set(clave(), m); } track('examen', c.id + ' ' + E.ex.ok + '/' + N_EXAMEN); sincronizar(); }
      pintar();
    };
    const o = $('#apOtra'); if (o) o.onclick = () => { E.ex = nuevoExamen(c); pintar(); };
  };
  return { vista, montar, abierto, total, estrella };
})();
