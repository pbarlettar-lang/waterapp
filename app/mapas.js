/* Fondo de todos los mapas: satélite (Esri World Imagery) o dibujado (OpenStreetMap), con las señales de OpenSeaMap encima.
   CLAVE: llave pública de ArcGIS Location Platform (cuenta gratis: 2 millones de cuadros al mes; sin tarjeta no cobra, solo deja de responder).
   La llave es visible para todos: solo tiene permiso de mapas base. Vence máximo al año: hay que renovarla en location.arcgis.com (elemento "Water App mapas").
   Sin llave, o si el satélite falla o tarda, sale el mapa dibujado. */
const MAPAS = (() => {
  const CLAVE = 'AAPTaRnnHVeD1ZNRmJEdm6NaeIg..KHJfHRykIC2xhqpvma84GtVWSgXcBzsKLHG0uhOPAfBPIPj1KIhaYp18tEeiHgH8ctRF6tmL5OFzzCXYUoudF8i7tsX-lW3vEK8IuABeaUa1K3zGoF3icwjIOkzixA4amAUrPjMiKVOa9-H8L-TCYf-3jgebiXs0utbS9OLC1siXLbTV1hNIdQZsV9-VGhWxlIAZFijbHaGwL5CD-_a9MnzZGuYB5VRoAMJDar59PFtjv5d1Pcg.AT1_l2WBBD8t';   // vence el 20 de diciembre de 2027
  const SAT = 'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=' + CLAVE;
  const enl = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const lee = () => { try { return localStorage.getItem('wa_fondo'); } catch (e) { return null; } };
  function fondo(m, conBoton) {
    const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© ' + enl('https://www.openstreetmap.org/copyright', 'OpenStreetMap') });
    let sat = null, b = null, espera = 0;
    const pon = (conSat, tocado) => {
      clearTimeout(espera); if (sat) { const v = sat; sat = null; v.remove(); }
      if (conSat) {
        osm.remove(); let malos = 0, uno = false;
        const s = sat = L.tileLayer(SAT, { maxZoom: 18, attribution: 'Powered by ' + enl('https://www.esri.com', 'Esri') + ' | Vantor, Earthstar Geographics, GIS User Community' });
        const falla = () => { if (sat !== s) return; pon(false); if (tocado && typeof toast === 'function') toast('El satélite no está disponible ahora. Te dejamos el mapa.'); };
        s.on('tileload', () => { uno = true; malos = 0; }).on('tileerror', () => { if (++malos >= 4) falla(); });
        espera = setTimeout(() => { if (!uno) falla(); }, 9000);
        s.addTo(m); s.bringToBack();
      } else { osm.addTo(m); osm.bringToBack(); }
      if (b) { b.textContent = sat ? 'Mapa' : 'Satélite'; b.setAttribute('aria-label', sat ? 'Ver el mapa dibujado' : 'Ver la imagen de satélite'); }
    };
    if (CLAVE && conBoton) {
      const c = L.control({ position: 'bottomleft' });
      c.onAdd = () => {
        b = L.DomUtil.create('button', ''); b.type = 'button';
        b.style.cssText = 'background:#10303d;color:#fff;border:2px solid #fff;border-radius:99px;min-height:44px;padding:0 14px;font:700 14px Barlow,sans-serif;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.4)';
        L.DomEvent.disableClickPropagation(b);
        b.onclick = () => { const x = !sat; try { localStorage.setItem('wa_fondo', x ? 'sat' : 'mapa'); } catch (e) {} pon(x, true); };
        return b;
      };
      c.addTo(m); m.getContainer().querySelector('.leaflet-bottom.leaflet-left').style.marginBottom = '26px';   // los créditos ocupan dos líneas y taparían el botón de alejar
    }
    m.attributionControl.getContainer().style.fontSize = '10px';
    m.on('unload', () => clearTimeout(espera));
    pon(!!CLAVE && lee() !== 'mapa');
    L.tileLayer('https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png', { minZoom: 9, maxZoom: 18, zIndex: 5, attribution: '© ' + enl('https://www.openseamap.org', 'OpenSeaMap') }).addTo(m);
  }
  return { fondo };
})();
