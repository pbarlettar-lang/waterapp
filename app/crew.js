/* Water App · Crew: la red social. Fotos del mar con nota del 1 al 10, anécdotas y comentarios.
   Sale para todos los afiliados. Lo que escribe la gente va siempre con esc() y translate="no".
   La foto se achica en el celular antes de subirla y así pierde la ubicación que trae escondida; el lugar es solo la ciudad.
   Las fotos bajan de a pocas cuando se van a ver y quedan guardadas en este celular (caché wa-crew-fotos). */
const CREW = (() => {
  const css = document.createElement('style');
  css.textContent = `.crSeg{display:flex;margin:14px 18px 0;background:var(--ink2);border-radius:99px;padding:4px}.crSeg a{flex:1;min-height:44px;display:flex;align-items:center;justify-content:center;border-radius:99px;font-weight:700;font-size:15px;color:var(--muted);text-decoration:none}.crSeg a.on{background:var(--sand);color:var(--ink)}
.crP{padding:20px 0 14px;border-bottom:1px solid #474747}.crA{display:flex;align-items:center;gap:11px;padding:0 18px 11px}.crA>span:nth-child(2){flex:1;min-width:0;line-height:1.25}.crA small{display:block;color:var(--muted);font-size:14px}.crI{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:15px;color:#10303d;flex:none}
.crF{position:relative;display:block;width:100%;background:#24404a;overflow:hidden}.crF img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.crF span{position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);font-size:14px}
.crT{margin:0 18px;background:var(--sea);border-radius:18px;padding:22px 20px;font-size:19px;line-height:1.4;font-weight:600;white-space:pre-wrap;overflow-wrap:anywhere}.crB{padding:12px 18px 0}.crB>p{margin:0 0 10px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}
.crV{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:15px;margin-bottom:8px}.crN{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px}.crN button{height:46px;padding:0;border:0;border-radius:10px;background:var(--card);color:var(--sand);font-weight:800;font-size:16px;cursor:pointer}.crN .si{background:var(--gold);color:#3a2a00}
.crR{display:flex;align-items:center;gap:12px;background:var(--ink2);border-radius:14px;padding:10px 14px}.crR>.disp{font-size:28px;color:var(--gold)}.crR>span:nth-child(2){flex:1;min-width:0;line-height:1.25}.crR small{display:block;color:var(--muted);font-size:14px}
.crL{border:0;background:none;padding:0 8px;min-height:44px;font-weight:700;color:var(--aqua);font-size:15px;cursor:pointer;display:inline-flex;align-items:center;gap:7px}.crL.b{color:var(--sand)}.crL.on{color:var(--lime)}
.crS{display:block;width:100%;padding:0;border:0;border-radius:18px;overflow:hidden;background:var(--card);color:var(--sand);text-align:left;text-decoration:none;cursor:pointer}.crS .tx{display:flex;align-items:center;gap:12px;padding:12px 16px 14px}.crS .tx>span:first-child{flex:1;min-width:0;line-height:1.35}.crS .disp{color:var(--gold);font-size:25px;flex:none}
.crO{display:block;width:100%;min-height:54px;text-align:left;border:0;border-bottom:1px solid #4a4a4a;background:none;color:var(--sand);font-weight:600;font-size:17px;padding:8px 0;cursor:pointer}.crO small{display:block;font-weight:400;color:var(--muted);font-size:14px}
.crE{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:8px}.crE button,.crFi{min-height:52px;border:1.5px solid #6a6a6a;border-radius:14px;background:none;color:var(--sand);font-weight:700;padding:8px;line-height:1.2;cursor:pointer}.crE button[aria-pressed=true]{background:var(--aqua);border-color:var(--aqua);color:#10303d}
.crFi{display:flex;align-items:center;justify-content:center;gap:9px;margin-top:14px;border-style:dashed}.crFi input{position:absolute;opacity:0;width:1px;height:1px}.crFi:focus-within{outline:2px solid var(--aqua)}.crK{display:flex;gap:11px;align-items:flex-start;margin-top:14px;font-size:15px;line-height:1.4}.crK input{width:24px;height:24px;flex:none;margin:0;accent-color:var(--aqua)}
.crI{overflow:hidden}.crI img{width:100%;height:100%;object-fit:cover;display:block}.crC{display:flex;gap:11px;padding:11px 0;line-height:1.35}.crC .crI{width:36px;height:36px;font-size:13px}.crC>span:nth-child(2){flex:1;min-width:0;overflow-wrap:anywhere}`;
  css.textContent += `.crIn{margin-top:16px}.crH{display:flex;align-items:center;gap:10px;color:var(--sand);text-decoration:none;min-height:48px}.crH>span:first-child{flex:1;min-width:0}.crH strong{display:block;font-size:20px;font-weight:400}.crH small{color:var(--muted);font-size:14px}.crVer{font-weight:700;font-size:14px;color:var(--gold);white-space:nowrap}
.crFr{display:flex;gap:9px;overflow-x:auto;margin:8px -18px 0;padding:0 18px 4px;scrollbar-width:none}.crFr::-webkit-scrollbar{display:none}.crT1{position:relative;flex:none;width:112px;height:140px;border:0;border-radius:16px;overflow:hidden;background:var(--sea);color:#fff;padding:0;cursor:pointer;text-align:left}.crT1 em{position:absolute;left:0;right:0;bottom:0;padding:22px 9px 8px;font-style:normal;font-weight:700;font-size:13px;background:linear-gradient(transparent,#000b)}.crT1 b{position:absolute;left:6px;top:6px;right:6px;background:var(--gold);color:#3a2a00;border-radius:8px;font-size:11px;padding:3px 6px;text-align:center}
.crT1.mas{background:none;border:1.5px dashed var(--gold);color:var(--gold);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font-weight:700;font-size:14px;text-align:center}.crT2{position:absolute;inset:0;padding:11px 10px;font-weight:600;font-size:13px;line-height:1.35;overflow-wrap:anywhere}.crNa{flex:1;display:flex;align-items:center;background:var(--card);border-radius:16px;padding:12px 14px;color:var(--sand);text-decoration:none;font-size:15px;line-height:1.4}.crPa{display:flex;align-items:center;gap:11px;min-height:34px}
.crGl{position:absolute;top:0;left:calc(50% + 14px);background:var(--sand);color:#10303d;border-radius:99px;min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;font-size:11px;font-weight:800;line-height:18px;text-align:center}`;
  document.head.appendChild(css);
  css.textContent += `.crW{display:flex;gap:8px;align-items:flex-start;font-size:15px;line-height:1.4;margin:0 0 10px!important}.crW svg{flex:none;margin-top:1px}.crG{max-height:46vh;overflow-y:auto;margin-top:10px}.crG label,.crAj label{display:flex;align-items:center;gap:12px;min-height:58px;border-bottom:1px solid #474747;cursor:pointer}.crG label>span:nth-child(2),.crAj label>span{flex:1;min-width:0;line-height:1.3;overflow-wrap:anywhere}.crG small,.crAj small{display:block;color:var(--muted);font-size:14px}.crG input,.crAj input{width:24px;height:24px;flex:none;margin:0;accent-color:var(--aqua)}.crG .crI{width:38px;height:38px;font-size:14px}`;
  /* muro y perfil: fotos grandes, acciones a la mano y la marea que sube al votar */
  css.textContent += `.crA a{display:contents;color:inherit;text-decoration:none}.crA a>span:nth-child(2){flex:1;min-width:0;line-height:1.25}.crP{padding:14px 0 16px}.crP .crF{touch-action:manipulation;-webkit-user-select:none;user-select:none}.crAc{display:flex;align-items:center;gap:4px;margin:0 -9px 4px}.crAc button,.crAc>span{border:0;background:none;color:var(--sand);min-height:46px;padding:0 9px;display:inline-flex;align-items:center;gap:7px;font-weight:700;font-size:16px;cursor:pointer}.crAc>span{cursor:default}.crAc .on{color:var(--aqua)}.crAc .crGu{margin-left:auto}.crAc .crGu.on{color:var(--gold)}.crVz .aba .nn{margin-left:8px}.crAc .on svg{animation:crOla .5s ease}@keyframes crOla{40%{transform:translateY(-6px) scale(1.25)}}
.crTx{margin:0 0 8px!important}.crTx a,.crCo a{color:inherit;text-decoration:none}.crCo{margin:0 0 5px!important;font-size:15px;line-height:1.4;overflow-wrap:anywhere}.crEs{display:block;width:100%;border:0;background:none;color:var(--muted);text-align:left;font:inherit;font-size:15px;min-height:44px;padding:0;cursor:pointer}
.crMa{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2}.crMa svg{position:absolute;left:0;width:200%;height:100%;top:100%;animation:crSube 1.7s cubic-bezier(.3,.8,.3,1) forwards,crMece 1.7s linear}.crMa b{position:absolute;inset:0;display:grid;place-items:center;font-family:'Bowlby One',sans-serif;font-weight:400;font-size:92px;color:#fff;text-shadow:0 3px 18px #0009;animation:crNum 1.7s ease forwards}.crMa b.pal{font-size:58px}@keyframes crSube{0%{top:100%}45%,70%{top:var(--h)}100%{top:104%}}@keyframes crMece{to{transform:translateX(-50%)}}@keyframes crNum{0%{opacity:0;transform:scale(.5)}35%{opacity:1;transform:scale(1.08)}75%{opacity:1;transform:none}100%{opacity:0}}@media(prefers-reduced-motion:reduce){.crMa svg{animation:none;top:var(--h)}.crMa b{animation:none}.crAc .on svg{animation:none}}
.crPe{position:relative;background:linear-gradient(170deg,#22b5e3,#1b6f8e 55%,var(--sea));padding:22px 18px 74px;margin-top:4px;text-align:center}.crPe>svg{position:absolute;left:0;right:0;bottom:-1px;width:100%;height:46px}.crPc{display:flex;flex-direction:column;align-items:center;margin-top:-88px;position:relative;padding:0 18px}.crPc .crI{width:116px;height:116px;font-size:38px;border:5px solid var(--ink);box-sizing:border-box}.crPc.cap .crI{box-shadow:0 0 0 3px var(--gold)}.crPc h2{font-size:25px;margin:12px 0 0;font-weight:400;overflow-wrap:anywhere;text-align:center}.crEst{display:flex;justify-content:center;margin:16px 0 0;width:100%;max-width:360px}.crEst>*{flex:1;text-align:center;line-height:1.2;color:var(--muted);font-size:14px}.crEst b{display:block;color:var(--sand);font-family:'Bowlby One',sans-serif;font-weight:400;font-size:21px;margin-bottom:3px}
.crGr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;margin-top:22px}.crGr>button{position:relative;aspect-ratio:1;border:0;padding:0;overflow:hidden;background:var(--sea);color:var(--sand);cursor:pointer;text-align:left}.crGr em{position:absolute;right:5px;bottom:5px;font-style:normal;font-weight:800;font-size:13px;background:#000a;color:#fff;border-radius:99px;padding:3px 8px;display:flex;align-items:center;gap:4px;z-index:1}.crGr .crT2{font-size:14px}.crMs{background:var(--aqua)!important;color:#10303d!important}`;
  /* historias: cada persona va en un salvavidas; de colores si hay algo sin ver */
  css.textContent += `.crHs{display:flex;gap:12px;overflow-x:auto;padding:4px 18px 14px;scrollbar-width:none}.crHs::-webkit-scrollbar{display:none}.crHs button{flex:none;width:78px;border:0;background:none;color:var(--sand);padding:0;cursor:pointer;font:inherit;font-size:13px;line-height:1.25;text-align:center}.crHs button>span:last-child{display:block;margin-top:7px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.crSv{position:relative;display:block;width:74px;height:74px;margin:0 auto;border-radius:50%;background:repeating-conic-gradient(from -22.5deg,var(--coral) 0 45deg,var(--sand) 45deg 90deg);box-shadow:inset 0 0 0 1px #0003}.crSv.ya{background:#5b5b5b}.crSv .crI{position:absolute;inset:8px;width:auto;height:auto;font-size:20px;border:3px solid var(--ink)}.crSv i{position:absolute;right:-2px;bottom:-2px;width:26px;height:26px;border-radius:50%;background:var(--aqua);border:3px solid var(--ink);display:grid;place-items:center;box-sizing:border-box}.crSv.sin{background:none;box-shadow:inset 0 0 0 2px #6a6a6a}
.crVz{position:fixed;inset:0;z-index:48;background:#101a1e;color:#fff;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;outline:0}.crVz .caja{position:relative;height:100%;max-width:560px;margin:0 auto;overflow:hidden}.crVz .crF{position:absolute;inset:0;background:none;color:#fff}.crVz .crF img{width:100%;height:100%;object-fit:contain}.crVz .arr{position:absolute;z-index:3;left:0;right:0;top:0;padding:calc(10px + var(--st)) 12px 34px;background:linear-gradient(#000a,#0000)}.crVz .bar{display:flex;gap:4px;margin-bottom:10px}.crVz .bar span{flex:1;height:3px;border-radius:9px;background:#ffffff55;overflow:hidden}.crVz .bar i{display:block;height:100%;width:0;background:#fff}.crVz .qn{display:flex;align-items:center;gap:10px}.crVz .qn>a,.crVz .qn>span{display:flex;align-items:center;gap:10px;flex:1;min-width:0;color:#fff;text-decoration:none;line-height:1.2}.crVz .qn small{display:block;font-size:13px;opacity:.9}.crVz .ib{background:none;color:#fff}.crVz .aba{position:absolute;z-index:3;left:0;right:0;bottom:0;padding:44px 18px calc(18px + env(safe-area-inset-bottom));background:linear-gradient(#0000,#000b);pointer-events:none}.crVz .aba p{margin:0 0 12px;font-size:17px;line-height:1.4;overflow-wrap:anywhere;text-shadow:0 1px 4px #000a}.crVz .aba button,.crVz .aba .nn{pointer-events:auto;border:0;border-radius:99px;min-height:48px;padding:0 20px;background:#ffffff26;color:#fff;font:inherit;font-weight:700;font-size:16px;display:inline-flex;align-items:center;gap:9px;cursor:pointer}.crVz .aba button.on{background:var(--aqua);color:#10303d}.crVz .aba .nn{cursor:default}`;
  /* reto de la semana: el agua sube por la tarjeta; el lunes y el martes sale la foto ganadora */
  css.textContent += `.crRt{position:relative;margin:2px 18px 4px;border-radius:18px;overflow:hidden;background:linear-gradient(160deg,var(--coral),var(--gold) 90%);color:#10303d}.crRt .in1{padding:16px 16px 42px}.crRt small{display:block;font-size:14px;font-weight:700}.crRt h2{margin:5px 0 5px;font-size:24px;font-weight:400;line-height:1.12;overflow-wrap:anywhere}.crRt p{margin:0;font-weight:600;font-size:15px}.crRt .fl{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;margin-top:14px;position:relative;z-index:1}.crRt .btn{background:#10303d;color:#ebe3d8}.crRt .lk{color:#10303d;font-weight:800;text-decoration:none;min-height:44px;display:inline-flex;align-items:center;padding:0 10px}.crRt>svg{position:absolute;left:0;right:0;bottom:0;width:100%;height:34px;z-index:1}
.crRt.gano{background:var(--sea);color:var(--sand)}.crRt.gano .ft{position:relative;display:block;width:100%;padding:0;border:0;background:none;cursor:pointer}.crRt.gano .ft svg{position:absolute;left:0;right:0;bottom:-1px;width:100%;height:34px}.crRt.gano .tx{padding:4px 16px 16px;text-align:center}.crRt.gano small{color:var(--gold)}.crRt.gano .nv{display:flex;align-items:center;gap:10px;text-align:left;border-top:1px solid #4f6f7a;margin-top:14px;padding-top:12px}.crRt.gano .nv>a{flex:1;min-width:0;color:inherit;text-decoration:none;overflow-wrap:anywhere;line-height:1.3}.crRt.gano .nv span{display:block;font-size:14px;color:#c9d6da}.crRt.gano .btn{background:var(--aqua);color:#10303d}`;
  /* varias fotos en una publicación: se pasan con el dedo */
  css.textContent += `.crCa{position:relative;display:block}.crCb{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain}.crCb::-webkit-scrollbar{display:none}.crCb>.crF{flex:0 0 100%;scroll-snap-align:center;scroll-snap-stop:always}.crNn{position:absolute;right:12px;top:12px;background:#000a;color:#fff;border-radius:99px;padding:4px 11px;font-weight:700;font-size:13px;pointer-events:none;z-index:1}.crPp{display:flex;justify-content:center;gap:6px;padding:11px 0 0}.crPp i{width:7px;height:7px;border-radius:50%;background:#6a6a6a}.crPp i.on{background:var(--aqua)}.crFl{display:none;position:absolute;top:50%;margin-top:-22px;width:44px;height:44px;border:0;border-radius:50%;background:#000a;color:#fff;font-size:24px;line-height:1;cursor:pointer;z-index:1}.crFl[data-fl="1"]{right:10px}.crFl[data-fl="-1"]{left:10px}@media(hover:hover) and (pointer:fine){.crCa:hover .crFl{display:block}}.crVa{position:absolute;right:6px;top:6px;z-index:1;color:#fff;filter:drop-shadow(0 1px 3px #000b)}
.crMi{display:flex;gap:9px;overflow-x:auto;padding:8px 2px 2px;margin-top:4px}.crMi>span{position:relative;flex:none;width:104px;height:104px}.crMi img{width:100%;height:100%;object-fit:cover;border-radius:14px;display:block}.crMi button{position:absolute;right:-2px;top:-6px;width:44px;height:44px;border:0;background:none;padding:0;display:grid;place-items:center;cursor:pointer}.crMi button i{width:26px;height:26px;border-radius:50%;background:var(--sand);color:#10303d;font-style:normal;font-weight:800;font-size:14px;line-height:26px;text-align:center}`;
  document.addEventListener('scroll', e => { const b = e.target; if (!b.classList || !b.classList.contains('crCb')) return; const k = Math.round(b.scrollLeft / b.clientWidth), c = b.parentNode.parentNode, n = c.querySelector('.crNn'); n.textContent = `${k + 1}/${b.children.length}`; c.querySelectorAll('.crPp i').forEach((x, i) => x.classList.toggle('on', i === k)); }, true);
  /* comentarios: Cool a la derecha y respuestas corridas debajo */
  css.textContent += `.crC.re{margin-left:47px;padding-top:4px}.crC .ac{display:flex;gap:16px;align-items:center;margin-top:1px;font-size:14px;color:var(--muted)}.crC .ac button{border:0;background:none;color:var(--muted);font:inherit;font-weight:700;min-height:44px;padding:0;cursor:pointer}.crCl{flex:none;align-self:flex-start;border:0;background:none;color:var(--muted);min-width:44px;min-height:44px;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:700;font-size:13px;line-height:1.1;cursor:pointer}.crCl.on{color:var(--aqua)}.crCl.on svg{animation:crOla .5s ease}.crCl[disabled]{cursor:default}@media(prefers-reduced-motion:reduce){.crCl.on svg{animation:none}}.crRa{display:flex;align-items:center;gap:8px;background:var(--ink2);border-radius:12px;padding:0 4px 0 14px;margin-top:10px;font-size:15px}.crRa>span{flex:1;min-width:0;overflow-wrap:anywhere}`;
  css.textContent += `.crEst button{border:0;background:none;padding:0;font-family:inherit;cursor:pointer;min-height:44px}.crBt{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:18px}.crBt .btn{min-width:132px}.crBu{display:flex;align-items:center;gap:10px;min-height:46px;margin:0 0 14px;padding:0 16px;border-radius:99px;background:var(--ink2);color:var(--muted);text-decoration:none;font-size:16px}.crBu svg{flex:none}.crBu input{flex:1;min-width:0;height:46px;border:0;background:none;color:var(--sand);font:inherit;outline:0;-webkit-appearance:none;appearance:none}.crBu:focus-within{outline:2px solid var(--aqua)}.crPn{display:flex;align-items:center;gap:13px;min-height:64px;padding:8px 0;border-bottom:1px solid #454545;color:var(--sand);text-decoration:none}.crPn>span:last-child{flex:1;min-width:0;overflow-wrap:anywhere;line-height:1.25}.crPn strong{display:block;font-size:17px;font-weight:600}.crPn small{color:var(--gold);font-weight:700;font-size:14px}`;
  /* Crew se maneja como las redes que la gente ya conoce: barra propia abajo, muro limpio y buscador aparte */
  css.textContent += `nav.tabs.enCrew a,nav.tabs.enCrew button{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;align-items:center;justify-content:center;min-height:58px;padding:0;font-size:11px;font-weight:600;font-family:inherit;border:0;background:none;color:var(--sand);cursor:pointer}nav.tabs.enCrew a.on{color:var(--aqua)}nav.tabs.enCrew button b{width:46px;height:46px;border-radius:15px;background:var(--gold);display:grid;place-items:center}nav.tabs.enCrew .crI{width:25px;height:25px;font-size:12px}nav.tabs.enCrew a.on .crI{box-shadow:0 0 0 2px var(--ink2),0 0 0 4px var(--aqua)}
.crTa{display:flex;justify-content:center;gap:34px;border-bottom:1px solid #474747;margin:0 0 2px}.crTa a,.crTa button{min-height:46px;display:flex;align-items:center;gap:7px;color:var(--muted);font:inherit;font-weight:700;font-size:16px;text-decoration:none;border:0;border-bottom:3px solid transparent;background:none;padding:0 6px;cursor:pointer}.crTa .on{color:var(--sand);border-color:var(--aqua)}.crTa:empty{display:none}
.crVt{font-size:15px;margin:0 0 7px!important}.crVt strong{font-weight:700}.crAb{padding:4px 0 10px}.crCp{display:flex;gap:10px;overflow-x:auto;padding:0 18px 14px;scrollbar-width:none}.crCp::-webkit-scrollbar{display:none}.crCp a{flex:none;display:flex;align-items:center;gap:8px;min-height:44px;border-radius:99px;background:var(--card);padding:0 16px 0 12px;font-weight:700;color:var(--sand);text-decoration:none}
.crPr{display:flex;align-items:center;gap:18px}.crPr .crI{width:86px;height:86px;font-size:29px}.crPr.cap .crI{box-shadow:0 0 0 3px var(--gold)}.crPr .crEst{margin:0;flex:1;min-width:0;max-width:none}.crPr .crEst>*{flex:1 1 auto;min-width:0;font-size:13px;color:var(--muted)}#crMe:empty{display:none}@media(max-width:359px){.crPr{gap:10px}.crPr .crI{width:70px;height:70px;font-size:24px}.crPr .crEst>*{font-size:12px}}.crPb{display:flex;gap:9px;margin-top:14px}.crPb .btn{flex:1;min-width:0;padding:0 8px;gap:7px}#crPu:not(:empty)+.crSp{display:none}
.crMo{margin-top:14px;border-top:1px solid #474747;border-bottom:1px solid #474747}.crMo summary{min-height:50px;display:flex;align-items:center;justify-content:space-between;font-weight:600;cursor:pointer;list-style:none}.crMo summary::-webkit-details-marker{display:none}.crMo summary::after{content:'+';font-size:24px;color:var(--aqua)}.crMo[open] summary::after{content:'–'}.crMo[open]{padding-bottom:16px}.crNv{display:flex!important;align-items:center;gap:14px}.crNv>span{flex:1}`;
  const REGLAS = ['Publica cosas del agua: mar, río, playa, botes, animales, paseos.', 'Se califica la foto, nunca a la gente.', 'Solo fotos tuyas o con permiso. Pide permiso a quien salga o etiquetes.', 'Nada de menores que se puedan reconocer.', 'Sin insultos, desnudos, violencia, ventas ni datos privados.', 'Cuida el mar: no toques ni persigas animales para la foto.'];
  const MOTIVOS = ['Es ofensivo o acosa a alguien', 'Tiene desnudos o violencia', 'Sale un menor o alguien sin permiso', 'Maltrata animales o el mar', 'Es publicidad o engaño', 'Otra cosa'];
  const COL = ['#f5c451', '#bde682', '#7fd6ee', '#ebe3d8', '#8fb7d6', '#e9a77c'];
  let D = null, t = 0, pide = null, mas = false; const mem = new Map(), cola = new Set(); let bajando = false;

  let SIG = null;   // lo de quienes sigo: { c: código, t, l, mas }
  const cod = () => S.datos && S.datos.usuario && S.datos.usuario.codigo;
  const id = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  const num = x => window.WA_LANG === 'en' ? Number(x).toFixed(1) : Number(x).toFixed(1).replace('.', ',');
  const hace = f => { const m = Math.max(0, Math.round((Date.now() - f) / 6e4)); return m < 2 ? 'ahora' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.floor(m / 60)} h` : m < 2880 ? 'ayer' : m < 10080 ? `hace ${Math.floor(m / 1440)} días` : new Date(f).toLocaleDateString(window.WA_LANG === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'short' }); };
  const cara = (q, av) => av === 'WP' ? '<span class="crI wp" aria-hidden="true"><img src="/icon-192.png" alt=""></span>' : `<span class="crI" translate="no" aria-hidden="true"${av ? ` data-foto="${esc(av)}"` : ''} style="background:${COL[[...String(q)].reduce((a, c) => a + c.charCodeAt(0), 0) % COL.length]}">${esc(String(q).split(' ').map(x => x[0] || '').join('').slice(0, 2).toUpperCase())}</span>`;
  const PER = new Map();   // perfiles vistos en esta sesión
  const todas = () => [...(D ? [...D.lista, ...(D.mejores || []), ...(D.etiquetas || []), D.cuento, D.ganadora, D.una, ...(D.reto ? [...D.reto.lista, D.reto.gano && D.reto.gano.post] : []), ...(D.historias || []).flatMap(h => h.l)] : []), ...(SIG ? SIG.l : []), ...[...PER.values()].flatMap(x => x.lista || [])].filter(Boolean);
  const busca = i => todas().find(p => p.id === i);
  const iguales = (i, fn) => todas().filter(p => p.id === i).forEach(fn);
  const alPerfil = (u, dentro) => u ? `<a href="#/crew/${esc(u)}" data-close>${dentro}</a>` : dentro;

  /* ---------- datos: se ve al instante lo último guardado y se pone al día por detrás ---------- */
  const guarda = () => ls.set('wa_crew', { c: cod(), d: { ...D, lista: D.lista.slice(0, 12) } });
  function local() { if (D && D.c !== cod()) D = null; if (!D) { const g = ls.get('wa_crew', null); if (g && g.c === cod() && g.d && g.d.lista) D = { ...g.d, c: cod() }; } return D; }
  function traer(fuerza) {
    local(); if (pide) return pide; if (!S.token || (!fuerza && D && Date.now() - t < 60000)) return Promise.resolve(D);
    const c = cod();
    return pide = api('appCrew', S.token, 0).then(r => { if (!r.ok) throw new Error(r.error); if (c !== cod()) return; D = { ...r, c }; t = Date.now(); guarda(); return D; }).finally(() => { pide = null; });
  }

  /* ---------- fotos ---------- */
  const CACHE = 'wa-crew-fotos', llave = i => '/crew-foto/' + i;
  const pon = (i, src) => { mem.set(i, src); document.querySelectorAll(`[data-foto="${i}"]`).forEach(e => { const ca = e.classList.contains('crI'); if (!src) { if (ca) return; e.innerHTML = '<span>No pudimos cargar la foto</span>'; e.dataset.malo = 1; return; } delete e.dataset.malo; const im = new Image(); im.alt = e.dataset.alt || ''; im.src = src; e.replaceChildren(im); }); };
  async function baja() {
    if (bajando) return; bajando = true;
    try {
      while (cola.size) {
        const de = [...cola], g = [...de.filter(i => i.startsWith('CF-')).slice(0, 12), ...de.filter(i => !i.startsWith('CF-')).slice(0, 3)]; g.forEach(i => cola.delete(i)); const falta = [];
        let c = null; try { c = await caches.open(CACHE); } catch (e) {}
        for (const i of g) { let r = null; try { r = c && await c.match(llave(i)); } catch (e) {} if (r) pon(i, URL.createObjectURL(await r.blob())); else falta.push(i); }
        if (!falta.length) continue;
        try {
          const r = await api('appCrewFotos', S.token, falta); if (!r.ok) throw new Error(r.error);
          for (const i of falta) { const d = r.fotos[i]; if (!d) { pon(i, ''); mem.delete(i); continue; } const b = await (await fetch(d)).blob(); pon(i, URL.createObjectURL(b)); try { if (c) await c.put(llave(i), new Response(b)); } catch (e) {} }
          try { const k = c ? await c.keys() : []; for (const x of k.slice(0, Math.max(0, k.length - 200))) await c.delete(x); } catch (e) {}
        } catch (e) { falta.forEach(i => { pon(i, ''); mem.delete(i); }); }
      }
    } finally { bajando = false; }
  }
  /* las fotos de una publicación, para compartirlas como archivo */
  async function archivos(p) {
    const l = []; let c = null; try { c = await caches.open(CACHE); } catch (e) {}
    for (const i of [p.id, ...Array.from({ length: Number(p.x) || 0 }, (_, k) => `${p.id}~${k + 2}`)]) {
      let b = null; if (mem.get(i)) b = await (await fetch(mem.get(i))).blob(); else { let r = null; try { r = c && await c.match(llave(i)); } catch (e) {} if (r) b = await r.blob(); }
      if (!b) { const r = await api('appCrewFotos', S.token, [i]); if (!r.ok || !r.fotos[i]) throw new Error(r.error || 'No pudimos cargar la foto. Revisa tu señal e intenta de nuevo.'); b = await (await fetch(r.fotos[i])).blob(); }
      l.push(b);
    }
    return l;
  }
  const mira = 'IntersectionObserver' in window ? new IntersectionObserver(l => { l.forEach(x => { if (x.isIntersecting) { mira.unobserve(x.target); pedirFoto(x.target.dataset.foto); } }); }, { rootMargin: '600px' }) : null;
  const pedirFoto = i => { if (mem.has(i)) pon(i, mem.get(i)); else { cola.add(i); baja(); } };
  const fotos = raiz => raiz.querySelectorAll('[data-foto]:not([data-ya])').forEach(e => { e.dataset.ya = 1; if (mem.has(e.dataset.foto) || !mira) pedirFoto(e.dataset.foto); else mira.observe(e); });
  /* las fotos que fallaron por falta de señal se piden otra vez al volver la señal o al regresar a la app */
  const otraVez = () => { if (S.token && navigator.onLine !== false) document.querySelectorAll('[data-foto][data-malo]').forEach(e => { delete e.dataset.malo; e.innerHTML = '<span>Cargando foto…</span>'; pedirFoto(e.dataset.foto); }); };
  addEventListener('online', otraVez); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') otraVez(); });
  const marco = (p, alto, toca) => p.tipo === 'video' || p.video ? CREWVID.marco(p, alto, toca) : toca && p.x ? `<span style="display:block"><span class="crCa"><span class="crCb" tabindex="0" role="group" aria-label="Fotos de esta publicación">${Array.from({ length: p.x + 1 }, (_, i) => cuadroFoto(p, alto, i ? p.id + '~' + (i + 1) : p.id)).join('')}</span><span class="crNn" translate="no">1/${p.x + 1}</span><button type="button" class="crFl" data-fl="-1" aria-label="Foto anterior">‹</button><button type="button" class="crFl" data-fl="1" aria-label="Foto siguiente">›</button></span><span class="crPp" aria-hidden="true">${Array.from({ length: p.x + 1 }, (_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</span></span>` : cuadroFoto(p, alto, p.id);
  const cuadroFoto = (p, alto, i) => `<span class="crF" style="${alto || `aspect-ratio:1/${p.p}`}" data-foto="${esc(i)}" data-alt="${esc(p.t || 'Foto de Crew')}"><span>Cargando foto…</span></span>`;

  /* ---------- una publicación ---------- */
  const votos = n => n === 1 ? '1 voto' : n + ' votos';
  function nota(p, cambia) {
    if (!p.nota) return '';
    if (p.mio || !cambia) return p.n ? `<p class="crVt"><strong>${votos(p.n)}</strong>${p.v && !p.mio ? ` <span class="mut">${`Tu voto: ${p.v}`}</span>` : ''}</p>` : '';
    return `<div class="crAb"><div class="crV"><strong>¿Qué nota le das?</strong></div><div class="crN" role="group" aria-label="Nota del 1 al 10">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<button type="button" data-voto="${i}" aria-label="Nota ${i}" class="${p.v === i ? 'si' : ''}">${i}</button>`).join('')}</div></div>`;
  }
  const estrella = p => { const d = `<svg width="26" height="26" viewBox="0 0 24 24" fill="${p.v ? 'var(--gold)' : 'none'}" stroke="${p.v ? 'var(--gold)' : 'currentColor'}" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.6L12 17.4l-5.9 3.2 1.2-6.6L2.5 9.4l6.6-.9z"/></svg>`, n = p.prom ? `<span>${num(p.prom)}</span>` : ''; return p.mio ? `<span>${d}${n}</span>` : `<button type="button" data-cambia aria-label="Calificar del 1 al 10">${d}${p.v ? n : `${n}<span>Votar</span>`}</button>`; };
  const avisoEst = p => !p.estado ? '' : `<div class="crB"><div class="cd" style="padding:12px 14px;border:1.5px solid var(--gold);font-size:15px;line-height:1.4">${p.estado === 'Quitado' ? `<strong style="display:block">${p.tipo === 'video' ? 'Este video no está en Crew' : 'El equipo quitó esta publicación'}</strong><span>${esc(p.mot || 'No va con las reglas de Crew')}</span>` : p.tipo === 'video' ? '<strong style="display:block">Estamos preparando tu video</strong><span>Sale solo en un momento. Por ahora solo lo ves tú.</span>' : '<strong style="display:block">La estamos revisando</strong><span>Por ahora solo la ves tú. Te avisamos cuando salga.</span>'}</div></div>`;
  const quien = p => `<strong translate="no">${esc(p.q)}</strong>${p.av === 'WP' ? ' <span class="crOf">Official</span>' : JUEGO.rango(p.u)}${p.cap || p.est ? ` <span style="color:var(--gold);font-weight:700;font-size:13px;white-space:nowrap">${p.cap ? 'Capitán' : ''}${p.cap && p.est ? ' · ' : ''}${p.est ? p.est + ' ★' : ''}</span>` : ''}`;
  const marca = (si, s) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${si ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h12a1 1 0 0 1 1 1V21l-7-5-7 5V4.5a1 1 0 0 1 1-1z"/></svg>`;
  const pie = p => p.estado ? '' : `<div class="crAc">${p.nota ? estrella(p) : p.mio ? `<span>${ic('wave', 'currentColor', 26)}<span>${p.tipo === 'texto' && p.av !== 'WP' ? `${p.n} buena historia` : `${p.n} cool`}</span></span>` : `<button type="button" class="${p.v ? 'on' : ''}" data-buena aria-pressed="${!!p.v}">${ic('wave', 'currentColor', 26)}<span>${p.tipo === 'texto' && p.av !== 'WP' ? 'Buena historia' : 'Cool'}</span>${p.n ? `<span>${p.n}</span>` : ''}</button>`}<button type="button" data-com aria-label="Comentarios">${ic('chat', 'currentColor', 25)}${p.nc ? `<span>${p.nc}</span>` : ''}</button><button type="button" data-sh aria-label="Compartir">${ic('send', 'currentColor', 24)}</button><button type="button" data-gu class="crGu ${p.g ? 'on' : ''}" aria-pressed="${!!p.g}" aria-label="Guardar">${marca(p.g, 25)}</button></div>`;
  const platica = p => p.estado ? '' : `${p.nc > 2 ? `<button type="button" class="crEs" data-com>${`Ver los ${p.nc} comentarios`}</button>` : ''}${p.cs.slice(-2).map(c => `<p class="crCo" translate="no"><strong>${alPerfil(c.u, esc(c.q))}</strong> ${esc(c.t)}</p>`).join('')}`;
  /* etiquetas: quiénes salen. El autor ve también a quien todavía no da permiso; la persona etiquetada decide ahí mismo */
  const con = p => { const l = p.et || []; return `${l.length ? `<p class="crW">${ic('user', 'var(--aqua)', 19)}<span><span>Con</span> ${l.map(e => `<strong translate="no">${alPerfil(e.pend ? '' : e.u, esc(e.q))}</strong>${e.pend ? ' <span class="mut">(falta su permiso)</span>' : ''}`).join(', ')}</span></p>` : ''}${p.yoEt === 'Pendiente' ? `<div class="cd" style="padding:12px 14px;margin:0 0 12px;border:1.5px solid var(--gold)"><strong style="display:block">Te etiquetaron aquí</strong><span style="display:block;font-size:15px;margin:3px 0 10px">¿Quieres que salga tu nombre?</span><div class="grid2" style="gap:8px"><button type="button" class="btn aq" data-et="1" style="padding:0 8px">Sí</button><button type="button" class="btn sec" data-et="0" style="padding:0 8px">No</button></div></div>` : ''}`; };
  async function etiqueta(p, si) {
    try { const r = await api('appCrewEtiqueta', S.token, p.id, si); if (!r.ok && !r.falta) throw new Error(r.error); track('crew-etiqueta', si ? 'si' : 'no'); toast(si ? 'Listo, ya sale tu nombre.' : 'Listo, ya no sales ahí.'); const yo = D && D.yo ? D.yo.q : ''; iguales(p.id, x => { x.et = (x.et || []).filter(e => e.q !== yo); if (si) { x.et.push({ q: yo }); x.yoEt = 'Sí'; } else delete x.yoEt; }); if (D) { D.etiquetas = (D.etiquetas || []).filter(x => x.id !== p.id); guarda(); } repinta(p.id); avisoEt(); }
    catch (e) { toast(e.message); repinta(p.id); }
  }
  const dentro = (p, cambia) => p.tipo === 'noticia' ? NOTICIAS.dentro(p, marca) : `<div class="crA">${alPerfil(p.u, cara(p.q, p.av) + `<span>${quien(p)}<small>${GRUPOS.nombre(p.gr) ? `<span>${GRUPOS.nombre(p.gr)}</span> · ` : ''}${p.lu ? `<span translate="no">${esc(p.lu)}</span>, ` : ''}<span>${hace(p.f)}</span></small></span>`)}<button type="button" class="ib" style="background:none" data-menu aria-label="Opciones de esta publicación"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button></div>
    ${p.tipo !== 'texto' ? marco(p, '', true) : `<p class="crT" translate="no">${esc(p.t)}</p>`}${avisoEst(p)}
    <div class="crB">${pie(p)}${p.tipo !== 'texto' && !p.estado ? `<div data-nota>${nota(p, cambia)}</div>` : ''}${p.tipo !== 'texto' && p.t ? `<p class="crTx" translate="no"><strong>${alPerfil(p.u, esc(p.q))}</strong> ${esc(p.t)}</p>` : ''}${NOTICIAS.enlace(p)}${con(p)}${platica(p)}</div>`;
  /* la marea: al votar, el agua sube hasta la nota. En fotos con gente, una ola con "Cool" */
  function marea(C, n, cool) {
    const cb = C && C.querySelector('.crCb'), m = cb ? cb.children[Math.round(cb.scrollLeft / cb.clientWidth)] : C && C.querySelector('.crF'); if (!m) return; m.querySelectorAll('.crMa').forEach(x => x.remove());
    m.insertAdjacentHTML('beforeend', `<span class="crMa" aria-hidden="true" style="--h:${cool ? 58 : 100 - n * 10}%"><svg viewBox="0 0 800 400" preserveAspectRatio="none"><path fill="#22b5e3" fill-opacity=".45" d="M0 14c50-20 50 20 100 0s50 20 100 0 50 20 100 0 50 20 100 0 50 20 100 0 50 20 100 0 50 20 100 0 50 20 100 0V400H0z"/><path fill="#1b6f8e" fill-opacity=".5" d="M0 30c50 18 50-18 100 0s50-18 100 0 50-18 100 0 50-18 100 0 50-18 100 0 50-18 100 0 50-18 100 0 50-18 100 0V400H0z"/></svg><b class="${cool ? 'pal' : ''}" translate="no">${cool ? 'Cool' : n}</b></span>`);
    const x = m.lastElementChild; setTimeout(() => x.remove(), 1750);
  }
  const post = p => `<article class="crP" data-post="${esc(p.id)}">${dentro(p)}</article>`;
  function repinta(i, cambia) { const p = busca(i); document.querySelectorAll(`[data-post="${i}"]`).forEach(e => { if (!p) return e.remove(); const n = e.querySelector('[data-nota]'), de = '.crCa,.crF', viejo = e.querySelector(de), cb = e.querySelector('.crCb'), sx = cb ? cb.scrollLeft : 0; e.innerHTML = dentro(p, cambia); if (viejo && viejo.querySelector('img')) { e.querySelector(de).replaceWith(viejo); if (sx) viejo.querySelector('.crCb').scrollLeft = sx; } fotos(e); if (n && cambia) { const b = e.querySelector('.crN button'); b && b.focus(); } }); }

  /* un solo oyente por pantalla */
  function oye(C) {
    let ult = 0, cual = '';
    C.onclick = e => {
      /* doble toque en la foto: Cool si hay gente, un 10 si la foto lleva nota y todavía no la has votado */
      const F = e.target.closest('.crF'), A0 = F && !e.target.closest('button,a') && F.closest('[data-post]');
      if (A0) { const p = busca(A0.dataset.post), ya = Date.now(); if (p && cual === p.id && ya - ult < 350) { ult = 0; if (!p.mio && !p.estado && p.tipo === 'foto') { if (p.v) marea(A0, p.v, !p.nota); else votar(p, p.nota ? 10 : 1, A0); } } else { ult = ya; cual = p ? p.id : ''; } return; }
      const b = e.target.closest('button'); if (!b || !C.contains(b)) return; if (b.dataset.fl) { const c = b.parentNode.querySelector('.crCb'); return c.scrollBy({ left: +b.dataset.fl * c.clientWidth, behavior: 'smooth' }); } if (b.dataset.ir) return abrirPost(b.dataset.ir);
      const a = b.closest('[data-post]'), p = a && busca(a.dataset.post); if (!p) return;
      if (b.dataset.et) { a.querySelectorAll('[data-et]').forEach(x => x.disabled = true); etiqueta(p, b.dataset.et === '1'); } else if (b.dataset.voto) votar(p, +b.dataset.voto, a); else if ('cambia' in b.dataset) repinta(p.id, !a.querySelector('.crN')); else if ('buena' in b.dataset) votar(p, p.v ? 0 : 1, a); else if ('com' in b.dataset) comentarios(p); else if ('sh' in b.dataset) COMPARTIR.abrir(p); else if ('gu' in b.dataset) guardar(p); else if ('menu' in b.dataset) menu(p);
    };
  }
  /* guardar para después: solo lo ve quien guardó */
  async function guardar(p) {
    const g = p.g ? 0 : 1, pon = v => { iguales(p.id, x => { if (v) x.g = 1; else delete x.g; }); guarda(); repinta(p.id); }; pon(g);
    try { const r = await api('appCrewGuardar', S.token, p.id, !!g); if (!r.ok) throw Object.assign(new Error(r.error), { ido: r.falta }); PER.delete('guardadas'); track('crew-guardar', g ? 'si' : 'no'); toast(g ? 'Guardada. La ves en tu perfil.' : 'Ya no está guardada.'); }
    catch (e) { pon(!g); toast(e.message); if (e.ido) quitarLocal(p.id); }
  }
  async function votar(p, n, a) {
    if (n) marea(a, n, !p.nota); a.querySelectorAll('.crN button,[data-buena]').forEach(x => x.disabled = true); const m = a.querySelector(`[data-voto="${n}"]`); if (m) { a.querySelectorAll('.crN .si').forEach(x => x.classList.remove('si')); m.classList.add('si'); }
    try { const r = await api('appCrewVotar', S.token, p.id, n, true); if (!r.ok) throw Object.assign(new Error(r.error), { ido: r.falta }); iguales(p.id, x => { x.v = r.v; x.n = r.n; x.prom = r.prom; }); guarda(); track('crew-votar', p.tipo); if (n) { if (!p.nota) JUEGO.avisaCool(); JUEGO.gano('Gracias por calificar'); } }
    catch (e) { toast(e.message); if (e.ido) quitarLocal(p.id); }
    repinta(p.id);
  }
  function quitarLocal(i) { PER.forEach(x => { if (x.lista) x.lista = x.lista.filter(p => p.id !== i); }); document.querySelectorAll(`[data-ir="${i}"]`).forEach(e => e.remove()); if (!D) return; if (D.historias) D.historias = D.historias.map(h => ({ ...h, l: h.l.filter(p => p.id !== i) })).filter(h => h.l.length); pintaTira(); ['lista', 'mejores'].forEach(k => { if (D[k]) D[k] = D[k].filter(p => p.id !== i); }); if (D.reto) { const n = D.reto.lista.length; D.reto.lista = D.reto.lista.filter(p => p.id !== i); D.reto.n -= n - D.reto.lista.length; if (D.reto.gano && D.reto.gano.post.id === i) delete D.reto.gano; pintaReto(); } if (D.cuento && D.cuento.id === i) D.cuento = null; if (D.ganadora && D.ganadora.id === i) D.ganadora = null; guarda(); document.querySelectorAll(`[data-post="${i}"]`).forEach(e => e.remove()); }

  const cabeza = x => `<div class="row" style="justify-content:space-between"><h2 class="disp" style="margin:0;font-size:21px">${x}</h2><button type="button" class="ib" data-close aria-label="Cerrar">✕</button></div>`;
  const sinTeclado = () => document.activeElement && document.activeElement.blur();
  const acepta = si => si || (D && D.acepto) ? '' : `<label class="crK"><input type="checkbox" name="acepta"><span>Tengo 18 años o más, lo que publico es mío o tengo permiso, y acepto las <a href="#/crew/reglas" data-close>reglas de Crew</a>. Otros afiliados verán mi nombre y la inicial de mi apellido, o mi apodo, y me podrán buscar.</span></label>`;

  /* ---------- a quién etiquetar ---------- */
  let genteC = null;
  async function elegir(antes, listo) {
    if (!genteC || genteC.c !== cod() || Date.now() - genteC.t > 3e5) { try { const r = await api('appCrewGente', S.token); if (!r.ok) throw new Error(r.error); genteC = { c: cod(), t: Date.now(), l: r.lista }; } catch (e) { return toast(e.message); } }
    const sel = new Map(antes.map(x => [x.id, x])), L = genteC.l, llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    modal(`${cabeza('Etiquetar personas')}${L.length ? `${L.length > 6 ? '<label class="f">Buscar<input class="in" type="search" id="crGb" autocomplete="off"></label>' : ''}<div class="crG">${L.map(x => `<label data-n="${esc(llano(x.q))}">${cara(x.q, x.av)}<span><strong translate="no">${esc(x.q)}</strong>${x.dentro ? '' : '<small>De tu gente. Le pedimos permiso antes de mostrar su nombre</small>'}</span><input type="checkbox" value="${esc(x.id)}"${sel.has(x.id) ? ' checked' : ''}></label>`).join('')}</div>` : '<p class="mut" style="line-height:1.45">Todavía no hay a quién etiquetar.</p>'}<p class="mut" style="font-size:14px;line-height:1.45;margin:12px 0 0">Salen quienes ya están en Crew y las personas de tu gente.</p><button type="button" class="btn aq w" id="crGl" style="margin-top:14px">Listo</button>`, m => {
      sinTeclado(); fotos(m); const B = m.querySelector('#crGb'); if (B) B.oninput = () => m.querySelectorAll('.crG label').forEach(l => { l.style.display = l.dataset.n.includes(llano(B.value.trim())) ? '' : 'none'; });
      m.querySelectorAll('.crG input').forEach(i => i.onchange = () => { if (!i.checked) sel.delete(i.value); else if (sel.size >= 10) { i.checked = false; toast('Puedes etiquetar hasta 10 personas.'); } else sel.set(i.value, L.find(x => x.id === i.value)); });
      m.querySelector('#crGl').onclick = () => { m.remove(); listo([...sel.values()]); };
    });
  }

  /* ---------- publicar ---------- */
  function achicar(file) {
    return new Promise((ok, mal) => {
      const im = new Image(), u = URL.createObjectURL(file);
      im.onload = () => {
        URL.revokeObjectURL(u); let lado = 1080, d = '';
        for (let v = 0; v < 6; v++) {
          const k = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
          const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
          for (const q of [.82, .7, .58]) { d = c.toDataURL('image/webp', q); if (!/^data:image\/webp/.test(d)) d = c.toDataURL('image/jpeg', q); if (d.length < 250000) return ok({ d, p: +(c.height / c.width).toFixed(2) }); }
          lado = Math.round(lado * .8);
        }
        mal(new Error('grande'));
      };
      im.onerror = () => { URL.revokeObjectURL(u); mal(new Error('imagen')); }; im.src = u;
    });
  }
  function nuevo() {
    const op = (k, i, t, d) => `<button type="button" class="crO crNv" data-nv="${k}">${ic(i, 'var(--aqua)', 26)}<span><span>${t}</span><small>${d}</small></span></button>`;
    modal(`${cabeza('Publicar')}<div style="margin-top:8px">${op('foto', 'foto', D && D.videos ? 'Foto o video' : 'Foto', 'Sale en el feed y en tu perfil')}${op('historia', 'plus', 'Story', 'Dura 24 horas y se borra sola')}${op('texto', 'chat', 'Una anécdota', 'Cuenta algo que te pasó en el mar')}${op('zarpe', 'anchor', 'Next zarpe', 'Cuenta a dónde vas y qué día sales')}</div>`, m => { sinTeclado(); m.querySelectorAll('[data-nv]').forEach(b => b.onclick = () => { m.remove(); b.dataset.nv === 'zarpe' ? ZARPES.publicar() : publicar(b.dataset.nv); }); });
  }
  function publicar(tipo0, enG) {
    const dir = !enG && ['foto', 'video', 'texto'].includes(tipo0);
    const hi = tipo0 === 'historia', re = tipo0 === 'reto' && D && D.reto; let et = [], tipo = hi || re ? 'foto' : tipo0 || 'foto', foto = null, lf = [], video = null, gente = false, wp = false, nuevo = id('CR'); const u = S.datos.usuario, eq = u.admin && !hi && !re && !enG;   // eq: el equipo puede publicar como Water Pro
    const m = modal(`${cabeza(hi ? 'Nueva story' : re ? 'Entrar al challenge' : 'Publicar en Crew')}<form id="crF">${eq ? `<p style="margin:14px 0 0;font-weight:600;font-size:14px">Publicar como</p><div class="crE" id="crCo2"><button type="button" data-wp="0" translate="no">${esc((D && D.yo && D.yo.q) || u.nombre)}</button><button type="button" data-wp="1" translate="no">Water Pro</button></div>` : ''}${hi ? '<p class="mut" style="margin:8px 0 0;line-height:1.4">Dura 24 horas y se borra sola.</p>' : re ? `<p style="margin:10px 0 0;font-weight:700;font-size:18px;line-height:1.3">${esc(re.tema)}</p><p class="mut" style="margin:4px 0 0;line-height:1.4">Una foto por persona. Las fotos con personas no entran, porque aquí se califica la foto, nunca a la gente.</p>` : ''}<div class="crE" style="${re || tipo0 === 'texto' || ((hi || dir) && !(D && D.videos)) ? 'display:none;' : ''}margin-top:14px${!hi && !dir && D && D.videos ? ';grid-template-columns:repeat(3,minmax(0,1fr))' : ''}"><button type="button" data-ti="foto">${hi ? 'Foto' : 'Fotos'}</button>${D && D.videos ? `<button type="button" data-ti="video">${hi ? 'Video' : 'Un video'}</button>` : ''}${hi ? '' : `<button type="button" data-ti="texto"${dir ? ' style="display:none"' : ''}>Una anécdota</button>`}</div>${hi || re || enG || dir ? '' : `<button type="button" class="crO" id="crZp" style="display:flex;align-items:center;gap:12px;margin-top:10px">${ic('anchor', 'var(--aqua)', 24)}<span style="flex:1"><span>Next zarpe</span><small>Cuenta a dónde vas y qué día sales</small></span></button>`}
    <div id="crFo"><div id="crVi" hidden></div><div id="crFi1"><label class="crFi">${ic('plus', 'var(--aqua)', 20)}<span id="crFt">${hi || re ? 'Escoger foto' : 'Escoger fotos'}</span><input type="file" accept="image/*"${hi || re ? '' : ' multiple'}></label><div id="crVe"></div></div>
    <p id="crQq" style="margin:16px 0 0;font-weight:600;font-size:14px"><span id="crQue"></span></p><div class="crE" id="crQe"><button type="button" data-ge="0">Mar, animales o botes</button><button type="button" data-ge="1">Personas</button></div><p class="mut" id="crGe" style="font-size:14px;margin:8px 0 0">Lleva "Cool" en vez de nota: se califica la foto, nunca a la gente.</p></div>
    <label class="f"><span id="crTx"></span><textarea class="in" name="t"></textarea></label>${eq ? '<label class="f" id="crEl">Enlace (opcional)<input class="in" name="en" inputmode="url" autocapitalize="off" autocorrect="off" autocomplete="off" maxlength="400" placeholder="Ej. waterpro.com.co"></label>' : ''}
    <button type="button" class="crFi" id="crEt" style="width:100%;border-style:solid">${ic('user', 'var(--aqua)', 20)}<span id="crEn">Etiquetar personas (opcional)</span></button>
    <details class="crMo"${enG ? ' open' : ''}><summary>Más opciones</summary><label class="f">Ciudad o playa (opcional)<input class="in" name="lu" maxlength="60" autocomplete="off" placeholder="Ej. Cartagena"></label><p class="mut" style="font-size:13px;margin:6px 0 0">La foto se sube sin tu ubicación exacta.</p>${hi || re ? '' : GRUPOS.campo(enG && enG.k, enG && enG.c)}
    <label class="crK" id="crIg"><input type="checkbox" name="ig"><span>Water Pro puede compartirla en Instagram con mi nombre (opcional)</span></label></details>${acepta()}
    <button class="btn aq w" style="margin-top:16px">Publicar</button></form>`, m => {
      const zp = m.querySelector('#crZp'); if (zp) zp.onclick = () => { if (video) video.soltar(); m.remove(); ZARPES.publicar(); };
      const f = m.querySelector('#crF'), b = f.querySelector('.btn'), pinta = () => {
        f.querySelectorAll('[data-ti]').forEach(x => x.setAttribute('aria-pressed', x.dataset.ti === tipo)); f.querySelectorAll('[data-ge]').forEach(x => x.setAttribute('aria-pressed', (x.dataset.ge === '1') === gente));
        const vi = tipo === 'video', fo = tipo !== 'texto'; m.querySelector('#crFo').hidden = !fo; m.querySelector('#crFi1').hidden = vi; m.querySelector('#crEt').style.display = vi ? 'none' : ''; m.querySelector('#crVi').hidden = !vi; if (vi && !video) video = CREWVID.campo(m.querySelector('#crVi')); m.querySelector('#crQue').textContent = vi ? '¿Qué se ve en el video?' : lf.length > 1 ? '¿Qué se ve en las fotos?' : '¿Qué se ve en la foto?'; m.querySelector('#crIg').style.display = fo && !hi ? '' : 'none'; if (hi || re) [...(hi ? ['#crEt'] : []), '#crQq', '#crQe', '#crGe'].forEach(q => { m.querySelector(q).style.display = 'none'; }); m.querySelector('#crGe').hidden = !gente;
        if (eq) { f.querySelectorAll('[data-wp]').forEach(x => x.setAttribute('aria-pressed', (x.dataset.wp === '1') === wp)); m.querySelector('#crEl').style.display = wp ? '' : 'none'; f.querySelector('[data-ti="texto"]').textContent = wp ? 'Una noticia' : 'Una anécdota'; [['#crQq', wp], ['#crQe', wp], ['#crGe', wp], ['#crZp', wp], ['#crEt', wp || vi], ['#crIg', wp || !fo], ['[data-ti="video"]', wp]].forEach(([q, no]) => { const e = m.querySelector(q); if (e) e.style.display = no ? 'none' : e.id === 'crZp' ? 'flex' : ''; }); }
        m.querySelector('#crTx').textContent = fo ? 'Texto (opcional)' : wp ? 'Noticia' : 'Tu anécdota'; f.t.placeholder = wp ? 'Qué quieres contar' : fo ? '¿Qué estaba pasando?' : 'Una vez en el mar…'; f.t.maxLength = hi ? 150 : fo ? 300 : 800; f.t.style.minHeight = fo ? '80px' : '150px';
      };
      sinTeclado(); pinta(); GRUPOS.oyeCampo(f);
      f.querySelectorAll('[data-ti]').forEach(x => x.onclick = () => { tipo = x.dataset.ti; pinta(); }); f.querySelectorAll('[data-ge]').forEach(x => x.onclick = () => { gente = x.dataset.ge === '1'; pinta(); });
      f.querySelectorAll('[data-wp]').forEach(x => x.onclick = () => { wp = x.dataset.wp === '1'; if (wp && tipo === 'video') tipo = 'foto'; pinta(); });
      m.querySelector('#crEt').onclick = () => elegir(et, l => { et = l; const n = m.querySelector('#crEn'); n.textContent = l.length ? l.map(x => x.q).join(', ') : 'Etiquetar personas (opcional)'; n.setAttribute('translate', l.length ? 'no' : 'yes'); });
      f.querySelector('#crFi1 [type=file]').onchange = async e => {
        const T = m.querySelector('#crFt'), V = m.querySelector('#crVe');
        if (!hi && !re) {
          const L = [...e.target.files], cabe = 5 - lf.length; e.target.value = ''; if (!L.length) return; if (L.length > cabe) toast('Caben 5 fotos en una publicación.');
          T.textContent = 'Preparando…'; b.disabled = true; let mal = false; for (const a of L.slice(0, cabe)) try { lf.push(await achicar(a)); } catch (x) { mal = true; } if (mal) toast('No pudimos abrir una de las fotos. Prueba con otra.'); b.disabled = false;
          const ver = () => { foto = lf[0] || null; T.textContent = !lf.length ? 'Escoger fotos' : lf.length < 5 ? 'Agregar otra foto' : 'Ya son 5 fotos'; V.innerHTML = lf.length ? `<div class="crMi">${lf.map((x, i) => `<span><img alt="Tu foto" src="${x.d}"><button type="button" data-qf="${i}" aria-label="Quitar esta foto"><i>✕</i></button></span>`).join('')}</div>${lf.length > 1 ? '<p class="mut" style="font-size:14px;margin:8px 0 0">La primera es la portada.</p>' : ''}` : ''; V.querySelectorAll('[data-qf]').forEach(q => q.onclick = () => { lf.splice(+q.dataset.qf, 1); ver(); }); pinta(); }; return ver();
        }
        const a = e.target.files[0]; if (!a) return; T.textContent = 'Preparando la foto…'; b.disabled = true;
        try { foto = await achicar(a); const im = new Image(); im.alt = 'Tu foto'; im.src = foto.d; im.style.cssText = 'display:block;width:100%;max-height:300px;object-fit:contain;border-radius:14px;margin-top:10px;background:var(--ink2)'; m.querySelector('#crVe').replaceChildren(im); T.textContent = 'Cambiar foto'; }
        catch (x) { foto = null; m.querySelector('#crVe').textContent = ''; T.textContent = 'Escoger foto'; toast('No pudimos abrir esa foto. Prueba con otra.'); }
        b.disabled = false; e.target.value = '';
      };
      f.onsubmit = async e => {
        e.preventDefault(); const txt = f.t.value.trim();
        if (tipo === 'foto' && !foto) return toast('Escoge una foto.'); if (tipo === 'video' && !(video && video.archivo)) return toast('Escoge un video.'); if (tipo === 'texto' && txt.length < 10) return toast('Cuéntanos un poco más.');
        if (f.acepta && !f.acepta.checked) return toast('Acepta las reglas para publicar.');
        b.disabled = true; b.textContent = 'Publicando…';
        const d = { id: nuevo, tipo, t: txt, lu: f.lu.value.trim(), et: et.map(x => x.id), gente, ig: tipo !== 'texto' && f.ig.checked, acepta: !!f.acepta || !!(D && D.acepto) }; if (tipo === 'foto') { d.foto = foto.d; d.p = foto.p; if (lf.length > 1) d.mas = lf.slice(1).map(x => x.d); } if (hi) d.tipo = 'historia'; if (re) d.reto = true; if (wp) { d.como = 'WP'; d.en = f.en.value.trim(); d.et = []; d.ig = false; } if (f.gr && f.gr.value) { d.gr = f.gr.value; d.gc = f.gc.value; }
        try {
          const r = tipo === 'video' ? await CREWVID.subir(d, video, n => { b.textContent = `Subiendo ${n} %`; }) : await api('appCrewPublicar', S.token, d); if (!r.ok) throw new Error(r.error);
          track('crew-publicar', d.tipo); m.remove(); if (tipo === 'foto') { mem.set(nuevo, foto.d); lf.slice(1).forEach((x, i) => mem.set(nuevo + '~' + (i + 2), x.d)); } if (video) video.soltar();
          toast(re && r.reto === false && r.estado === 'Publicado' ? (r.nota ? 'Quedó en Crew, pero ya tenías una foto en este challenge.' : 'Quedó en Crew, pero no entró al challenge porque salen personas.') : r.estado === 'Publicado' ? re ? '¡Listo! Tu foto ya está en el challenge.' : hi ? '¡Listo! Tu story ya se ve.' : '¡Listo! Ya está en Crew.' : tipo === 'video' ? hi ? 'Tu story ya subió. Sale sola en un momento.' : 'Tu video ya subió. Sale solo en un momento.' : 'La recibimos. La revisamos y te avisamos cuando salga.'); if (r.estado === 'Publicado' && !hi && !wp) JUEGO.gano('Gracias por publicar');
          if (tipo === 'video' && r.estado !== 'Publicado') CREWVID.seguir(nuevo, salio => { if (salio && !hi) JUEGO.gano('Gracias por publicar'); return traer(true).then(() => { if (/^#\/crew$/.test(location.hash) && window.scrollY < 300 && !CREWVID.viendo() && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName)) V.crew.mount(''); }).catch(() => {}); }, hi);
          [...PER.keys()].forEach(k => { if (k.startsWith('g-') || k === 'news') PER.delete(k); }); await traer(true).catch(() => {}); if (enG) return render(); if (/^#\/crew$/.test(location.hash)) { V.crew.mount(''); window.scrollTo(0, 0); } else location.hash = '#/crew';
        } catch (x) { toast(x.message); b.disabled = false; b.textContent = 'Publicar'; }
      };
    });
  }

  /* ---------- mi perfil de Crew: apodo y foto ---------- */
  function cuadrada(file) {
    return new Promise((ok, mal) => {
      const im = new Image(), u = URL.createObjectURL(file);
      im.onload = () => {
        URL.revokeObjectURL(u); const l = Math.min(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas');
        for (const t of [256, 200, 160]) { c.width = c.height = t; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, t, t); x.drawImage(im, (im.naturalWidth - l) / 2, (im.naturalHeight - l) / 3, l, l, 0, 0, t, t); for (const q of [.82, .65]) { let d = c.toDataURL('image/webp', q); if (!/^data:image\/webp/.test(d)) d = c.toDataURL('image/jpeg', q); if (d.length < 44000) return ok(d); } }
        mal(new Error('grande'));
      };
      im.onerror = () => { URL.revokeObjectURL(u); mal(new Error('imagen')); }; im.src = u;
    });
  }
  async function perfil() {
    let y; try { y = await api('appCrewPerfil', S.token); if (!y.ok) throw new Error(y.error); } catch (e) { return toast(e.message); }
    let foto; // sin cambios
    modal(`${cabeza('Tu perfil en Crew')}<form id="crPf"><div style="display:flex;flex-direction:column;align-items:center;margin-top:12px"><span id="crPc"></span><label class="crL" style="position:relative"><span id="crPt"></span><input type="file" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px"></label><button type="button" class="crL b" id="crPq">Quitar foto</button></div>
      <label class="f">Nombre o apodo<input class="in" name="apodo" maxlength="24" autocomplete="off" placeholder="${esc(y.nombre)}" value="${esc(y.apodo)}"></label><p class="mut" style="font-size:14px;line-height:1.4;margin:8px 0 0">Solo se ve en Crew. Tu nombre real sigue igual en el SOS, tus contactos y tu registro. Si lo dejas vacío, sale tu nombre.</p>${acepta(y.acepto)}<button class="btn aq w" style="margin-top:16px">Guardar</button></form><button type="button" class="crL" id="crPa" style="width:100%;justify-content:center;margin-top:8px">Avisos y etiquetas</button>`, m => {
      const f = m.querySelector('#crPf'), b = f.querySelector('.btn'), hay = () => foto === undefined ? !!y.av : !!foto;
      const pinta = () => { m.querySelector('#crPc').innerHTML = cara(f.apodo.value.trim() || y.nombre, foto === undefined ? y.av : ''); const c = m.querySelector('#crPc .crI'); c.style.width = c.style.height = '104px'; c.style.fontSize = '34px'; if (foto) { const im = new Image(); im.alt = ''; im.src = foto; c.replaceChildren(im); } else fotos(m.querySelector('#crPc')); m.querySelector('#crPt').textContent = hay() ? 'Cambiar foto' : 'Poner foto'; m.querySelector('#crPq').hidden = !hay(); m.querySelector('#crPq').style.display = hay() ? '' : 'none'; };
      m.querySelector('#crPa').onclick = () => { m.remove(); avisos(); };
      sinTeclado(); pinta(); f.apodo.oninput = () => { if (!hay()) pinta(); }; m.querySelector('#crPq').onclick = () => { foto = ''; pinta(); };
      f.querySelector('[type=file]').onchange = async e => { const a = e.target.files[0]; if (!a) return; try { foto = await cuadrada(a); pinta(); } catch (x) { toast('No pudimos abrir esa foto. Prueba con otra.'); } e.target.value = ''; };
      f.onsubmit = async e => {
        e.preventDefault(); if (f.acepta && !f.acepta.checked) return toast('Acepta las reglas para guardar.'); b.disabled = true; b.textContent = 'Guardando…';
        const d = { apodo: f.apodo.value.trim(), acepta: !!f.acepta || !!y.acepto }; if (foto !== undefined) d.foto = foto;
        try { const r = await api('appCrewPerfilGuardar', S.token, d); if (!r.ok) throw new Error(r.error); track('crew-perfil'); m.remove(); toast('Listo, así te ven en Crew.'); await traer(true).catch(() => {}); if (/^#\/crew/.test(location.hash)) render(); }
        catch (x) { toast(x.message); b.disabled = false; b.textContent = 'Guardar'; }
      };
    });
  }

  /* ---------- qué me avisa Crew y si me pueden etiquetar ---------- */
  async function avisos() {
    let a; try { a = await api('appCrewAjustes', S.token); if (!a.ok) throw new Error(a.error); } catch (e) { return toast(e.message); }
    const op = (k, t, s) => `<label><span><strong>${t}</strong><small>${s}</small></span><input type="checkbox" name="${k}"${a[k] ? ' checked' : ''}></label>`;
    modal(`${cabeza('Avisos de Crew')}<div class="crAj" style="margin-top:8px">${op('nuevas', 'Publicaciones nuevas', 'Máximo 3 avisos al día, nunca de noche')}${op('conmigo', 'Comentarios y etiquetas', 'Cuando comentan lo tuyo o te etiquetan')}${D && D.men ? op('mensajes', 'Mensajes', 'Cuando alguien te escribe') : ''}${op('etiquetar', 'Me pueden etiquetar', 'Siempre te puedes quitar de una publicación')}</div><p class="mut" style="font-size:14px;line-height:1.45;margin:14px 0 0">Los avisos de SOS y de trayectos no cambian.</p>`, m => {
      sinTeclado(); const I = [...m.querySelectorAll('.crAj input')];
      I.forEach(i => i.onchange = async () => { I.forEach(x => x.disabled = true); try { const r = await api('appCrewAjustes', S.token, Object.fromEntries(I.map(x => [x.name, x.checked]))); if (!r.ok) throw new Error(r.error); track('crew-avisos', i.name + (i.checked ? '-si' : '-no')); toast('Guardado.'); } catch (e) { i.checked = !i.checked; toast(e.message); } I.forEach(x => x.disabled = false); });
    });
  }

  /* ---------- comentarios ---------- */
  /* cada comentario con sus respuestas debajo; si borraron el comentario, la respuesta queda suelta */
  const ordenados = cs => { const hay = new Set(cs.filter(c => !c.a).map(c => c.id)), l = []; cs.forEach(c => { if (c.a && hay.has(c.a)) return; l.push([c, false]); cs.forEach(r => { if (r.a === c.id && !c.a) l.push([r, true]); }); }); return l; };
  function comentarios(p) {
    modal(`${cabeza('Comentarios')}<div id="crCs" style="margin-top:8px"></div><form id="crCf"><div id="crRa"></div><label class="f">Tu comentario<textarea class="in" name="t" maxlength="300" style="min-height:64px"></textarea></label>${acepta()}<button class="btn aq w" style="margin-top:12px">Comentar</button></form>`, m => {
      const f = m.querySelector('#crCf'), C = m.querySelector('#crCs'), b = f.querySelector('.btn');
      const pinta = () => { C.innerHTML = p.cs.length ? ordenados(p.cs).map(([c, re]) => `<div class="crC${re ? ' re' : ''}">${cara(c.q, c.av)}<span><strong translate="no" class="crCo">${alPerfil(c.u, esc(c.q))}</strong> <span translate="no">${esc(c.t)}</span><span class="ac"><span>${hace(c.f)}</span><button type="button" data-rs="${esc(c.id)}">Responder</button><button type="button" data-c="${esc(c.id)}">${c.mio ? 'Borrar' : 'Reportar'}</button></span></span>${c.mio && !c.n ? '' : `<button type="button" class="crCl${c.v ? ' on' : ''}" data-cl="${esc(c.id)}" aria-label="Cool" aria-pressed="${!!c.v}"${c.mio ? ' disabled' : ''}>${ic('wave', 'currentColor', 21)}${c.n ? `<span>${c.n}</span>` : ''}</button>`}</div>`).join('') : '<p class="mut" style="padding:14px 0;margin:0">Sé la primera persona en comentar.</p>'; fotos(C); };
      sinTeclado(); pinta();
      const poner = cs => { iguales(p.id, x => { x.cs = cs; x.nc = cs.length; }); p.cs = cs; guarda(); repinta(p.id); pinta(); };
      let resp = null; const aQuien = c => { resp = c; const R = m.querySelector('#crRa'); R.innerHTML = c ? `<div class="crRa"><span><span>Respondes a</span> <strong translate="no">${esc(c.q)}</strong></span><button type="button" class="crL">Cancelar</button></div>` : ''; if (c) { R.querySelector('button').onclick = () => aQuien(null); f.t.focus(); } };
      C.onclick = async e => {
        const rs = e.target.closest('[data-rs]'), cl = e.target.closest('[data-cl]'); if (rs) return aQuien(p.cs.find(y => y.id === rs.dataset.rs) || null);
        if (cl) { const c = p.cs.find(y => y.id === cl.dataset.cl); if (!c || c.mio) return; cl.disabled = true; try { const r = await api('appCrewComCool', S.token, c.id, !c.v); if (!r.ok) throw new Error(r.error); track('crew-com-cool'); poner(p.cs.map(y => y.id === c.id ? { ...y, v: r.v, n: r.n } : y)); } catch (er) { toast(er.message); cl.disabled = false; } return; }
        const x = e.target.closest('[data-c]'); if (!x) return; const c = p.cs.find(y => y.id === x.dataset.c); if (!c) return;
        if (!c.mio) { m.remove(); return reportar('com', c, () => poner(p.cs.filter(y => y !== c))); }
        if (!x.dataset.seguro) { x.dataset.seguro = 1; x.textContent = '¿Seguro?'; return; }
        x.disabled = true; try { const r = await api('appCrewBorrar', S.token, 'com', c.id); if (!r.ok && !r.falta) throw new Error(r.error); poner(p.cs.filter(y => y !== c)); } catch (er) { toast(er.message); x.disabled = false; }
      };
      let nuevo = id('CC');
      f.onsubmit = async e => {
        e.preventDefault(); const t = f.t.value.trim(); if (!t) return toast('Escribe tu comentario.'); if (f.acepta && !f.acepta.checked) return toast('Acepta las reglas para comentar.');
        b.disabled = true; b.textContent = 'Enviando…';
        try { const r = await api('appCrewComentar', S.token, { id: nuevo, post: p.id, t, a: resp ? resp.id : '', acepta: !!f.acepta || !!(D && D.acepto) }); if (!r.ok) throw new Error(r.error); D.acepto = true; const k = f.querySelector('.crK'); if (k) k.remove(); poner([...p.cs, { id: nuevo, q: r.q, av: r.av, u: D.yo && D.yo.u, t, f: Date.now(), mio: true, a: r.a || '' }]); nuevo = id('CC'); f.t.value = ''; aQuien(null); track('crew-comentar'); JUEGO.gano('Gracias por comentar'); }
        catch (er) { toast(er.message); } b.disabled = false; b.textContent = 'Comentar';
      };
    });
  }

  /* ---------- borrar, reportar, bloquear ---------- */
  function reportar(tipo, x, luego) {
    let persona = false;
    modal(`${cabeza('¿Qué pasa?')}<label class="crK" style="margin-top:14px${x.tipo === 'noticia' || x.av === 'WP' ? ';display:none' : ''}"><input type="checkbox" id="crPe"><span>El problema es la persona, no solo esto</span></label><div style="margin-top:8px">${MOTIVOS.map(t => `<button type="button" class="crO" data-mo="${t}">${t}</button>`).join('')}</div>`, m => {
      sinTeclado(); m.querySelector('#crPe').onchange = e => { persona = e.target.checked; };
      m.querySelectorAll('[data-mo]').forEach(b => b.onclick = async () => { m.querySelectorAll('button').forEach(y => y.disabled = true); try { const r = await api('appCrewReportar', S.token, tipo, x.id, b.dataset.mo, persona); if (!r.ok && !r.falta) throw new Error(r.error); track('crew-reportar', tipo); m.remove(); luego(); toast('Gracias. Ya no la ves y el equipo la revisa.'); } catch (e) { toast(e.message); m.querySelectorAll('button').forEach(y => y.disabled = false); } });
    });
  }
  function corregir(p) {
    const tx = p.tipo === 'texto';
    modal(`${cabeza('Corregir el texto')}<form><label class="f">${tx ? p.av === 'WP' ? 'Noticia' : 'Tu anécdota' : 'Texto (opcional)'}<textarea class="in" name="t" maxlength="${tx ? 800 : 300}" style="min-height:${tx ? 170 : 100}px"></textarea></label><label class="f">Ciudad o playa (opcional)<input class="in" name="lu" maxlength="60" autocomplete="off" placeholder="Ej. Cartagena"></label>${GRUPOS.campo(p.gr, p.gc)}<button class="btn aq w" style="margin-top:16px">Guardar</button></form>`, m => {
      const f = m.querySelector('form'), b = f.querySelector('.btn'); f.t.value = p.t || ''; f.lu.value = p.lu || ''; GRUPOS.oyeCampo(f);
      f.onsubmit = async e => { e.preventDefault(); if (tx && f.t.value.trim().length < 10) return toast('Cuéntanos un poco más.'); b.disabled = true; b.textContent = 'Guardando…'; try { const r = await api('appCrewEditar', S.token, p.id, { t: f.t.value, lu: f.lu.value, gr: f.gr.value, gc: f.gc.value }); if (!r.ok) throw new Error(r.error); track('crew-corregir'); iguales(p.id, x => { x.t = r.t; x.lu = r.lu; x.gr = r.gr; x.gc = r.gc; }); guarda(); m.remove(); repinta(p.id); toast('Listo, quedó corregido.'); } catch (x) { toast(x.message); b.disabled = false; b.textContent = 'Guardar'; } };
    });
  }
  function menu(p) {
    if (p.mio) return modal(`${cabeza(p.tipo === 'historia' ? 'Tu story' : 'Tu publicación')}${p.tipo === 'historia' || p.estado ? '' : '<button type="button" class="crO" id="crCr" style="margin-top:10px"><span>Corregir el texto</span><small>La foto, las notas y los comentarios no cambian</small></button>'}${p.av === 'WP' || p.tipo === 'video' || p.tipo === 'historia' || p.estado === 'Quitado' || p.estado === 'Escondido' ? '' : '<button type="button" class="crO" id="crEq" style="margin-top:10px"><span>Etiquetar personas</span><small>Agrega o quita a quien sale aquí</small></button>'}${p.tipo === 'historia' && !p.estado ? '<button type="button" class="crO" id="crCm" style="margin-top:10px"><span>Compartir</span><small>En Instagram, WhatsApp o donde quieras</small></button>' : ''}<button type="button" class="crO" id="crBo" style="margin-top:10px"><span>Borrar</span><small>${p.tipo === 'historia' ? 'Se va para todos' : 'Se va para todos, con su foto y sus comentarios'}</small></button>`, m => {
      const cr = m.querySelector('#crCr'); if (cr) cr.onclick = () => { m.remove(); corregir(p); };
      const q = m.querySelector('#crEq'); if (q) q.onclick = () => { m.remove(); elegir(p.et || [], async l => { try { const r = await api('appCrewEtiquetar', S.token, p.id, l.map(x => x.id)); if (!r.ok) throw new Error(r.error); track('crew-etiquetar'); iguales(p.id, x => { x.et = l.map(y => ({ id: y.id, q: y.q, pend: 'pend' in y ? y.pend : !y.dentro })); }); guarda(); repinta(p.id); toast('Etiquetas guardadas.'); } catch (e) { toast(e.message); } }); };
      const cm = m.querySelector('#crCm'); if (cm) cm.onclick = () => { m.remove(); COMPARTIR.abrir(p); };
      let seguro = false; const b = m.querySelector('#crBo'); b.onclick = async () => { if (!seguro) { seguro = true; b.firstElementChild.textContent = 'Toca otra vez para borrar'; return; } b.disabled = true; try { const r = await api('appCrewBorrar', S.token, 'post', p.id); if (!r.ok && !r.falta) throw new Error(r.error); quitarLocal(p.id); try { (await caches.open(CACHE)).delete(llave(p.id)); } catch (e) {} m.remove(); toast(p.tipo === 'historia' ? 'Story borrada.' : 'Publicación borrada.'); } catch (e) { toast(e.message); b.disabled = false; } };
    });
    modal(`${cabeza('Opciones')}${p.yoEt ? '<button type="button" class="crO" id="crQt" style="margin-top:10px"><span>Quitar mi etiqueta</span><small>Tu nombre deja de salir aquí</small></button>' : ''}<button type="button" class="crO" id="crRe" style="margin-top:10px"><span>Reportar</span><small>La revisa el equipo de Water Pro</small></button>${p.tipo === 'noticia' ? S.datos.usuario.admin ? '<button type="button" class="crO" id="crNq"><span>Quitar de News</span><small>Se va para todos. Solo lo ve el equipo</small></button>' : '' : p.av === 'WP' ? '' : '<button type="button" class="crO" id="crBl"><span>Bloquear a esta persona</span><small>Dejan de verse en Crew. No le avisamos</small></button>'}`, m => {
      const nq = m.querySelector('#crNq'); if (nq) nq.onclick = async () => { if (await NOTICIAS.quitar(p, nq)) { quitarLocal(p.id); m.remove(); } };
      const q = m.querySelector('#crQt'); if (q) q.onclick = () => { m.remove(); etiqueta(p, false); };
      m.querySelector('#crRe').onclick = () => { m.remove(); reportar('post', p, () => quitarLocal(p.id)); };
      let seguro = false; const b = m.querySelector('#crBl'); if (b) b.onclick = async () => { if (!seguro) { seguro = true; b.firstElementChild.textContent = 'Toca otra vez para bloquear'; return; } b.disabled = true; try { const r = await api('appCrewBloquear', S.token, 'post', p.id); if (!r.ok) throw new Error(r.error); track('crew-bloquear'); PER.clear(); m.remove(); toast('Listo, ya no se ven en Crew.'); await traer(true).catch(() => {}); if (/^#\/crew/.test(location.hash)) render(); } catch (e) { toast(e.message); b.disabled = false; } };
    });
  }
  const abrirPost = i => { const p = busca(i); if (!p) return; modal(`<div class="row" style="justify-content:flex-end"><button type="button" class="ib" data-close aria-label="Cerrar">✕</button></div><div style="margin:0 -18px">${post(p)}</div>`, m => { const C = m.querySelector('.sheet'); oye(C); fotos(C); }).classList.add('crUna'); };

  /* ---------- historias (24 horas) ---------- */
  const viva = p => p.f > Date.now() - 864e5;
  const hist = () => ((D && D.historias) || []).map(h => ({ ...h, l: h.l.filter(viva) })).filter(h => h.l.length);
  const vistas = () => ls.get('wa_crew_hist', []);
  /* quién vio la historia: se junta lo visto y se manda al cerrar; si no hay señal, queda para después */
  async function mandaVistas() { const l = ls.get('wa_crew_vio', []); if (!l.length || !S.token) return; ls.set('wa_crew_vio', []); try { const r = await api('appCrewVio', S.token, l); if (!r.ok && !r.error) throw 0; } catch (e) { ls.set('wa_crew_vio', [...new Set([...l, ...ls.get('wa_crew_vio', [])])].slice(-40)); } }
  function quienVio(p) {
    modal(`${cabeza('Quién vio tu story')}<div id="crQv" aria-live="polite"><div class="empty">Cargando…</div></div>`, async m => {
      const C = m.querySelector('#crQv'); try { const r = await api('appCrewVistas', S.token, p.id); if (!r.ok) throw new Error(r.error); iguales(p.id, x => { x.vi = r.n; }); p.vi = r.n; const b = document.querySelector('.crVz [data-vi] span'); if (b) b.textContent = nVistas(r.n);
        const o = r.n - r.lista.length; C.innerHTML = r.n ? r.lista.map(x => `<a href="#/crew/${esc(x.u)}" class="crPn">${cara(x.q, x.av)}<span><strong translate="no">${esc(x.q)}</strong></span>${x.v ? `<span style="flex:none;color:var(--aqua);display:flex;gap:6px;align-items:center;font-weight:700">${ic('wave', 'currentColor', 20)}<span>Cool</span></span>` : ''}</a>`).join('') + (o ? `<p class="mut" style="margin:14px 0 0">${o === 1 ? 'Y 1 persona que todavía no entra a Crew.' : `Y ${o} personas que todavía no entran a Crew.`}</p>` : '') : '<div class="empty">Todavía nadie la ha visto.</div>'; fotos(C);
        C.onclick = e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); m.remove(); const Z = document.querySelector('.crVz'); if (Z) Z.irA(a.getAttribute('href')); } };
      } catch (e) { C.innerHTML = `<div class="empty">${esc(e.message)}</div>`; } });
  }
  const nVistas = n => n === 1 ? '1 vista' : `${n || 0} vistas`;
  const faltan = h => { const v = vistas(); return h.l.some(p => !v.includes(p.id)); };
  const enOrden = () => { const H = hist(), o = H.filter(h => !h.mio); return { mia: H.find(h => h.mio), otras: [...o.filter(faltan), ...o.filter(h => !faltan(h))] }; };
  const tira = () => {
    if (!D) return ''; const { mia, otras } = enOrden(), y = D.yo || {};
    return `<div class="crHs" aria-label="Historias"><button type="button" data-hs="+"><span class="crSv sin">${cara(y.q || S.datos.usuario.nombre, y.av)}<i>${ic('plus', '#10303d', 16)}</i></span><span>${mia ? 'Agregar' : 'Tu story'}</span></button>${(mia ? [mia, ...otras] : otras).map(h => `<button type="button" data-hs="${esc(h.u)}"><span class="crSv ${faltan(h) ? '' : 'ya'}">${cara(h.q, h.av)}</span>${h.mio ? '<span>Tu story</span>' : `<span translate="no">${esc(h.q)}</span>`}</button>`).join('')}</div>`;
  };
  const soloLista = () => /^#\/crew\/(mejor|news)$/.test(location.hash);   // en Top y News no van las stories ni el challenge
  function pintaTira() { const T = $('#crHi'); if (!T || soloLista()) return; T.innerHTML = tira(); fotos(T); T.querySelectorAll('[data-hs]').forEach(b => b.onclick = () => b.dataset.hs === '+' ? publicar('historia') : verHistorias(b.dataset.hs)); }
  /* ---------- reto de la semana ---------- */
  const OLA = c => `<svg viewBox="0 0 400 34" preserveAspectRatio="none" aria-hidden="true"><path fill="${c}" fill-opacity=".45" d="M0 12c34-14 66-14 100 0s66 14 100 0 66-14 100 0 66 14 100 0v22H0z"/><path fill="${c}" d="M0 22c34 12 66 12 100 0s66-12 100 0 66 12 100 0 66-12 100 0v12H0z"/></svg>`;
  const queda = R => { const h = (R.fin - Date.now()) / 36e5; return h > 48 ? `Quedan ${Math.ceil(h / 24)} días` : h > 24 ? 'Termina mañana' : 'Termina hoy'; };
  const cuantas = n => n ? (n === 1 ? '1 foto' : `${n} fotos`) : 'Sé la primera persona';
  const reto = () => D && D.reto && D.reto.fin > Date.now() ? D.reto : null;
  const entrar = R => R.mia ? '' : '<button type="button" class="btn" data-re>Join</button>';
  const tarjetaReto = () => {
    const R = reto(); if (!R) return ''; const G = R.gano;
    if (G && R.fin - Date.now() > 5 * 864e5) return `<section class="crRt gano" aria-label="Challenge de la semana"><button type="button" class="ft" data-ga="${esc(G.post.id)}" aria-label="Abrir publicación">${marco(G.post, 'height:240px')}${OLA('var(--sea)')}</button><div class="tx"><small>Ganó el challenge</small><h2 class="disp" translate="no">${esc(G.post.q)}</h2><p><span>${esc(G.tema)}</span> · <span>${`nota ${num(G.nota)}`}</span></p><div class="nv"><a href="#/crew/reto"><span>Challenge nuevo</span><strong>${esc(R.tema)}</strong></a>${entrar(R) || '<a class="btn" href="#/crew/reto" style="flex:none;color:#10303d">Ver y votar</a>'}</div></div></section>`;
    return `<section class="crRt" aria-label="Challenge de la semana"><div class="in1"><small>Challenge de la semana</small><h2 class="disp">${esc(R.tema)}</h2><p><span>${queda(R)}</span> · <span>${cuantas(R.n)}</span></p><div class="fl">${entrar(R)}${R.n || R.mia ? `<a class="${R.mia ? 'btn' : 'lk'}" href="#/crew/reto"${R.mia ? ' style="color:#ebe3d8"' : ''}>Ver y votar</a>` : ''}</div></div>${OLA('var(--ink)')}</section>`;
  };
  const oyeReto = T => { T.querySelectorAll('[data-re]').forEach(b => b.onclick = () => publicar('reto')); T.querySelectorAll('[data-ga]').forEach(b => b.onclick = () => abrirPost(b.dataset.ga)); };
  function pintaReto() { const T = $('#crRe1'); if (!T) return; T.innerHTML = tarjetaReto(); fotos(T); oyeReto(T); }
  const retoHTML = () => {
    const R = reto(); if (!R) return `<div class="empty">${D ? 'El challenge no está disponible ahora. Intenta más tarde.' : 'Cargando…'}</div>`; const G = R.gano;
    return `<div class="pad"><h2 class="disp" style="font-size:25px;font-weight:400;line-height:1.15;margin:4px 0 8px;overflow-wrap:anywhere">${esc(R.tema)}</h2><p style="margin:0;font-weight:600"><span>${queda(R)}</span> · <span>${cuantas(R.n)}</span></p><p class="mut" style="margin:8px 0 0;line-height:1.45">${`Gana la foto con mejor nota y mínimo ${R.min} votos. Sale el lunes.`}</p>${R.mia ? '<p style="margin:10px 0 0;font-weight:700;color:var(--lime)">Tu foto ya está en el challenge.</p>' : '<button type="button" class="btn aq w" style="margin-top:16px" data-re>Join</button>'}${S.datos.usuario.admin ? `<div class="cd" style="margin-top:16px"><span class="mut" style="display:block;font-size:14px">Tema de la próxima semana</span><strong style="display:block;overflow-wrap:anywhere">${esc(R.sigue || '')}</strong><button type="button" class="crL" style="padding:0" data-te="proxima">Cambiar</button>${R.n || R.mia ? '' : '<button type="button" class="crL" style="padding:0;margin-left:18px" data-te="esta">Cambiar el de esta semana</button>'}</div>` : ''}</div>
      ${R.lista.map(post).join('')}${G ? `<div class="pad" style="padding-top:22px"><h2 class="disp" style="font-size:19px;margin:0 0 4px">Ganó la semana pasada</h2><p class="mut" style="margin:0 0 12px">${esc(G.tema)}</p>${grande({ ...G.post, prom: G.nota }, 'Ganadora')}</div>` : ''}`;
  };
  async function verReto() {
    const pinta = () => { const C = $('#crRt'); if (!C) return; C.innerHTML = retoHTML(); oye(C); fotos(C); oyeReto(C); C.querySelectorAll('[data-te]').forEach(b => b.onclick = () => tema(b.dataset.te)); };
    local(); pinta(); const antes = D && JSON.stringify(D.reto); try { await traer(); } catch (e) { const C = $('#crRt'); if (C && !D) C.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    if (JSON.stringify(D.reto) !== antes) { const y = window.scrollY; pinta(); window.scrollTo(0, y); }
  }
  function tema(cual) {
    modal(`${cabeza(cual === 'esta' ? 'Tema de esta semana' : 'Tema de la próxima semana')}<form><label class="f">Tema<input class="in" name="t" maxlength="40" autocomplete="off" placeholder="Ej. Tu mejor atardecer"></label><button class="btn aq w" style="margin-top:16px">Guardar</button></form>`, m => {
      const f = m.querySelector('form'), b = f.querySelector('.btn');
      f.onsubmit = async e => { e.preventDefault(); if (f.t.value.trim().length < 4) return toast('Escribe el tema.'); b.disabled = true; try { const r = await api('appCrewRetoTema', S.token, cual, f.t.value.trim()); if (!r.ok) throw new Error(r.error); m.remove(); toast('Listo, tema cambiado.'); await traer(true).catch(() => {}); if (location.hash === '#/crew/reto') verReto(); } catch (x) { toast(x.message); b.disabled = false; } };
    });
  }
  const SON = no => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.500v5h3.500l4.500 4v-13l-4.500 4z"/>${no ? '<path d="M16 9.500l5 5M21 9.500l-5 5"/>' : '<path d="M15.500 9a4.200 4.200 0 010 6M18 6.500a7.800 7.800 0 010 11"/>'}</svg>`;
  const OJO = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  function verHistorias(u) {
    const { mia, otras } = enOrden(), G = (mia && mia.u === u ? [mia] : otras).map(h => ({ ...h })); let g = G.findIndex(h => h.u === u), k = 0, va = 0, ant = 0, quieto = false, fin = false, dest = ''; if (g < 0) return;
    const primera = h => { const v = vistas(), i = h.l.findIndex(p => !v.includes(p.id)); return i < 0 ? 0 : i; }; k = primera(G[g]);
    const Z = document.createElement('div'); Z.className = 'crVz'; Z.tabIndex = -1; Z.setAttribute('role', 'dialog'); Z.setAttribute('aria-modal', 'true'); Z.setAttribute('aria-label', 'Historias'); document.body.appendChild(Z); const foco = document.activeElement, rollo = document.body.style.overflow; document.body.style.overflow = 'hidden'; Z.focus();
    const corre = p => p.video && !p.estado && CREWVID.okId(p.vid); let vi = null;
    const suena = () => { const b = Z.querySelector('[data-so]'); if (b) { b.innerHTML = SON(vi.mudo); b.setAttribute('aria-label', vi.mudo ? 'Activar el sonido' : 'Quitar el sonido'); } if (vi.mal && !Z.querySelector('.crMl')) Z.querySelector('.aba').insertAdjacentHTML('afterbegin', '<p class="crMl">No pudimos cargar el video. Revisa tu señal.</p>'); };
    const quita = () => { if (fin) return; fin = true; if (vi) vi.suelta(); window.removeEventListener('popstate', quita); window.removeEventListener('hashchange', quita); document.removeEventListener('keydown', tecla); Z.remove(); document.body.style.overflow = rollo; pintaTira(); mandaVistas(); if (foco && foco.isConnected) foco.focus(); if (dest) location.hash = dest; };
    const cerrar = d => { dest = d || ''; if (history.state && history.state.crewVe) history.back(); else quita(); };
    Z.irA = cerrar; history.pushState({ crewVe: 1 }, ''); window.addEventListener('popstate', quita); window.addEventListener('hashchange', quita);
    const boton = p => p.mio ? (p.estado ? '<span class="nn">En revisión</span>' : `<button type="button" data-vi>${OJO}<span>${nVistas(p.vi)}</span></button><span class="nn">${ic('wave', 'currentColor', 22)}<span>${`${p.n} cool`}</span></span>`) : `<button type="button" data-co class="${p.v ? 'on' : ''}" aria-pressed="${!!p.v}">${ic('wave', 'currentColor', 22)}<span>Cool</span></button>`;
    const pinta = () => {
      const h = G[g], p = h.l[k]; va = 0; Z.dataset.p = p.id;
      Z.innerHTML = `<div class="caja">${corre(p) ? '<span class="crF"></span>' : marco(p, 'inset:0')}<div class="arr"><div class="bar">${h.l.map((x, i) => `<span><i style="width:${i < k ? 100 : 0}%"></i></span>`).join('')}</div><div class="qn">${h.u ? `<a href="#/crew/${esc(h.u)}" data-pe>` : '<span>'}${cara(h.q, h.av)}<span style="min-width:0"><strong translate="no">${esc(h.q)}</strong><small>${p.lu ? `<span translate="no">${esc(p.lu)}</span>, ` : ''}<span>${hace(p.f)}</span></small></span>${h.u ? '</a>' : '</span>'}${corre(p) ? '<button type="button" class="ib" data-so></button>' : ''}<button type="button" class="ib" data-mn aria-label="Opciones"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button><button type="button" class="ib" data-x aria-label="Cerrar" style="font-size:20px">✕</button></div></div><div class="aba">${p.t ? `<p translate="no">${esc(p.t)}</p>` : ''}${boton(p)}${!p.mio && !ls.get('wa_crew_vio1', 0) ? '<small style="display:block;margin-top:8px">Quien la subió sabrá que la viste.</small>' : ''}</div></div>`; if (!p.mio) ls.set('wa_crew_vio1', 1);
      if (corre(p)) { vi = vi || CREWVID.story(suena); vi.pon(Z.querySelector('.crF'), p.vid); suena(); } else if (vi) vi.suelta();
      fotos(Z); const v = vistas(); if (!v.includes(p.id)) { ls.set('wa_crew_hist', [...v, p.id].slice(-300)); if (!p.mio) ls.set('wa_crew_vio', [...ls.get('wa_crew_vio', []), p.id].slice(-40)); }
      const sig = h.l[k + 1] || (G[g + 1] && G[g + 1].l[primera(G[g + 1])]); if (sig && !sig.video && !mem.has(sig.id)) pedirFoto(sig.id);
    };
    const mover = d => { if (d > 0) { if (k + 1 < G[g].l.length) k++; else if (g + 1 < G.length) { g++; k = primera(G[g]); } else return cerrar(); } else { if (k) k--; else if (g) { g--; k = G[g].l.length - 1; } } pinta(); };
    const tecla = e => { if (document.querySelector('.modal')) return; if (e.key === 'Escape') cerrar(); else if (e.key === 'ArrowRight') mover(1); else if (e.key === 'ArrowLeft') mover(-1); }; document.addEventListener('keydown', tecla);
    const dale = async p => { const n = p.v ? 0 : 1; if (n) { marea(Z, 1, true); va = Math.min(va, 3500); } p.v = n; const b = Z.querySelector('[data-co]'); if (b) { b.classList.toggle('on', !!n); b.setAttribute('aria-pressed', !!n); }
      try { const r = await api('appCrewVotar', S.token, p.id, n, true); if (!r.ok) throw new Error(r.error); iguales(p.id, x => { x.v = r.v; x.n = r.n; }); guarda(); track('crew-votar', 'historia'); if (n) JUEGO.avisaCool(); } catch (e) { p.v = n ? 0 : 1; if (b && b.isConnected) b.classList.toggle('on', !!p.v); toast(e.message); } };
    let x0 = 0, y0 = 0, t0 = 0;
    Z.onpointerdown = e => { if (e.target.closest('button,a')) { t0 = 0; return; } quieto = true; x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); };
    Z.onpointercancel = () => { quieto = false; t0 = 0; };
    Z.onpointerup = e => { quieto = false; if (!t0) return; const dx = e.clientX - x0, dy = e.clientY - y0, tardo = Date.now() - t0; t0 = 0; if (dy > 90 && dy > Math.abs(dx)) return cerrar(); if (Math.abs(dx) > 60) return mover(dx < 0 ? 1 : -1); if (tardo < 350 && Math.abs(dy) < 20) { const q = Z.querySelector('.caja').getBoundingClientRect(); mover(e.clientX - q.left < q.width * .3 ? -1 : 1); } };
    Z.oncontextmenu = e => e.preventDefault();
    Z.onclick = e => { const p = G[g].l[k]; if (e.target.closest('[data-x]')) cerrar(); else if (e.target.closest('[data-pe]')) { e.preventDefault(); cerrar('#/crew/' + G[g].u); } else if (e.target.closest('[data-so]')) vi.sonido(); else if (e.target.closest('[data-mn]')) menu(p); else if (e.target.closest('[data-co]')) dale(p); else if (e.target.closest('[data-vi]')) quienVio(p); };
    const paso = a => {
      if (fin) return; requestAnimationFrame(paso); const dt = Math.min(100, a - (ant || a)); ant = a;
      const p = G[g].l[k]; if (!busca(p.id)) { G[g].l.splice(k, 1); if (!G[g].l.length) { G.splice(g, 1); if (!G.length || g >= G.length) return cerrar(); k = 0; } else if (k >= G[g].l.length) k = G[g].l.length - 1; return pinta(); }
      const para = quieto || document.hidden || !!document.querySelector('.modal'), rueda = corre(p) && !vi.mal; if (vi) vi.pausa(para);
      if (para || !(p.video || Z.querySelector('.crF img'))) return;
      va = rueda ? vi.fin ? 6000 : Math.min(5990, vi.va * 6000) : va + dt; const b = Z.querySelectorAll('.bar i')[k]; if (b) b.style.width = Math.min(100, va / 60) + '%'; if (va >= 6000) mover(1);
    };
    pinta(); requestAnimationFrame(paso); track('crew-historia');
  }

  /* ---------- pantallas ---------- */
  const cab2 = (titulo, atras) => cab(titulo, atras, '<a class="sos" href="#/sos" aria-label="Botón de pánico SOS">SOS</a>');
  const fila = (p, i) => `<button type="button" class="crL b" data-ir="${esc(p.id)}" style="width:100%;gap:13px;padding:11px 0;border-bottom:1px solid #474747;text-align:left"><span class="disp" style="font-size:20px">${i}</span>${marco(p, 'width:72px;height:72px;border-radius:12px;flex:none')}<span style="flex:1;min-width:0;line-height:1.3"><strong translate="no" style="display:block;overflow-wrap:anywhere">${esc(p.t ? p.t.slice(0, 70) : p.q)}</strong><span class="mut" style="font-weight:500"><span translate="no">${esc(p.q)}</span> · ${votos(p.n)}</span></span><span class="disp" style="color:var(--gold);font-size:18px">${num(p.prom)}</span></button>`;
  const grande = (p, k) => `<button type="button" class="crS" data-ir="${esc(p.id)}">${marco(p, 'aspect-ratio:16/11')}<span class="tx"><span><span style="color:var(--gold);font-weight:700;font-size:15px;display:block">${k}</span><strong translate="no" style="overflow-wrap:anywhere">${esc(p.t ? p.t.slice(0, 80) : p.q)}</strong><br><span class="mut" translate="no">${esc(p.q)}${p.lu ? ', ' + esc(p.lu) : ''}</span></span><span class="disp">${num(p.prom)}</span></span></button>`;
  const vacio = '<div class="empty"><strong style="display:block;color:var(--sand);font-size:19px;margin-bottom:6px">Estrena Crew</strong>Toca el + y sube la primera foto del mar.</div>';
  const verMas = '<div class="pad" style="padding-top:18px"><button type="button" class="btn sec w" id="crMas">Ver más</button></div>';
  /* modo: '' = lo nuevo · 'siguiendo' · 'mejor' */
  function muro(modo) {
    const mejor = modo === 'mejor'; if (modo === 'news') return NOTICIAS.lista(verMas);
    if (modo === 'siguiendo') return !SIG || SIG.c !== cod() ? '<div class="empty">Cargando…</div>' : SIG.l.length ? SIG.l.map(post).join('') + (SIG.mas ? verMas : '<p class="empty">Ya viste todo.</p>') : '<div class="empty"><strong style="display:block;color:var(--sand);font-size:19px;margin-bottom:6px">Aquí sale lo de la gente que sigues</strong>Busca a tus amigos y tócales Seguir.<br><a class="btn aq" href="#/crew/buscar" style="margin-top:16px">Buscar personas</a></div>';
    if (!D) return '<div class="empty">Cargando Crew…</div>';
    if (!mejor) return (D.lista.length ? D.lista.map((p, i) => post(p) + (i === Math.min(1, D.lista.length - 1) ? '<div id="crRe1"></div>' : '') + (i === Math.min(3, D.lista.length - 1) ? '<div id="crZa"></div>' : '')).join('') + (D.mas ? verMas : '<p class="empty">Ya viste todo.</p>') : '<div id="crRe1"></div><div id="crZa"></div>' + vacio);
    const l = D.mejores || [];
    return `<div class="pad" style="padding-top:18px">${l[0] ? grande(l[0], 'Va ganando') + l.slice(1).map((p, i) => fila(p, i + 2)).join('') : '<div class="empty">Todavía no hay fotos con nota esta semana. ¡Vota!</div>'}<p class="mut" style="font-size:14px;line-height:1.45">Entran las fotos con nota. El lunes sale la foto de la semana en Home.</p>${D.ganadora ? `<h2 class="disp" style="font-size:19px;margin:24px 0 12px">Foto de la semana pasada</h2>${grande(D.ganadora, 'Ganadora')}` : ''}${D.cuento ? `<h2 class="disp" style="font-size:19px;margin:24px 0 0">La anécdota de la semana</h2></div>${post(D.cuento)}` : '</div>'}`;
  }
  /* ---------- buscar personas: por nombre o apodo, también a quien no ha publicado ---------- */
  const llano = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  let GEN = null, busco = '', vengo = '';
  const lupa = (dentro, x) => `<${x ? 'label' : 'a href="#/crew/buscar"'} class="crBu">${ic('dir', 'currentColor', 20)}${dentro}</${x ? 'label' : 'a'}>`;
  const persona = x => `<a href="#/crew/${esc(x.u)}" class="crPn">${cara(x.q, x.av)}<span><strong translate="no">${esc(x.q)}</strong>${x.cap ? '<small>Capitán</small>' : ''}</span></a>`;
  /* quien no ha entrado a Crew no sale: se le manda la invitación */
  const invita = () => { const en = window.WA_LANG === 'en', u = location.origin + '/app/#/crew', l = S.datos.usuario.link || location.origin + '/#afiliate'; return `<a class="crPn" id="crIn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(en ? `I'm on Crew, the social network for sea people in Water App. Come in and find me: ${u}\n\nNo account yet? Join free first: ${l}` : `Estoy en Crew, la red social de la gente del mar en Water App. Entra y búscame: ${u}\n\n¿No tienes cuenta? Afíliate gratis primero: ${l}`)}"><span class="ib" style="background:var(--card);flex:none">${ic('wa', 'var(--lime)', 22)}</span><span><strong>Invitar por WhatsApp</strong><small style="color:var(--muted);font-weight:400">A quien todavía no ha entrado a Crew</small></span></a>`; };
  const explorar = () => { const v = new Set(), L = [...((D && D.mejores) || []), ...((D && D.lista) || [])].filter(p => !p.estado && p.tipo !== 'texto' && p.tipo !== 'noticia' && !v.has(p.id) && v.add(p.id)); return `<nav class="crCp" aria-label="Más de Crew"><a href="#/crew/grupos">${ic('user', 'var(--gold)', 20)}Groups</a>${D && D.news ? `<a href="#/crew/news">${ic('chat', 'var(--aqua)', 20)}News</a>` : ''}<a href="#/crew/reto">${ic('star', 'var(--coral)', 20)}Challenge</a><a href="#/crew/reglas">${ic('shield', 'var(--lime)', 20)}Reglas</a></nav>${L.length ? `<div class="crGr" style="margin-top:0">${L.map(cuadro).join('')}</div>` : ''}`; };
  function buscarHTML() {
    if (!llano(busco)) return explorar();
    if (!GEN || GEN.c !== cod()) return '<div class="empty">Cargando…</div>'; const b = llano(busco), L = GEN.l.filter(x => { const n = llano(x.q); return !b || n.startsWith(b) || n.includes(' ' + b) || (b.length > 2 && n.includes(b)); });
    return '<div class="pad">' + (L.length ? L.slice(0, 100).map(persona).join('') : `<div class="empty" style="padding-bottom:14px">${GEN.l.length ? 'No encontramos a nadie con ese nombre. Quizás todavía no ha entrado a Crew.' : 'Todavía no hay más personas en Crew.'}</div>`) + invita() + '</div>';
  }
  async function buscar() {
    const I = $('#crBi'), L = $('#crBl'); L.onclick = e => { if (e.target.closest('#crIn')) track('crew-invitar', 'whatsapp'); const c = e.target.closest('[data-ir]'); if (c) abrirPost(c.dataset.ir); }; const pinta = () => { if (L.isConnected) { L.innerHTML = buscarHTML(); fotos(L); } }; I.oninput = () => { busco = I.value; pinta(); }; I.form.onsubmit = e => { e.preventDefault(); I.blur(); }; pinta(); if (!D) traer().then(pinta).catch(() => {});
    if (GEN && GEN.c === cod() && Date.now() - GEN.t < 60000) return; const c = cod();
    try { const r = await api('appCrewPersonas', S.token); if (!r.ok) throw new Error(r.error); if (c !== cod()) return; GEN = { c, t: Date.now(), l: r.lista }; pinta(); track('crew-buscar'); } catch (e) { if (L.isConnected && !(GEN && GEN.c === cod())) { L.innerHTML = `<div class="empty">${esc(e.message)}<br><button type="button" class="btn" style="margin-top:14px">Reintentar</button></div>`; L.querySelector('button').onclick = () => { pinta(); buscar(); }; } }
  }
  const pestanas = modo => modo === 'mejor' || modo === 'news' || !(D && D.sg || modo === 'siguiendo') ? '' : [['', 'New'], ['siguiendo', 'Siguiendo']].map(([k, t]) => `<a href="#/crew${k ? '/' + k : ''}" class="${k === modo ? 'on' : ''}"${k === modo ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  /* la primera vez: reglas y Entrar. Sin entrar no se sale en el buscador ni se puede seguir o escribir */
  const falta = a => !!(D && D.c === cod() && D.acepto === false && ['', 'mejor', 'siguiendo', 'news', 'buscar', 'mensajes'].includes(a || '')) || !!(D && D.c === cod() && D.acepto === false && GRUPOS.es(a));
  const punto = (i, t) => `<span class="crPa">${ic(i, 'var(--gold)', 22)}<span>${t}</span></span>`;
  const entrada = () => `${cab2('Crew', '')}<form class="pad" id="crEn"><h2 class="disp" style="font-size:24px;line-height:1.2;margin:14px 0 16px">La red social de la gente del mar</h2>${punto('foto', 'Sube tus fotos y cuenta tus anécdotas')}${punto('star', 'Vota las de los demás del 1 al 10')}${punto('user', 'Encuentra a tus amigos del agua')}<div style="margin-top:20px">${acepta()}</div><button class="btn aq w" style="margin-top:16px">Entrar a Crew</button></form>`;
  const montarEntrada = () => { const F = $('#crEn'), b = F.querySelector('.btn'); F.onsubmit = async e => { e.preventDefault(); if (!F.acepta.checked) return toast('Marca la casilla para entrar.'); b.disabled = true; try { const r = await api('appCrewEntrar', S.token, true); if (!r.ok) throw new Error(r.error); D.acepto = true; guarda(); ls.set('wa_crew_hola', 1); t = 0; track('crew-entrar'); render(); } catch (x) { toast(x.message); b.disabled = false; } }; };
  const vista = a => {
    local(); if (falta(a)) return entrada();
    if (CHAT.es(a)) return CHAT.vista(a); if (GRUPOS.es(a)) return GRUPOS.vista(a, cab2);
    if (a === 'buscar') { vengo = 'crew/buscar'; return `${cab2('Buscar', '')}<form class="pad" role="search" action="#">${lupa(`<input type="search" id="crBi" enterkeyhint="search" autocomplete="off" autocorrect="off" maxlength="40" placeholder="Nombre o apodo" aria-label="Nombre o apodo" value="${esc(busco)}">`, true)}</form><div id="crBl" aria-live="polite">${buscarHTML()}</div>`; }
    if (a === 'guardadas') { local(); return `${cab2('Saved', D && D.yo && D.yo.u ? 'crew/' + D.yo.u : 'crew')}<div id="crGa">${guardadasHTML()}</div>`; }
    if (a === 'reglas') return `${cab2('Reglas', 'crew')}<div class="pad"><div class="cd"><ul style="margin:0;padding-left:20px;line-height:1.5">${REGLAS.map(r => `<li style="margin:7px 0">${r}</li>`).join('')}</ul></div><p class="mut" style="line-height:1.5">Si algo no va, tócale los tres puntos y repórtalo. Lo revisamos en máximo 24 horas y podemos quitarlo o suspender a quien lo publicó. Contacto: <a href="mailto:fundacionwaterpro@gmail.com">fundacionwaterpro@gmail.com</a>.</p><p class="mut" style="line-height:1.5">Tus fotos siguen siendo tuyas: nos dejas mostrarlas en la app. Las borras cuando quieras. Las notas son secretas; quien publicó sí ve quién le dio Cool y quién vio su story. Lo que guardas solo lo ves tú. Un programa de inteligencia artificial revisa cada publicación antes de salir y resume las noticias de News. <a href="/privacidad/" target="_blank" rel="noopener">Política de privacidad</a>.</p><div id="crBq"></div></div>`;
    if (a === 'reto') { local(); return `${cab2('Challenge de la semana', 'crew')}<div id="crRt">${retoHTML()}</div>`; }
    if (a === 'revisar') return `${cab2('Revisar Crew', 'crew')}<div class="pad" id="crRv">${S.datos.usuario.admin ? '<div class="empty">Cargando…</div>' : '<div class="empty">Solo los administradores pueden revisar.</div>'}</div><div class="pad" id="crRc"></div>`;
    if (/^CU-[a-f0-9]{18}$/.test(a)) { local(); return `${cab2('Perfil', vengo || 'crew')}<div id="crPer" data-u="${a}">${perfilHTML(a)}</div>`; }
    const modo = ['mejor', 'siguiendo', 'news'].includes(a) ? a : '', mejor = modo === 'mejor' || modo === 'news'; local(); vengo = busco = '';
    const sos = '<a class="sos" href="#/sos" aria-label="Botón de pánico SOS">SOS</a>', avs = '<div class="pad"><div id="crTe"></div><div id="crAdm"></div></div>';
    if (modo === 'news') return `${cab2('News', 'crew/buscar')}<div id="crM">${muro(modo)}</div>`;
    if (modo === 'mejor') return `${cab('Top', '', JUEGO.copa() + sos)}<div id="crRe1">${tarjetaReto()}</div><div id="jgAsc">${JUEGO.ascensos()}</div><div id="crM">${muro(modo)}</div>`;
    return `${cab('Crew', '', `${JUEGO.campana()}<span id="crMe">${D && D.men ? CHAT.icono() : ''}</span>${sos}`)}<div id="crHi">${tira()}</div><nav class="crTa" id="crSg" aria-label="Qué ver">${pestanas(modo)}</nav>${avs}<div id="crM">${muro(modo)}</div>`;
  };
  /* publicaciones donde falta que la persona diga si sale con su nombre */
  const avisoEt = () => { const T = $('#crTe'), l = (D && D.etiquetas) || []; if (!T) return; T.innerHTML = l.length ? `<button type="button" class="cd lnk" style="width:100%;margin-top:12px;align-items:center;padding:12px 14px;border:1.5px solid var(--gold);background:var(--card);color:var(--sand);text-align:left;font:inherit">${ic('user', 'var(--gold)')}<span style="flex:1"><strong style="display:block">Te etiquetaron en Crew</strong><span class="mut" style="font-size:14px">Mira y decide si sale tu nombre</span></span></button>` : ''; const b = T.firstElementChild; if (b) b.onclick = () => abrirPost(l[0].id); };
  async function abrirDe(i) {
    document.querySelectorAll('.modal.crUna').forEach(x => x.remove()); if (busca(i)) return abrirPost(i);
    let m = modal(`${cabeza('Crew')}<div class="empty">Abriendo la publicación…</div>`); m.classList.add('crUna');
    try { const r = await api('appCrew', S.token, 0, i); if (!m.isConnected) return; if (!r.ok) throw new Error(r.error); if (!D) await traer(); if (!m.isConnected) return; D.una = r.post; m.remove(); abrirPost(i); }
    catch (e) { if (m.isConnected) m.querySelector('.empty').textContent = e.message; }
  }
  /* ---------- perfil de una persona ---------- */
  const cuadro = p => `<button type="button" data-ir="${esc(p.id)}" aria-label="Abrir publicación">${p.tipo === 'texto' || p.tipo === 'noticia' ? `<span class="crT2" translate="no">${esc(p.t.slice(0, 70))}</span>` : marco(p, 'position:absolute;inset:0;height:100%')}${p.x ? '<svg class="crVa" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="8" width="13" height="13" rx="3"/><path d="M8 5.5A2.5 2.5 0 0 1 10.5 3H18a3 3 0 0 1 3 3v7.5A2.5 2.5 0 0 1 18.5 16V8.5a3 3 0 0 0-3-3z"/></svg>' : ''}${p.estado ? `<em>${p.estado === 'Quitado' ? 'Quitada' : 'En revisión'}</em>` : p.nota ? (p.prom ? `<em>${num(p.prom)}</em>` : '') : p.n ? `<em>${ic('wave', 'currentColor', 14)}${p.n}</em>` : ''}</button>`;
  const botonSeguir = g => `<button type="button" class="btn ${g.sigo ? 'sec' : 'aq'}" id="crSi">${g.sigo ? 'Siguiendo' : g.mesigue ? 'Seguir también' : 'Seguir'}</button>`;
  /* seguir no pide permiso; para dejar de seguir se toca dos veces */
  async function seguir(u, b, ok) {
    const P = PER.get(u).persona, si = !P.sg.sigo; if (!si && !b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Dejar de seguir?'; setTimeout(() => { if (b.isConnected && !b.disabled) { delete b.dataset.seguro; b.textContent = 'Siguiendo'; } }, 4000); return; }
    b.disabled = true;
    try {
      const r = await api('appCrewSeguir', S.token, u, si, ok === true); if (r.reglas) { b.disabled = false; return modal(`${cabeza('Seguir')}<form>${acepta()}<button class="btn aq w" style="margin-top:14px">Seguir</button></form>`, m => { sinTeclado(); m.querySelector('form').onsubmit = e => { e.preventDefault(); if (e.target.acepta && !e.target.acepta.checked) return toast('Acepta las reglas para seguir.'); if (D) D.acepto = true; m.remove(); seguir(u, b, true); }; }); }
      if (!r.ok) throw new Error(r.error); P.sg = { seg: r.seg, sdos: r.sdos, sigo: r.sigo, mesigue: r.mesigue, esta: r.esta }; SIG = null; track(si ? 'crew-seguir' : 'crew-dejar-de-seguir'); const C = $('#crPer'); if (C && C.dataset.u === u) verPerfil(u, true);
    } catch (e) { toast(e.message); b.disabled = false; if (P.sg.sigo) { delete b.dataset.seguro; b.textContent = 'Siguiendo'; } }
  }
  async function quienes(u, k) {
    const m = modal(`${cabeza(k === 'siguiendo' ? 'Siguiendo' : 'Seguidores')}<div id="crQs" style="margin-top:6px"><div class="empty">Cargando…</div></div>`), C = m.querySelector('#crQs'); sinTeclado();
    try { const r = await api('appCrewSeguidores', S.token, u); if (!C.isConnected) return; if (!r.ok) throw new Error(r.error); C.innerHTML = r[k].length ? r[k].map(persona).join('') : `<div class="empty">${k === 'siguiendo' ? 'Todavía no sigue a nadie.' : 'Todavía no tiene seguidores.'}</div>`; fotos(C); C.onclick = e => { if (e.target.closest('a')) m.remove(); }; }
    catch (e) { if (C.isConnected) C.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
  }
  let tabPer = '';   // perfil que está mostrando sus puntos del mapa
  function perfilHTML(u) {
    const x = PER.get(u), P = x && x.persona, de0 = P || todas().find(p => p.u === u) || (D && D.yo && D.yo.u === u ? { ...D.yo, mio: true } : null), de = de0 && de0.av === 'WP' ? { ...de0, mio: false } : de0;
    if (x && x.error) return `<div class="empty">${esc(x.error)}</div>`; if (!de) return '<div class="empty">Cargando…</div>';
    const L = x && x.lista, dato = (n, t) => `<span><b>${n}</b>${t}</span>`;
    const cap = de.cap || de.est ? `<p style="margin:3px 0 0;color:var(--gold);font-weight:700">${de.cap ? '<span>Capitán</span>' : ''}${de.cap && de.est ? ' · ' : ''}${de.est ? `<span>${de.est} ★</span>` : ''}</p>` : '', pt = tabPer === u;
    return `<div class="pad" style="padding-top:6px"><div class="crPr ${de.cap ? 'cap' : ''}">${cara(de.q, de.av)}<div class="crEst">${P ? dato(P.n, P.n === 1 ? 'publicación' : 'publicaciones') + (P.sg ? `<button type="button" data-sg="seguidores"><b>${P.sg.seg}</b>${P.sg.seg === 1 ? 'seguidor' : 'seguidores'}</button><button type="button" data-sg="siguiendo"><b>${P.sg.sdos}</b>siguiendo</button>` : dato(P.cool, 'cool')) : ''}</div></div>
      <h2 translate="no" style="font-size:19px;font-weight:700;margin:12px 0 0;overflow-wrap:anywhere">${esc(de.q)}</h2>${cap}${P ? `<p class="mut" style="margin:4px 0 0;font-size:15px"><span>${P.cool} cool</span>${P.mejor ? ` · <span>mejor nota ${num(P.mejor)}</span>` : ''}</p>` : ''}${JUEGO.enPerfil(u)}
      ${de.mio ? `<div class="crPb"><button type="button" class="btn sec" id="crEd">Editar perfil</button><a class="btn sec" href="#/crew/guardadas">${marca(false, 19)}Saved</a></div>` : P && P.sg && P.sg.esta ? `<div class="crPb">${botonSeguir(P.sg)}${P.men ? `<a class="btn sec" href="#/crew/MS-${esc(P.u.slice(3))}">Mensaje</a>` : ''}</div>` : ''}</div>
      <div class="crTa" style="margin-top:16px"><button type="button" data-pf="" class="${pt ? '' : 'on'}" aria-pressed="${!pt}">${ic('foto', 'currentColor', 20)}<span>Posts</span></button><button type="button" data-pf="1" class="${pt ? 'on' : ''}" aria-pressed="${pt}">${ic('mira', 'currentColor', 20)}<span>Map</span></button></div>
      <div id="crPp"${pt ? '' : ' hidden'}><div id="crPu" class="pad"></div><div class="empty crSp">${de.mio ? 'Aquí van a salir los puntos que pongas en el mapa.' : 'Todavía no ha puesto puntos en el mapa.'}</div></div>
      <div id="crPg"${pt ? ' hidden' : ''}>${!L ? '<div class="empty">Cargando…</div>' : L.length ? `<div class="crGr" style="margin-top:2px">${L.map(cuadro).join('')}</div>${x.mas ? '<div class="pad" style="padding-top:18px"><button type="button" class="btn sec w" id="crPm">Ver más</button></div>' : ''}` : `<div class="empty">${de.mio ? 'Aquí van a salir tus fotos y anécdotas.' : 'Todavía no ha publicado.'}</div>`}</div>`;
  }
  async function verPerfil(u, solo) {
    const pinta = () => { const C = $('#crPer'); if (!C || C.dataset.u !== u) return; C.innerHTML = perfilHTML(u); fotos(C); oye(C); const x = PER.get(u), U = $('#crPu'); if (U && x && x.persona && typeof PUNTOS !== 'undefined' && PUNTOS.lista) PUNTOS.lista(U, { u }); const e = $('#crEd'), m = $('#crPm'); if (e) e.onclick = perfil; C.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => { tabPer = b.dataset.pf ? u : ''; C.querySelectorAll('[data-pf]').forEach(z => { z.classList.toggle('on', z === b); z.setAttribute('aria-pressed', z === b); }); $('#crPp').hidden = !tabPer; $('#crPg').hidden = !!tabPer; }); if (m) m.onclick = () => trae(PER.get(u).lista.at(-1).f, m); const si = $('#crSi'); if (si) si.onclick = () => seguir(u, si); C.querySelectorAll('[data-sg]').forEach(b => b.onclick = () => quienes(u, b.dataset.sg)); };
    const trae = async (antes, b) => { if (b) { b.disabled = true; b.textContent = 'Cargando…'; } try { const r = await api('appCrew', S.token, antes, u); if (!r.ok) { if (!r.falta) throw new Error(r.error); PER.set(u, { error: r.error }); } else { const v = PER.get(u); PER.set(u, { persona: r.persona, lista: antes ? [...v.lista, ...r.lista] : r.lista, mas: r.mas }); } pinta(); } catch (e) { if (!PER.get(u)) { PER.set(u, { error: e.message }); pinta(); PER.delete(u); } else { toast(e.message); pinta(); } } };
    local(); pinta(); if (!solo) trae(0);
  }
  const guardadasHTML = () => { const x = PER.get('guardadas'); return !x ? '<div class="empty">Cargando…</div>' : `<p class="pad mut" style="margin:0 0 14px">Solo tú ves lo que guardas.</p>${x.lista.length ? `<div class="crGr">${x.lista.map(cuadro).join('')}</div>` : `<div class="empty">Toca ${marca(false, 19)} en una publicación para guardarla aquí.</div>`}`; };
  async function verGuardadas() {
    const pinta = () => { const C = $('#crGa'); if (!C) return; C.innerHTML = guardadasHTML(); fotos(C); oye(C); }; pinta();
    try { const r = await api('appCrew', S.token, 0, 'guardadas'); if (!r.ok) throw new Error(r.error); PER.set('guardadas', { lista: r.lista }); pinta(); } catch (e) { const C = $('#crGa'); if (C && !PER.get('guardadas')) C.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
  }
  const caraYo = () => cara((D && D.yo && D.yo.q) || S.datos.usuario.nombre, D && D.yo && D.yo.av);
  /* barra de abajo mientras se está en Crew; Home sale a la pantalla principal de Water App */
  const barra = (ruta, a) => {
    if (!['crew', 'actividad', 'tabla'].includes(ruta)) return ''; local(); if (D && D.acepto === false) return ''; const yo = D && D.yo && D.yo.u;
    const act = ruta === 'tabla' || a === 'mejor' || a === 'reto' ? 't' : ruta === 'actividad' ? '' : a === 'buscar' || a === 'news' || GRUPOS.es(a) ? 'b' : a === 'guardadas' || (yo && a === yo) ? 'y' : !a || a === 'siguiendo' || /^CR-/.test(a) ? 'f' : '';
    const l = (k, h, t, d) => `<a href="#/${h}" class="${act === k ? 'on' : ''}"${act === k ? ' aria-current="page"' : ''} aria-label="${t}">${d}<span>${t.replace('Tu perfil', 'Perfil')}</span></a>`;
    return l('h', 'inicio', 'Home', ic('home', 'currentColor', 25)) + l('f', 'crew', 'Feed', ic('foto', 'currentColor', 25)) + l('b', 'crew/buscar', 'Buscar', ic('dir', 'currentColor', 25)) + `<button type="button" data-mas aria-label="Publicar en Crew"><b>${ic('plus', '#3a2a00', 27)}</b></button>` + l('t', 'crew/mejor', 'Top', ic('star', 'currentColor', 25)) + (yo ? l('y', 'crew/' + yo, 'Tu perfil', caraYo()) : `<button type="button" data-yo aria-label="Tu perfil">${caraYo()}<span>Perfil</span></button>`);
  };
  function pintaBarra() { const T = $('#tabsin'), [r, a] = location.hash.replace(/^#\/?/, '').split('/'), h = barra(r, decodeURIComponent(a || '')); if (h && T.dataset.h !== h) { T.innerHTML = h; T.dataset.h = h; } if (h) fotos(T); }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#tabsin [data-mas],#tabsin [data-yo]'); if (b) 'mas' in b.dataset ? nuevo() : perfil(); });
  const armar = modo => {
    const mejor = modo === 'mejor' || modo === 'news', deSig = modo === 'siguiendo', G = $('#crSg'); if (G) { const h = pestanas(modo); if (G.innerHTML !== h) G.innerHTML = h; }
    const C = $('#crM'); if (!C) return; C.innerHTML = muro(modo); oye(C); fotos(C); pintaReto(); if (!mejor) { pintaTira(); ZARPES.pinta(); } avisoEt(); pintaBarra();
    const A = $('#crAdm'); if (A) A.innerHTML = S.datos.usuario.admin && D && D.revisar ? `<a class="cd lnk" href="#/crew/revisar" style="margin-top:12px;align-items:center;padding:12px 14px;border:1.5px solid var(--gold)">${ic('shield', 'var(--gold)')}<strong style="flex:1">Por revisar</strong><strong>${D.revisar}</strong></a>` : '';
    const M = $('#crMas'); if (M) M.onclick = async () => {
      if (mas) return; mas = true; M.disabled = true; M.textContent = 'Cargando…';
      try { if (modo === 'news') { await NOTICIAS.traer(PER.get('news').lista.at(-1).f); mas = false; if (C.isConnected) armar(modo); return; } const l = deSig ? SIG.l : D.lista, r = await api('appCrew', S.token, l[l.length - 1].f, deSig ? 'SIG' : ''); if (!r.ok) throw new Error(r.error); const ya = new Set(l.map(p => p.id)); l.push(...r.lista.filter(p => !ya.has(p.id))); (deSig ? SIG : D).mas = r.mas; if (C.isConnected) armar(modo); } catch (e) { toast(e.message); M.disabled = false; M.textContent = 'Ver más'; } mas = false;
    };
    if (D && D.lista[0] && !modo) ls.set('wa_crew_vista', Math.max(ls.get('wa_crew_vista', 0), ...D.lista.map(p => p.f)));
    globo(); JUEGO.enCrew(); const Me = $('#crMe'); if (Me && D && D.men) { if (!Me.firstElementChild) Me.innerHTML = CHAT.icono(); CHAT.globo(); }
  };
  vista.mount = async a => {
    if ($('#crEn')) return montarEntrada();
    if (CHAT.es(a)) return CHAT.montar(a); if (GRUPOS.es(a)) return GRUPOS.montar(a);
    if (a === 'reglas') { const B = $('#crBq'); const pinta = async q => { try { const r = await api('appCrewBloqueados', S.token, q || ''); if (!r.ok || !B.isConnected) return; if (q) t = 0; B.innerHTML = r.lista.length ? `<h2 class="disp" style="font-size:18px;margin:22px 0 4px">Personas bloqueadas</h2>${r.lista.map(x => `<div class="row" style="min-height:54px;border-bottom:1px solid #474747"><strong translate="no" style="flex:1">${esc(x.q)}</strong><button type="button" class="crL" data-q="${esc(x.id)}">Desbloquear</button></div>`).join('')}` : ''; B.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { b.disabled = true; pinta(b.dataset.q); }); } catch (e) {} }; return pinta(); }
    if (a === 'reto') return verReto(); if (a === 'guardadas') return verGuardadas();
    if (a === 'revisar') { if (S.datos.usuario.admin) { CHAT.reportes($('#crRc')); revisar(); } return; } if (a === 'buscar') return buscar();
    if (/^CU-[a-f0-9]{18}$/.test(a)) return verPerfil(a);
    if (/^CR-[a-z0-9]{8,40}$/.test(a)) { const i = a; history.replaceState(null, '', '#/crew'); a = ''; t = 0; setTimeout(() => abrirDe(i)); }
    const modo = ['mejor', 'siguiendo', 'news'].includes(a) ? a : ''; armar(modo); if (modo === 'siguiendo') siguiendo(); if (modo === 'news') news();
    if (abrir) { const x = abrir; abrir = ''; if (x === '+') nuevo(); else abrirPost(x); }
    const antes = D && JSON.stringify([D.lista, D.mejores, D.yo, D.etiquetas, D.historias, D.reto, D.gr, D.zarpes]);
    try { await traer(); } catch (e) { const C = $('#crM'); if (C && !D) { C.innerHTML = `<div class="empty">${esc(e.message)}<br><button type="button" class="btn" style="margin-top:14px">Reintentar</button></div>`; C.querySelector('button').onclick = () => render(); } return; }
    if (falta(modo) && /^#\/crew(\/(mejor|siguiendo|news))?$/.test(location.hash)) return render();
    COMPARTIR.recibir(publicar, !!(D && D.videos));
    const aqui = location.hash.replace(/^#\/?/, ''); if (aqui === 'crew' + (modo ? '/' + modo : '') && JSON.stringify([D.lista, D.mejores, D.yo, D.etiquetas, D.historias, D.reto, D.gr, D.zarpes]) !== antes) { const y = window.scrollY; armar(modo); window.scrollTo(0, y); }
  };
  async function news() {
    const C = $('#crM'); try { if (await NOTICIAS.traer() && C.isConnected) armar('news'); }
    catch (e) { if (C.isConnected && !PER.get('news')) { C.innerHTML = `<div class="empty">${esc(e.message)}<br><button type="button" class="btn" style="margin-top:14px">Reintentar</button></div>`; C.querySelector('button').onclick = () => render(); } }
  }
  async function siguiendo() {
    const C = $('#crM'), c = cod(); if (SIG && SIG.c === c && Date.now() - SIG.t < 60000) return;
    try { const r = await api('appCrew', S.token, 0, 'SIG'); if (!r.ok) throw new Error(r.error); if (c !== cod()) return; SIG = { c, t: Date.now(), l: r.lista, mas: r.mas }; if (C.isConnected) armar('siguiendo'); }
    catch (e) { if (C.isConnected && !(SIG && SIG.c === c)) { C.innerHTML = `<div class="empty">${esc(e.message)}<br><button type="button" class="btn" style="margin-top:14px">Reintentar</button></div>`; C.querySelector('button').onclick = () => render(); } }
  }
  async function revisar() {
    const C = $('#crRv'); let L; try { const r = await api('appCrewRevision', S.token); if (!r.ok) throw new Error(r.error); L = r.lista; } catch (e) { C.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    if (!C.isConnected) return; t = 0;
    C.innerHTML = L.length ? L.map((x, i) => `<div class="cd" data-i="${i}" style="margin-top:14px"><p style="margin:0 0 10px"><strong translate="no">${esc(x.q)}</strong> <span class="mut">${x.tipo === 'com' ? 'Comentario' : x.video ? 'Video' : x.hist ? 'Story' : x.foto ? 'Foto' : x.noti ? 'Noticia' : 'Anécdota'}</span></p>${x.foto || x.video ? marco(x, `aspect-ratio:1/${x.p};border-radius:12px`, true) : ''}${x.video ? CREWVID.revision(x) : ''}${x.t ? `<p translate="no" style="margin:10px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.45">${esc(x.t)}</p>` : ''}
      ${x.mot ? `<p style="margin:10px 0 0;color:var(--gold);font-size:14px" translate="no">${esc(x.mot)}</p>` : ''}${x.rep.map(r => `<p style="margin:8px 0 0;color:var(--gold);font-size:14px"><span translate="no">${esc(r.n)}</span>: <span>${esc(r.t)}</span></p>`).join('')}
      <div class="grid2" style="margin-top:12px;gap:8px"><button type="button" class="btn aq" data-a="ok" style="padding:0 8px;font-size:12px">${x.est === 'En revisión' ? 'Publicar' : 'Está bien'}</button><button type="button" class="btn sec" data-a="quitar" style="padding:0 8px;font-size:12px">Quitar</button></div>${x.casa ? '' : '<button type="button" class="crL" data-a="suspender" style="margin-top:6px;padding:0">Quitar y suspender a la persona</button>'}</div>`).join('') : '<div class="empty">No hay nada por revisar.</div>';
    fotos(C); if (L.some(x => x.prep)) setTimeout(() => { if (C.isConnected && !C.querySelector('video')) revisar(); }, 10000);
    C.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => { const c = b.closest('[data-i]'), x = L[c.dataset.i]; if (b.dataset.a === 'suspender' && !b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = 'Toca otra vez para suspender'; return; } c.querySelectorAll('button').forEach(y => y.disabled = true); try { const r = await api('appCrewResolver', S.token, x.tipo, x.id, b.dataset.a, x.rep[0] ? x.rep[0].t.replace(/^La persona: /, '') : ''); if (!r.ok && !r.falta) throw new Error(r.error); c.remove(); if (!C.querySelector('[data-i]')) C.innerHTML = '<div class="empty">No hay nada por revisar.</div>'; } catch (e) { toast(e.message); c.querySelectorAll('button').forEach(y => y.disabled = false); } });
  }

  /* ---------- Inicio: franja con lo último, para que se entienda de un vistazo que Crew es una red social ---------- */
  const nuevas = () => { local(); const v = ls.get('wa_crew_vista', 0); return D ? D.lista.filter(x => !x.mio && !x.estado && x.f > v).length : 0; };
  const tarjeta = () => {
    local(); const g = D && D.ganadora, L = (D ? D.lista : []).filter(x => !x.estado && !(g && x.id === g.id)).slice(0, 8), n = nuevas();
    const ficha = p => `<button type="button" class="crT1" data-ab="${esc(p.id)}">${p.tipo !== 'texto' ? marco(p, 'position:absolute;inset:0;height:100%') : `<span class="crT2" translate="no">${esc(p.t.slice(0, 80))}</span>`}${g && p.id === g.id ? '<b>Foto de la semana</b>' : ''}<em translate="no">${esc(p.q)}</em></button>`;
    return `<section class="crIn" aria-label="Crew"><a href="#/crew" class="crH"><span><strong class="disp">Crew</strong><small>La red social de la gente del mar</small></span><span class="crVer">${n ? (n >= 12 ? 'Más de 12 nuevas' : n === 1 ? '1 nueva' : `${n} nuevas`) : 'Ver todo'}</span></a>
      <div class="crFr"><button type="button" class="crT1 mas" data-ab="+">${ic('plus', 'currentColor', 26)}<span>Sube tu foto</span></button>${(g ? [g, ...L] : L).map(ficha).join('') || '<a href="#/crew" class="crNa">Sube fotos del mar, vota las de los demás del 1 al 10 y cuenta tus anécdotas.</a>'}</div></section>`;
  };
  /* numerito de novedades en la pestaña */
  const globo = () => { const a = document.querySelector('#tabsin a[href="#/crew"]'); if (!a) return; const n = nuevas(), x = a.querySelector('.crGl'); if (x) x.remove(); if (n && !/^#\/crew/.test(location.hash)) { a.style.position = 'relative'; a.insertAdjacentHTML('beforeend', `<span class="crGl" aria-hidden="true">${n >= 12 ? '12+' : n}</span>`); } };
  let abrir = '';
  const montarTarjeta = async () => { const pinta = () => { const E = $('#crewIni'); if (!E) return; const h = tarjeta(); if (E.dataset.h !== h) { E.dataset.h = h; E.innerHTML = h; fotos(E); E.onclick = e => { const b = e.target.closest('[data-ab]'); if (b) { abrir = b.dataset.ab; location.hash = '#/crew'; } }; } globo(); }; pinta(); try { await traer(); pinta(); } catch (e) {} };
  const salir = () => { D = null; CHAT.salir(); GRUPOS.salir(); GEN = SIG = null; busco = vengo = ''; PER.clear(); NOTICIAS.olvida(); t = 0; mem.clear(); cola.clear(); try { localStorage.removeItem('wa_crew'); ['wa_crew_vista', 'wa_crew_vio'].forEach(k => localStorage.removeItem(k)); caches.delete(CACHE); COMPARTIR.salir(); } catch (e) {} };
  const yaAcepto = () => { if (D) { D.acepto = true; guarda(); } ls.set('wa_crew_hola', 1); };   // aceptó todo en la pantalla de autorización
  /* para el buscador general: la misma lista, y solo si esta persona ya entró a Crew */
  const personas = async () => { const c = cod(); if (!D) await traer(); if (!D || D.c !== c || D.acepto === false) return []; if (GEN && GEN.c === c && Date.now() - GEN.t < 3e5) return GEN.l; const r = await api('appCrewPersonas', S.token); if (!r || !r.ok || c !== cod()) return []; GEN = { c, t: Date.now(), l: r.lista }; return GEN.l; };
  return { personas, barra: (r, a) => { const h = barra(r, a); delete $('#tabsin').dataset.h; if (h) setTimeout(() => fotos($('#tabsin'))); return h; }, yaAcepto, achicar, archivos, vista, reto, globo, perfil, avisos, tarjeta: () => { try { return tarjeta(); } catch (e) { console.warn(e); return ''; } }, montarTarjeta, salir, cara, fotos, hace, cabeza, acepta, MOTIVOS, llano, sinTeclado,
    zarpes: () => { local(); return (D && D.zarpes) || []; }, ponZarpes: (l, leidos) => { if (!D) return; D.zarpes = l; if (!leidos) D.acepto = true; guarda(); },
    alBloquear: async () => { PER.clear(); GEN = SIG = null; await traer(true).catch(() => {}); if (/^#\/crew/.test(location.hash)) render(); }, PER, oye, post, publicar, misGrupos: l => { if (D) { D.gr = l; guarda(); } },
    quien: u => { const x = PER.get(u), p = (x && x.persona) || (GEN && GEN.l.find(y => y.u === u)) || todas().find(y => y.u === u); return p ? { q: p.q, av: p.av } : null; },
    olvida: u => { PER.delete(u); GEN = SIG = null; t = 0; if (D) D.lista = D.lista.filter(p => p.u !== u); } };
})();
