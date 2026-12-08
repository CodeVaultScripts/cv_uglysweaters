// 3D preview (Config.PedPreview = false)
// uv: front x0-.5 y0-.75 | back x.5-1 y0-.75 | sleeves y.75-1

window.SweaterPreview = (() => {
  const T = window.THREE;
  if (!T) return { init() {}, update() {}, setBase() {}, show() {}, view() {} };

  let renderer, scene, camera, root, tex, knitMat, rib, running = false;
  let yaw = 0.35, pitch = 0.05, auto = true, drag = null, lastFrame = 0;

  const H = 2.7; // torso height

  const V = (cy) => 1 - cy;

  function torso() {
    const seg = 72, rows = 24, h = H;
    const pos = [], uv = [], idx = [];
    for (let r = 0; r <= rows; r++) {
      const t = r / rows; // 0 bottom, 1 top
      const y = -h / 2 + t * h;
      const swell = 1 + 0.05 * Math.sin(t * Math.PI) - (t > 0.85 ? (t - 0.85) * 0.55 : 0);
      const rx = 1.0 * swell, rz = 0.58 * swell;
      for (let s = 0; s <= seg; s++) {
        const phi = -Math.PI / 2 + (s / seg) * Math.PI * 2; // -90 .. 270, front first
        pos.push(rx * Math.sin(phi), y, rz * Math.cos(phi));
        const front = phi <= Math.PI / 2;
        const u = front ? 0.5 * (phi + Math.PI / 2) / Math.PI : 0.5 + 0.5 * (phi - Math.PI / 2) / Math.PI;
        uv.push(u, V(0.75 * (1 - t)));
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let s = 0; s < seg; s++) {
        const a = r * (seg + 1) + s, b = a + seg + 1;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  function sleeve(left) {
    const g = new T.CylinderGeometry(0.4, 0.31, 2.45, 40, 8, true);
    const uv = g.attributes.uv;
    const x0 = left ? 0 : 0.5;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = uv.getY(i); // v 1 = top (shoulder)
      uv.setXY(i, x0 + u * 0.5, V(0.75 + (1 - v) * 0.25));
    }
    return g;
  }

  function ribTexture() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 64; i += 4) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(i, 0, 2, 64); }
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(10, 1);
    return t;
  }

  function build(source) {
    root = new T.Group();

    tex = new T.CanvasTexture(source);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new T.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0, side: T.DoubleSide });

    rib = new T.MeshStandardMaterial({ color: 0x7a1218, map: ribTexture(), roughness: 1, metalness: 0, side: T.DoubleSide });
    knitMat = new T.MeshStandardMaterial({ color: 0xb3202a, roughness: 1, metalness: 0, side: T.DoubleSide });

    const body = new T.Mesh(torso(), mat);
    root.add(body);

    const capShape = new T.Shape();
    capShape.absellipse(0, 0, 0.93, 0.54, 0, Math.PI * 2, false, 0);
    const hole = new T.Path();
    hole.absellipse(0, 0.06, 0.33, 0.25, 0, Math.PI * 2, true, 0);
    capShape.holes.push(hole);
    const cap = new T.Mesh(new T.ShapeGeometry(capShape, 48), knitMat);
    cap.rotation.x = -Math.PI / 2;
    cap.position.y = H / 2 - 0.01;
    root.add(cap);

    const collar = new T.Mesh(new T.TorusGeometry(0.31, 0.07, 12, 48), rib);
    collar.scale.set(1.05, 0.8, 1);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, H / 2 + 0.02, 0.05);
    root.add(collar);

    const hem = new T.Mesh(new T.CylinderGeometry(1.0, 1.0, 0.16, 72, 1, true), rib);
    hem.scale.set(1, 1, 0.6);
    hem.position.y = -H / 2 - 0.05;
    root.add(hem);

    for (const left of [true, false]) {
      const side = left ? -1 : 1;
      const arm = new T.Group();
      const s = new T.Mesh(sleeve(left), mat);
      s.position.y = -1.2;
      arm.add(s);
      const cuff = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.2, 40, 1, true), rib);
      cuff.position.y = -2.5;
      arm.add(cuff);
      const shoulder = new T.Mesh(new T.SphereGeometry(0.4, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), knitMat);
      arm.add(shoulder);
      arm.position.set(side * 0.86, H / 2 - 0.2, 0);
      arm.rotation.z = side * 0.28;
      root.add(arm);
    }

    root.position.y = 0.05;
    scene.add(root);
  }

  function init(container, source) {
    if (renderer) return;
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputColorSpace = T.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    scene = new T.Scene();
    camera = new T.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0.2, 9.6);
    camera.lookAt(0, 0, 0);

    scene.add(new T.HemisphereLight(0xffffff, 0x2a2d33, 1.25));
    const key = new T.DirectionalLight(0xffffff, 1.6);
    key.position.set(3, 4, 6);
    scene.add(key);
    const fill = new T.DirectionalLight(0xe2b04a, 0.35);
    fill.position.set(-5, 1, -3);
    scene.add(fill);

    build(source);

    const el = renderer.domElement;
    el.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; auto = false; el.setPointerCapture(e.pointerId); el.classList.add('turning'); });
    el.addEventListener('pointermove', (e) => {
      if (!drag) return;
      yaw += (e.clientX - drag.x) * 0.012;
      pitch = Math.max(-0.5, Math.min(0.6, pitch + (e.clientY - drag.y) * 0.006));
      drag = { x: e.clientX, y: e.clientY };
    });
    const up = () => { drag = null; el.classList.remove('turning'); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      camera.position.z = Math.max(6, Math.min(13, camera.position.z + (e.deltaY > 0 ? 0.6 : -0.6)));
    }, { passive: false });

    new ResizeObserver(() => size(container)).observe(container);
    size(container);
  }

  function size(container) {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function frame(t) {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = lastFrame ? Math.min(0.05, (t - lastFrame) / 1000) : 0;
    lastFrame = t;
    if (auto && !drag) yaw += dt * 0.5;
    root.rotation.y = yaw;
    root.rotation.x = pitch;
    renderer.render(scene, camera);
  }

  function show(on) {
    if (on && !running) { running = true; lastFrame = 0; requestAnimationFrame(frame); }
    if (!on) running = false;
  }

  function shade(hex, k) {
    const c = new T.Color(hex);
    c.multiplyScalar(k);
    return c;
  }

  return {
    init,
    show,
    update() { if (tex) tex.needsUpdate = true; },
    setBase(hex) {
      if (!knitMat) return;
      knitMat.color.copy(shade(hex, 0.92));
      rib.color.copy(shade(hex, 0.62));
    },
    view(which) {
      if (which === 'spin') { auto = true; return; }
      auto = false;
      yaw = which === 'back' ? Math.PI : 0;
      pitch = 0.05;
    },
  };
})();
