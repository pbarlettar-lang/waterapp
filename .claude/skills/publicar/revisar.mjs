#!/usr/bin/env node
/* Revisión antes de publicar Water App. No cambia nada: solo mira y avisa.
   node .claude/skills/publicar/revisar.mjs                     revisa esta copia contra origin/main
   node .claude/skills/publicar/revisar.mjs --servidor X.json   además compara apps-script/ con el servidor en vivo (X = exportación de Drive)
   Termina en 1 si hay algo que impide publicar. Los avisos no la detienen. */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const RAIZ = new URL('../../../', import.meta.url).pathname; process.chdir(decodeURIComponent(RAIZ));
const git = (...a) => execFileSync('git', ['-c', 'core.quotePath=false', ...a], { encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'pipe'] });
const leer = f => readFileSync(f, 'utf8'), fallas = [], avisos = [], lista = l => l.join(', ');
const i = process.argv.indexOf('--servidor'), EXPORTADO = i > 0 ? process.argv[i + 1] : null;
if (i > 0 && !EXPORTADO) { console.error('Falta el archivo después de --servidor.'); process.exit(1); }

/* 1. Nada con errores de escritura: un solo archivo malo deja la app en blanco. */
const compila = (codigo, nombre) => { try { new vm.Script(codigo, { filename: nombre }); } catch (e) { fallas.push(`${nombre} tiene un error de escritura: ${e.message}`); } };
const js = d => readdirSync(d).filter(f => f.endsWith('.js')).map(f => (d === '.' ? '' : d + '/') + f);
[...js('.'), ...js('app'), ...js('historia')].forEach(f => compila(leer(f), f));
for (const f of ['index.html', 'app/index.html', 'app/viaje.html', 'app/certificado.html'])
  for (const m of leer(f).matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g))
    if (!/type="(?!text\/javascript)/.test(m[1])) compila(m[2], f);
const gs = readdirSync('apps-script').filter(f => f.endsWith('.gs'));
gs.forEach(f => compila(leer('apps-script/' + f), 'apps-script/' + f));

/* 2. Lista de archivos que la app guarda en el celular. */
const sw = leer('app/sw.js'), SHELL = [...(sw.match(/const SHELL = \[([^\]]*)\]/) || ['', ''])[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
if (!SHELL.length) fallas.push('No encontré la lista SHELL en app/sw.js.');
const enDisco = p => p === '/app/' ? 'app/index.html' : p.slice(1);
const perdidos = SHELL.filter(p => !existsSync(enDisco(p)));
if (perdidos.length) fallas.push(`SHELL nombra archivos que no existen (la versión nueva no se instalaría): ${lista(perdidos)}`);
const fuera = [...leer('app/index.html').matchAll(/<script src="(\/[^"?]+\.js)"/g)].map(m => m[1]).filter(p => !SHELL.includes(p));
if (fuera.length) fallas.push(`La app carga al abrir archivos que no están en SHELL: ${lista(fuera)}`);

/* 3. Copia al día y número de versión. */
let hayMain = true; try { git('rev-parse', '--verify', 'origin/main'); } catch { hayMain = false; fallas.push('No encuentro origin/main. Corre: git fetch origin main'); }
if (hayMain) {
  let base = ''; try { base = git('merge-base', 'origin/main', 'HEAD').trim(); } catch { fallas.push('Esta copia no comparte historia con origin/main.'); }
  if (base && base !== git('rev-parse', 'origin/main').trim()) fallas.push('A esta copia le faltan cambios de main. Une main antes de publicar.');
  const nuevos = git('ls-files', '--others', '--exclude-standard'), cambios = (git('diff', '--name-only', 'origin/main') + nuevos).split('\n').filter(Boolean);
  const num = t => +(t.match(/const C = 'waterapp-v(\d+)'/) || [])[1], antes = num(git('show', 'origin/main:app/sw.js')), ahora = num(sw);
  const deApp = cambios.filter(f => f !== 'app/sw.js' && (/^app\/.*\.(js|html|css)$/.test(f) || SHELL.some(p => enDisco(p) === f)));
  if (!ahora) fallas.push('No pude leer el número de versión (C) en app/sw.js.');
  else if (ahora < antes) fallas.push(`El número de app/sw.js bajó: v${ahora}, y main va en v${antes}.`);
  else if (deApp.length && ahora <= antes) fallas.push(`Cambió la app y falta subir C en app/sw.js (sigue en v${ahora}): ${lista(deApp.slice(0, 6))}`);
  if (cambios.some(f => /^apps-script\/.*\.gs$/.test(f)) && !EXPORTADO) avisos.push('Cambia el servidor: compara con lo que está en vivo (--servidor) y publica primero el servidor y después la app.');
}

/* 4. Seguridad del servidor. */
const sinNotas = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const servidor = Object.fromEntries(gs.map(f => [f.slice(0, -3).normalize('NFC'), leer('apps-script/' + f)]));
const revisaServidor = (archivos, donde) => {
  const t = sinNotas(Object.values(archivos).join('\n'));
  if (!/const MANTENIMIENTO\s*=\s*false\b/.test(t)) fallas.push(`${donde}: MANTENIMIENTO no está en false en Código.gs.`);
  if (/\bHtmlService\b/.test(t)) fallas.push(`${donde}: usa HtmlService. Una página de Apps Script deja que cualquiera ejecute funciones internas.`);
  return t;
};
const todo = revisaServidor(servidor, 'Copia del servidor');
const permitidas = (todo.match(/const permitidas = \{([\s\S]*?)\};/) || [])[1] || '';
if (!permitidas) fallas.push('No encontré la lista permitidas en WhatsApp.gs.');
const pedidas = new Set([...js('app'), 'app/index.html', 'app/viaje.html', 'app/certificado.html'].flatMap(f => [...leer(f).matchAll(/\b(?:api|llama|llamar)\('(app\w+)'/g)].map(m => m[1])));
const cerradas = [...pedidas].filter(n => !new RegExp(`\\b${n}\\s*:`).test(permitidas));
if (cerradas.length) fallas.push(`La app pide funciones que no están en permitidas: ${lista(cerradas)}`);

/* 5. ¿La copia del repositorio es igual a lo que está en vivo? */
if (EXPORTADO) {
  let d = JSON.parse(leer(EXPORTADO)); if (d.content) d = JSON.parse(Buffer.from(d.content, 'base64').toString('utf8'));   // tal como lo entrega el conector de Drive
  const vivo = Object.fromEntries(d.files.filter(f => f.type === 'server_js').map(f => [f.name.normalize('NFC'), f.source]));
  const limpio = t => t.replace(/\r/g, '').replace(/[ \t]+$/gm, '').trim();
  revisaServidor(vivo, 'Servidor en vivo');
  const dif = Object.keys(servidor).filter(n => n in vivo && limpio(vivo[n]) !== limpio(servidor[n])), soloVivo = Object.keys(vivo).filter(n => !(n in servidor)), soloRepo = Object.keys(servidor).filter(n => !(n in vivo));
  if (dif.length) avisos.push(`Distintos del servidor en vivo: ${lista(dif)}. Mira cuál es el nuevo antes de pegar nada.`);
  if (soloVivo.length) avisos.push(`Están en vivo y faltan en el repositorio: ${lista(soloVivo)}`);
  if (soloRepo.length) avisos.push(`Están en el repositorio y no en vivo: ${lista(soloRepo)}`);
  if (!dif.length && !soloVivo.length && !soloRepo.length) console.log(`Servidor en vivo y repositorio: iguales (${Object.keys(vivo).length} archivos).`);
}

avisos.forEach(a => console.log('AVISO  ' + a)); fallas.forEach(f => console.log('FALLA  ' + f));
console.log(fallas.length ? `\nNo publicar: ${fallas.length} por arreglar.` : '\nRevisión bien.');
process.exitCode = fallas.length ? 1 : 0;
