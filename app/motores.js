/* Water App · Horas de los motores y próximo mantenimiento (bitácora del bote).
   - Hasta 4 motores. De cada uno: las horas de hoy (h) y a cuántas horas le toca el próximo mantenimiento (p).
   - Las ponen el dueño y el capitán en #/bitacora/motor-ID; también suben solas al anotar horas, y al anotar un mantenimiento se corre el próximo (apps-script/BitacoraBote.gs). */
const MOT = (() => {
  const CERCA = 15, num = 'type="number" inputmode="decimal" min="0" step="any"';
  const nombre = (i, n) => n < 2 ? 'Motor' : (n === 2 ? ['Babor', 'Estribor'] : n === 3 ? ['Babor', 'Centro', 'Estribor'] : ['Motor 1', 'Motor 2', 'Motor 3', 'Motor 4'])[i];
  const red = x => Math.round(x * 10) / 10, falta = x => x.p == null ? null : red(x.p - x.h);
  const PREG = '¿Cuántos motores tiene?', sabe = s => !!(s && s.motOk);   // hasta que alguien lo diga, siempre se pregunta
  const chips = (n, k) => `<div role="group" aria-label="${PREG}" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px">${[1, 2, 3, 4].map(x => `<button type="button" class="ch${x === n ? ' on' : ''}" ${k}="${x}" aria-pressed="${x === n}" style="min-height:46px;justify-content:center;font-size:18px">${x}</button>`).join('')}</div>`;
  const dice = f => f == null ? 'Falta poner el próximo mantenimiento' : f <= 0 ? 'Ya le toca el mantenimiento' : f === 1 ? 'Falta 1 hora para el mantenimiento' : `Faltan ${f} horas para el mantenimiento`;
  const color = f => f == null ? 'var(--muted)' : f <= 0 ? 'var(--coral)' : f <= CERCA ? 'var(--gold)' : 'var(--lime)';
  const lista = s => s.mot || (s.horas ? [{ h: s.horas, p: s.ultimoAceite + s.intervalo }] : []);
  /* en la pantalla del bote, para el dueño y el capitán */
  function tarjeta(b, s) {
    const m = lista(s), n = m.length, cerca = m.some(x => falta(x) != null && falta(x) <= CERCA);
    return `<a class="cd lnk" href="#/bitacora/motor-${esc(b.ref)}" style="margin-top:10px;align-items:center;min-height:60px${cerca ? ';border-left:4px solid var(--gold)' : ''}">${ic('wrench', cerca ? 'var(--gold)' : 'var(--lime)')}<span style="flex:1;min-width:0"><strong style="display:block">Horas de los motores</strong>${n ? m.map((x, i) => `<span style="display:block;font-size:16px;line-height:1.45;margin-top:2px">${n > 1 ? `<strong>${nombre(i, n)}</strong> · ` : ''}<span>${x.h ? `${x.h} horas` : 'Sin horas todavía'}</span><span style="display:block;color:${color(falta(x))}">${dice(falta(x))}</span></span>`).join('') + (sabe(s) ? '' : `<span style="display:block;color:var(--gold);font-weight:700;font-size:16px;margin-top:4px">${PREG}</span>`) : '<span class="mut" style="font-size:16px">Di cuántos tiene, pon sus horas y te avisamos el próximo mantenimiento</span>'}</span><span style="color:var(--aqua);font-size:22px" aria-hidden="true">›</span></a>${cerca && b.rol === 'dueno' ? talleresAceite() : ''}`;
  }
  function pantalla(b, s) {
    const n = sabe(s) ? lista(s).length : 0;
    return `<p style="margin:0 0 14px;line-height:1.45;font-size:17px">Pon las horas que marca cada motor y a cuántas le toca el próximo mantenimiento.</p>
<form id="moF" novalidate><div class="cd" style="padding:14px"><span style="display:block;font-weight:700">${PREG}</span>${chips(n, 'data-n')}</div><div id="moL"></div><div id="moR"${n ? '' : ' hidden'}>
<label class="f" style="margin-top:16px">Mantenimiento cada cuántas horas<input class="in" name="cada" ${num} value="${esc(s.intervalo || 100)}"></label><p class="mut" style="font-size:16px;line-height:1.45;margin:6px 0 0">Mira el manual de tu motor. Cuando anotas un mantenimiento, el próximo se corre solo con este número.</p>
<p id="moE" role="alert" style="color:var(--gold);font-size:16px;margin:12px 0 0"></p><button class="btn aq w" id="moG" style="margin-top:6px">Guardar</button></div></form>`;
  }
  function montar(c, s, guarda) {
    const F = c.querySelector('#moF'); if (!F) return; const L = F.querySelector('#moL'), E = F.querySelector('#moE'), v = lista(s).map(x => ({ h: x.h || '', p: x.p == null ? '' : x.p })); let n = sabe(s) ? v.length : 0;
    const lee = () => L.querySelectorAll('[data-m]').forEach(d => { v[+d.dataset.m] = { h: d.querySelector('[data-h]').value, p: d.querySelector('[data-p]').value }; });
    const estado = d => { const h = +d.querySelector('[data-h]').value, p = +d.querySelector('[data-p]').value, o = d.querySelector('[data-o]'), f = h && p ? red(p - h) : null; o.textContent = f == null ? '' : dice(f); o.style.color = color(f); };
    const pinta = () => {
      F.querySelector('#moR').hidden = !n;
      L.innerHTML = Array.from({ length: n }, (_, i) => { const x = v[i] || { h: '', p: '' }; return `<div class="cd" data-m="${i}" style="margin-top:10px;padding:14px"><strong style="font-size:18px">${nombre(i, n)}</strong><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:end"><label class="f">Horas hoy<input class="in" data-h ${num} value="${esc(x.h)}" placeholder="Ej. 412"></label><label class="f">Próximo mantenimiento a las<input class="in" data-p ${num} value="${esc(x.p)}" placeholder="Ej. 500"></label></div><p data-o style="margin:10px 0 0;font-weight:700;font-size:16px"></p></div>`; }).join('');
      L.querySelectorAll('[data-m]').forEach(d => { estado(d); d.oninput = () => { estado(d); E.textContent = ''; }; });
      F.querySelectorAll('[data-n]').forEach(b => { const on = +b.dataset.n === n; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    };
    F.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { lee(); n = +b.dataset.n; E.textContent = ''; pinta(); }); pinta();
    F.onsubmit = async e => {
      e.preventDefault(); lee(); const m = v.slice(0, n), mal = m.findIndex(x => !(+x.h > 0)); if (mal >= 0) { E.textContent = 'Escribe las horas de cada motor.'; return L.querySelectorAll('[data-h]')[mal].focus(); }
      const G = F.querySelector('#moG'); G.disabled = true; E.textContent = ''; try { await guarda({ m, cada: F.cada.value }); } catch (x) { G.disabled = false; }
    };
  }
  /* al anotar: un campo por motor, y cuál se le hizo mantenimiento */
  const campos = (s, k, pon) => { const at = x => pon && x.h ? `value="${esc(x.h)}"` : `placeholder="${esc(x.h || 'Opcional')}"`; const m = s ? lista(s) : []; if (!k && !sabe(s)) return `<div id="moQ" style="margin-top:14px"><strong style="font-size:16px">${PREG}</strong>${chips(0, 'data-mq')}<div id="moC"></div></div>`; const n = k || m.length; while (m.length < n) m.push({}); return n < 2 ? `<label class="f">Horas de motor<input class="in" name="mh0" ${num} ${at(m[0])}></label>${pon ? nota(m) : ''}` : `<fieldset style="border:none;padding:0;margin:14px 0 0;min-width:0"><legend style="font-weight:600;font-size:16px;padding:0">Horas de los motores</legend><div style="display:grid;grid-template-columns:1fr 1fr;gap:0 10px">${m.map((x, i) => `<label class="f" style="margin-top:8px">${nombre(i, n)}<input class="in" name="mh${i}" ${num} ${at(x)}></label>`).join('')}</div></fieldset>${pon ? nota(m) : ''}`; };
  /* al salir: las últimas horas ya vienen puestas, y se avisa si está cerca el mantenimiento */
  const nota = m => `${m.some(x => x.h) ? '<p class="mut" style="margin:6px 0 0;font-size:16px;line-height:1.4">Son las últimas que anotaron. Cámbialas si el motor marca otra cosa.</p>' : ''}<div data-mal role="status"></div>`;
  const vigila = (q, s) => { const m = s ? lista(s) : [], ver = () => { const o = q.querySelector('[data-mal]'); if (!o) return; const n = q.querySelectorAll('[name^=mh]').length, l = m.slice(0, n).map((x, i) => { const h = +(q.querySelector(`[name=mh${i}]`) || {}).value || x.h, f = falta({ h, p: x.p }); return h && f != null && f <= CERCA ? `<p style="margin:8px 0 0;font-size:16px;font-weight:700;line-height:1.4;color:${color(f)}">${n > 1 ? `<span>${nombre(i, n)}</span>: ` : ''}<span>${dice(f)}</span></p>` : ''; }).join(''); if (o.innerHTML !== l) o.innerHTML = l; }; q.addEventListener('input', ver); q.addEventListener('click', () => setTimeout(ver)); ver(); };
  /* un número menor que el último, o mucho mayor, suele ser un dedo: se pregunta una vez */
  const raro = (f, s) => { const m = s ? lista(s) : [], n = [0, 1, 2, 3].filter(i => 'mh' + i in f).length; for (let i = 0; i < n; i++) { const h = +f['mh' + i], a = (m[i] || {}).h; if (!h || !a) continue; if (h < a) return `Pusiste ${h} horas y la última vez fueron ${a}. Si está bien, toca el botón otra vez.`; if (h > a + 100) return `Son ${red(h - a)} horas más que la última vez. Si está bien, toca el botón otra vez.`; } return ''; };
  const hecho = (s, k) => { if (!k && !sabe(s)) return '<div id="moH"></div>'; const n = k || lista(s).length, ck = (i, t) => `<label class="f" style="display:flex;align-items:center;gap:10px;min-height:44px;margin:0"><input type="checkbox" name="mm${i}" style="width:22px;height:22px"><span>${t}</span></label>`; return n < 2 ? `<div style="margin-top:12px">${ck(0, 'Se le hizo mantenimiento al motor')}</div>` : `<div style="margin-top:12px"><strong style="font-size:16px">¿A cuál se le hizo mantenimiento?</strong>${Array.from({ length: n }, (_, i) => ck(i, nombre(i, n))).join('')}</div>`; };
  /* al escoger cuántos, salen los campos de cada uno */
  const elegir = (q, s, pon) => q.querySelectorAll('[data-mq]').forEach(b => b.onclick = () => { const n = +b.dataset.mq, v = [...q.querySelectorAll('[name^=mh]')].map(i => i.value), h = q.querySelector('#moH'); q.querySelectorAll('[data-mq]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); q.querySelector('#moC').innerHTML = campos(s, n, pon); if (h) h.innerHTML = hecho(s, n); q.querySelectorAll('[name^=mh]').forEach((i, j) => { if (v[j] || !pon) i.value = v[j] || ''; }); });
  const leer = f => { const k = [0, 1, 2, 3].filter(i => 'mh' + i in f); return { motores: k.map(i => f['mh' + i]), mant: [0, 1, 2, 3].filter(i => f['mm' + i]) }; };
  const reg = r => { const n = r.mot ? r.mot.length : 0; return n > 1 ? r.mot.map((h, i) => h ? `<span>${nombre(i, n)}</span> <span>${h} horas</span>` : '').filter(Boolean).join(' · ') : r.horas ? `<span>${r.horas} horas de motor</span>` : ''; };
  const usadas = r => { const u = r.usa || [], n = u.length, v = u.filter(x => x != null); return !v.length ? '' : n < 2 || v.length === n && v.every(x => x === v[0]) ? `<span>${v[0] === 1 ? '1 hora en esta salida' : `${v[0]} horas en esta salida`}</span>` : u.map((x, i) => x == null ? '' : `<span>${nombre(i, n)}</span> <span>${x === 1 ? '1 hora en esta salida' : `${x} horas en esta salida`}</span>`).filter(Boolean).join(' · '); };
  const nombres = s => sabe(s) ? lista(s).map((x, i, l) => nombre(i, l.length)) : null;
  return { nombres, tarjeta, pantalla, montar, campos, hecho, elegir, leer, reg, vigila, raro, usadas };
})();
