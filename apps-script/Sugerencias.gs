/**
 * Buzón de sugerencias de Water App.
 * Archivo "Sugerencias" del proyecto de Apps Script de Water App.
 *
 * Los afiliados responden en la app: "¿Qué sientes que te hace falta para hacer más fácil
 * la vida en el agua?". Cada respuesta queda en la pestaña "Sugerencias" de la hoja
 * (se crea sola) y les llega un push a los administradores.
 *
 * Funciones de la API (agregarlas a la lista "permitidas" de api_() en WhatsApp.gs):
 *   appSugerir, appSugerencias
 */

const SUG_COLS = ['Fecha', 'ID', 'Código', 'Nombre', 'Correo', 'Celular', 'Tema', 'Sugerencia', 'Estado'];
const SUG_TEMAS = ['Seguridad en el agua', 'Clima y rutas', 'Proveedores y servicios', 'Marinas y reservas', 'Eventos y comunidad', 'Cuidar el agua', 'Otra idea'];
const sugHoja_ = () => hoja_('Sugerencias', SUG_COLS);

/** Un afiliado deja su sugerencia. */
function appSugerir(token, d) {
  return conSesion_(token, u => {
    const texto = limpio_(d && d.texto, 1500);
    if (texto.length < 3) return { ok: false, error: 'Cuéntanos tu idea en unas palabras.' };
    const tema = SUG_TEMAS.indexOf(String(d && d.tema)) >= 0 ? String(d.tema) : 'Otra idea';
    const id = 'SG-' + Utilities.formatDate(new Date(), ZONA, 'yyyyMMddHHmmss');
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      sugHoja_().appendRow([hoy_(), id, u.codigo, limpio_(u.nombre, 120), limpio_(u.correo, 120), limpio_(u.celular, 40), tema, texto, 'Nueva']);
    } finally { lock.releaseLock(); }
    try { pushAdmins_('Nueva sugerencia en el buzón', String(u.nombre).split(' ')[0] + ': ' + texto.slice(0, 120), '/app/#/buzon'); } catch (e) {}
    return { ok: true };
  });
}

/** Lista de sugerencias (solo administradores), la más reciente primero. */
function appSugerencias(token) {
  return conSesion_(token, u => {
    if (!esAdmin_(u)) return { ok: false, error: 'Solo los administradores pueden ver el buzón.' };
    const sh = sugHoja_(), n = sh.getLastRow();
    const filas = n < 2 ? [] : sh.getRange(2, 1, n - 1, SUG_COLS.length).getDisplayValues();
    const lista = filas.map(r => ({ fecha: r[0], id: r[1], nombre: r[3], correo: r[4], celular: r[5], tema: r[6], texto: r[7] })).reverse();
    return { ok: true, lista: lista.slice(0, 300), total: lista.length };
  });
}
