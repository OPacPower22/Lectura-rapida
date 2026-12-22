/* Interfaz: navegación, letra, voz, repaso y avisos. */
{
  const $ = (i) => document.getElementById(i);
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const memoria = { leer(k, d) { try { return JSON.parse(localStorage.getItem('templo.' + k)) ?? d; } catch { return d; } }, guardar(k, v) { try { localStorage.setItem('templo.' + k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } } };
  const ESC = [1, 1.15, 1.3, 1.5]; let nivel = Math.min(3, Math.max(0, memoria.leer('letra', 0) | 0));
  let templo = null, grado = 0, n = 0, quiz = null, enInicio = true, rotulos = [];

  /* Letra */
  const letra = (d) => { nivel = Math.min(3, Math.max(0, nivel + d)); document.documentElement.style.setProperty('--esc', ESC[nivel]); document.body.classList.toggle('grande', nivel > 1); memoria.guardar('letra', nivel); $('bMenos').disabled = !nivel; $('bMas').disabled = nivel === 3; $('bLetra').textContent = nivel === 3 ? 'Letra normal' : 'Letra más grande'; };
  letra(0); $('bMas').onclick = () => letra(1); $('bMenos').onclick = () => letra(-1); $('bLetra').onclick = () => letra(nivel === 3 ? -3 : 1);

  /* Voz: narración grabada en voz/ (la hace voz/generar.py). Si falta un archivo, habla el dispositivo. */
  const V = window.speechSynthesis, A = new Audio(); let hablando = 0, guion = [];
  const huella = (t) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h = Math.imul(h ^ (c & 255), 0x01000193); h = Math.imul(h ^ (c >> 8), 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); };
  const boton = (t, on) => { $('voz').textContent = t; $('voz').setAttribute('aria-pressed', !!on); };
  const callar = () => { hablando++; A.onended = A.onerror = null; A.pause(); try { V?.cancel(); } catch { /* no disponible */ } boton('Escuchar'); };
  const sinVoz = () => { callar(); boton('Este dispositivo no permite la voz aquí'); };
  const vozDispositivo = (textos) => {
    if (!V || !window.SpeechSynthesisUtterance) return sinVoz();
    callar(); const yo = hablando, partes = textos.join('\n').split('\n');
    const voces = V.getVoices().filter((v) => /^es/i.test(v.lang)), nota = (v) => (/MX/i.test(v.lang) ? 4 : /US|419/i.test(v.lang) ? 2 : 0) + (/jorge|juan|ra[uú]l|carlos|diego|male|hombre/i.test(v.name) && !/female/i.test(v.name) ? 3 : 0), voz = voces.sort((a, b) => nota(b) - nota(a))[0];
    let empezo = false; partes.forEach((s, i) => { const u = new SpeechSynthesisUtterance(s); u.lang = voz?.lang || 'es-MX'; if (voz) u.voice = voz; u.rate = 0.82; u.pitch = 0.6; u.onstart = () => { empezo = true; }; u.onerror = () => { if (yo === hablando && !empezo) sinVoz(); }; if (i === partes.length - 1) u.onend = () => { if (yo === hablando) callar(); }; V.speak(u); });
    boton('Detener la voz', true); setTimeout(() => { if (yo === hablando && !empezo) sinVoz(); }, 4000);
  };
  const narrar = (i) => {
    if (i >= guion.length) return callar();
    const yo = hablando, falla = () => { if (yo === hablando) vozDispositivo(guion.slice(i)); };
    A.onended = () => narrar(i + 1); A.onerror = falla; A.src = `voz/${huella(guion[i])}.mp3`; A.play().catch(falla);
  };
  $('voz').onclick = () => { if ($('voz').getAttribute('aria-pressed') === 'true') return callar(); callar(); boton('Detener la voz', true); narrar(0); };

  /* Ventanas */
  const abrir = (html) => { $('dlgC').innerHTML = html; if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; $('dlgC').querySelectorAll('[data-cerrar]').forEach((b) => { b.onclick = () => $('dlg').close(); }); };
  const cierre = '<button class="pral" data-cerrar>Entendido</button>';
  $('bUso').onclick = () => abrir(`<h2 id="dlgT">Cómo se usa</h2><ol><li>Elija su grado.</li><li>Lea la explicación, o toque «Escuchar».</li><li>Toque «Siguiente» para caminar a la próxima estación.</li><li>Para mirar alrededor, arrastre la imagen con el dedo o el ratón. Con «Centrar» vuelve a la vista inicial.</li><li>Si la letra le queda chica, toque «A+».</li><li>Al final hay un repaso de seis preguntas. Nadie más ve sus respuestas.</li></ol>${cierre}`);
  $('bFuentes').onclick = () => abrir(`<h2 id="dlgT">Fuentes y criterios</h2>
    <p>El recorrido sigue la liturgia de la Gran Logia Unida Mexicana, Gran Oriente de Veracruz. Si algo difiere de la que usa su taller, vale la de su taller.</p>
    <h3>Qué no se incluye</h3><p>Por discreción, no aparecen palabras, signos, toques, marchas, baterías ni textos de juramentos, aunque la liturgia los contiene. Se comunican solo en logia.</p>
    <h3>Qué no viene de la liturgia</h3><ul><li>El reparto de la regla en tres partes de ocho horas es una enseñanza tradicional.</li><li>La liturgia no dice qué antorcha del Ara es Ciencia, Virtud o Fraternidad. Se rotularon en ese orden solo para recordarlas.</li><li>La frase de la pared del cuarto de reflexiones es un ejemplo: la liturgia pide advertencias, pero no da el texto.</li><li>El ataúd del tercer grado se muestra al centro para que se vea mejor.</li><li>El dibujo del símbolo de Maestro interpreta la descripción escrita, que no trae imagen.</li><li>Las preguntas para reflexionar, el repaso y las animaciones son recursos didácticos.</li><li>La voz es sintética (modelo abierto Supertonic 3). No es la grabación de ninguna persona.</li></ul>
    <h3>Documentos consultados</h3><ul>${FUENTES.map(([t, u, d]) => `<li>${u ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : `<b>${t}</b>`}<br>${d}</li>`).join('')}</ul>${cierre}`);

  $('grados').innerHTML = [1, 2, 3].map((g) => `<button data-g="${g}"><span>${GRADOS[g].orden}</span><b>${GRADOS[g].nombre}</b><span>${GRADOS[g].lema}</span></button>`).join('');
  $('grados').onclick = (e) => { const g = +e.target.closest('button')?.dataset.g; if (!g) return; if (g === 1) return entrar(1);
    abrir(`<h2 id="dlgT">Cámara de ${GRADOS[g].nombre}</h2><p>Esta instrucción es para hermanos que ya recibieron el ${GRADOS[g].orden.toLowerCase()}. ¿Es usted ${g === 2 ? 'compañero o maestro' : 'maestro'} masón?</p><p>Si aún no lo es, le conviene esperar. El grado se aprecia mejor cuando se vive primero en logia.</p><div class="fila"><button data-cerrar>No, regresar</button><button class="pral" id="siEntrar">Sí, entrar</button></div>`);
    $('siEntrar').onclick = () => { $('dlg').close(); entrar(g); }; };

  /* Recorrido */
  function entrar(g) {
    const guardado = memoria.leer('paso' + g, 0) | 0; grado = g; quiz = null; enInicio = false; $('inicio').hidden = true; $('app').inert = false; document.body.classList.toggle('g3', g === 3);
    $('titulo').textContent = `${GRADOS[g].orden}: ${GRADOS[g].nombre}`; templo?.ponerGrado(g); medir();
    const total = GRADOS[g].pasos.length; mostrar(0, true);
    if (guardado > 0 && guardado < total - 1) { abrir(`<h2 id="dlgT">Bienvenido de nuevo</h2><p>La última vez se quedó en «${GRADOS[g].pasos[guardado].t}».</p><div class="fila"><button data-cerrar>Empezar de nuevo</button><button class="pral" id="seguir">Continuar ahí</button></div>`); $('seguir').onclick = () => { $('dlg').close(); mostrar(guardado, true); }; }
  }
  function pintar(html, foco = true) { $('texto').innerHTML = html; $('texto').scrollTop = 0; if (foco) $('texto').focus({ preventScroll: true }); }
  function mostrar(i, directo) {
    callar(); quiz = null; const G = GRADOS[grado], P = G.pasos; n = Math.min(P.length - 1, Math.max(0, i)); const p = P[n]; guion = [[p.t, ...p.x, p.r].join('\n')]; if (!directo || n) memoria.guardar('paso' + grado, n);
    pintar(`<div id="cuenta">Estación ${n + 1} de ${P.length}</div><div id="avance"><i style="width:${(n + 1) / P.length * 100}%"></i></div><h2>${p.t}</h2>${p.x.map((s) => `<p>${s}</p>`).join('')}<div class="pregunta"><b>Para reflexionar</b><span>${p.r}</span></div>`);
    $('lleva').hidden = !p.lleva; $('lleva').textContent = p.lleva ? 'Lleva: ' + p.lleva.toLowerCase() : ''; $('lienzo').setAttribute('aria-label', 'Vista del templo: ' + p.t);
    $('ant').disabled = !n; $('ant').textContent = 'Anterior'; $('sig').textContent = n === P.length - 1 ? 'Hacer el repaso' : 'Siguiente'; $('ayuda').hidden = !!templo && n > 1; $('plano').style.visibility = p.sala ? 'hidden' : '';
    $('rotulos').innerHTML = ''; rotulos = (p.tags || []).map(([t, x, y, z]) => { const e = document.createElement('div'); e.className = 'rot'; e.textContent = t; e.style.visibility = 'hidden'; $('rotulos').append(e); return { e, x, y, z }; });
    templo?.ir(p, directo); $('aviso').textContent = `Estación ${n + 1}: ${p.t}`;
  }
  function pregunta() {
    callar(); const Q = GRADOS[grado].quiz; $('lleva').hidden = true;
    if (quiz.i >= Q.length) { memoria.guardar('paso' + grado, 0); const juicio = quiz.ok === Q.length ? 'Excelente. Tiene firmes los símbolos de este grado.' : quiz.ok >= 4 ? 'Buen trabajo. Repase con calma las que falló.' : 'Vale la pena recorrer el templo otra vez, sin prisa.'; guion = [`${quiz.ok} de ${Q.length} respuestas correctas.`, juicio, ...(quiz.mal.length ? ['Para repasar.', ...quiz.mal] : [])]; pintar(`<div id="cuenta">Repaso terminado</div><h2>${quiz.ok} de ${Q.length} respuestas correctas</h2><p>${juicio}</p>${quiz.mal.length ? `<div class="pregunta"><b>Para repasar</b>${quiz.mal.map((s) => `<p>${s}</p>`).join('')}</div>` : ''}`); $('ant').disabled = false; $('ant').textContent = 'Repetir repaso'; $('sig').textContent = 'Volver al inicio'; $('sig').disabled = false; return; }
    const [q, o, c, ex] = Q[quiz.i]; quiz.lista = false; guion = [[q, ...o].join('\n')];
    pintar(`<div id="cuenta">Repaso: pregunta ${quiz.i + 1} de ${Q.length}</div><div id="avance"><i style="width:${(quiz.i + 1) / Q.length * 100}%"></i></div><h2>${q}</h2><div>${o.map((s, k) => `<button class="op" data-k="${k}">${s}</button>`).join('')}</div><p id="resp" aria-live="polite"></p>`);
    $('ant').disabled = false; $('ant').textContent = 'Salir del repaso'; $('sig').textContent = 'Siguiente'; $('sig').disabled = true;
    $('texto').querySelectorAll('.op').forEach((b) => { b.onclick = () => { const k = +b.dataset.k, bien = k === c; callar(); guion = [bien ? 'Correcto.' : 'No es esa.', ex]; $('texto').querySelectorAll('.op').forEach((x) => { x.disabled = true; if (+x.dataset.k === c) x.classList.add('bien'); }); if (!bien) b.classList.add('mal'); if (bien) quiz.ok++; else quiz.mal.push(ex); $('resp').textContent = (bien ? 'Correcto. ' : 'No es esa. ') + ex; $('sig').disabled = false; $('sig').focus({ preventScroll: true }); $('resp').scrollIntoView({ block: 'nearest' }); }; });
  }
  const inicio = () => { callar(); enInicio = true; quiz = null; rotulos = []; $('rotulos').innerHTML = ''; $('app').inert = true; $('inicio').hidden = false; document.body.classList.remove('g3'); $('sig').disabled = false; templo?.ponerGrado(1); portada(); medir(); $('grados').firstElementChild.focus(); };
  $('sig').onclick = () => { if (quiz) { if (quiz.i >= GRADOS[grado].quiz.length) return inicio(); quiz.i++; return pregunta(); } if (n === GRADOS[grado].pasos.length - 1) { quiz = { i: 0, ok: 0, mal: [] }; return pregunta(); } mostrar(n + 1); };
  $('ant').onclick = () => { if (quiz) { if (quiz.i >= GRADOS[grado].quiz.length) { quiz = { i: 0, ok: 0, mal: [] }; return pregunta(); } $('sig').disabled = false; return mostrar(n, true); } mostrar(n - 1); };
  $('bInicio').onclick = inicio;
  $('bLista').onclick = () => { abrir(`<h2 id="dlgT">Estaciones: ${GRADOS[grado].nombre}</h2><ol id="lista">${GRADOS[grado].pasos.map((p, i) => `<li><button data-i="${i}" ${i === n && !quiz ? 'aria-current="step"' : ''}>${i + 1}. ${p.t}</button></li>`).join('')}</ol><button data-cerrar>Cerrar</button>`); $('lista').onclick = (e) => { const b = e.target.closest('button'); if (b) { $('dlg').close(); $('sig').disabled = false; mostrar(+b.dataset.i); } }; $('lista').querySelector('[aria-current]')?.focus(); };
  addEventListener('keydown', (e) => { if (enInicio || $('dlg').open || quiz || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowRight' && n < GRADOS[grado].pasos.length - 1) mostrar(n + 1); else if (e.key === 'ArrowLeft' && n) mostrar(n - 1); });

  /* Escena */
  const L = $('lienzo'), dedos = new Map(); let sep = 0;
  L.onpointerdown = (e) => { L.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); sep = 0; };
  L.onpointermove = (e) => { const a = dedos.get(e.pointerId); if (!a || !templo) return; if (dedos.size === 1) templo.girar((e.clientX - a[0]) * 0.005, (e.clientY - a[1]) * 0.004); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 2) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (sep) templo.acercar(sep / d); sep = d; } };
  L.onpointerup = L.onpointercancel = (e) => { dedos.delete(e.pointerId); sep = 0; };
  L.addEventListener('wheel', (e) => { e.preventDefault(); templo?.acercar(e.deltaY > 0 ? 1.08 : 0.92); }, { passive: false });
  $('cerca').onclick = () => templo?.acercar(0.82); $('lejos').onclick = () => templo?.acercar(1.22); $('centrar').onclick = () => templo?.centrar();
  let W = 1, H = 1;
  function medir() { const r = (enInicio ? document.documentElement : $('escena')).getBoundingClientRect(); if (enInicio) { L.style.cssText = 'position:fixed;inset:0;width:100vw;height:100dvh'; W = innerWidth; H = innerHeight; } else { L.style.cssText = ''; W = r.width; H = r.height; } if (W > 1 && H > 1) templo?.medir(W, H); }
  new ResizeObserver(medir).observe($('escena')); addEventListener('resize', medir);
  const portada = () => templo?.ir({ cam: [0.01, 3.4, 9.2], ver: [0, 3, -12] }, true);
  function rotular() {
    const base = L.getBoundingClientRect(), puestos = [$('plano'), $('mandos'), $('lleva')].map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => ({ x: r.x - base.x, y: r.y - base.y, w: r.width, h: r.height })); const lista = rotulos.map((r) => { const q = templo.proyectar(r.x, r.y, r.z); r.w ||= r.e.offsetWidth; r.h ||= r.e.offsetHeight; return { r, q }; });
    for (const { r, q } of lista.sort((a, b) => (a.q?.[1] ?? 0) - (b.q?.[1] ?? 0))) { const fuera = !q || Math.abs(q[0]) > 1.12 || Math.abs(q[1]) > 1.12; if (fuera) { r.e.style.visibility = 'hidden'; continue; }
      let x = Math.min(W - r.w - 6, Math.max(6, (q[0] + 1) / 2 * W - r.w / 2)), y = Math.min(H - r.h - 6, Math.max(6, (1 - q[1]) / 2 * H - r.h / 2)); for (let k = 0; k < 6; k++) { const c = puestos.find((p) => x < p.x + p.w + 4 && x + r.w + 4 > p.x && y < p.y + p.h + 4 && y + r.h + 4 > p.y); if (!c) break; y = c.y - r.h - 5; } y = Math.max(4, y);
      puestos.push({ x, y, w: r.w, h: r.h }); r.e.style.transform = `translate(${x | 0}px,${y | 0}px)`; r.e.style.visibility = 'visible'; } }
  function aqui() { const c = templo.camara, d = c.getWorldDirection(aqui.v ||= new THREE.Vector3()); const x = Math.min(88, Math.max(12, 50 + c.position.x * 4)), y = Math.min(154, Math.max(20, 83 + c.position.z * 4)); $('aqui').setAttribute('transform', `translate(${x} ${y}) rotate(${Math.atan2(d.x, -d.z) * 180 / Math.PI})`); }
  $('bMas').addEventListener('click', () => rotulos.forEach((r) => { r.w = r.h = 0; })); $('bMenos').addEventListener('click', () => rotulos.forEach((r) => { r.w = r.h = 0; }));

  (async () => {
    try { await Promise.race([Promise.all([document.fonts.load('700 40px Literata', 'Gó'), document.fonts.load('700 20px Atkinson', 'ó')]), new Promise((r) => setTimeout(r, 2500))]); } catch { /* se usa la letra de reserva */ }
    try {
      templo = crearTemplo(L, reducir); templo.ponerGrado(enInicio ? 1 : grado); medir(); if (enInicio) portada(); else templo.ir(GRADOS[grado].pasos[n], true);
      const bucle = (ms) => { requestAnimationFrame(bucle); if (document.hidden) return; templo.cuadro(ms); if (!enInicio) { rotular(); aqui(); } }; requestAnimationFrame(bucle); window.__templo = templo;
    } catch (e) { console.error(e); templo = null; $('inicio').classList.add('solido'); $('mandos').hidden = $('plano').hidden = true; $('ayuda').textContent = 'Este dispositivo no puede mostrar el modelo 3D. La instrucción escrita funciona completa.'; $('ayuda').style.cssText = 'display:block;right:12px;top:35%;text-align:center;font-size:1em'; }
  })();
}
