/* Modelo tridimensional del templo. Depende de THREE (vendor/three.min.js). */
globalThis.crearTemplo = (canvas, reducirMovimiento) => {
  const T = THREE, PI = Math.PI;
  const R = new T.WebGLRenderer({ canvas, antialias: true });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
  const S = new T.Scene(); S.background = new T.Color('#0b1430');
  const cam = new T.PerspectiveCamera(50, 1, 0.1, 200);

  /* ---------- Materiales y utilidades ---------- */
  const m = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.7, ...o });
  const M = {
    blanco: m('#f4f1ea'), negro: m('#17171c'), oro: m('#d9a62e', { metalness: 0.65, roughness: 0.32 }), rojo: m('#9e1424'),
    carmesi: m('#c0142f'), bronce: m('#a9702f', { metalness: 0.7, roughness: 0.38 }), plata: m('#cfd4dc', { metalness: 0.75, roughness: 0.28 }),
    madera: m('#6d4021'), hierro: m('#5a6069', { metalness: 0.6, roughness: 0.4 }), piedra: m('#a8a294', { flatShading: true, roughness: 0.95 }),
    pulida: m('#e3ded2', { roughness: 0.35 }), hueso: m('#e6dcc3'), traje: m('#1d2233'), piel: m('#b98a63'), verde: m('#3f8f3d'), azul: m('#2b62c4'),
  };
  const add = (p, geo, mat, x = 0, y = 0, z = 0, sombra = true) => {
    const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = sombra; p.add(o); return o;
  };
  const caja = (p, w, h, d, mat, x, y, z) => add(p, new T.BoxGeometry(w, h, d), mat, x, y, z);
  const cil = (p, a, b, h, mat, x, y, z, n = 24) => add(p, new T.CylinderGeometry(a, b, h, n), mat, x, y, z);
  const bola = (p, r, mat, x, y, z, n = 24) => add(p, new T.SphereGeometry(r, n, n * 0.7 | 0), mat, x, y, z);
  const grupo = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
  const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const plano = (p, w, h, tex, x, y, z, ry = 0, o = {}) => { const q = add(p, new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8, ...o }), x, y, z, false); q.rotation.y = ry; return q; };
  const luzPlano = (p, w, h, tex, x, y, z, ry = 0) => { const q = add(p, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.DoubleSide, toneMapped: false }), x, y, z, false); q.rotation.y = ry; return q; };
  const letra = (s, { w = 512, h = 128, color = '#1a1a1a', fondo, px = h * 0.72, borde } = {}) => lienzo(w, h, (c) => {
    if (fondo) { c.fillStyle = fondo; c.fillRect(0, 0, w, h); }
    if (borde) { c.strokeStyle = borde; c.lineWidth = h * 0.07; c.strokeRect(h * 0.035, h * 0.035, w - h * 0.07, h - h * 0.07); }
    c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `700 ${px}px Literata, Georgia, serif`; const a = c.measureText(s).width; if (a > w * 0.88) c.font = `700 ${px * w * 0.88 / a}px Literata, Georgia, serif`;
    c.fillText(s, w / 2, h * 0.54); });
  const forma = (pts) => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
  const extr = (pts, d = 0.04) => new T.ExtrudeGeometry(forma(pts), { depth: d, bevelEnabled: false });
  const barra = (p, a, b, r, mat) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), o = add(p, new T.CylinderGeometry(r, r, A.distanceTo(B), 10), mat);
    o.position.copy(A).lerp(B, 0.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); return o; };
  let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

  const halo = lienzo(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const brillo = (p, color, s, x, y, z, op = 0.8) => { const q = new T.Sprite(new T.SpriteMaterial({ map: halo, color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); q.scale.setScalar(s); q.position.set(x, y, z); p.add(q); return q; };
  const llamas = [], matLlama = new T.MeshBasicMaterial({ color: '#ffd77a', toneMapped: false });
  const vela = (p, x, y, z, h = 0.3, r = 0.045, sz = 0.9) => {
    cil(p, r, r, h, M.blanco, x, y + h / 2, z, 10);
    const f = add(p, new T.SphereGeometry(r * 1.15, 10, 8), matLlama, x, y + h + r * 2, z, false); f.scale.y = 2.1;
    const b = brillo(p, '#ffb347', sz, x, y + h + r * 2, z); llamas.push([f, b, azar() * 9, sz]); return b; };
  const candelabro = (p, n, x, y, z) => { const g = grupo(p, x, y, z), w = (n - 1) * 0.1; cil(g, 0.03, 0.1, 0.2, M.oro, 0, 0.1, 0, 12); if (n > 1) caja(g, w + 0.06, 0.025, 0.04, M.oro, 0, 0.2, 0);
    for (let i = 0; i < n; i++) vela(g, -w / 2 + i * 0.1, 0.21, 0, 0.13, 0.018, 0.3); };

  /* ---------- Sala ---------- */
  const templo = grupo(S), soloLuz = grupo(templo), soloLuto = grupo(templo);
  const tPiso = lienzo(256, 256, (c) => { c.fillStyle = '#f3f0e8'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#15151a'; c.fillRect(0, 0, 128, 128); c.fillRect(128, 128, 128, 128); });
  tPiso.wrapS = tPiso.wrapT = T.RepeatWrapping; tPiso.repeat.set(8, 12);
  const piso = add(templo, new T.PlaneGeometry(16, 24), new T.MeshStandardMaterial({ map: tPiso, roughness: 0.35 }), 0, 0, 4); piso.rotation.x = -PI / 2; piso.castShadow = false;
  caja(templo, 16, 0.9, 8, M.rojo, 0, 0.45, -12);
  caja(templo, 16.3, 0.4, 32.3, M.madera, 0, -0.22, 0).receiveShadow = false;

  const cortina = (base, sombra, orla, luto) => { const t = lienzo(512, 1024, (c, w, h) => {
    for (let i = 0; i < 8; i++) { const g = c.createLinearGradient(i * 64, 0, i * 64 + 64, 0); g.addColorStop(0, sombra); g.addColorStop(0.45, base); g.addColorStop(1, sombra); c.fillStyle = g; c.fillRect(i * 64, 0, 65, h); }
    c.fillStyle = orla; c.fillRect(0, h - 46, w, 12); c.fillRect(0, 60, w, 10); for (let i = 0; i < 32; i++) c.fillRect(i * 16 + 4, 70, 7, 38);
    if (luto) { const lag = (x, y, s) => { c.beginPath(); c.moveTo(x, y - s * 1.7); c.quadraticCurveTo(x + s, y, x, y + s * 0.8); c.quadraticCurveTo(x - s, y, x, y - s * 1.7); c.fill(); };
      c.fillStyle = '#dfe5ef'; for (const [x, y] of [[100, 260], [180, 330], [60, 380], [330, 220], [410, 300], [450, 400], [90, 800], [190, 860], [330, 800], [430, 870], [256, 170]]) lag(x, y, 17);
      const cx = 256, cy = 560; c.strokeStyle = c.fillStyle; c.lineWidth = 17; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - 95, cy + 45); c.lineTo(cx + 95, cy + 135); c.moveTo(cx + 95, cy + 45); c.lineTo(cx - 95, cy + 135); c.stroke();
      c.beginPath(); c.arc(cx, cy, 60, 0, 7); c.fill(); c.fillRect(cx - 34, cy + 35, 68, 50); c.fillStyle = '#0c0c10'; c.beginPath(); c.arc(cx - 23, cy + 5, 15, 0, 7); c.arc(cx + 23, cy + 5, 15, 0, 7); c.fill(); c.beginPath(); c.moveTo(cx, cy + 18); c.lineTo(cx - 9, cy + 36); c.lineTo(cx + 9, cy + 36); c.fill(); for (let i = -2; i < 3; i++) c.fillRect(cx + i * 13 - 2, cy + 55, 4, 26); }
  }); t.wrapS = T.RepeatWrapping; return t; };
  const muro = (p, w, h, tex, rep, x, y, z, ry) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rep, 1); return plano(p, w, h, t, x, y, z, ry, { transparent: false, roughness: 0.95 }); };
  const timpano = (p, color, z, ry) => { const q = add(p, new T.CircleGeometry(8, 40, 0, PI), m(color, { roughness: 0.95 }), 0, 8, z, false); q.rotation.y = ry; return q; };
  for (const [p, tex, tim] of [[soloLuz, cortina('#c81e35', '#8a0f20', '#e5b53c'), '#a81a2e'], [soloLuto, cortina('#1b1b22', '#08080b', '#aab3c2', 1), '#101015']]) {
    muro(p, 32, 8, tex, 6, -8, 4, 0, PI / 2); muro(p, 32, 8, tex, 6, 8, 4, 0, -PI / 2);
    muro(p, 16, 8, tex, 3, 0, 4, 16, PI); timpano(p, tim, 16, PI);
  }
  const cielo = lienzo(512, 512, (c) => { const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#3f8fe0'); g.addColorStop(0.7, '#8cc8f5'); g.addColorStop(1, '#ffe2ad'); c.fillStyle = g; c.fillRect(0, 0, 512, 512); });
  plano(soloLuz, 16, 8, cielo, 0, 4, -16, 0, { transparent: false }); timpano(soloLuz, '#3f8fe0', -16, 0);
  muro(soloLuto, 16, 8, cortina('#1b1b22', '#08080b', '#aab3c2', 1), 3, 0, 4, -16, 0); timpano(soloLuto, '#101015', -16, 0);

  /* Bóveda: medio cilindro visto solo desde dentro. Constelaciones esquemáticas. */
  const ZOD = [['Aries', '10,60 35,45 60,42 85,58'], ['Tauro', '10,20 35,45 48,60 70,65 90,80|48,60 60,40 88,15'], ['Géminis', '20,15 25,45 20,85|60,12 62,45 70,88|25,45 62,45'], ['Cáncer', '50,15 50,48 20,85|50,48 82,80'], ['Leo', '15,70 45,65 85,70 60,45 40,40 32,22 48,12|15,70 40,40'], ['Virgo', '10,25 35,35 60,30 85,15|35,35 45,65 25,88|60,30 72,60 90,80'], ['Libra', '20,80 30,40 55,18 80,45 72,82|30,40 80,45'], ['Escorpión', '15,15 30,30 40,48 45,70 60,85 80,82 88,65|10,35 30,30 28,10'], ['Sagitario', '20,55 45,40 70,50 62,75 35,75 20,55|45,40 55,15|70,50 90,35'], ['Capricornio', '10,30 45,42 88,25 70,65 45,82 10,30'], ['Acuario', '10,40 35,25 55,38 80,28|55,38 60,65 42,85|60,65 85,80'], ['Piscis', '10,15 25,35 45,80 65,62 88,55|10,15 22,12 25,35']];
  const boveda = (color, estrella, nombres) => { const t = lienzo(2048, 1600, (c, w, h) => { c.fillStyle = color; c.fillRect(0, 0, w, h);
    c.fillStyle = estrella; for (let i = 0; i < 520; i++) { c.globalAlpha = 0.3 + azar() * 0.6; c.beginPath(); c.arc(azar() * w, azar() * h, 1 + azar() * 3, 0, 7); c.fill(); } c.globalAlpha = 1;
    ZOD.forEach(([n, d], i) => { const sur = i < 6, ox = 70 + (i % 6) * 330, oy = sur ? 1010 : 330, e = 2.5; c.save(); c.translate(ox, oy); if (!sur) { c.translate(250, 250); c.rotate(PI); }
      c.strokeStyle = estrella; c.lineWidth = 4; c.globalAlpha = 0.75; for (const l of d.split('|')) { const q = l.split(' ').map((s) => s.split(',').map((v) => v * e)); c.beginPath(); q.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); q.forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fillStyle = estrella; c.fill(); }); }
      c.globalAlpha = 1; if (nombres) { c.fillStyle = '#fff'; c.font = '700 44px Literata, Georgia, serif'; c.textAlign = 'center'; c.fillText(n, 125, 285); } c.restore(); }); });
    const N = 48, pos = [], uv = [], ix = []; for (let i = 0; i <= N; i++) for (const z of [-16, 16]) { const a = PI * i / N; pos.push(-8 * Math.cos(a), 8 + 8 * Math.sin(a), z); uv.push(z < 0 ? 0 : 1, 1 - i / N); }
    for (let i = 0; i < N; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    return new T.Mesh(g, new T.MeshBasicMaterial({ map: t, side: T.BackSide, toneMapped: false })); };
  soloLuz.add(boveda('#2f7fd6', '#fff3c4', 1)); soloLuto.add(boveda('#070a18', '#8f9cc0', 0));

  /* Puerta de Occidente */
  { const g = grupo(templo, 0, 0, 15.95); caja(g, 3.5, 4.7, 0.16, M.oro, 0, 2.35, 0); for (const s of [-1, 1]) { caja(g, 1.5, 4.3, 0.2, M.madera, s * 0.78, 2.15, -0.05); for (const y of [1.2, 3.1]) caja(g, 1, 1.4, 0.24, m('#7f4d2a'), s * 0.78, y, -0.06); bola(g, 0.08, M.oro, s * 0.18, 2.1, -0.24, 12); } }

  /* Doce columnas blancas */
  const matCol = m('#f7f5ef'), zz = [-13.8, -9.6, -4.4, -0.2, 9.2, 13.6];
  for (let i = 0; i < 12; i++) { const n = i >= 6, z = zz[n ? 11 - i : i], x = n ? -7.72 : 7.72, y = z < -8 ? 0.9 : 0, h = 7.1 - y; cil(templo, 0.27, 0.31, h, matCol, x, y + h / 2, z); caja(templo, 0.75, 0.3, 0.8, matCol, x, y + 0.15, z); caja(templo, 0.75, 0.28, 0.8, matCol, x, 7.1, z); bola(templo, 0.09, M.oro, x, 7.32, z, 10);
    plano(templo, 1.5, 0.34, letra(ZOD[i][0], { w: 384, h: 88, color: '#5b3a00', fondo: '#f6d98a' }), x + (n ? 0.4 : -0.4), 6.66, z, n ? PI / 2 : -PI / 2, { transparent: false }); }

  /* Cordón con doce nudos, abierto sobre la puerta */
  const pts = [[2.4, 5.3, 15.7], [2.6, 7.6, 15.6], [7.5, 7.7, 15.5], [7.5, 7.7, 0], [7.5, 7.7, -15.5], [0, 7.75, -15.6], [-7.5, 7.7, -15.5], [-7.5, 7.7, 0], [-7.5, 7.7, 15.5], [-2.6, 7.6, 15.6], [-2.4, 5.3, 15.7]].map((q) => new T.Vector3(...q));
  const curva = new T.CatmullRomCurve3(pts, false, 'catmullrom', 0.05), matCuerda = m('#e0b040', { emissive: '#a87400', emissiveIntensity: 0.25 }), nudos = [];
  add(templo, new T.TubeGeometry(curva, 300, 0.085, 8), matCuerda, 0, 0, 0, false);
  for (let i = 0; i < 12; i++) { const k = add(templo, new T.TorusKnotGeometry(0.2, 0.075, 60, 8), matCuerda.clone(), 0, 0, 0, false); k.position.copy(curva.getPointAt(0.05 + 0.9 * i / 11)); nudos.push(k); }
  for (const s of [-1, 1]) { const b = cil(templo, 0.06, 0.2, 0.55, M.oro, s * 2.4, 5, 15.7, 12); b.castShadow = false; }

  /* Gradas de Oriente y barandal */
  const matGrada = m('#fbfaf6'); ['Fuerza', 'Belleza', 'Candor'].forEach((s, i) => { const h = 0.3 * (i + 1), z = -6.75 - i * 0.55; caja(templo, 4.6, h, 0.56, matGrada, 0, h / 2, z); plano(templo, 2.2, 0.27, letra(s, { w: 768, h: 96, color: '#8a0f20', px: 78 }), 0, h - 0.15, z + 0.285); });
  for (const s of [-1, 1]) { caja(templo, 5.3, 0.1, 0.18, M.oro, s * 5.2, 1.85, -8.05); for (let i = 0; i < 12; i++) cil(templo, 0.05, 0.07, 0.9, M.blanco, s * (2.75 + i * 0.45), 1.35, -8.05, 10); cil(templo, 0.12, 0.14, 1.15, M.oro, s * 2.5, 1.45, -8.05); bola(templo, 0.16, M.oro, s * 2.5, 2.12, -8.05, 14); }

  /* ---------- Emblemas y herramientas ---------- */
  const compas = (p, mat, e = 1) => { const g = grupo(p); g.scale.setScalar(e); const l = [-1, 1].map((s) => barra(g, [0, 0.62, 0], [s * 0.46, -0.5, 0], 0.035, mat)); bola(g, 0.09, mat, 0, 0.64, 0, 12); g.patas = l; return g; };
  const escuadra = (p, mat, e = 1) => { const g = grupo(p); g.scale.setScalar(e); add(g, extr([[0, -0.62], [0.62, 0], [0.52, 0.1], [0, -0.42], [-0.52, 0.1], [-0.62, 0]], 0.05), mat, 0, 0, -0.025); return g; };
  const martillo = (p) => { const g = grupo(p); cil(g, 0.045, 0.055, 0.95, M.madera, 0, 0, 0, 12); caja(g, 0.52, 0.24, 0.24, M.hierro, 0, 0.5, 0); return g; };
  const cincel = (p) => { const g = grupo(p); cil(g, 0.05, 0.05, 0.6, M.plata, 0, 0.1, 0, 8); const c = cil(g, 0.05, 0.02, 0.24, M.plata, 0, -0.3, 0, 4); c.scale.x = 1.6; return g; };
  const palanca = (p) => { const g = grupo(p); barra(g, [-0.7, 0, 0], [0.7, 0, 0], 0.035, M.hierro); barra(g, [0.7, 0, 0], [0.84, 0.14, 0], 0.035, M.hierro); return g; };
  const regla = (p, l = 1.2, mat = M.oro) => { const g = grupo(p); caja(g, l, 0.13, 0.03, mat, 0, 0, 0); for (let i = 1; i < 24; i++) caja(g, 0.008 * l, i % 6 ? 0.05 : 0.09, 0.034, M.negro, -l / 2 + l * i / 24, 0.03, 0); return g; };
  const mazo = (p) => { const g = grupo(p); cil(g, 0.05, 0.06, 1.1, M.madera, 0, 0, 0, 12); const c = cil(g, 0.23, 0.23, 0.62, M.hierro, 0, 0.6, 0, 20); c.rotation.z = PI / 2; return g; };
  const nivel = (p, e = 1) => { const g = grupo(p); g.scale.setScalar(e); barra(g, [0, 0.3, 0], [-0.32, -0.2, 0], 0.03, M.oro); barra(g, [0, 0.3, 0], [0.32, -0.2, 0], 0.03, M.oro); barra(g, [-0.2, -0.05, 0], [0.2, -0.05, 0], 0.025, M.oro); barra(g, [0, 0.28, 0], [0, -0.16, 0], 0.01, M.plata); bola(g, 0.045, M.plata, 0, -0.18, 0, 10); return g; };
  const plomada = (p, e = 1) => { const g = grupo(p); g.scale.setScalar(e); barra(g, [-0.18, 0.32, 0], [0.18, 0.32, 0], 0.03, M.oro); barra(g, [0, 0.32, 0], [0, -0.1, 0], 0.012, M.oro); const c = cil(g, 0.09, 0.01, 0.24, M.oro, 0, -0.2, 0, 14); c.castShadow = false; return g; };
  const dibujo = (f) => lienzo(256, 256, (c) => { c.strokeStyle = c.fillStyle = '#b07a10'; c.lineWidth = 13; c.lineCap = c.lineJoin = 'round'; f(c, (...q) => { c.beginPath(); q.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }); });
  const EMB = {
    libro: dibujo((c, l) => { l([128, 80], [70, 60], [24, 72], [24, 190], [70, 180], [128, 200], [186, 180], [232, 190], [232, 72], [186, 60], [128, 80], [128, 200]); }),
    plumas: dibujo((c, l) => { for (const s of [1, -1]) { const X = (x) => 128 + s * (x - 128); l([X(50), 215], [X(195), 50]); c.beginPath(); c.moveTo(X(105), 150); c.quadraticCurveTo(X(120), 50, X(212), 30); c.quadraticCurveTo(X(205), 120, X(105), 150); c.globalAlpha = 0.6; c.fill(); c.globalAlpha = 1; } }),
    llaves: dibujo((c, l) => { for (const s of [1, -1]) { const X = (x) => 128 + s * (x - 128); l([X(85), 85], [X(212), 212]); l([X(190), 190], [X(214), 166]); l([X(168), 168], [X(188), 148]); c.beginPath(); c.arc(X(64), 64, 30, 0, 7); c.stroke(); } }),
    bolsa: dibujo((c, l) => { c.beginPath(); c.moveTo(95, 90); c.bezierCurveTo(10, 150, 40, 225, 128, 225); c.bezierCurveTo(216, 225, 246, 150, 161, 90); c.closePath(); c.stroke(); l([90, 90], [166, 90]); l([95, 88], [78, 40], [128, 62], [178, 40], [161, 88]); c.beginPath(); c.arc(128, 160, 24, 0, 7); c.fill(); }),
  };

  /* ---------- Muebles y dignatarios ---------- */
  const matMesa = m('#fdfcf8'), figuras = grupo(templo);
  const silla = (p, x, y, z, ry, alto = 1.5) => { const g = grupo(p, x, y, z, ry); caja(g, 0.72, 0.12, 0.66, M.carmesi, 0, 0.5, 0); caja(g, 0.72, alto - 0.5, 0.1, M.carmesi, 0, 0.5 + (alto - 0.5) / 2, -0.32); caja(g, 0.8, 0.08, 0.14, M.oro, 0, alto + 0.02, -0.32); for (const a of [-0.32, 0.32]) for (const b of [-0.28, 0.28]) caja(g, 0.07, 0.46, 0.07, M.oro, a, 0.23, b); return g; };
  const persona = (x, y, z, ry, joya = 1) => { const g = grupo(figuras, x, y, z, ry); caja(g, 0.5, 0.24, 0.6, M.traje, 0, 0.62, 0.12); caja(g, 0.46, 0.5, 0.16, M.traje, 0, 0.27, 0.42);
    const t = cil(g, 0.2, 0.27, 0.72, M.traje, 0, 1.08, -0.08, 16); t.scale.z = 0.75; bola(g, 0.17, M.piel, 0, 1.64, -0.06, 18); const h = bola(g, 0.178, m('#6e6a66'), 0, 1.69, -0.1, 16); h.scale.y = 0.85;
    for (const s of [-1, 1]) barra(g, [s * 0.27, 1.32, -0.08], [s * 0.2, 0.8, 0.26], 0.065, M.traje); caja(g, 0.4, 0.04, 0.42, M.blanco, 0, 0.76, 0.18); caja(g, 0.4, 0.3, 0.03, M.blanco, 0, 0.62, 0.52);
    if (joya) { for (const s of [-1, 1]) barra(g, [s * 0.17, 1.42, 0.05], [0, 0.98, 0.2], 0.03, M.azul); bola(g, 0.055, M.oro, 0, 0.94, 0.21, 10); } return g; };
  const gradines = (p, n, w, d, x, z, h = 0.13, y = 0, menos = 0.26) => { for (let i = 0; i < n; i++) caja(p, w - i * menos, h, d - i * menos, matGrada, x, y + h * (i + 0.5), z); return y + n * h; };
  const triRad = (p, s, x, y, z, ry, ojo) => { const g = grupo(p, x, y, z, ry); const t = lienzo(512, 512, (c) => { c.translate(256, 280); for (let i = 0; i < 36; i++) { c.rotate(PI / 18); c.fillStyle = i % 2 ? '#ffd860' : '#f3b21e'; c.beginPath(); c.moveTo(-13, 0); c.lineTo(0, i % 2 ? -250 : -205); c.lineTo(13, 0); c.fill(); }
      c.beginPath(); c.moveTo(0, -165); c.lineTo(150, 95); c.lineTo(-150, 95); c.closePath(); c.fillStyle = ojo ? '#eaf4ff' : '#fff2c0'; c.fill(); c.lineWidth = 15; c.lineJoin = 'round'; c.strokeStyle = '#b07a10'; c.stroke();
      if (ojo) { c.beginPath(); c.moveTo(-72, 18); c.quadraticCurveTo(0, -52, 72, 18); c.quadraticCurveTo(0, 78, -72, 18); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#3a2a10'; c.stroke(); c.beginPath(); c.arc(0, 14, 29, 0, 7); c.fillStyle = '#2d6db5'; c.fill(); c.beginPath(); c.arc(0, 14, 13, 0, 7); c.fillStyle = '#111'; c.fill(); } }); luzPlano(g, s, s, t, 0, 0, 0); return g; };
  const dosel = (p, x, y, z, ry, w) => { const g = grupo(p, x, y, z, ry); caja(g, w, 0.55, 1.2, M.carmesi, 0, 0, 0.6); caja(g, w + 0.06, 0.1, 1.26, M.oro, 0, -0.27, 0.6); caja(g, w + 0.1, 0.1, 1.3, M.oro, 0, 0.3, 0.6); caja(g, w * 0.94, 3.4, 0.05, M.rojo, 0, -1.9, 0.03); for (let i = 0; i < 7; i++) cil(g, 0.02, 0.07, 0.2, M.oro, -w / 2 + w * i / 6, -0.42, 1.2, 8).castShadow = false; };
  const escritorio = (x, y, z, emb, n, w = 1.7) => { const g = grupo(templo, x, y, z); caja(g, w, 0.95, 0.85, matMesa, 0, 0.475, 0); caja(g, w + 0.14, 0.09, 1, M.oro, 0, 0.98, 0); plano(g, 0.72, 0.72, EMB[emb], 0, 0.48, 0.435); candelabro(g, n, -0.5, 1.02, 0); caja(g, 0.5, 0.05, 0.36, M.hueso, 0.35, 1.05, 0.1); return g; };
  const triMesa = (p, y, z) => { const g = grupo(p, 0, y, z); const a = add(g, new T.CylinderGeometry(1.05, 1.05, 0.95, 3), matMesa, 0, 0.475, 0); const b = add(g, new T.CylinderGeometry(1.2, 1.2, 0.09, 3), M.oro, 0, 0.98, 0); a.rotation.y = b.rotation.y = 0; return g; };

  /* Venerable Maestro */
  { const y = gradines(templo, 7, 6, 4.4, 0, -13.9, 0.12, 0.9); const d = add(templo, new T.CylinderGeometry(1.35, 1.35, 0.95, 32, 1, false, -PI / 2, PI), matMesa, 0, y + 0.475, -13.6); d.castShadow = true; add(templo, new T.CylinderGeometry(1.48, 1.48, 0.09, 32, 1, false, -PI / 2, PI), M.oro, 0, y + 0.98, -13.6);
    const g = grupo(templo, 0, y + 0.52, -12.2); escuadra(g, M.oro, 0.5).position.y = -0.02; compas(g, M.oro, 0.5); candelabro(templo, 9, 0, y + 1.02, -12.85);
    silla(templo, 0, y, -14.75, 0, 2.3); persona(0, y, -14.7, 0); dosel(templo, 0, 7.25, -15.95, 0, 4.4); triRad(templo, 2.7, 0, 5.45, -15.82, 0, 1); }
  const sol = grupo(soloLuz, 4.6, 5.3, -15.9); luzPlano(sol, 2.4, 2.4, lienzo(512, 512, (c) => { c.translate(256, 256); c.fillStyle = '#ffb81f'; for (let i = 0; i < 16; i++) { c.rotate(PI / 8); c.beginPath(); c.moveTo(-34, -120); c.lineTo(0, -245); c.lineTo(34, -120); c.fill(); } c.fillStyle = '#ffd84f'; c.beginPath(); c.arc(0, 0, 140, 0, 7); c.fill(); }), 0, 0, 0);
  luzPlano(soloLuz, 2.1, 2.1, lienzo(512, 512, (c) => { c.fillStyle = '#f7f9ff'; c.beginPath(); c.arc(256, 256, 190, 0, 7); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(340, 220, 165, 0, 7); c.fill(); }), -4.6, 5.3, -15.9);

  escritorio(-4.9, 0.9 + gradines(templo, 1, 2.6, 2.5, -4.9, -10, 0.15, 0.9) - 0.9, -9.6, 'plumas', 3); silla(templo, -4.9, 1.05, -10.7, 0); persona(-4.9, 1.05, -10.65, 0);
  escritorio(4.9, gradines(templo, 2, 2.6, 2.5, 4.9, -10, 0.15, 0.9), -9.6, 'libro', 7); silla(templo, 4.9, 1.2, -10.7, 0); persona(4.9, 1.2, -10.65, 0);
  silla(templo, -3.7, 0.9, -13.4, 0); persona(-3.7, 0.9, -13.35, 0);
  for (const [s, e] of [[1, 'llaves'], [-1, 'bolsa']]) { gradines(templo, 1, 2.4, 1.9, s * 5.6, -6.9, 0.15); escritorio(s * 5.6, 0.15, -6.5, e, 3); silla(templo, s * 5.6, 0.15, -7.45, 0); persona(s * 5.6, 0.15, -7.4, 0); }
  silla(templo, 3.1, 0, -5.4, 0); persona(3.1, 0, -5.35, 0); { barra(templo, [2.55, 0, -5.2], [2.55, 2.3, -5.3], 0.035, M.oro); bola(templo, 0.09, M.oro, 2.55, 2.36, -5.3, 12); }
  silla(templo, -3.1, 0, -5.4, 0); persona(-3.1, 0, -5.35, 0); { barra(templo, [-4, 0, -5.4], [-4, 3.5, -5.4], 0.04, M.oro); barra(templo, [-4.55, 3.4, -5.4], [-3.45, 3.4, -5.4], 0.03, M.oro);
    plano(templo, 1, 1.5, lienzo(256, 384, (c) => { c.fillStyle = '#1d4fae'; c.beginPath(); c.moveTo(0, 0); c.lineTo(256, 0); c.lineTo(256, 320); c.lineTo(128, 384); c.lineTo(0, 320); c.fill(); c.strokeStyle = '#f0c24a'; c.lineWidth = 14; c.strokeRect(16, 16, 224, 290); c.lineCap = 'round'; c.beginPath(); c.moveTo(70, 235); c.lineTo(128, 90); c.lineTo(186, 235); c.moveTo(60, 165); c.lineTo(128, 255); c.lineTo(196, 165); c.stroke(); }), -4, 2.62, -5.38, 0, { side: T.DoubleSide }); }

  /* Primer Vigilante (Occidente) y Segundo Vigilante (Sur) */
  { const g = grupo(templo, -5, 0, 14.2, PI); const y = gradines(g, 5, 3.6, 3.2, 0, 0.1, 0.13); triMesa(g, y, 0.85); nivel(g, 0.8).position.set(0, y + 0.5, 1.5); candelabro(g, 5, 0, y + 1.02, 0.7); silla(g, 0, y, -0.75, 0, 1.9); dosel(g, 0, 5.9, -1.7, 0, 2.7); triRad(g, 1.7, 0, 4.4, -1.6, 0); persona(-5, y, 14.9, PI); }
  { const g = grupo(templo, 6.4, 0, 6.2, -PI / 2); const y = gradines(g, 3, 3.3, 2.7, 0, 0, 0.13); triMesa(g, y, 0.75); plomada(g, 0.95).position.set(0, y + 0.52, 1.38); candelabro(g, 3, 0, y + 1.02, 0.6); silla(g, 0, y, -0.7, 0, 1.9); dosel(g, 0, 5.6, -1.52, 0, 2.5); triRad(g, 1.5, 0, 4.2, -1.42, 0); persona(7.05, y, 6.2, -PI / 2); }
  silla(templo, -2.3, 0, 15, PI); persona(-2.3, 0, 14.95, PI); silla(templo, 2.4, 0, 15, PI); persona(2.4, 0, 14.95, PI);
  silla(templo, 2.6, 0, 10.1, PI); persona(2.6, 0, 10.05, PI); silla(templo, -2.6, 0, 10.1, PI); persona(-2.6, 0, 10.05, PI);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -4.3 + i * 1.02; if (s > 0 && z > 1.2) continue; silla(templo, s * 6.95, 0, z, -s * PI / 2); }

  /* Mar de Bronce */
  { const g = grupo(templo, -6.4, 0, 11.4); cil(g, 0.5, 0.75, 0.9, M.bronce, 0, 0.45, 0); const c = add(g, new T.LatheGeometry([[0.2, 0.9], [0.75, 1], [1.05, 1.3], [1.12, 1.62], [1.02, 1.62], [0.95, 1.35], [0, 1.15]].map((q) => new T.Vector2(...q)), 32), new T.MeshStandardMaterial({ color: '#b87a35', metalness: 0.7, roughness: 0.35, side: T.DoubleSide })); c.castShadow = true;
    const a = cil(g, 0.98, 0.98, 0.02, m('#4fb3e8', { roughness: 0.1, emissive: '#0d4a78', emissiveIntensity: 0.6 }), 0, 1.5, 0, 32); a.castShadow = false;
    for (let i = 0; i < 12; i++) { const b = grupo(g, 0, 0.72, 0, i * PI / 6); const h = bola(b, 0.17, M.bronce, 0, 0, 0.86, 12); h.scale.set(0.85, 0.9, 1.25); for (const s of [-1, 1]) barra(b, [s * 0.1, 0.1, 0.8], [s * 0.2, 0.26, 0.86], 0.025, M.hueso); } }
  /* Altar de los Perfumes */
  const humo = []; { const g = grupo(templo, 6.6, 0, 2.9); cil(g, 0.42, 0.55, 1.15, M.blanco, 0, 0.58, 0, 8); cil(g, 0.55, 0.5, 0.1, M.oro, 0, 1.2, 0, 8); cil(g, 0.24, 0.12, 0.28, M.bronce, 0, 1.4, 0, 18); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; vela(g, Math.cos(a) * 0.4, 1.25, Math.sin(a) * 0.4, 0.2, 0.025, 0.4); } for (let i = 0; i < 6; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: halo, color: '#e9eef7', transparent: true, opacity: 0.2, depthWrite: false })); g.add(s); humo.push([s, i / 6]); } }

  /* ---------- Las dos grandes columnas ---------- */
  const tTierra = lienzo(512, 256, (c) => { c.fillStyle = '#2f7fc4'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#5aa04b'; const f = (...q) => { c.beginPath(); q.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
    f([55, 40], [140, 35], [165, 65], [130, 90], [120, 112], [140, 128], [175, 145], [165, 190], [145, 225], [135, 180], [118, 140], [95, 112], [75, 80]); f([240, 95], [285, 90], [310, 120], [290, 170], [270, 195], [258, 150], [235, 125]); f([245, 80], [250, 50], [330, 35], [440, 40], [455, 75], [410, 105], [390, 125], [365, 100], [335, 115], [310, 85]); f([405, 160], [450, 158], [455, 190], [410, 190]); c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 14); c.fillRect(0, 238, 512, 18); });
  const tCelest = lienzo(512, 256, (c) => { c.fillStyle = '#132a72'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#ffe08a'; for (let i = 0; i < 90; i++) { c.beginPath(); c.arc(azar() * 512, azar() * 256, 1.5 + azar() * 4, 0, 7); c.fill(); } c.strokeStyle = '#ffe08a'; c.lineWidth = 3; c.strokeRect(-5, 126, 522, 3); });
  const esferas = [], crespon = grupo(soloLuto);
  for (const [x, l, tx] of [[-2.6, 'B', tTierra], [2.6, 'J', tCelest]]) { const g = grupo(templo, x, 0, 12); caja(g, 1.35, 0.25, 1.35, M.bronce, 0, 0.125, 0); cil(g, 0.55, 0.62, 0.25, M.bronce, 0, 0.37, 0, 32); cil(g, 0.4, 0.47, 4.2, M.bronce, 0, 2.6, 0, 32);
    for (const s of [0, PI]) { const q = plano(g, 0.62, 0.8, letra(l, { w: 192, h: 256, color: '#ffe9a8', px: 230 }), 0, 2.95, s ? -0.47 : 0.47, s, { emissive: '#c58b1a', emissiveIntensity: 0.35 }); q.renderOrder = 2; }
    cil(g, 0.62, 0.42, 0.7, M.bronce, 0, 5, 0, 32); caja(g, 1.35, 0.16, 1.35, M.bronce, 0, 5.42, 0);
    for (let i = 0; i < 16; i++) { const a = i * PI / 8; barra(g, [Math.cos(a) * 0.44, 4.68, Math.sin(a) * 0.44], [Math.cos(a + 0.5) * 0.65, 5.32, Math.sin(a + 0.5) * 0.65], 0.012, M.oro); if (i % 2) bola(g, 0.085, M.carmesi, Math.cos(a) * 0.6, 4.72, Math.sin(a) * 0.6, 10); else { const p = add(g, new T.ConeGeometry(0.1, 0.24, 6), M.blanco, Math.cos(a) * 0.68, 5.16, Math.sin(a) * 0.68); p.rotation.set(PI, 0, 0); } }
    const e = bola(g, 0.62, new T.MeshStandardMaterial({ map: tx, roughness: 0.45 }), 0, 6.1, 0, 40); esferas.push(e);
    const c = grupo(crespon, x, 0, 12); const v = cil(c, 0.47, 0.72, 3.6, m('#0d0d12', { roughness: 1 }), 0, 3.05, 0, 14); v.castShadow = false; vela(c, 0, 6.72, 0, 0.3, 0.05, 1.5); }

  /* Estrella flamígera con la letra G */
  const estrella = grupo(templo, 0, 5.75, 12); { const t = lienzo(768, 768, (c) => { c.translate(384, 430); c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -385); c.lineTo(340, 235); c.lineTo(-340, 235); c.closePath(); c.fillStyle = 'rgba(12,30,92,.94)'; c.fill(); c.lineWidth = 26; c.strokeStyle = '#ffcf4a'; c.stroke();
      const es = (R1, r) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r : R1; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); }; c.translate(0, 28);
      c.strokeStyle = '#ff9a2e'; c.lineWidth = 9; for (let i = 0; i < 5; i++) { const a = -PI / 2 + PI / 5 + i * PI * 2 / 5; for (const d of [-0.22, 0, 0.22]) { c.beginPath(); c.moveTo(Math.cos(a + d) * 105, Math.sin(a + d) * 105); c.lineTo(Math.cos(a + d) * (d ? 145 : 172), Math.sin(a + d) * (d ? 145 : 172)); c.stroke(); } }
      es(215, 92); c.fillStyle = '#ffdf6b'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#fff3c8'; c.stroke(); c.fillStyle = '#7d1020'; c.font = '700 150px Literata, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('G', 0, 12); });
    luzPlano(estrella, 3, 3, t, 0, 0, 0.01).material.side = T.FrontSide; luzPlano(estrella, 3, 3, t, 0, 0, -0.01, PI).material.side = T.FrontSide; for (const s of [-1, 1]) barra(templo, [s * 0.6, 6, 12], [s * 2, 5.4, 12], 0.018, M.oro); }
  const haloEst = brillo(estrella, '#ffc44d', 4.6, 0, -0.1, -0.1, 0.35);

  /* Piedras */
  const bruta = add(templo, new T.IcosahedronGeometry(0.62, 1), M.piedra, -4, 0.5, 11.1); { const p = bruta.geometry.attributes.position, mapa = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join(); const f = mapa[k] ??= 0.8 + azar() * 0.42; p.setXYZ(i, p.getX(i) * f * 1.12, p.getY(i) * f * 0.85, p.getZ(i) * f); } bruta.geometry.computeVertexNormals(); }
  { const g = grupo(templo, 4.1, 0, 11.1, 0.5); caja(g, 0.95, 0.95, 0.95, M.pulida, 0, 0.475, 0); const c = add(g, new T.ConeGeometry(0.672, 0.72, 4), M.pulida, 0, 1.31, 0); c.rotation.y = PI / 4; }
  const obra = grupo(templo, -4, 0, 11.1), oMart = martillo(obra), oCin = cincel(obra); oMart.position.set(0.55, 1.45, 0.05); oCin.position.set(-0.32, 1.22, 0.05); oCin.rotation.z = 0.5;
  const esquirlas = []; for (let i = 0; i < 9; i++) { const e = add(obra, new T.TetrahedronGeometry(0.05), M.piedra); e.visible = false; esquirlas.push(e); }

  /* ---------- Ara ---------- */
  const patas = [], ara = grupo(templo); gradines(ara, 3, 3, 3, 0, 0, 0.17, 0, 0.5);
  { const a = add(ara, new T.CylinderGeometry(0.95, 1.22, 0.95, 4), M.blanco, 0, 0.985, 0); a.rotation.y = PI / 4; const b = add(ara, new T.CylinderGeometry(1.06, 1.06, 0.08, 4), M.oro, 0, 1.48, 0); b.rotation.y = PI / 4; triRad(ara, 0.6, 0, 1, 0.83, 0).rotation.x = -0.2;
    const e = grupo(ara, 0, 1.54, 0.12, 0.12); const f = []; for (let i = 0; i <= 24; i++) f.push([-0.35 - i * 0.045, 0.05 * (1 - i / 26) + Math.sin(i * 1.1) * 0.022]); for (let i = 24; i >= 0; i--) f.push([-0.35 - i * 0.045, -0.05 * (1 - i / 26) + Math.sin(i * 1.1) * 0.022]); const h = add(e, extr(f, 0.02), M.plata); h.rotation.x = -PI / 2; caja(e, 0.06, 0.05, 0.36, M.oro, 0.95, 0, 0); barra(e, [0.95, 0, 0], [1.3, 0, 0], 0.035, M.oro); barra(e, [-0.35, 0, 0], [0.95, 0, 0], 0.02, M.plata);
    const cj = add(ara, new T.CylinderGeometry(0.98, 0.98, 0.13, 3), M.carmesi, 0, 1.6, -0.02); cj.scale.z = 0.92; cj.rotation.y = PI; for (let i = 0; i < 3; i++) { const an = i * PI * 2 / 3 + PI; bola(ara, 0.075, M.oro, Math.sin(an) * 0.98, 1.6, Math.cos(an) * 0.9, 12); }
    const pag = lienzo(512, 384, (c) => { c.fillStyle = '#fffdf4'; c.fillRect(0, 0, 512, 384); c.fillStyle = '#8b8577'; for (let i = 0; i < 14; i++) { c.fillRect(36, 40 + i * 22, 180, 6); c.fillRect(296, 40 + i * 22, 180, 6); } c.fillStyle = '#d8cfb8'; c.fillRect(250, 0, 12, 384); });
    caja(ara, 1.24, 0.05, 0.92, M.negro, 0, 1.69, -0.02); caja(ara, 1.18, 0.05, 0.86, M.hueso, 0, 1.735, -0.02); const l = add(ara, new T.PlaneGeometry(1.18, 0.86), new T.MeshStandardMaterial({ map: pag }), 0, 1.763, -0.02, false); l.rotation.x = -PI / 2;
    const j = grupo(ara, 0, 1.8, 0); j.rotation.x = -PI / 2; j.scale.setScalar(0.86); const q = add(j, extr([[0, -0.52], [0.66, 0.14], [0.55, 0.25], [0, -0.3], [-0.55, 0.25], [-0.66, 0.14]], 0.025), M.plata); q.castShadow = false;
    for (const s of [-1, 1]) patas.push(barra(j, [0, 0.62, 0.01], [s * 0.42, -0.6, 0.01], 0.032, M.oro)); bola(j, 0.08, M.oro, 0, 0.63, 0.03, 14); }
  const antorchas = [[-2, 2], [2, 2], [2, -2]].map(([x, z]) => { cil(templo, 0.07, 0.24, 0.12, M.oro, x, 0.06, z); cil(templo, 0.05, 0.06, 1.5, M.oro, x, 0.8, z, 14); cil(templo, 0.16, 0.06, 0.12, M.oro, x, 1.56, z); return vela(templo, x, 1.6, z, 0.5, 0.07, 1.5); });

  /* ---------- Tercer grado ---------- */
  const tumulo = grupo(soloLuto, 0, 0, 5); caja(tumulo, 1.9, 0.2, 3.7, M.negro, 0, 0.1, 0); caja(tumulo, 1.35, 0.7, 3, m('#101015', { roughness: 1 }), 0, 0.55, 0); caja(tumulo, 1.42, 0.03, 3.07, M.plata, 0, 0.3, 0); { const w = m('#eef0f4'); caja(tumulo, 0.2, 0.02, 3, w, 0, 0.91, 0); caja(tumulo, 1.35, 0.02, 0.2, w, 0, 0.91, -0.65); for (const s of [-1, 1]) caja(tumulo, 0.02, 0.7, 0.2, w, s * 0.685, 0.55, -0.65); caja(tumulo, 0.2, 0.7, 0.02, w, 0, 0.55, 1.51); }
  const acacia = grupo(tumulo, 0, 0.92, -0.95); { barra(acacia, [0, 0, 0], [0.05, 1.25, 0], 0.025, M.madera); for (let i = 0; i < 9; i++) { const y = 0.28 + i * 0.115, a = i * 2.4, l = 0.52 - i * 0.03, f = grupo(acacia, 0.04 * y, y, 0, a); f.rotation.z = 0.5; barra(f, [0, 0, 0], [l, 0, 0], 0.008, M.verde); for (let k = 1; k < 8; k++) for (const s of [-1, 1]) { const h = add(f, new T.SphereGeometry(0.052, 8, 6), M.verde, l * k / 7, 0, s * 0.06); h.scale.set(0.5, 0.16, 1.15); } if (i % 2) bola(acacia, 0.055, m('#f5cf3b', { emissive: '#a87b00', emissiveIntensity: 0.5 }), 0.04 * y + Math.cos(a) * 0.12, y + 0.1, -Math.sin(a) * 0.12, 10); } }
  const nueve = []; for (const [cx, cz, dx, dz] of [[0, -4.6, 0.6, 0], [5.2, 3.6, 0, 0.6], [0, 13.4, 0.6, 0]]) for (let i = -1; i < 2; i++) { const x = cx + dx * i, z = cz + dz * i; cil(soloLuto, 0.04, 0.16, 1.25, M.plata, x, 0.62, z, 12); nueve.push(vela(soloLuto, x, 1.25, z, 0.45, 0.055, 1.2)); }

  /* ---------- Piezas que aparecen por estación ---------- */
  const EX = {}, ex = (n, x = 0, y = 0, z = 0, ry = 0) => (EX[n] = grupo(templo, x, y, z, ry));
  { const g = ex('regla', 0, 2.4, 4); ['#c8202f', '#2f6fd0', '#2c9150'].forEach((c, i) => caja(g, 1.74, 0.42, 0.07, m(c, { emissive: c, emissiveIntensity: 0.25 }), (i - 1) * 1.75, 0, 0)); for (let i = 0; i <= 24; i++) caja(g, 0.022, i % 8 ? 0.16 : 0.42, 0.09, M.blanco, -2.625 + i * 0.21875, i % 8 ? 0.13 : 0, 0); }
  { const g = ex('mesa', -6.4, 0, 0.2, PI / 2); caja(g, 2.7, 0.95, 1, m('#7a1020'), 0, 0.475, 0); caja(g, 2.8, 0.07, 1.1, M.carmesi, 0, 0.98, 0); const y = 1.06; const a = [martillo(g), cincel(g), regla(g, 1.1), compas(g, M.oro, 0.5), palanca(g), escuadra(g, M.plata, 0.55)]; const pz = [[-1.05, 0.05, -0.15], [-0.7, 0.1, 0.12], [0.35, 0.3, 0], [-0.25, -0.12, 0], [0.55, -0.32, 0], [0.75, 0.02, 0]]; a.forEach((o, i) => { o.scale.multiplyScalar(i < 2 ? 0.72 : i === 4 ? 0.65 : 1); o.position.set(pz[i][0], y + 0.02, pz[i][1]); o.rotation.set(-PI / 2, 0, pz[i][2]); });
    luzPlano(g, 2.6, 2.1, lienzo(780, 630, (c) => { c.fillStyle = '#f0c24a'; c.fillRect(0, 0, 780, 630); const s = c.createLinearGradient(0, 0, 0, 600); s.addColorStop(0, '#2a6cc2'); s.addColorStop(1, '#ffe6b8'); c.fillStyle = s; c.fillRect(22, 22, 736, 586); c.fillStyle = '#fffaf0'; for (let i = 0; i < 5; i++) c.fillRect(170 - i * 24, 470 + i * 24, 440 + i * 48, 25); c.fillStyle = '#d9cdb4'; for (let i = 0; i < 5; i++) c.fillRect(170 - i * 24, 491 + i * 24, 440 + i * 48, 4); c.fillStyle = '#f6efe0'; c.fillRect(200, 250, 380, 220); c.fillStyle = '#6d4021'; c.fillRect(350, 320, 80, 150); c.fillStyle = '#b87a35'; for (const x of [235, 505]) { c.fillRect(x, 262, 42, 208); c.fillRect(x - 9, 250, 60, 18); } c.fillStyle = '#fffaf0'; c.beginPath(); c.moveTo(170, 250); c.lineTo(390, 95); c.lineTo(610, 250); c.fill(); c.strokeStyle = '#b07a10'; c.lineWidth = 7; c.stroke(); c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 18 : 44; c.lineTo(390 + Math.cos(a) * r, 198 + Math.sin(a) * r); } c.fillStyle = '#f0a81e'; c.fill(); c.fillStyle = '#3a2208'; c.font = '700 30px Literata, Georgia, serif'; c.textAlign = 'center'; c.fillText('Templo de la Sabiduría', 390, 66); }), 0, 2.75, -0.5); }
  const tablillas = (n, l, x, z, col, ancho) => { const g = ex(n, x, 0, z, PI / 2), porFila = l.length > 5 ? 2 : 1; g.items = l.map((s, i) => { const f = porFila === 2 ? (i < 4 ? 0 : 1) : 0, k = porFila === 2 ? (i < 4 ? i - 1.5 : i - 5) : i - (l.length - 1) / 2; return luzPlano(g, ancho, ancho * 0.36, letra(s, { w: 512, h: 184, color: '#fff', fondo: col[i % col.length], borde: '#ffd766', px: 92 }), k * (ancho + 0.12), 2.35 + (1 - f) * (porFila - 1) * 0.85 + (porFila === 1 ? 0.35 : 0), 0); }); return g; };
  tablillas('sentidos', ['Vista', 'Oído', 'Tacto', 'Gusto', 'Olfato'], -5.4, 1.2, ['#14438f', '#8a1526'], 1.42);
  tablillas('artes', ['Gramática', 'Retórica', 'Lógica', 'Aritmética', 'Geometría', 'Música', 'Astronomía'], -5.4, 0.6, ['#14438f', '#8a1526'], 1.75);
  { const g = ex('ordenes', 5.8, 0, -0.9); g.items = [0, 1, 2, 3, 4].map((i) => { const c = grupo(g, 0, 0, 3 - i * 1.5), b = M.pulida, h = 1.7 + i * 0.08; caja(c, 0.72, 0.3, 0.72, b, 0, 0.15, 0); cil(c, 0.23, 0.27, 0.12, b, 0, 0.36, 0); cil(c, 0.16, 0.2, h, b, 0, 0.42 + h / 2, 0); if (i) for (let k = 0; k < 14; k++) { const a = k * PI / 7; barra(c, [Math.cos(a) * 0.195, 0.45, Math.sin(a) * 0.195], [Math.cos(a) * 0.162, 0.4 + h, Math.sin(a) * 0.162], 0.012, M.blanco); }
      const y = 0.42 + h; if (i < 2) { cil(c, 0.27, 0.17, 0.13, b, 0, y + 0.06, 0); if (i) add(c, new T.TorusGeometry(0.17, 0.02, 8, 24), M.oro, 0, y - 0.1, 0).rotation.x = PI / 2; } if (i > 2) { cil(c, 0.3, 0.17, 0.34, b, 0, y + 0.17, 0); for (let f = 0; f < 2; f++) for (let k = 0; k < 8; k++) { const a = k * PI / 4 + f * 0.39, l = add(c, new T.ConeGeometry(0.06, 0.2, 5), M.oro, Math.cos(a) * (0.2 + f * 0.05), y + 0.1 + f * 0.13, Math.sin(a) * (0.2 + f * 0.05)); l.castShadow = false; } }
      const yt = y + (i > 2 ? 0.38 : 0.14); if (i === 2 || i === 4) for (const s of [-1, 1]) for (const e of [-1, 1]) { const v = add(c, new T.TorusGeometry(0.085, 0.032, 8, 18), i === 4 ? M.oro : b, s * 0.17, yt + (i === 2 ? 0 : -0.03), e * 0.24); v.rotation.y = PI / 2; v.position.set(e * 0.22, yt, s * 0.2); } caja(c, 0.62, 0.1, 0.62, b, 0, yt + 0.1, 0); return c; }); }
  const TRAMOS = [['Fuerza', 'Belleza', 'Candor'], ['Inteligencia', 'Rectitud', 'Valor', 'Prudencia', 'Filantropía'], ['Gramática', 'Retórica', 'Lógica', 'Aritmética', 'Geometría', 'Música', 'Astronomía']];
  for (const [n, act] of [['escalera2', 1], ['escalera3', 2]]) { const g = ex(n, 0, 0, 10.4); g.items = []; let k = 0; TRAMOS.forEach((tr, ti) => { if (ti > act) return; tr.forEach((s) => { const h = 0.3 * (k + 1), c = ['#f4f1ea', '#2c62bd', '#c8912a'][ti], b = caja(g, 3, h, 0.46, m(c, ti === act ? { emissive: c, emissiveIntensity: 0.25 } : {}), 0, h / 2, -k * 0.45); plano(g, 2.4, 0.26, letra(s, { w: 768, h: 84, color: ['#8a0f20', '#ffffff', '#2a1700'][ti], px: 74 }), 0, h - 0.15, -k * 0.45 + 0.235, 0, ti === 1 ? { emissive: '#ffffff', emissiveIntensity: 0.12 } : {}); if (ti === act) g.items.push(b); k++; }); }); }
  const mandil = (n, orla, solapaAbajo, punta, letras) => { const g = ex(n, 0, 2.35, 4), cara = lienzo(768, 700, (c) => { c.fillStyle = '#fdfdfb'; c.fillRect(0, 0, 768, 700); if (orla) { c.strokeStyle = orla; c.lineWidth = 52; c.strokeRect(26, 26, 716, 648); } if (letras) { c.fillStyle = orla; c.font = '700 150px Literata, Georgia, serif'; c.textAlign = 'center'; c.fillText('M   B', 384, 520); } });
    const s = forma(punta ? [[-1, 0.9], [1, 0.9], [1, -0.9], [-0.45, -0.9], [-1, -0.35]] : [[-1, 0.9], [1, 0.9], [1, -0.9], [-1, -0.9]]), geo = new T.ShapeGeometry(s), p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 1) / 2, (p.getY(i) + 0.9) / 1.8);
    add(g, geo, new T.MeshStandardMaterial({ map: cara, side: T.DoubleSide, roughness: 0.9 })); if (punta) { const d = add(g, new T.ShapeGeometry(forma([[-0.45, -0.9], [-1, -0.35], [-0.42, -0.32]])), new T.MeshStandardMaterial({ color: '#dfe3ea', side: T.DoubleSide }), 0, 0, 0.03); d.castShadow = false; bola(g, 0.05, M.oro, -0.45, -0.36, 0.05, 10); }
    const f = solapaAbajo ? [[-1, 0.9], [1, 0.9], [0, 0.05]] : [[-1, 0.9], [1, 0.9], [0, 1.65]]; const so = add(g, new T.ShapeGeometry(forma(f)), new T.MeshStandardMaterial({ color: '#eef0f3', side: T.DoubleSide }), 0, 0, 0.03); so.castShadow = false;
    const bo = orla || '#2f6fd0', mb = m(bo); for (let i = 0; i < 3; i++) barra(g, [...f[i], 0.035], [...f[(i + 1) % 3], 0.035], orla ? 0.03 : 0.016, mb).castShadow = false; if (!orla && !punta) for (const [a, b] of [[[-1, 0.9], [-1, -0.9]], [[-1, -0.9], [1, -0.9]], [[1, -0.9], [1, 0.9]]]) barra(g, [...a, 0.01], [...b, 0.01], 0.016, mb).castShadow = false;
    for (const e of [-1, 1]) barra(g, [e, 0.9, 0], [e * 1.7, 1.05, -0.3], 0.03, orla ? mb : M.blanco); return g; };
  mandil('mandil1', null, 0, 0); mandil('mandil2', null, 1, 1); { const g = mandil('mandil3', '#c8142c', 1, 0, 1); g.position.x = -0.75; const b = grupo(g, 2.15, 0, 0); for (const [s, c] of [[-1, '#1c56b8'], [1, '#16161c']]) { const q = add(b, new T.ShapeGeometry(forma([[s * 0.62, 1.35], [s * 0.34, 1.35], [0, -0.35], [0, -0.75]])), new T.MeshStandardMaterial({ color: c, side: T.DoubleSide })); q.castShadow = false; } const j = grupo(b, 0, -0.95, 0.05); escuadra(j, M.oro, 0.48); compas(j, M.oro, 0.48); }
  { const g = ex('plano', 0, 2.6, 0), v = [], L = (...q) => { for (let i = 0; i < q.length - 1; i++) v.push(...q[i], ...q[i + 1]); }; const K = (x, y, z, w, h, d) => { const a = [[x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d]], b = a.map((p) => [p[0], y + h, p[2]]); L(...a, a[0]); L(...b, b[0]); a.forEach((p, i) => L(p, b[i])); }; K(-1.5, 0, -1.4, 3, 1.7, 2.8); K(-1.9, -0.16, -1.8, 3.8, 0.16, 4); K(-1.1, 0, 1.4, 0.25, 1.9, 0.25); K(0.85, 0, 1.4, 0.25, 1.9, 0.25); L([-1.5, 1.7, 1.4], [0, 2.5, 1.4], [1.5, 1.7, 1.4]); L([-1.5, 1.7, -1.4], [0, 2.5, -1.4], [1.5, 1.7, -1.4]); L([0, 2.5, 1.4], [0, 2.5, -1.4]); K(-0.4, 0, 1.4, 0.8, 1.1, 0.01); for (let i = 0; i < 4; i++) for (const s of [-1.5, 1.5]) K(s - 0.005, 0.6, -1.1 + i * 0.6, 0.01, 0.6, 0.3);
    const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.add(new T.LineSegments(b, new T.LineBasicMaterial({ color: '#ffd972', toneMapped: false }))); brillo(g, '#ffb53c', 5, 0, 1, 0, 0.22); }
  const armas = {}; for (const [n, x, z, ry, f] of [['puertaS', 7.05, -1.2, -PI / 2, (p) => regla(p, 1.7)], ['puertaO', 0, 14.6, PI, (p) => escuadra(p, M.plata, 1.15)], ['puertaE', 0, -6.3, 0, mazo]]) { const g = ex(n, x, 0, z, ry), mt = m('#8f97a6', { emissive: '#7a1020', emissiveIntensity: 0.35 }); for (const s of [-1, 1]) caja(g, 0.32, 3.1, 0.4, mt, s * 1.15, 1.55, 0); const a = add(g, new T.TorusGeometry(1.15, 0.18, 10, 30, PI), mt, 0, 3.1, 0); a.scale.z = 1.1; const fo = add(g, new T.PlaneGeometry(2, 4), new T.MeshBasicMaterial({ color: '#3b0610', transparent: true, opacity: 0.8 }), 0, 2, -0.12, false); fo.renderOrder = 1; const o = f(g); o.position.set(0, 2.35, 0.35); armas[n] = o; }

  /* ---------- Cuarto de reflexiones ---------- */
  const cuarto = grupo(S, 0, 0, 60), arena = {}; { const n = m('#1c1b22', { roughness: 1, side: T.BackSide }), g = cuarto; const c = add(g, new T.BoxGeometry(6.4, 4.2, 7.4), n, 0, 2.1, 1.2, false); c.receiveShadow = true;
    const cr = lienzo(512, 256, (c) => { c.fillStyle = 'rgba(214,208,190,.75)'; c.font = '700 60px Literata, Georgia, serif'; c.textAlign = 'center'; c.fillText('Conócete a ti mismo', 256, 100, 480); }); plano(g, 3.4, 1.7, cr, 0, 2.95, -2.46, 0);
    caja(g, 3.2, 0.1, 1.55, M.negro, 0, 1, -0.45); caja(g, 3, 0.95, 1.3, m('#0c0c10'), 0, 0.48, -0.45);
    const cal = grupo(g, -0.05, 1.32, -0.75); const cr1 = bola(cal, 0.29, M.hueso, 0, 0.1, 0, 28); cr1.scale.set(0.92, 0.95, 1.08); caja(cal, 0.3, 0.2, 0.24, M.hueso, 0, -0.16, 0.14); for (const s of [-1, 1]) { const o = bola(cal, 0.078, M.negro, s * 0.105, 0.05, 0.255, 14); o.scale.z = 0.5; } const na = add(cal, new T.ConeGeometry(0.035, 0.08, 3), M.negro, 0, -0.06, 0.3); na.castShadow = false; for (let i = -2; i < 3; i++) caja(cal, 0.008, 0.11, 0.01, M.negro, i * 0.05, -0.19, 0.265);
    const rj = grupo(g, 1.05, 1.05, -0.6); for (const y of [0.03, 0.9]) cil(rj, 0.24, 0.24, 0.06, M.madera, 0, y, 0); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; cil(rj, 0.02, 0.02, 0.86, M.oro, Math.cos(a) * 0.2, 0.46, Math.sin(a) * 0.2, 8); } const vi = new T.MeshStandardMaterial({ color: '#dff1ff', transparent: true, opacity: 0.28, roughness: 0.05 }); add(rj, new T.ConeGeometry(0.17, 0.41, 24), vi, 0, 0.26, 0, false); add(rj, new T.ConeGeometry(0.17, 0.41, 24), vi, 0, 0.67, 0, false).rotation.x = PI; const ar = m('#e9b85c', { emissive: '#8a5a10', emissiveIntensity: 0.4 }); arena.a = add(rj, new T.ConeGeometry(0.15, 0.36, 20).translate(0, 0.18, 0), ar, 0, 0.06, 0, false); arena.b = add(rj, new T.ConeGeometry(0.15, 0.36, 20).rotateX(PI).translate(0, 0.18, 0), ar, 0, 0.48, 0, false); arena.c = cil(rj, 0.008, 0.008, 0.4, ar, 0, 0.3, 0, 6);
    const pan = bola(g, 0.22, m('#b57a3c'), -1.2, 1.13, -0.3, 18); pan.scale.set(1.25, 0.6, 0.95); const va = cil(g, 0.13, 0.1, 0.36, new T.MeshStandardMaterial({ color: '#cfeaff', transparent: true, opacity: 0.4, roughness: 0.05 }), -0.8, 1.23, -0.55, 20); va.castShadow = false; cil(g, 0.115, 0.095, 0.24, new T.MeshStandardMaterial({ color: '#6fb9ea', transparent: true, opacity: 0.6 }), -0.8, 1.18, -0.55, 20).castShadow = false;
    for (const [x, c2] of [[0.55, '#ffffff'], [0.95, '#f2d22e']]) { cil(g, 0.14, 0.09, 0.1, M.hierro, x, 1.1, 0.02); const k = add(g, new T.ConeGeometry(0.12, 0.09, 18), m(c2), x, 1.18, 0.02); k.castShadow = false; }
    const pt = add(g, new T.ShapeGeometry(forma([[0, 0.4], [0.42, -0.3], [-0.42, -0.3]])), new T.MeshStandardMaterial({ color: '#fbf4dd', side: T.DoubleSide }), -0.3, 1.06, 0.02, false); pt.rotation.x = -PI / 2; for (let i = 0; i < 4; i++) caja(g, 0.18 + i * 0.13, 0.004, 0.018, M.negro, -0.3, 1.065, -0.12 + i * 0.1);
    caja(g, 0.6, 0.08, 0.5, M.madera, 0.2, 0.5, 1.1); for (const a of [-0.22, 0.22]) for (const b of [-0.18, 0.18]) caja(g, 0.06, 0.48, 0.06, M.madera, 0.2 + a, 0.24, 1.1 + b);
    vela(g, 0.45, 1.05, -0.85, 0.42, 0.045, 1.3); const lz = new T.PointLight('#ffb45e', 9, 12, 1.2); lz.position.set(0.5, 2, 0.1); g.add(lz); arena.luz = lz;
    const at = grupo(g, -2.4, 0, -0.7, 0.12); caja(at, 0.8, 0.45, 2.4, M.madera, 0, 0.23, 0); caja(at, 0.66, 0.04, 2.2, M.negro, 0, 0.46, 0); bola(at, 0.14, M.hueso, 0, 0.55, -0.85, 14); barra(at, [0, 0.52, -0.65], [0, 0.52, 0.15], 0.03, M.hueso); for (let i = 0; i < 5; i++) barra(at, [-0.2, 0.53, -0.5 + i * 0.12], [0.2, 0.53, -0.5 + i * 0.12], 0.02, M.hueso); for (const s of [-1, 1]) { barra(at, [s * 0.1, 0.52, 0.18], [s * 0.12, 0.52, 0.95], 0.026, M.hueso); barra(at, [s * 0.22, 0.52, -0.52], [s * 0.26, 0.52, 0.12], 0.022, M.hueso); } }

  /* ---------- Luces ---------- */
  const hemi = new T.HemisphereLight('#fff6e6', '#6b5446', 1.5); S.add(hemi);
  const dir = new T.DirectionalLight('#fff0d2', 1.9); dir.position.set(7, 22, 13); dir.target.position.set(0, 0, 0); dir.castShadow = true; dir.shadow.mapSize.set(2048, 2048); dir.shadow.bias = -0.0006; dir.shadow.normalBias = 0.04; Object.assign(dir.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 60 }); S.add(dir, dir.target);
  const punto = (c, i, x, y, z, d = 14) => { const l = new T.PointLight(c, i, d, 1.3); l.position.set(x, y, z); templo.add(l); return l; };
  const lAra = punto('#ffc56e', 10, 0, 3.2, 0.6), lOr = punto('#ffdf9a', 14, 0, 6, -12.4), lOc = punto('#ffd08a', 8, 0, 4, 9), lS = punto('#ffb765', 0, 4.6, 2.6, 3.6);

  /* ---------- Viajes y partículas ---------- */
  const viajero = grupo(S); bola(viajero, 0.17, new T.MeshBasicMaterial({ color: '#fff7dc', toneMapped: false }), 0, 0, 0, 16).castShadow = false; const haloV = brillo(viajero, '#ffdd88', 2.6, 0, 0, 0, 0.95);
  const NP = 220, pPos = new Float32Array(NP * 3), pVel = [], pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pPos, 3)); for (let i = 0; i < NP; i++) pVel.push([0, 0, 0, 0]);
  const matP = new T.PointsMaterial({ map: halo, size: 0.5, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: '#fff', toneMapped: false }), polvo = new T.Points(pg, matP); polvo.frustumCulled = false; S.add(polvo);
  let kP = 0; const emitir = (o, n, v, sube, vida) => { for (let i = 0; i < n; i++) { const k = kP++ % NP; pPos.set([o.x + (azar() - 0.5) * 0.4, o.y + (azar() - 0.5) * 0.4, o.z + (azar() - 0.5) * 0.4], k * 3); pVel[k] = [(azar() - 0.5) * v, sube + azar() * v * 0.4, (azar() - 0.5) * v, vida * (0.6 + azar() * 0.6)]; } };
  const ruta = new T.CatmullRomCurve3([[0, 1, 9], [-3, 1, 8], [-4.6, 1, 4], [-4.6, 1, -1], [-3, 1, -4], [0, 1, -4.6], [3, 1, -4], [4.4, 1, -1], [4.4, 1, 4], [3, 1, 8]].map((q) => new T.Vector3(...q)), true);
  const buscadores = Array.from({ length: 9 }, () => { const g = grupo(S); bola(g, 0.12, matLlama, 0, 0, 0, 12).castShadow = false; brillo(g, '#ffd277', 1.5, 0, 0, 0, 0.9); return g; });
  const anillo = add(S, new T.TorusGeometry(1, 0.035, 8, 60), new T.MeshBasicMaterial({ color: '#ffd95e', transparent: true, opacity: 0, toneMapped: false }), 0, 0.05, 0, false); anillo.rotation.x = PI / 2;

  /* ---------- Estado, cámara y animación ---------- */
  let grado = 1, paso = null, t0 = 0, oscuro = 0, metaOsc = 0, tras = null;
  const pos = new T.Vector3(0, 6, 14), ver = new T.Vector3(0, 2, 0), base = { pos: pos.clone(), ver: ver.clone() }, esf = new T.Spherical(); let zoom = 1, giroX = 0, giroY = 0;
  const suave = (k) => k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  function ponerGrado(g) { grado = g; soloLuz.visible = g !== 3; soloLuto.visible = g === 3; figuras.visible = g !== 3; metaOsc = oscuro = g === 3 ? 1 : 0;
    patas[0].position.z = g === 3 ? 0.045 : -0.02; patas[1].position.z = g === 1 ? -0.02 : 0.045; R.shadowMap.needsUpdate = true; }
  function ir(p, directo) { const antes = paso; paso = p; t0 = reloj; giroX = giroY = 0; zoom = 1; for (const n in EX) EX[n].visible = !!p.show?.includes(n); tumulo.visible = !p.show?.some((n) => /^(mandil|plano|escalera)/.test(n));
    const enCuarto = p.sala === 'reflexion'; const corte = directo || reducirMovimiento || !antes || enCuarto !== (antes.sala === 'reflexion'); cuarto.visible = enCuarto; templo.visible = !enCuarto; dir.visible = !enCuarto; hemi.intensity = enCuarto ? 0.35 : hemi.intensity; S.background.set(enCuarto || grado === 3 ? '#05060c' : '#0b1430');
    const A = base.pos.clone(), B = base.ver.clone(), C = new T.Vector3(...p.cam), D = new T.Vector3(...p.ver); if (corte) { base.pos.copy(C); base.ver.copy(D); tras = null; } else { const a = new T.Spherical().setFromVector3(B.sub(A)), c = new T.Spherical().setFromVector3(D.clone().sub(C)); c.theta = a.theta + Math.atan2(Math.sin(c.theta - a.theta), Math.cos(c.theta - a.theta)); tras = { A, C, D, a, c, t: reloj, d: lim(A.distanceTo(C) * 0.16 + Math.abs(c.theta - a.theta) * 0.5 + 1.1, 1.3, 3.4) }; }
    if (p.anim === 'luz') metaOsc = 0; else metaOsc = grado === 3 ? 1 : 0; for (const v of pVel) v[3] = 0; R.shadowMap.needsUpdate = true; if (p.anim !== 'luz' && grado === 3) { soloLuz.visible = false; soloLuto.visible = true; } }
  let reloj = 0, prev = 0;
  const ANIM = {
    viaje(t, col, dirn) { const k = (t % 11) / 11, u = dirn > 0 ? suave(k) : 1 - suave(k); viajero.visible = true; viajero.position.copy(ruta.getPointAt(lim(u, 0, 1) % 1)); haloV.material.color.set(col); return k; },
    aire(t) { matP.color.set('#cfe4ff'); matP.size = 0.42; ANIM.viaje(t, '#e6f0ff', 1); emitir(viajero.position, 2, 3.4, 0.4, 1.1); },
    agua(t) { matP.color.set('#49b6ff'); matP.size = 0.34; ANIM.viaje(t, '#6cc6ff', 1); emitir(viajero.position, 2, 1.6, 1.4, 1); emitir({ x: -6.4, y: 1.7, z: 11.4 }, 1, 1, 1.6, 0.9); },
    fuego(t) { matP.color.set('#ff7a1f'); matP.size = 0.6; ANIM.viaje(t, '#ff9a3c', 1); emitir(viajero.position, 3, 0.9, 1.8, 0.8); },
    retro(t) { matP.color.set('#ffe6a0'); matP.size = 0.3; ANIM.viaje(t, '#ffe9b0', -1); emitir(viajero.position, 1, 0.5, 0.2, 1.4); },
    paso(t) { const k = suave(lim((t % 6) / 4)); viajero.visible = true; viajero.position.set(-2.6 + 5.2 * k, 1.1 + Math.sin(k * PI) * 0.6, 10.9); haloV.material.color.set('#ffe39a'); },
    piso(t) { anillo.visible = true; const k = (t % 3.2) / 3.2; anillo.position.set(-0.6, 0.05, 4.6); anillo.scale.setScalar(0.4 + k * 4.5); anillo.material.opacity = 1 - k; },
    labrar(t) { const c = t % 1.5, g = c < 0.9 ? suave(c / 0.9) : 1 - lim((c - 0.9) / 0.14); oMart.rotation.z = 0.95 - g * 0.95 - 0.1; oMart.position.set(0.42 + g * 0.2, 1.42 + g * 0.28, 0.05); if (c > 1.04) esquirlas.forEach((e, i) => { const u = c - 1.04; e.visible = true; e.position.set(-0.1 + Math.cos(i * 2.2) * u * 1.7, 0.95 + u * 1.5 - u * u * 6, 0.1 + Math.sin(i * 2.2) * u * 1.7); }); else esquirlas.forEach((e) => { e.visible = false; }); },
    antorchas(t) { const n = Math.floor(t / 1.4) % 4; antorchas.forEach((b, i) => { b.scale.setScalar(n === i || n === 3 ? 2.8 : 1); }); },
    cadena(t) { nudos.forEach((k, i) => { const e = Math.max(0, Math.cos(t * 1.7 - i * 0.55)) ** 6; k.scale.setScalar(1 + e * 0.55); k.material.emissiveIntensity = 0.25 + e * 1.6; }); },
    estrella(t) { haloEst.scale.setScalar(5.4 + Math.sin(t * 2) * 0.7); haloEst.material.opacity = 0.55 + Math.sin(t * 2) * 0.15; },
    nueve(t) { const n = Math.floor(t / 0.7) % 13; nueve.forEach((b, i) => { b.scale.setScalar(i <= n ? 2 : 0.4); }); },
    hiram(t) { EX.plano.rotation.y = t * 0.22; },
    golpe(t, a, b, arma) { const c = t % 7, k = suave(lim(c / 3)); viajero.visible = true; viajero.position.set(...a.map((v, i) => v + (b[i] - v) * (c < 3.35 ? k : Math.max(0.72, 1 - (c - 3.35) * 0.35)))); const g = c > 3 && c < 3.7 ? Math.sin((c - 3) / 0.7 * PI) : 0; arma.rotation.x = g * 1.15; haloV.material.color.set(c > 3.2 ? '#ff5a4a' : '#ffe39a'); haloV.scale.setScalar(c > 3.2 && c < 3.7 ? 5.5 : 2.6); },
    golpeS(t) { ANIM.golpe(t, [1.5, 1.4, -1.2], [6, 1.7, -1.2], armas.puertaS); }, golpeO(t) { ANIM.golpe(t, [0, 1.4, 9.5], [0, 1.7, 13.4], armas.puertaO); }, golpeE(t) { ANIM.golpe(t, [0, 1.6, -2.8], [0, 1.7, -5.3], armas.puertaE); const c = t % 7; if (c > 3.7) viajero.position.y = Math.max(0.3, 1.7 - (c - 3.7) * 1.4); },
    acacia(t) { acacia.scale.setScalar(0.05 + 0.95 * suave(lim((t - 0.8) / 3))); matP.color.set('#a5ff9a'); matP.size = 0.22; if (t > 1 && Math.floor(t * 12) % 4 === 0) emitir({ x: 0, y: 1.7, z: 4.05 }, 1, 0.8, 0.3, 1.6); },
    busqueda(t) { const k = lim(t / 14); buscadores.forEach((g, i) => { g.visible = true; const u = (t * 0.05 + i / 9) % 1, p = ruta.getPointAt(u), f = suave(lim((k - 0.55) / 0.45)), a = i * PI * 2 / 9; p.y = 1.1 + Math.sin(t * 2 + i) * 0.12; g.position.set(p.x + (Math.cos(a) * 1.7 - p.x) * f, p.y, p.z + (5 + Math.sin(a) * 2.5 - p.z) * f); }); },
    levantar(t) { const k = suave(lim((t - 1.2) / 4.5)); buscadores.forEach((g, i) => { g.visible = true; const a = i * PI * 2 / 9 + t * 0.15; g.position.set(Math.cos(a) * 1.8, 1.1 + k * 0.5, 5 + Math.sin(a) * 2.5); }); viajero.visible = true; viajero.position.set(0, 1 + k * 3, 5); haloV.scale.setScalar(2.4 + k * 4.5); haloV.material.color.set('#ffe9a8'); matP.color.set('#ffe39a'); matP.size = 0.3; emitir({ x: 0, y: 1.1, z: 5 }, 1, 0.9, 1.9 * k + 0.2, 1.4); metaOsc = 1 - k * 0.4; },
    luz(t) { if (t > 1.4 && soloLuto.visible) { soloLuto.visible = false; soloLuz.visible = true; R.shadowMap.needsUpdate = true; } },
  };
  const tmp = new T.Vector3();
  function cuadro(ms) {
    const dt = lim((ms - prev) / 1000 || 0, 0, 0.12); prev = ms; reloj += dt; const t = reloj - t0;
    oscuro += (metaOsc - oscuro) * Math.min(1, dt * 1.4);
    if (paso?.sala !== 'reflexion') { hemi.intensity = 1.5 - oscuro * 1.12; dir.intensity = 1.9 - oscuro * 1.5; } lAra.intensity = 10 + oscuro * 3; lOr.intensity = 14 - oscuro * 8; lOc.intensity = 8; lS.intensity = oscuro * 9;
    for (const [f, b, k, s] of llamas) { const v = 1 + Math.sin(reloj * 9 + k * 7) * 0.07 + Math.sin(reloj * 23 + k * 3) * 0.04; f.scale.y = 2.1 * v; b.scale.setScalar(s * v); }
    esferas.forEach((e) => { e.rotation.y += dt * 0.18; }); humo.forEach(([s, f]) => { const k = (reloj * 0.16 + f) % 1; s.position.set(Math.sin(k * 6 + f * 9) * 0.14 * k, 1.55 + k * 1.7, 0); s.scale.setScalar(0.25 + k * 0.7); s.material.opacity = 0.26 * (1 - k); });
    { const k = (reloj % 26) / 26, a = 0.55 + 0.45 * k; arena.a.scale.set(a, a, a); const b = Math.cbrt(1 - k * 0.97) * 0.72; arena.b.scale.set(b, b, b); arena.b.position.y = 0.48; arena.luz.intensity = 9 + Math.sin(reloj * 11) * 0.5; }
    haloEst.scale.setScalar(4.6); haloEst.material.opacity = 0.32; viajero.visible = anillo.visible = false; haloV.scale.setScalar(2.6); buscadores.forEach((g) => { g.visible = false; }); acacia.scale.setScalar(1); nudos.forEach((k) => { k.scale.setScalar(1); k.material.emissiveIntensity = 0.25; }); esquirlas.forEach((e) => { e.visible = false; });
    for (const n of paso?.show || []) { const g = EX[n]; if (n.startsWith('mandil')) g.rotation.y = reducirMovimiento ? 0 : Math.sin(t * 0.7) * 0.22; if (g.items) g.items.forEach((o, i) => { const k = reducirMovimiento ? 1 : suave(lim((t - 1.2 - i * 0.35) / 0.6)); if (n.startsWith('escalera')) o.material.emissiveIntensity = 0.1 + 0.35 * k + (reducirMovimiento ? 0 : 0.35 * Math.max(0, Math.cos(t * 1.4 - i * 0.7)) ** 8); else o.scale.setScalar(0.001 + k); }); }
    if (paso?.anim) ANIM[paso.anim](reducirMovimiento ? 40.6 : t);
    let vivas = 0; for (let i = 0; i < NP; i++) { const v = pVel[i]; if (v[3] > 0) { v[3] -= dt; vivas++; pPos[i * 3] += v[0] * dt; pPos[i * 3 + 1] += v[1] * dt; pPos[i * 3 + 2] += v[2] * dt; } else pPos[i * 3 + 1] = -99; } polvo.visible = vivas > 0; pg.attributes.position.needsUpdate = true;
    if (tras) { const k = suave(lim((reloj - tras.t) / tras.d)); base.pos.lerpVectors(tras.A, tras.C, k); /* gira la mirada por el camino corto, sin voltear de golpe */
      esf.set(tras.a.radius + (tras.c.radius - tras.a.radius) * k, tras.a.phi + (tras.c.phi - tras.a.phi) * k, tras.a.theta + (tras.c.theta - tras.a.theta) * k); base.ver.copy(base.pos).add(tmp.setFromSpherical(esf)); if (k >= 1) { base.ver.copy(tras.D); tras = null; } }
    if (paso?.giro && !reducirMovimiento && !tras) giroX += dt * 0.045;
    tmp.copy(base.pos).sub(base.ver); esf.setFromVector3(tmp); esf.theta += giroX; esf.phi = lim(esf.phi + giroY, 0.12, 1.62); esf.radius *= zoom; tmp.setFromSpherical(esf); cam.position.copy(base.ver).add(tmp);
    if (paso && !paso.giro && !paso.sala) { cam.position.x = lim(cam.position.x, -7.4, 7.4); cam.position.y = lim(cam.position.y, 0.5, 14); if (Math.abs(paso.cam[2]) < 15.5) cam.position.z = lim(cam.position.z, -15.4, 15.4); } if (paso?.sala) { cam.position.x = lim(cam.position.x, -2.9, 2.9); cam.position.y = lim(cam.position.y, 0.6, 3.9); cam.position.z = lim(cam.position.z, 58, 64.7); }
    cam.lookAt(base.ver); estrella.visible = cam.position.z < 11.8; /* vista desde atrás taparía el templo */ R.render(S, cam); }
  function medir(w, h) { R.setSize(w, h, false); cam.aspect = w / h; const hf = 60 * PI / 180, vf = 2 * Math.atan(Math.tan(hf / 2) / cam.aspect); cam.fov = lim(vf * 180 / PI, 46, 84); cam.updateProjectionMatrix(); }
  return { ir, ponerGrado, medir, cuadro, camara: cam, girar(dx, dy) { giroX -= dx; giroY -= dy; }, acercar(f) { zoom = lim(zoom * f, 0.45, 1.6); }, centrar() { giroX = giroY = 0; zoom = 1; }, info: R.info,
    proyectar(x, y, z) { tmp.set(x, y, z).project(cam); return tmp.z > 1 ? null : [tmp.x, tmp.y]; } };
};
