/* Editar el perfil del Directorio: lo abre quien lo inscribió (p.mia) o un administrador.
   Los datos llegan de appPerfilProv y se guardan con appPerfilProvGuardar (PerfilProveedor.gs). Solo se manda lo que cambió. */
const PERFILPROV = {
  puede: p => !!(p && (p.mia || S.datos.usuario.admin)),
  boton: p => PERFILPROV.puede(p) ? `<button class="btn sec w" id="perfEdit" style="margin:0 0 14px;gap:8px">${ic('user', 'currentColor', 18)}<span>Edit perfil</span></button>` : '',
  montar(p) {
    const b = $('#perfEdit'); if (!b) return;
    b.onclick = async () => {
      b.disabled = true;
      try { const r = await api('appPerfilProv', S.token, p.id); if (!r.ok) throw new Error(r.error); PERFILPROV.abrir(p, r); }
      catch (e) { toast(e.message); } finally { b.disabled = false; }
    };
  },
  // "Taller de motores, Deportes náuticos (surf, kite), Otra cosa" → los conocidos se marcan; lo demás queda en "Otros servicios"
  separar(txt, lista) {
    const l = String(txt || '').split(/,(?![^(]*\))/).map(s => s.trim()).filter(Boolean);
    return { marcados: l.filter(s => lista.includes(s)), otros: l.filter(s => !lista.includes(s)) };
  },
  abrir(p, r) {
    const v = r.perfil, cap = r.capitan, F = cap ? capFicha(v.desc) : null, lista = cap ? CAP_OPC.serv : SERVICIOS;
    const sv = PERFILPROV.separar(v.servicios, lista), fijo = cap ? sv.otros.filter(s => /capit/i.test(s)) : [], otros = sv.otros.filter(s => !fijo.includes(s));
    const ini = { nombre: v.nombre, ciudad: v.ciudad, celular: v.celular, correo: v.correo, web: v.web, redes: v.redes, desc: cap ? F.bio : v.desc, otros: otros.join(', '), ...(cap ? { zona: F.f['Zona'] || '', tarifa: F.f['Tarifa'] || '' } : {}) };
    const campo = (t, n, x = '') => `<label class="f">${t}<input class="in" name="${n}" value="${esc(ini[n])}" ${x}></label>`, web = 'autocapitalize="off" autocorrect="off" spellcheck="false"';
    const marca = s => `<label class="row cd" style="padding:10px;gap:8px;font-size:14px;cursor:pointer"><input type="checkbox" name="serv" value="${esc(s)}" ${sv.marcados.includes(s) ? 'checked' : ''} style="width:20px;height:20px;flex-shrink:0">${esc(s)}</label>`;
    const cuadro = l => `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${l.map(marca).join('')}</div>`;
    modal(`<h2 class="t" style="font-size:22px">Edit perfil</h2>
<p class="mut" style="margin:6px 0 0;line-height:1.45;font-size:14px">Los cambios salen de una vez en el Directorio.</p>
<form id="fPerf">
<label id="pfBox" style="margin-top:14px;display:flex;flex-direction:column;align-items:center;gap:8px;cursor:pointer;text-align:center;position:relative"><input type="file" name="logo" accept="image/*" aria-label="${cap ? 'Cambiar mi foto' : 'Cambiar logo'}" style="position:absolute;width:1px;height:1px;opacity:0"><span style="background:${cap ? 'var(--ink2)' : '#fff'};border:2px dashed var(--aqua);${cap ? 'width:132px;height:132px;border-radius:50%' : 'width:100%;height:130px;border-radius:16px;padding:12px'};display:flex;align-items:center;justify-content:center;overflow:hidden"><img id="pfImg" alt="" ${v.logo ? `src="${esc(v.logo)}"` : 'class="hide"'} style="${cap ? 'width:100%;height:100%;object-fit:cover' : 'max-width:100%;max-height:100%;object-fit:contain'}"></span><strong style="color:var(--aqua)">${cap ? 'Cambiar mi foto' : 'Cambiar logo'}</strong></label>
${r.admin ? campo('Nombre *', 'nombre', 'required maxlength="80"') : `<p style="margin:14px 0 0"><strong style="display:block;font-size:18px">${esc(v.nombre)}</strong><span class="mut" style="font-size:13px">${cap ? 'Tu nombre y tu licencia ya fueron verificados. Para cambiarlos, escríbenos.' : 'El nombre sale en tu certificado. Para cambiarlo, escríbenos.'}</span></p>`}
<label class="f">${cap ? 'Cuéntanos de ti' : 'Qué haces'}<textarea class="in" name="desc" maxlength="${cap ? 400 : 800}" rows="5">${esc(ini.desc)}</textarea></label>
${cap ? campo('Marinas o zonas donde navegas', 'zona', 'maxlength="120"') + campo('Tarifa de referencia', 'tarifa', 'maxlength="60" placeholder="Ej. desde $600.000 por día"') : ''}
${campo('Ciudad *', 'ciudad', 'required maxlength="60"')}
${campo('WhatsApp *', 'celular', 'required inputmode="tel" autocomplete="tel"')}
${campo('Correo *', 'correo', 'required type="email" autocomplete="email"')}
${campo('Instagram u otra red social *', 'redes', 'required ' + web)}
${campo('Página web', 'web', 'inputmode="url" ' + web)}
<details class="cd" style="margin-top:16px"><summary style="cursor:pointer;font-weight:700">Servicios</summary><div style="margin-top:10px">${cap ? cuadro(lista) : GRUPOS_SERV.map(([g, l]) => `<p class="k mut" style="margin:12px 0 6px;font-weight:400">${g}</p>${cuadro(l)}`).join('')}</div>${campo('Otros servicios (sepáralos con comas)', 'otros')}</details>
<div style="position:sticky;bottom:calc(-24px - env(safe-area-inset-bottom));background:var(--ink);padding:14px 0"><button class="btn aq w" data-ok>Guardar</button></div><button type="button" class="btn sec w" data-close style="margin-top:10px">Cancelar</button></form>`, m => {
      const f = m.querySelector('#fPerf'); let logo = '';
      if (document.activeElement && f.contains(document.activeElement)) document.activeElement.blur();   // que no abra el teclado ni salte hacia abajo
      f.logo.onchange = async () => {
        const a = f.logo.files[0]; if (!a) return;
        try { logo = await (cap ? fotoCara : logoChico)(a); const i = m.querySelector('#pfImg'); i.src = logo; i.classList.remove('hide'); }
        catch (e) { f.logo.value = ''; toast('No pudimos leer esa imagen. Prueba con otra.'); }
      };
      f.onsubmit = async e => {
        e.preventDefault();
        const d = {}, b = m.querySelector('[data-ok]');
        ['nombre', 'desc', 'zona', 'tarifa', 'ciudad', 'celular', 'correo', 'redes', 'web'].forEach(k => { if (f[k] && f[k].value.trim() !== String(ini[k]).trim()) d[k] = f[k].value.trim(); });
        const mk = [...f.querySelectorAll('[name=serv]:checked')].map(x => x.value), ot = f.otros.value.trim();
        if (ot !== ini.otros || mk.length !== sv.marcados.length || mk.some(s => !sv.marcados.includes(s))) d.servicios = [...fijo, ...sv.marcados.filter(s => mk.includes(s)), ...mk.filter(s => !sv.marcados.includes(s)), ...PERFILPROV.separar(ot, []).otros];
        if (d.servicios && !d.servicios.length) return toast('Marca al menos un servicio.');
        if (logo) d.logo = logo;
        if (!Object.keys(d).length) return m.remove();
        b.disabled = true; b.textContent = 'Guardando…';
        try { const q = await api('appPerfilProvGuardar', S.token, p.id, d); if (!q.ok) throw new Error(q.error); }
        catch (err) { toast(err.message); b.disabled = false; b.textContent = 'Guardar'; return; }
        m.remove(); toast('Perfil actualizado.'); track('editar-perfil');
        try { await cargar(true); } catch (err) {}
        render();
      };
    });
  }
};
