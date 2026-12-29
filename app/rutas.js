/* Water App · rutas por el agua, sitios náuticos y dónde tanquear.
   - SITIOS: clubes, marinas, playas e islas que el buscador encuentra sin internet.
   - costa.bin: mapa de agua y tierra del Caribe colombiano y Panamá en cuadros de 0,0025° (unos 275 m), hecho con datos abiertos
     de Overture Maps / OpenStreetMap (ODbL). Valores: 0 tierra, 1 agua, 2 agua con cuidado (arrecife, bajo o paso angosto), 3 zona que se rodea (sale de riesgos.js, no del archivo).
   No trae profundidades: la ruta es una guía, no reemplaza la carta náutica. */
const RUTAS = (() => {
  const R_ = typeof RIESGOS !== 'undefined' ? RIESGOS : require('./riesgos.js');
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const VACIAS = /^(de|del|la|las|el|los|en|y|a|al)$/;
  const palabras = s => norm(s).split(' ').filter(w => w && !VACIAS.test(w));

  /* comb: 'muelle' = surtidor en el muelle; 'llama' = hay combustible, pero se coordina o falta confirmarlo.
     Fuentes: páginas de las marinas, Noonsite, CruisersWiki, OpenStreetMap y Overture (dic 2026). */
  const SITIOS = [
    // Barranquilla y Atlántico
    { n: 'Club de Pesca de Barranquilla', lat: 11.0036, lon: -74.7842, t: 'marina', z: 'Barranquilla, río Magdalena', a: ['club de pesca barranquilla', 'corporacion club de pesca'] },
    { n: 'Club Veranillo', lat: 11.0021, lon: -74.7835, t: 'marina', z: 'Barranquilla, río Magdalena', a: ['veranillo'] },
    { n: 'Marina Puerto Velero', lat: 10.9440, lon: -75.0390, t: 'marina', z: 'Tubará, Atlántico', a: ['marina puerto velero'], comb: 'llama', tel: '+573106329109', vhf: '08', d: 'Diésel por encargo. Llama antes.' },
    { n: 'Bocas de Ceniza', lat: 11.1090, lon: -74.8530, t: 'punto', z: 'Boca del río Magdalena', a: ['bocas de ceniza'] },
    { n: 'Muelle de Puerto Colombia', lat: 10.9907, lon: -74.9580, t: 'muelle', z: 'Puerto Colombia, Atlántico', a: ['puerto colombia', 'muelle puerto colombia'] },
    { n: 'Salgar', lat: 11.0190, lon: -74.9370, t: 'playa', z: 'Puerto Colombia, Atlántico', a: ['salgar'] },
    { n: 'Galerazamba', lat: 10.7899, lon: -75.2640, t: 'pueblo', z: 'Bolívar', a: ['galerazamba'] },
    // Cartagena, Barú e islas
    { n: 'Club de Pesca de Cartagena', lat: 10.4150, lon: -75.5447, t: 'marina', z: 'Manga, Cartagena', a: ['club de pesca cartagena'], comb: 'muelle', d: 'Surtidor en el muelle.' },
    { n: 'Club Náutico Cartagena', lat: 10.4121, lon: -75.5414, t: 'marina', z: 'Manga, Cartagena', a: ['club nautico cartagena', 'club nautico'], tel: '+576056517121' },
    { n: 'Club Náutico de Veleros', lat: 10.4102, lon: -75.5421, t: 'marina', z: 'Manga, Cartagena', a: ['club de veleros'] },
    { n: 'Marina Santa Cruz', lat: 10.4080, lon: -75.5374, t: 'marina', z: 'Manga, Cartagena', a: ['marina santa cruz'] },
    { n: 'Manzanillo Marina Club', lat: 10.3890, lon: -75.5252, t: 'marina', z: 'El Bosque, Cartagena', a: ['manzanillo marina', 'manzanillo'], comb: 'muelle', wa: '573160187623', vhf: '78', d: 'Diésel, gasolina y lubricantes en el muelle.' },
    { n: 'Coral Marina', lat: 10.4049, lon: -75.5239, t: 'combustible', z: 'El Bosque, Cartagena', a: ['coral marina'], comb: 'muelle', d: 'Surtidor sobre el agua.' },
    { n: 'Muelle de la Bodeguita', lat: 10.4205, lon: -75.5508, t: 'muelle', z: 'Centro, Cartagena', a: ['la bodeguita', 'bodeguita'] },
    { n: 'Tierra Bomba', lat: 10.3812, lon: -75.5700, t: 'pueblo', z: 'Cartagena', a: ['tierra bomba', 'tierrabomba'] },
    { n: 'Bocachica', lat: 10.3230, lon: -75.5785, t: 'pueblo', z: 'Tierra Bomba, Cartagena', a: ['bocachica'] },
    { n: 'Marina de Barú', lat: 10.2298, lon: -75.5851, t: 'marina', z: 'Barú, Cartagena', a: ['marina de baru'] },
    { n: 'Playa Blanca, Barú', lat: 10.2243, lon: -75.6130, t: 'playa', z: 'Barú, Cartagena', a: ['playa blanca'] },
    { n: 'Cholón', lat: 10.1632, lon: -75.6647, t: 'fondeo', z: 'Barú, Cartagena', a: ['cholon', 'bahia de cholon'] },
    { n: 'Barú (pueblo)', lat: 10.1418, lon: -75.6849, t: 'pueblo', z: 'Barú, Cartagena', a: ['pueblo de baru'] },
    { n: 'Isla Grande, Islas del Rosario', lat: 10.1830, lon: -75.7340, t: 'isla', z: 'Islas del Rosario', a: ['isla grande', 'cocoliso'] },
    { n: 'Isla del Tesoro', lat: 10.2350, lon: -75.7391, t: 'isla', z: 'Islas del Rosario', a: ['isla del tesoro'] },
    { n: 'Isla Arena', lat: 10.1455, lon: -75.7273, t: 'isla', z: 'Islas del Rosario', a: ['isla arena'] },
    // Golfo de Morrosquillo y San Bernardo
    { n: 'Rincón del Mar', lat: 9.7690, lon: -75.6440, t: 'playa', z: 'San Onofre, Sucre', a: ['rincon del mar'] },
    { n: 'Berrugas', lat: 9.6985, lon: -75.6165, t: 'pueblo', z: 'San Onofre, Sucre', a: ['berrugas'] },
    { n: 'Isla Múcura', lat: 9.7818, lon: -75.8725, t: 'isla', z: 'Islas de San Bernardo', a: ['mucura'] },
    { n: 'Isla Tintipán', lat: 9.7880, lon: -75.8420, t: 'isla', z: 'Islas de San Bernardo', a: ['tintipan'] },
    { n: 'Santa Cruz del Islote', lat: 9.7859, lon: -75.8591, t: 'isla', z: 'Islas de San Bernardo', a: ['el islote', 'santa cruz del islote'] },
    { n: 'Isla Palma', lat: 9.7369, lon: -75.7471, t: 'isla', z: 'Islas de San Bernardo', a: ['isla palma'] },
    { n: 'Tolú', lat: 9.5237, lon: -75.5870, t: 'muelle', z: 'Santiago de Tolú, Sucre', a: ['tolu', 'santiago de tolu'] },
    { n: 'Estación de Guardacostas Coveñas', lat: 9.4090, lon: -75.6880, t: 'guardacostas', z: 'Coveñas, Sucre', a: ['guardacostas covenas'] },
    { n: 'Bahía de Cispatá', lat: 9.4068, lon: -75.8161, t: 'fondeo', z: 'San Antero, Córdoba', a: ['cispata', 'san antero'] },
    { n: 'San Bernardo del Viento', lat: 9.3740, lon: -76.0000, t: 'playa', z: 'Córdoba', a: ['san bernardo del viento'] },
    { n: 'Moñitos', lat: 9.2480, lon: -76.1360, t: 'playa', z: 'Córdoba', a: ['monitos'] },
    { n: 'Puerto Escondido', lat: 9.0170, lon: -76.2650, t: 'playa', z: 'Córdoba', a: ['puerto escondido'] },
    { n: 'Isla Tortuguilla', lat: 9.0278, lon: -76.3411, t: 'isla', z: 'Córdoba', a: ['tortuguilla'] },
    // Urabá y Darién
    { n: 'Arboletes', lat: 8.8560, lon: -76.4300, t: 'playa', z: 'Antioquia', a: ['arboletes'] },
    { n: 'Necoclí', lat: 8.4274, lon: -76.7860, t: 'muelle', z: 'Antioquia', a: ['necocli'] },
    { n: 'Estación Shell Marina', lat: 8.4213, lon: -76.7785, t: 'combustible', z: 'Necoclí, Antioquia', a: ['shell marina necocli'], comb: 'llama', d: 'Estación junto al agua. Confirma si atienden botes.' },
    { n: 'Turbo', lat: 8.0817, lon: -76.7300, t: 'muelle', z: 'Antioquia', a: ['turbo'] },
    { n: 'Estación de Guardacostas Urabá', lat: 8.0706, lon: -76.7368, t: 'guardacostas', z: 'Turbo, Antioquia', a: ['guardacostas uraba'] },
    { n: 'Triganá', lat: 8.3815, lon: -77.1170, t: 'playa', z: 'Acandí, Chocó', a: ['trigana'] },
    { n: 'Acandí', lat: 8.5135, lon: -77.2760, t: 'pueblo', z: 'Chocó', a: ['acandi'] },
    { n: 'Sapzurro', lat: 8.6590, lon: -77.3640, t: 'playa', z: 'Acandí, Chocó', a: ['sapzurro'], comb: 'llama', d: 'Surtidor registrado en la bahía. Confirma antes de contar con él.' },
    // Santa Marta y Guajira
    { n: 'Marina Santa Marta', lat: 11.2420, lon: -74.2177, t: 'marina', z: 'Centro, Santa Marta', a: ['marina de santa marta', 'marina internacional de santa marta', 'igy santa marta'], comb: 'muelle', tel: '+576054363601', vhf: '16 y 72', d: 'Servicio de combustible en la marina.' },
    { n: 'Estación de Guardacostas Santa Marta', lat: 11.2348, lon: -74.2201, t: 'guardacostas', z: 'Santa Marta', a: ['guardacostas santa marta'] },
    { n: 'El Rodadero', lat: 11.2026, lon: -74.2300, t: 'playa', z: 'Santa Marta', a: ['rodadero'] },
    { n: 'Playa Blanca, Santa Marta', lat: 11.2189, lon: -74.2400, t: 'playa', z: 'Santa Marta', a: ['playa blanca santa marta'] },
    { n: 'Bahía Concha', lat: 11.3018, lon: -74.1538, t: 'fondeo', z: 'Parque Tayrona', a: ['bahia concha'] },
    { n: 'Playa Cristal', lat: 11.3274, lon: -74.0777, t: 'playa', z: 'Parque Tayrona', a: ['playa cristal'] },
    { n: 'Playa Neguanje', lat: 11.3163, lon: -74.0829, t: 'playa', z: 'Parque Tayrona', a: ['neguanje'] },
    { n: 'Bahía Cinto', lat: 11.3320, lon: -74.0539, t: 'fondeo', z: 'Parque Tayrona', a: ['cinto'] },
    { n: 'Palomino', lat: 11.2560, lon: -73.5650, t: 'playa', z: 'La Guajira', a: ['palomino'] },
    { n: 'Dibulla', lat: 11.2760, lon: -73.3114, t: 'playa', z: 'La Guajira', a: ['dibulla'] },
    { n: 'Muelle de Riohacha', lat: 11.5562, lon: -72.9090, t: 'muelle', z: 'La Guajira', a: ['muelle de riohacha'] },
    { n: 'Cabo de la Vela', lat: 12.2000, lon: -72.1510, t: 'fondeo', z: 'La Guajira', a: ['cabo de la vela'] },
    { n: 'Punta Gallinas', lat: 12.4600, lon: -71.6647, t: 'punto', z: 'La Guajira', a: ['punta gallinas'] },
    // San Andrés y Providencia
    { n: "Nene's Marina", lat: 12.5787, lon: -81.6980, t: 'marina', z: 'San Andrés isla', a: ['nenes marina', 'nene s marina'], comb: 'muelle', vhf: '14 y 16', d: 'Gasolina y diésel junto al muelle.' },
    { n: 'Club Náutico San Andrés', lat: 12.5806, lon: -81.6920, t: 'marina', z: 'San Andrés isla', a: ['club nautico san andres'], comb: 'llama', d: 'Las guías náuticas indican combustible. Confirma antes.' },
    { n: 'Estación de Guardacostas San Andrés', lat: 12.5693, lon: -81.7023, t: 'guardacostas', z: 'San Andrés isla', a: ['guardacostas san andres'] },
    { n: 'Cayo Bolívar', lat: 12.3996, lon: -81.4748, t: 'isla', z: 'San Andrés', a: ['cayo bolivar'] },
    { n: 'Santa Catalina', lat: 13.3880, lon: -81.3780, t: 'isla', z: 'Providencia', a: ['isla santa catalina', 'santa catalina'] },
    { n: 'Estación de Guardacostas Cartagena', lat: 10.4140, lon: -75.5434, t: 'guardacostas', z: 'Manga, Cartagena', a: ['guardacostas cartagena'] }
  ];
  const TIPO = { marina: 'Marina o club', muelle: 'Muelle', playa: 'Playa', isla: 'Isla', pueblo: 'Pueblo', fondeo: 'Bahía', punto: 'Punto de referencia', combustible: 'Combustible', guardacostas: 'Guardacostas' };
  SITIOS.forEach(s => { s.k = palabras([s.n, s.z, ...s.a].join(' ')); s.kn = palabras(s.n); });

  /* Buscador local: todas las palabras escritas deben estar en el nombre, la zona o el alias (aunque estén a medio escribir) */
  function buscar(txt, max) {
    const q = palabras(txt); if (!q.length) return [];
    return SITIOS.map(s => ({ s, ok: q.every(w => s.k.some(k => k.startsWith(w))), p: q.filter(w => s.kn.some(k => k.startsWith(w))).length }))
      .filter(x => x.ok).sort((a, b) => b.p - a.p || (a.s.t === 'guardacostas') - (b.s.t === 'guardacostas')).slice(0, max || 6).map(x => x.s);
  }
  /* Nombres de sitios escritos dentro de una frase, para el Capitán: posición, largo y sitio */
  function menciones(frase) {
    const lim = x => ' ' + palabras(x).join(' ') + ' ', f = lim(frase), r = [];
    SITIOS.forEach(s => { const c = [s.n, ...s.a].map(lim).filter(a => f.includes(a)).sort((a, b) => b.length - a.length)[0]; if (c) r.push({ i: f.indexOf(c), l: c.length - 1, s, txt: c.trim() }); });
    return r.filter(x => !r.some(y => y !== x && y.i <= x.i && y.i + y.l >= x.i + x.l && y.l > x.l)).sort((a, b) => a.i - b.i);
  }
  const exacto = txt => { const q = palabras(txt).join(' '); return SITIOS.find(s => [s.n, ...s.a].some(a => palabras(a).join(' ') === q)) || null; };

  /* ---------- mapa de agua y tierra ---------- */
  const G = { x0: -82.2, y1: 13.7, p: 0.0025, w: 4440, h: 2320 };
  let M = null, cargando = null;
  function leer(buf) {
    const b = new Uint8Array(buf), n = new DataView(buf).getUint32(4, true), m = new Uint8Array(G.w * G.h);
    if (String.fromCharCode(b[0], b[1], b[2], b[3]) !== 'WAC1') throw new Error('costa');
    const capa = (i, fin, val) => { let pos = 0, on = 0; while (i < fin) { let v = 0, s = 0, c; do { c = b[i++]; v |= (c & 127) << s; s += 7; } while (c > 127); if (on) m.fill(val, pos, pos + v); pos += v; on ^= 1; } };
    capa(8, 8 + n, 1); capa(8 + n, b.length, 2); return m;
  }
  /* pinta las zonas prohibidas y bajos marcados con boyas para que la ruta les dé la vuelta (si el destino está adentro, igual llega y sale el aviso) */
  function rodear(m) {
    R_.LISTA.filter(z => z.evita).forEach(z => {
      const e = z.evita, caja = Array.isArray(e) ? e : [z.p.lat - e / 60, z.p.lat + e / 60, z.p.lon - e / 58, z.p.lon + e / 58];
      for (let f = fil(caja[1]); f <= fil(caja[0]); f++) for (let c = col(caja[2]); c <= col(caja[3]); c++) { const i = f * G.w + c; if (m[i] && (Array.isArray(e) || dist(punto(c, f), z.p) <= e)) m[i] = 3; }
    });
    return m;
  }
  const cargar = () => M ? Promise.resolve(true) : cargando || (cargando = fetch('/app/costa.bin').then(r => { if (!r.ok) throw new Error('costa'); return r.arrayBuffer(); }).then(x => { M = rodear(leer(x)); return true; }).catch(() => { cargando = null; return false; }));
  const col = lon => Math.floor((lon - G.x0) / G.p), fil = lat => Math.floor((G.y1 - lat) / G.p);
  const dentro = (c, f) => c >= 0 && f >= 0 && c < G.w && f < G.h;
  const punto = (c, f) => ({ lat: +(G.y1 - (f + 0.5) * G.p).toFixed(5), lon: +(G.x0 + (c + 0.5) * G.p).toFixed(5) });
  function aguaCerca(p, radio) {
    const c0 = col(p.lon), f0 = fil(p.lat); if (!dentro(c0, f0)) return null;
    let mejor = null, md = Infinity;
    for (let r = 0; r <= radio; r++) {
      if (mejor && r > md) break;
      for (let i = -r; i <= r; i++) for (const [c, f] of [[c0 + i, f0 - r], [c0 + i, f0 + r], [c0 - r, f0 + i], [c0 + r, f0 + i]]) {
        if (!dentro(c, f) || !M[f * G.w + c]) continue; const d = Math.hypot(c - c0, f - f0); if (d < md) { md = d; mejor = [c, f]; }
      }
    }
    return mejor;
  }

  const NM = 60;   // millas por grado
  const COSTO = [0, 2.4, 1.6, 1.25, 1], CUIDADO = 7, RODEAR = 25;   // cerca de tierra "cuesta" más, así la ruta se abre de la costa
  function camino(a, b, margen) {
    const c0 = Math.max(0, Math.min(a[0], b[0]) - margen), c1 = Math.min(G.w - 1, Math.max(a[0], b[0]) + margen), f0 = Math.max(0, Math.min(a[1], b[1]) - margen), f1 = Math.min(G.h - 1, Math.max(a[1], b[1]) + margen);
    const w = c1 - c0 + 1, h = f1 - f0 + 1, N = w * h, k = new Float32Array(N), cl = new Uint8Array(N).fill(4);
    let ola = [];
    for (let f = 0; f < h; f++) for (let c = 0; c < w; c++) if (!M[(f + f0) * G.w + c + c0]) cl[f * w + c] = 0;
    for (let f = 0; f < h; f++) for (let c = 0; c < w; c++) { const i = f * w + c; if (!cl[i] && ((c && cl[i - 1]) || (c < w - 1 && cl[i + 1]) || (f && cl[i - w]) || (f < h - 1 && cl[i + w]))) ola.push(i); }
    for (let d = 1; d <= 3; d++) { const sig = []; for (const i of ola) { const c = i % w, f = (i / w) | 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const cc = c + x, ff = f + y; if (cc < 0 || ff < 0 || cc >= w || ff >= h) continue; const j = ff * w + cc; if (cl[j] > d) { cl[j] = d; sig.push(j); } } } ola = sig; }
    for (let i = 0; i < N; i++) { const v = M[(((i / w) | 0) + f0) * G.w + (i % w) + c0]; k[i] = !cl[i] ? 0 : v === 3 ? RODEAR : v === 2 ? CUIDADO : COSTO[cl[i]]; }
    const s = (a[1] - f0) * w + a[0] - c0, t = (b[1] - f0) * w + b[0] - c0, tc = b[0] - c0, tf = b[1] - f0;
    const g = new Float32Array(N).fill(Infinity), pa = new Int32Array(N).fill(-1), listo = new Uint8Array(N);
    const H = i => { const x = Math.abs(i % w - tc), y = Math.abs(((i / w) | 0) - tf); return (x + y - 0.5858 * Math.min(x, y)) * 1.0005; };
    /* montículo binario */
    let hi = [], hp = []; const mete = (i, p) => { let q = hi.length; while (q) { const u = (q - 1) >> 1; if (hp[u] <= p) break; hi[q] = hi[u]; hp[q] = hp[u]; q = u; } hi[q] = i; hp[q] = p; };
    const saca = () => { const r = hi[0], i = hi.pop(), p = hp.pop(), n = hi.length; if (n) { let q = 0; for (;;) { let u = 2 * q + 1; if (u >= n) break; if (u + 1 < n && hp[u + 1] < hp[u]) u++; if (hp[u] >= p) break; hi[q] = hi[u]; hp[q] = hp[u]; q = u; } hi[q] = i; hp[q] = p; } return r; };
    g[s] = 0; mete(s, H(s));
    while (hi.length) {
      const i = saca(); if (listo[i]) continue; listo[i] = 1; if (i === t) break;
      const c = i % w, f = (i / w) | 0;
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
        if (!x && !y) continue; const cc = c + x, ff = f + y; if (cc < 0 || ff < 0 || cc >= w || ff >= h) continue;
        const j = ff * w + cc; if (!k[j] || listo[j]) continue; if (x && y && (!k[i + x] || !k[i + y * w])) continue;
        const v = g[i] + (x && y ? 1.41421 : 1) * (k[i] + k[j]) / 2; if (v < g[j] - 1e-4) { g[j] = v; pa[j] = i; mete(j, v + H(j)); }
      }
    }
    if (!listo[t]) return null;
    let P = []; for (let i = t; i >= 0; i = pa[i]) P.push(i); P.reverse();
    P = P.filter((v, i) => !i || i === P.length - 1 || v - P[i - 1] !== P[i + 1] - v);   // quita puntos en línea
    /* tramo recto: costo, o infinito si toca tierra */
    const recta = (i, j) => { const x0 = i % w, y0 = (i / w) | 0, x1 = j % w, y1 = (j / w) | 0, L = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(L * 3) || 1; let sum = 0; for (let q = 0; q <= n; q++) { const v = k[Math.round(y0 + (y1 - y0) * q / n) * w + Math.round(x0 + (x1 - x0) * q / n)]; if (!v) return Infinity; sum += v; } return sum / (n + 1) * L; };
    const R = [P[0]]; let i = 0;
    while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && recta(P[i], P[j]) > (g[P[j]] - g[P[i]]) * 1.004 + 0.3) j--; R.push(P[j]); i = j; }
    return R.map(v => [v % w + c0, ((v / w) | 0) + f0]);
  }

  const memo = new Map();
  /* Ruta por el agua. Devuelve { pts, agua, lejos }: si no se puede, la línea recta con agua:false */
  async function trazar(o, d) {
    const clave = [o.lat, o.lon, d.lat, d.lon].join(); if (memo.has(clave)) return memo.get(clave);
    const recta = { pts: [{ lat: o.lat, lon: o.lon }, { lat: d.lat, lon: d.lon }], agua: false, lejos: 0 };
    if (!await cargar()) return recta;
    const a = aguaCerca(o, 40), b = aguaCerca(d, 40); let r = recta;
    if (a && b) {
      let c = null; for (const m of [60, 240, 900]) { c = camino(a, b, m); if (c) break; }
      if (c) {
        const p = c.map(x => punto(x[0], x[1])), lejos = Math.max(dist(o, p[0]), dist(d, p[p.length - 1]));
        r = { pts: [{ lat: o.lat, lon: o.lon }, ...(p.length > 2 ? p.slice(1, -1) : []), { lat: d.lat, lon: d.lon }], agua: true, lejos, bajos: tocaCuidado(c) };
        if (dist(o, p[0]) > 0.15) r.pts.splice(1, 0, p[0]); if (dist(d, p[p.length - 1]) > 0.15) r.pts.splice(-1, 0, p[p.length - 1]);
      }
    }
    memo.set(clave, r); return r;
  }
  function tocaCuidado(c) { for (let i = 1; i < c.length; i++) { const n = Math.ceil(Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]) * 2) || 1; for (let q = 0; q <= n; q++) { const x = Math.round(c[i - 1][0] + (c[i][0] - c[i - 1][0]) * q / n), y = Math.round(c[i - 1][1] + (c[i][1] - c[i - 1][1]) * q / n); if (M[y * G.w + x] === 2 && dist(punto(x, y), PASO_BG) > 0.6) return true; } } return false; }

  /* ---------- medidas ---------- */
  const rad = x => x * Math.PI / 180;
  const dist = (a, b) => { const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2; return 2 * 3440.065 * Math.asin(Math.sqrt(h)); };
  const rumboG = (a, b) => { const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat)), x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon)); return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360; };
  const largo = pts => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0);
  /* n puntos repartidos por igual a lo largo de la ruta */
  function muestras(pts, n) {
    const L = largo(pts), r = []; let i = 0, ac = 0;
    for (let q = 0; q < n; q++) { const m = L * q / (n - 1); while (i < pts.length - 2 && ac + dist(pts[i], pts[i + 1]) < m) { ac += dist(pts[i], pts[i + 1]); i++; } const s = dist(pts[i], pts[i + 1]) || 1, t = Math.min(1, Math.max(0, (m - ac) / s)); r.push({ lat: pts[i].lat + (pts[i + 1].lat - pts[i].lat) * t, lon: pts[i].lon + (pts[i + 1].lon - pts[i].lon) * t }); }
    return r;
  }
  /* distancia de un punto a la ruta y en qué milla queda */
  function junto(p, pts) {
    let mejor = Infinity, en = 0, ac = 0; const kx = Math.cos(rad(p.lat));
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], ax = (a.lon - p.lon) * kx, ay = a.lat - p.lat, dx = (b.lon - a.lon) * kx, dy = b.lat - a.lat, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0, d = Math.hypot(ax + dx * t, ay + dy * t) * NM, s = dist(a, b); if (d < mejor) { mejor = d; en = ac + s * t; } ac += s; }
    return { d: mejor, en };
  }
  const cerca = (pts, filtro, max) => SITIOS.filter(filtro).map(s => ({ s, ...junto(s, pts) })).filter(x => x.d <= max).sort((a, b) => a.en - b.en || a.d - b.d);

  /* ---------- avisos de zonas conocidas ---------- */
  const PASO_BG = { lat: 10.3895, lon: -75.5714 };
  /* Riesgos y zonas (riesgos.js) que quedan cerca de la ruta: primero lo prohibido, luego los peligros y las normas, en el orden del viaje */
  const zonas = pts => R_.vigentes(new Date().toLocaleDateString('sv')).filter(z => z.p).map(z => { const j = junto(z.p, pts); return { ...z, t: z.n, lejos: j.d, en: j.en }; }).filter(z => z.lejos <= z.r).sort((a, b) => R_.ORDEN[a.tipo] - R_.ORDEN[b.tipo] || a.en - b.en);
  /* Para las rutas hechas a mano: por dónde pasa cada tramo. Devuelve { mal: tramos que cruzan tierra o una zona que se debe rodear, tierra, bajos, zonas: nombres, fuera: hay partes sin mapa de la costa }.
     El mapa va en cuadros de 275 m: un toque corto a tierra, o junto a la salida y la llegada (muelles, playas), no cuenta. */
  async function revisar(pts) {
    const r = { mal: new Set(), tierra: false, bajos: false, zonas: [], fuera: false }; if (pts.length < 2) return r;
    const hay = await cargar(), L = largo(pts), paso = Math.max(0.05, L / 20000), a = pts[0], b = pts[pts.length - 1], Z = R_.vigentes(new Date().toLocaleDateString('sv')).filter(z => z.evita && z.p);
    const enZona = (z, p) => Array.isArray(z.evita) ? p.lat >= z.evita[0] && p.lat <= z.evita[1] && p.lon >= z.evita[2] && p.lon <= z.evita[3] : dist(p, z.p) <= z.evita;
    let seco = 0, tramos = new Set(), bajo = 0;
    for (let i = 1; i < pts.length; i++) {
      const s = dist(pts[i - 1], pts[i]), n = Math.max(1, Math.ceil(s / paso));
      for (let q = 0; q < n; q++) {
        const p = { lat: pts[i - 1].lat + (pts[i].lat - pts[i - 1].lat) * q / n, lon: pts[i - 1].lon + (pts[i].lon - pts[i - 1].lon) * q / n }, c = col(p.lon), f = fil(p.lat);
        Z.forEach(z => { if (enZona(z, p)) { r.mal.add(i - 1); if (!r.zonas.includes(z.n)) r.zonas.push(z.n); } });
        if (!hay || !dentro(c, f)) { r.fuera = true; seco = 0; tramos.clear(); continue; }
        const v = M[f * G.w + c];
        if (!v && dist(p, a) > 0.4 && dist(p, b) > 0.4) { seco += s / n; tramos.add(i - 1); if (seco > 0.3) { r.tierra = true; tramos.forEach(t => r.mal.add(t)); } } else { seco = 0; tramos.clear(); }
        if (v === 2 && dist(p, PASO_BG) > 0.6) { bajo += s / n; if (bajo > 0.15) r.bajos = true; } else bajo = 0;
      }
    }
    return r;
  }
  /* Río y bahías: ahí la ola de mar abierto no aplica */
  const protegida = p => (p.lat > 9.9 && p.lat < 11.085 && p.lon > -74.846 && p.lon < -74.70) || (p.lat > 10.27 && p.lat < 10.43 && p.lon > -75.565 && p.lon < -75.49) || (p.lat > 10.72 && p.lat < 10.99 && p.lon > -74.56 && p.lon < -74.27);

  function gpx(o, d, pts) {
    const e = s => String(s).replace(/[<>&"']/g, '');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Water App" xmlns="http://www.topografix.com/GPX/1/1"><rte><name>${e(o.n)} - ${e(d.n)}</name>` + pts.map((p, i) => `<rtept lat="${p.lat}" lon="${p.lon}"><name>${i === 0 ? e(o.n) : i === pts.length - 1 ? e(d.n) : 'WP' + i}</name></rtept>`).join('') + '</rte></gpx>';
  }
  return { SITIOS, TIPO, norm, buscar, exacto, menciones, cargar, trazar, revisar, dist, rumboG, largo, muestras, junto, cerca, zonas, protegida, gpx };
})();
if (typeof module !== 'undefined') module.exports = RUTAS;
