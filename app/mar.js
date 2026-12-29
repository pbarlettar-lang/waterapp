/* Water App · El mar de hoy: el pronóstico del día para la zona de cada persona y el aviso de cada mañana.
   Los textos los arma el servidor (apps-script/Mar.gs), para que la app y la notificación digan lo mismo.
   Describe condiciones; nunca dice que es seguro salir. */
const MAR = (() => {
  let D = null, t = 0, c = '';
  const cod = () => S.datos && S.datos.usuario && S.datos.usuario.codigo;
  async function traer(d) {
    if (!d && D && c === cod() && Date.now() - t < 20 * 60e3) return D;
    const r = await api('appMar', S.token, d || null); if (!r || !r.ok) throw new Error((r && r.error) || 'No pudimos cargar el mar de hoy.');
    D = r; c = cod(); t = r.mar || !r.zona ? Date.now() : 0; return r;   // sin pronóstico, se vuelve a pedir la próxima vez
  }
  const nombre = () => ((D && D.zonas || []).find(z => z.k === D.zona) || {}).n || '';
  /* mapa oficial de viento de la DIMAR (SIPSEM), centrado en la zona de la persona */
  const dimar = () => { const z = D.zonas.find(z => z.k === D.zona), p = z.lat.toFixed(4) + ',' + z.lon.toFixed(4); return `https://meteorologia.dimar.mil.co/sipsem-web/?capa=viento&amp;z=8&amp;c=${p}&amp;sonda=${p}`; };
  const num = x => String(x).replace('.', ',');
  const manana = () => { const x = new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10); return !!(D.mar && D.mar.dia > x); };
  const tramo = (n, x) => `<div class="rp"><span class="dgs" style="background:${DGCOL[x.dg]};color:${x.dg >= 7 ? '#fff' : '#10303d'}">${x.dg}</span><strong style="width:58px">${n}</strong><span style="flex:1">${ic('wave','var(--aqua)',16)} ${num(x.ola)} m</span><span>${ic('wind','var(--aqua)',16)} ${x.viento} kn <span class="mut">(ráf. ${x.raf})</span></span></div>`;

  const lista = () => `<p style="margin:0 0 12px;line-height:1.45">¿De qué zona quieres ver el mar?</p><button type="button" class="btn dk w" id="marGps" style="min-height:46px;margin-bottom:12px">${ic('pin','var(--aqua)',18)}<span>La más cercana a mí</span></button><div style="display:flex;flex-wrap:wrap;gap:8px">${D.zonas.map(z => `<button type="button" class="ch" data-z="${z.k}"${z.k === D.zona ? ' aria-pressed="true" style="border-color:var(--lime);color:var(--lime)"' : ''}>${esc(z.n)}</button>`).join('')}</div>`;
  function montarLista(el, listo) {
    const elegir = async (k, b) => { b.disabled = true; try { await traer({ zona: k, on: D.zona ? D.on : true }); listo(); } catch (e) { b.disabled = false; toast(e.message); } };
    el.querySelectorAll('[data-z]').forEach(b => b.onclick = () => elegir(b.dataset.z, b));
    const g = el.querySelector('#marGps'); g.onclick = async () => {
      g.disabled = true; const p = await ubicar(); g.disabled = false;
      if (!p) return toast('No pudimos encontrar tu ubicación. Elige tu zona de la lista.');
      const km = z => Math.hypot((z.lat - p.lat) * 111, (z.lon - p.lon) * 111 * Math.cos(p.lat * Math.PI / 180)), z = D.zonas.slice().sort((a, b) => km(a) - km(b))[0];
      if (km(z) > 150) return toast('Estás lejos de las zonas que tenemos. Elige una de la lista.');
      elegir(z.k, g);
    };
  }

  /* el interruptor: si este celular no tiene las notificaciones, primero se activan */
  const fila = () => {
    const e = PUSH.estado(), act = PUSH.activo();
    if (e === 'no') return '';
    if (!act) return `<div class="cd" style="margin-top:14px"><strong style="display:block">Recíbelo cada mañana</strong><p class="mut" style="margin:4px 0 12px;font-size:14px;line-height:1.4">${e === 'instalar' ? 'En iPhone, primero agrega Water App a tu pantalla de inicio.' : 'A las 6 a. m., en tu celular. Lo apagas aquí cuando quieras.'}</p><button type="button" class="btn aq w" id="marAct" style="min-height:48px">${e === 'instalar' ? 'Ver cómo' : 'Activar'}</button></div>`;
    return `<div class="cd row" style="margin-top:14px">${ic('bell','var(--aqua)')}<span style="flex:1"><strong style="display:block">Avisarme cada mañana</strong><span class="mut" style="font-size:13px">${D.on ? 'A las 6 a. m., con el mar de tu zona' : 'Apagado'}</span></span><button type="button" id="marSw" role="switch" aria-checked="${D.on}" aria-label="Avisarme cada mañana" style="width:56px;height:32px;border-radius:99px;border:none;cursor:pointer;flex-shrink:0;position:relative;background:${D.on ? 'var(--lime)' : '#555'}"><span style="position:absolute;top:3px;left:${D.on ? '27px' : '3px'};width:26px;height:26px;border-radius:50%;background:#fff"></span></button></div>`;
  };

  const vista = () => `${cab('El mar de hoy','clima')}<div class="pad" id="hoy"><div class="wx"><p class="k" style="margin:0">Cargando…</p></div></div>`;
  function pinta() {
    const el = $('#hoy'); if (!el) return;
    if (!D.zona) { el.innerHTML = `<div class="cd">${lista()}</div>`; return montarLista(el, pinta); }
    const m = D.mar;
    el.innerHTML = `<div class="wx"><div class="row" style="justify-content:space-between"><p style="margin:0;font-size:14px;font-weight:700">${ic('pin','#10303d',14)} <span>${esc(nombre())}</span>${m && manana() ? ' · <span>mañana</span>' : ''}</p><button type="button" class="chg" id="marZ">Cambiar</button></div>
${m ? `<p class="mayus" style="margin:12px 0 0;font-family:'Bowlby One',sans-serif;font-size:21px;line-height:1.2">${esc(m.estado)}</p>${m.nota ? `<p style="margin:6px 0 0;font-size:15px">${esc(m.nota)}</p>` : ''}<div class="olabox">${olaSVG(m.dg)}</div>` : `<p style="margin:12px 0 0;line-height:1.45">No pudimos traer el pronóstico. Intenta de nuevo en un rato.</p>`}</div>
${m ? `<div class="cd" style="margin-top:14px">${tramo('Mañana', m.am)}${tramo('Tarde', m.pm)}<p class="mut" style="margin:10px 0 0;font-size:13px;line-height:1.45">Lo más alto entre 6 a. m. y 6 p. m., en mar abierto. El número de color es la escala Douglas.</p></div>` : ''}
<a class="cd lnk" href="${dimar()}" target="_blank" rel="noopener" style="margin-top:14px;align-items:center${m && m.fuerte ? ';border:1.5px solid var(--gold)' : ''}">${ic('shield', m && m.fuerte ? 'var(--gold)' : 'var(--aqua)')}<span style="flex:1"><strong style="display:block">${m && m.fuerte ? 'Condiciones fuertes' : 'Antes de salir'}</strong><span class="mut" style="font-size:14px">Mira el pronóstico oficial de la DIMAR</span></span></a>
${fila()}
<p class="mut" style="font-size:12px;margin:14px 0 0;text-align:center">Pronóstico de Open-Meteo, solo orientativo.</p>`;
    $('#marZ').onclick = () => modal(`<h2 class="t" style="font-size:22px;margin-bottom:10px">Tu zona</h2>${lista()}`, w => montarLista(w, () => { w.remove(); pinta(); }));
    const sw = $('#marSw'); if (sw) sw.onclick = async () => { sw.disabled = true; try { await traer({ on: !D.on }); toast(D.on ? '¡Listo! Te avisamos cada mañana.' : 'Apagado. No te llegará más por la mañana.'); pinta(); } catch (e) { sw.disabled = false; toast(e.message); } };
    const a = $('#marAct'); if (a) a.onclick = () => PUSH.encender(a, async () => { if (!D.on) await traer({ on: true }); });
  }
  async function montar() { try { await traer(); pinta(); } catch (e) { const el = $('#hoy'); if (el) el.innerHTML = `<div class="empty">No pudimos cargar el mar de hoy. Revisa tu conexión.</div>`; } }

  /* así se ve el aviso, con el mar de su zona (para invitar a activarlo); sin zona, un ejemplo marcado como ejemplo */
  const muestra = r => { const m = r && r.mar, hoy = m && !manana(); return `<div style="background:#ebe3d8;color:#1d1d1d;border-radius:18px;padding:12px 14px;display:flex;gap:12px;align-items:flex-start;text-align:left;width:100%;max-width:340px"><img src="/icon-192.png" alt="" style="width:38px;height:38px;border-radius:9px"><span style="flex:1;min-width:0"><span style="display:block;font-size:12px;opacity:.7">${hoy ? 'Water App' : 'Water App · ejemplo'}</span><strong style="display:block;margin-top:2px">${esc(hoy ? m.titulo : 'Cartagena hoy: olas pequeñas y poco viento')}</strong><span style="display:block;margin-top:2px;font-size:14px;line-height:1.35">${esc(hoy ? m.texto : 'Olas hasta 0,5 m en mar abierto. Viento hasta 9 nudos, ráfagas de 14. Más viento en la tarde.')}</span></span></div>`; };
  return { vista, montar, traer, muestra };
})();
