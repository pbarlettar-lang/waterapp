/* Historia de Instagram "Soy socio fundador" de Water App.
   Dibuja una imagen 1080×1920 con el nombre y número del afiliado y la comparte
   con el menú de compartir del celular (ahí aparece Instagram → Tu historia).
   Uso: HISTORIA.abrir({ nombre: 'Will', numero: 23, link: 'https://…' }) */
(function () {
  var W = 1080, H = 1920;
  var BASE = '/historia/';
  var C = { ink: '#1f2a2f', sea: '#173a47', aqua: '#22b5e3', lime: '#bde682', sand: '#ebe3d8', white: '#ffffff' };

  function cargar(src) {
    return new Promise(function (ok, mal) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = mal; i.src = src; });
  }
  function redondo(x, ctx, a, b, w, h, r) {
    x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
  }
  function ajustar(x, txt, fuente, max, tam) {
    var t = tam; do { x.font = fuente.replace('{t}', t); t -= 4; } while (x.measureText(txt).width > max && t > 30); return t + 4;
  }

  async function dibujar(d) {
    try { await Promise.all([document.fonts.load('80px "Bowlby One"'), document.fonts.load('700 40px Barlow'), document.fonts.load('500 40px Barlow')]); } catch (e) {}
    var imgs = await Promise.all([cargar(BASE + 'capitan.jpg'), cargar(BASE + 'logo.png')]);
    var cap = imgs[0], logo = imgs[1];
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var x = cv.getContext('2d');
    var nombre = String(d.nombre || '').trim().split(/\s+/).slice(0, 2).join(' ') || 'Fundador';
    var num = '#' + String(d.numero || '').replace(/^#/, '');

    // fondo: noche marina
    var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#22313a'); g.addColorStop(.55, C.ink); g.addColorStop(1, '#0f3542');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // olas suaves al fondo
    x.globalAlpha = .16; x.strokeStyle = C.aqua; x.lineWidth = 5;
    for (var k = 0; k < 5; k++) { var y0 = 1620 + k * 64; x.beginPath(); for (var px = -20; px <= W + 20; px += 10) { var py = y0 + Math.sin(px / 70 + k) * 14; px === -20 ? x.moveTo(px, py) : x.lineTo(px, py); } x.stroke(); }
    x.globalAlpha = 1;

    // logo
    var lw = 470, lh = lw * logo.height / logo.width; x.drawImage(logo, (W - lw) / 2, 150, lw, lh);

    // píldora
    x.font = '34px "Bowlby One"'; x.textAlign = 'center'; x.textBaseline = 'middle';
    var pill = 'SOY SOCIO FUNDADOR', pw = x.measureText(pill).width + 80;
    x.fillStyle = C.lime; redondo(x, null, (W - pw) / 2, 360, pw, 74, 37); x.fill();
    x.fillStyle = C.ink; x.fillText(pill, W / 2, 399);

    // foto del Capitán
    var fx = 110, fy = 470, fw = 860, fh = 790;
    x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 50; x.shadowOffsetY = 20;
    x.fillStyle = C.aqua; redondo(x, null, fx - 10, fy - 10, fw + 20, fh + 20, 58); x.fill(); x.restore();
    x.save(); redondo(x, null, fx, fy, fw, fh, 48); x.clip(); var sh = cap.width * fh / fw; x.drawImage(cap, 0, (cap.height - sh) / 2, cap.width, sh, fx, fy, fw, fh);
    x.restore();

    // sello con el número
    var cx = fx + fw - 55, cy = fy + 35, r = 135;
    x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 30; x.shadowOffsetY = 10;
    x.fillStyle = C.lime; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); x.restore();
    x.strokeStyle = C.ink; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, r - 16, 0, Math.PI * 2); x.stroke();
    x.fillStyle = C.ink; x.font = '700 30px Barlow'; x.fillText('FUNDADOR', cx, cy - 60);
    ajustar(x, num, '{t}px "Bowlby One"', r * 1.55, 88); x.fillText(num, cx, cy + 14);
    x.font = '700 24px Barlow'; x.fillText('WATER APP', cx, cy + 78);

    // texto principal
    x.fillStyle = C.white; x.textAlign = 'center';
    ajustar(x, nombre.toUpperCase(), '{t}px "Bowlby One"', 900, 92);
    x.fillText(nombre.toUpperCase(), W / 2, 1345);
    x.fillStyle = C.sand; x.font = '500 42px Barlow';
    x.fillText('ya es parte de la familia Water Pro', W / 2, 1425);

    // llamado
    x.fillStyle = C.aqua; redondo(x, null, 160, 1500, 760, 110, 55); x.fill();
    x.fillStyle = '#10303d'; x.font = '40px "Bowlby One"'; x.fillText('¡SÚBETE A BORDO!', W / 2, 1557);
    x.fillStyle = C.white; x.font = '700 44px Barlow'; x.fillText('Afíliate gratis en waterpro.com.co', W / 2, 1680);
    x.fillStyle = C.lime; x.font = '700 40px Barlow'; x.fillText('@waterprofest', W / 2, 1744);

    return new Promise(function (ok) { cv.toBlob(function (b) { ok(b); }, 'image/png'); });
  }

  var CSS = '.hst-o{position:fixed;inset:0;z-index:9999;background:rgba(10,18,22,.88);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Barlow,system-ui,sans-serif;color:#ebe3d8}' +
    '.hst-c{width:100%;max-width:400px;max-height:100%;overflow:auto;background:#2e2e2e;border-radius:22px;padding:18px;text-align:center;position:relative}' +
    '.hst-c h3{font:400 20px "Bowlby One",sans-serif;margin:4px 36px 10px;color:#fff}' +
    '.hst-p{width:62%;aspect-ratio:9/16;border-radius:14px;background:#1f2a2f;display:flex;align-items:center;justify-content:center;margin:0 auto;overflow:hidden}' +
    '.hst-p img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.hst-b{display:flex;align-items:center;justify-content:center;width:100%;min-height:50px;margin-top:12px;border:0;border-radius:999px;background:#bde682;color:#1f2a2f;font:400 15px "Bowlby One",sans-serif;letter-spacing:.03em;cursor:pointer;text-decoration:none}' +
    '.hst-b.s{background:transparent;border:1.5px solid #ebe3d8;color:#ebe3d8;font:700 15px Barlow,sans-serif}' +
    '.hst-b[disabled]{opacity:.6}' +
    '.hst-x{position:absolute;top:8px;right:10px;width:40px;height:40px;border:0;background:none;color:#ebe3d8;font-size:28px;cursor:pointer}' +
    '.hst-t{font-size:14px;line-height:1.4;margin:12px 0 0;color:#c9c0b4}';

  var abierto = null;
  function abrir(d, alCerrar) {
    if (abierto) return;
    if (!document.getElementById('hst-css')) { var s = document.createElement('style'); s.id = 'hst-css'; s.textContent = CSS; document.head.appendChild(s); }
    var o = document.createElement('div'); o.className = 'hst-o'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Compartir en tu historia de Instagram');
    o.innerHTML = '<div class="hst-c"><button class="hst-x" type="button" aria-label="Cerrar">×</button><h3>Tu historia de fundador</h3>' +
      '<div class="hst-p"><span>Preparando tu imagen…</span></div>' +
      '<button class="hst-b" type="button" disabled>Compártelo en tu historia</button>' +
      '<a class="hst-b s" download="Water_App_socio_fundador.png" style="display:none">Descargar imagen</a>' +
      '<p class="hst-t"></p></div>';
    document.body.appendChild(o); abierto = o;
    var prev = o.querySelector('.hst-p'), bC = o.querySelector('.hst-b'), bD = o.querySelector('a.hst-b'), tip = o.querySelector('.hst-t');
    var url = null, archivo = null;
    function cerrar() { if (url) URL.revokeObjectURL(url); o.remove(); abierto = null; if (alCerrar) alCerrar(); }
    o.querySelector('.hst-x').addEventListener('click', cerrar);
    o.addEventListener('click', function (e) { if (e.target === o) cerrar(); });

    dibujar(d).then(function (blob) {
      archivo = new File([blob], 'Water_App_socio_fundador.png', { type: 'image/png' });
      url = URL.createObjectURL(blob);
      prev.innerHTML = ''; var im = document.createElement('img'); im.src = url; im.alt = 'Tu historia de socio fundador de Water App'; prev.appendChild(im);
      bD.href = url; bD.style.display = 'flex';
      var puede = !!(navigator.canShare && navigator.canShare({ files: [archivo] }));
      if (puede) {
        bC.disabled = false;
        tip.textContent = 'Toca el botón, elige Instagram y luego "Historia". Tip: ponle el sticker de enlace con waterpro.com.co/#afiliate.';
      } else {
        bC.style.display = 'none'; bD.classList.remove('s');
        tip.textContent = 'Descarga la imagen y súbela a tu historia de Instagram desde el celular. Etiqueta a @waterprofest.';
      }
    }).catch(function () { prev.innerHTML = '<span>No pudimos crear la imagen. Intenta de nuevo.</span>'; });

    bC.addEventListener('click', function () {
      if (!archivo) return;
      navigator.share({ files: [archivo], title: 'Soy socio fundador de Water App', text: '¡Soy socio fundador de Water App! Afíliate gratis' + (d.link ? ': ' + d.link : ' en waterpro.com.co') })
        .catch(function () {});
    });
  }

  window.HISTORIA = { abrir: abrir, dibujar: dibujar };
})();
