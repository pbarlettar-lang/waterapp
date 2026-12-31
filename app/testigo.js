/* Water App · Testigo prendido (bitácora del bote): qué luz del tablero prendió y en qué motor.
   - Se guarda como un Daño cuyo texto empieza por "Testigo prendido": así queda pendiente, avisa y se cotiza igual que los demás, sin nada nuevo en el servidor.
   - El código de error se guarda tal como sale en el tablero, uno por motor. No se dice qué significa: cambia según la marca.
   - Qué hacer con cada luz: íconos de motor de Garmin para Yamaha (GUIA), leído el 30 dic 2026. Es una orientación: manda el manual del motor. */
const TES = (() => {
  const GUIA = 'https://www8.garmin.com/manuals/webhelp/gpsmap8400-8600/EN-US/GUID-B8B0CDB1-3FD0-4101-AE5B-2272F1BBDEEA.html';
  const s = (d, c) => `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`, R = 'var(--coral)', G = 'var(--gold)';
  const MOTOR = '<path d="M9 5h5M11.500 5v3M7 8h8l2 3h2v7h-3l-2 1H9l-2-2H6V9zM3 10v6M3 13h3"/>'.replace('11.500', '11.5');
  /* clave: [nombre, en inglés, color, dibujo, qué hacer] */
  const L = {
    aceite: ['Presión de aceite', 'Oil pressure', R, '<path d="M4 11h9l6-3 1 1-5 8H6a2 2 0 01-2-2zM8 11V8M6 8h4M4 13L2 11"/><path d="M21 14v2"/>', 'Apaga el motor apenas sea seguro y revisa el nivel de aceite. No sigas navegando con ese motor así.'],
    temp: ['Temperatura', 'Overheating', R, '<path d="M10 14V5a2 2 0 014 0v9a4 4 0 11-4 0zM12 9v8M17 6h3M17 10h3"/>', 'Apaga el motor apenas sea seguro y mira si la entrada de agua está tapada. No sigas navegando con ese motor así.'],
    bateria: ['Batería', 'Battery', R, '<path d="M3 8h18v11H3zM6 8V5h3v3M15 8V5h3v3M6 13h4M14 13h4M16 11v4"/>', 'No apagues el motor: puede que no vuelva a prender. Regresa pronto a puerto y haz revisar la batería y sus conexiones.'],
    agua: ['Agua en el combustible', 'Water in fuel', G, '<path d="M12 3c3.500 4.500 5 7 5 9.500a5 5 0 01-10 0C7 10 8.500 7.500 12 3z"/><path d="M3 20c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0"/>'.replace(/\.500/g, '.5'), 'Apaga el motor apenas sea seguro y saca el agua del filtro como dice el manual. El agua en la gasolina puede dañar el motor.'],
    motor: ['Check engine', 'Check engine', G, MOTOR, 'Haz que lo revise un técnico cuanto antes. En algunos motores también prende cuando ya toca el mantenimiento.'],
    otro: ['Otro o no sé cuál es', 'Other or not sure', 'var(--sand)', '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 114 2c-1 .7-1.500 1.2-1.500 2.500M12 17v.01"/>'.replace(/(\.\d)00/g, '$1'), 'Tómale una foto y búscalo en el manual de tu motor antes de seguir. Si el motor suena o se siente raro, apágalo apenas sea seguro.']
  };
  const RE = /^(?:Testigo prendido|Warning light on): /, es = t => RE.test(t || ''), quita = t => String(t).replace(RE, '');
  const icono = () => { if (!P.testigo) P.testigo = MOTOR; };
  const codigo = (i, n) => `<label class="f"><span>Código de error</span>${n ? ` · <span>${n}</span>` : ''}<input class="in" data-tk="${i}" placeholder="Opcional" maxlength="30" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>`;
  /* se elige una luz; con varios motores, en cuál o cuáles */
  const campos = st => { const n = MOT.nombres(st);
    return `<div id="teC"><strong style="display:block;font-size:16px;margin-top:14px">¿Cuál luz prendió?</strong><div role="group" aria-label="¿Cuál luz prendió?" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:8px">${Object.keys(L).map(k => `<button type="button" class="cd" data-te="${k}" aria-pressed="false" style="padding:10px 4px;border:2px solid transparent;font:inherit;color:var(--sand);cursor:pointer;min-height:88px">${s(L[k][3], L[k][2])}<span style="display:block;margin-top:4px;font-weight:700;font-size:16px;line-height:1.2">${L[k][0]}</span></button>`).join('')}</div>
<div id="teQ" role="status"></div>${!n ? '<label class="f">¿En qué motor?<input class="in" name="tem" placeholder="Opcional. Ej. Babor" maxlength="30" autocomplete="off"></label>' : n.length < 2 ? '' : `<strong style="display:block;font-size:16px;margin-top:14px">¿En qué motor?</strong><div role="group" aria-label="¿En qué motor?" style="display:grid;grid-template-columns:repeat(${n.length === 3 ? 3 : 2},1fr);gap:8px;margin-top:8px">${n.map((x, i) => `<button type="button" class="ch" data-tm="${i}" aria-pressed="false" style="min-height:46px;justify-content:center">${x}</button>`).join('')}</div>`}<div id="teK">${codigo('')}</div><p class="mut" style="margin:6px 0 0;font-size:15px;line-height:1.4">Escríbelo tal como sale en el tablero. Lo que significa depende de la marca del motor.</p></div>`; };
  const montar = (q, st) => {
    /* un código por cada motor escogido; lo escrito no se pierde */
    const codigos = () => { const K = q.querySelector('#teK'), v = {}, n = MOT.nombres(st), on = [...q.querySelectorAll('[data-tm][aria-pressed=true]')].map(x => x.dataset.tm); K.querySelectorAll('[data-tk]').forEach(i => { v[i.dataset.tk] = i.value; }); K.innerHTML = on.length ? on.map(i => codigo(i, n[i])).join('') : codigo(''); K.querySelectorAll('[data-tk]').forEach((i, j) => { i.value = v[i.dataset.tk] || (!j && v['']) || ''; }); };
    const marca = (b, si) => { b.setAttribute('aria-pressed', si); if (b.dataset.te) b.style.borderColor = si ? 'var(--aqua)' : 'transparent'; else b.classList.toggle('on', si); };
    q.querySelectorAll('[data-te]').forEach(b => b.onclick = () => { q.querySelectorAll('[data-te]').forEach(x => marca(x, x === b)); q.querySelector('#teQ').innerHTML = `<div style="margin-top:10px;background:var(--ink2);border:1.5px solid ${L[b.dataset.te][2]};border-radius:8px;padding:12px 14px"><strong style="display:block">Qué hacer</strong><p style="margin:4px 0 0;font-size:16px;line-height:1.45">${L[b.dataset.te][4]}</p><p class="mut" style="margin:6px 0 0;font-size:15px;line-height:1.4"><span>Es una guía general: manda el manual de tu motor.</span>${b.dataset.te === 'otro' ? '' : ` <a href="${GUIA}" target="_blank" rel="noopener" style="color:var(--aqua)">Fuente: Garmin y Yamaha</a>`}</p></div>`; });
    q.querySelectorAll('[data-tm]').forEach(b => b.onclick = () => { marca(b, b.getAttribute('aria-pressed') !== 'true'); codigos(); });
  };
  /* el texto del registro, o '' si falta escoger la luz */
  const leer = (q, st, nota) => { const b = q.querySelector('[data-te][aria-pressed=true]'); if (!b) return ''; const en = window.WA_LANG === 'en', n = MOT.nombres(st), I = { Babor: 'Port', Centro: 'Center', Estribor: 'Starboard' };
    const cod = i => { const x = q.querySelector(`[data-tk="${i}"]`), v = x ? x.value.trim() : ''; return v && (en ? 'code ' : 'código ') + v; }, suelto = cod('');
    const m = n ? [...q.querySelectorAll('[data-tm][aria-pressed=true]')].map(x => { const y = n[+x.dataset.tm], c = cod(x.dataset.tm); return (en ? I[y] || y.replace('Motor', 'Engine') : y) + (c ? ` (${c})` : ''); }).join(en ? ' and ' : ' y ') : ((q.querySelector('[name=tem]') || {}).value || '').trim();
    return `${en ? 'Warning light on' : 'Testigo prendido'}: ${[L[b.dataset.te][en ? 1 : 0], m, suelto, (nota || '').trim()].filter(Boolean).join(' · ')}`.slice(0, 300); };
  return { campos, montar, leer, es, quita, icono };
})();
