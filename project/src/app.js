/* ============================================================
   雪夜光树 · 星海相忆  —  three.js 互动贺卡
   A: 极光雪夜 / 光树 / 南瓜灯 / 落雪
   B: 紫色星尘 / 拍立得照片墙 / 主相框轮播
   ============================================================ */
(function () {
  'use strict';

  var PHOTOS = window.PHOTOS || [];
  var IS_SMALL = Math.min(window.innerWidth, window.innerHeight) < 620;

  /* ---------------- 工具 ---------------- */
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function makeCanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c) {
    var t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }
  function hexA(hex, a) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function drawCover(g, img, x, y, w, h) {
    var s = Math.max(w / img.width, h / img.height);
    var dw = img.width * s, dh = img.height * s;
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    g.restore();
  }

  /* ---------------- 渲染器 ---------------- */
  var stage = document.getElementById('stage');
  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  var DPR_CAP = (window.innerWidth < 620) ? 1.35 : 1.6;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.setClearColor(0x03040a, 0);
  stage.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  function fitFov() {
    var a = window.innerWidth / window.innerHeight;
    return a < 0.7 ? 66 : (a < 0.95 ? 56 : (a < 1.25 ? 50 : 45));
  }
  var camera = new THREE.PerspectiveCamera(fitFov(), window.innerWidth / window.innerHeight, 0.1, 400);
  camera.position.set(0, 2.0, 7.8);

  var clock = new THREE.Clock();

  /* ---------------- 公共贴图 ---------------- */
  var T = {};

  T.glow = (function () {
    var c = makeCanvas(128, 128), g = c.getContext('2d');
    var grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.2, 'rgba(255,240,215,0.58)');
    grd.addColorStop(0.5, 'rgba(255,205,155,0.16)');
    grd.addColorStop(1, 'rgba(255,190,140,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    return tex(c);
  })();

  T.soft = (function () {
    var c = makeCanvas(64, 64), g = c.getContext('2d');
    var grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)');
    grd.addColorStop(0.35, 'rgba(255,255,255,0.26)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    return tex(c);
  })();

  T.star = (function () {
    var c = makeCanvas(256, 256), g = c.getContext('2d');
    var grd = g.createRadialGradient(128, 128, 0, 128, 128, 110);
    grd.addColorStop(0, 'rgba(255,250,232,0.9)');
    grd.addColorStop(0.2, 'rgba(255,232,180,0.42)');
    grd.addColorStop(0.55, 'rgba(255,208,150,0.1)');
    grd.addColorStop(1, 'rgba(255,200,140,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    g.translate(128, 128);
    g.beginPath();
    for (var i = 0; i < 10; i++) {
      var ang = -Math.PI / 2 + i * Math.PI / 5;
      var r = i % 2 === 0 ? 74 : 20;
      if (i === 0) g.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      else g.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    g.closePath();
    g.strokeStyle = 'rgba(255,242,208,0.72)';
    g.lineWidth = 5;
    g.shadowColor = 'rgba(255,214,150,0.8)';
    g.shadowBlur = 16;
    g.stroke();
    return tex(c);
  })();

  T.flake = (function () {
    var c = makeCanvas(64, 64), g = c.getContext('2d');
    var grd = g.createRadialGradient(32, 32, 0, 32, 32, 22);
    grd.addColorStop(0, 'rgba(255,255,255,0.8)');
    grd.addColorStop(0.4, 'rgba(220,234,255,0.28)');
    grd.addColorStop(1, 'rgba(215,232,255,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(32, 32, 22, 0, Math.PI * 2); g.fill();
    return tex(c);
  })();

  T.shadowBlob = (function () {
    var c = makeCanvas(256, 256), g = c.getContext('2d');
    var grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, 'rgba(52,62,96,0.55)');
    grd.addColorStop(0.45, 'rgba(58,68,102,0.22)');
    grd.addColorStop(1, 'rgba(60,70,104,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    return tex(c);
  })();

  T.darkHalo = (function () {
    var c = makeCanvas(256, 256), g = c.getContext('2d');
    var grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, 'rgba(46,56,104,0.55)');
    grd.addColorStop(0.42, 'rgba(52,64,116,0.34)');
    grd.addColorStop(0.72, 'rgba(66,80,132,0.12)');
    grd.addColorStop(1, 'rgba(70,86,138,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    return tex(c);
  })();

  T.lantern = (function () {
    var c = makeCanvas(256, 256), g = c.getContext('2d');
    var grd = g.createRadialGradient(128, 138, 6, 128, 138, 118);
    grd.addColorStop(0, 'rgba(255,250,232,1)');
    grd.addColorStop(0.18, 'rgba(255,214,150,0.96)');
    grd.addColorStop(0.45, 'rgba(246,150,72,0.9)');
    grd.addColorStop(0.72, 'rgba(196,96,36,0.55)');
    grd.addColorStop(0.88, 'rgba(170,80,30,0.18)');
    grd.addColorStop(1, 'rgba(160,70,20,0)');
    g.fillStyle = grd;
    g.beginPath(); g.arc(128, 138, 118, 0, Math.PI * 2); g.fill();
    // 南瓜瓣
    g.globalAlpha = 0.3;
    for (var i = 1; i <= 4; i++) {
      g.beginPath();
      g.ellipse(128, 138, i * 22, 112, 0, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(120,52,16,0.6)';
      g.lineWidth = 3;
      g.stroke();
    }
    return tex(c);
  })();

  T.pool = (function () {
    var c = makeCanvas(256, 256), g = c.getContext('2d');
    var grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, 'rgba(255,186,120,0.5)');
    grd.addColorStop(0.4, 'rgba(255,158,96,0.16)');
    grd.addColorStop(1, 'rgba(255,140,80,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    return tex(c);
  })();

  T.pumpkin = (function () {
    var c = makeCanvas(256, 256), g = c.getContext('2d');
    var grd = g.createRadialGradient(128, 150, 10, 128, 140, 140);
    grd.addColorStop(0, '#fff0d2');
    grd.addColorStop(0.3, '#ffc684');
    grd.addColorStop(0.7, '#e79253');
    grd.addColorStop(1, '#a85c2c');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    g.globalAlpha = 0.35;
    for (var i = 0; i < 6; i++) {
      g.beginPath();
      g.ellipse(128, 140, 18 + i * 26, 150, 0, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(150,90,40,0.38)';
      g.lineWidth = 6;
      g.stroke();
    }
    g.globalAlpha = 1;
    return tex(c);
  })();

  /* ---------------- 场景分组 ---------------- */
  var A = new THREE.Group();
  var B = new THREE.Group();
  scene.add(B);
  B.visible = false;

  var AN = {}, BN = {};

  /* ---------------- 场景 B ---------------- */

  function buildSkyB() {
    var W = 2048, H = 1024;
    var c = makeCanvas(W, H), g = c.getContext('2d');
    var grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#030108');
    grd.addColorStop(0.4, '#0a0417');
    grd.addColorStop(0.62, '#130726');
    grd.addColorStop(0.85, '#080315');
    grd.addColorStop(1, '#020006');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);

    g.globalCompositeOperation = 'lighter';
    var rand = mulberry32(19);
    for (var i = 0; i < 70; i++) {
      var x = rand() * W, y = 140 + rand() * 760;
      var r = 90 + rand() * 300;
      var hue = 268 + rand() * 40;
      var rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, 'hsla(' + hue + ',78%,56%,' + (0.035 + rand() * 0.075) + ')');
      rg.addColorStop(0.5, 'hsla(' + hue + ',78%,48%,' + (0.015 + rand() * 0.035) + ')');
      rg.addColorStop(1, 'hsla(' + hue + ',78%,40%,0)');
      g.fillStyle = rg;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    var rand2 = mulberry32(23);
    for (var j = 0; j < 2600; j++) {
      var sx = rand2() * W, sy = rand2() * H;
      var rr = rand2() * 1.2 + 0.15;
      g.beginPath(); g.arc(sx, sy, rr, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,244,255,' + (0.1 + rand2() * 0.55) + ')';
      g.fill();
    }
    return tex(c);
  }

  function buildCardTexture(img, caption, idx) {
    var W = 256, H = 344;
    var c = makeCanvas(W, H), g = c.getContext('2d');
    var edge = g.createLinearGradient(0, 0, W, H);
    edge.addColorStop(0, '#fdfaf2');
    edge.addColorStop(1, '#ece4d4');
    g.fillStyle = edge; g.fillRect(0, 0, W, H);

    drawCover(g, img, 14, 14, W - 28, 250);
    g.strokeStyle = 'rgba(0,0,0,0.14)';
    g.lineWidth = 1.2;
    g.strokeRect(14, 14, W - 28, 250);

    g.fillStyle = '#8b8478';
    g.font = '500 14px "Noto Serif SC", serif';
    g.textAlign = 'center';
    g.fillText(caption, W / 2, 298);

    g.fillStyle = 'rgba(139,132,120,0.5)';
    g.font = '400 9px monospace';
    g.fillText(('0' + (idx + 1)).slice(-2) + ' / ' + ('0' + PHOTOS.length).slice(-2), W / 2, 322);
    return tex(c);
  }

  function buildFrameTexture(img, caption, no) {
    var W = 512, H = 664;
    var c = makeCanvas(W, H), g = c.getContext('2d');
    var bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fdfaf3');
    bg.addColorStop(1, '#e6ddcb');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    drawCover(g, img, 22, 22, W - 44, 508);
    g.strokeStyle = 'rgba(0,0,0,0.14)'; g.lineWidth = 2;
    g.strokeRect(22, 22, W - 44, 508);

    g.fillStyle = '#7d7668';
    g.font = '500 30px "Noto Serif SC", serif';
    g.textAlign = 'left';
    g.fillText(caption, 26, 574);

    g.fillStyle = 'rgba(125,118,104,0.55)';
    g.font = '400 21px "Noto Serif SC", serif';
    g.textAlign = 'right';
    g.fillText(no, W - 26, 574);

    g.textAlign = 'left';
    g.fillStyle = 'rgba(125,118,104,0.72)';
    g.font = '500 19px "Noto Serif SC", serif';
    g.fillText('♡  18.6万', 26, 620);
    g.fillStyle = 'rgba(125,118,104,0.5)';
    g.fillText('评论 236', 186, 620);

    g.beginPath();
    g.arc(W - 46, 612, 15, 0, Math.PI * 2);
    g.fillStyle = 'rgba(150,120,180,0.5)';
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.font = '600 15px monospace';
    g.textAlign = 'center';
    g.fillText('♥', W - 46, 618);
    return tex(c);
  }

  var CARD_MESHES = [];
  var FOCUSED = null;

  function buildSceneB() {
    var sky = new THREE.Mesh(
      new THREE.SphereGeometry(95, 44, 28),
      new THREE.MeshBasicMaterial({ map: buildSkyB(), side: THREE.BackSide, depthWrite: false })
    );
    B.add(sky);

    (function dust() {
      var N = 3800;
      var pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
      for (var i = 0; i < N; i++) {
        var r = 2.5 + Math.pow(Math.random(), 0.55) * 30;
        var th = Math.random() * Math.PI * 2;
        var ph = Math.acos(rnd(-1, 1));
        pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
        pos[i * 3 + 1] = r * Math.cos(ph) * 0.9;
        pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
        var mix = Math.random();
        col[i * 3] = lerp(0.95, 0.76, mix);
        col[i * 3 + 1] = lerp(0.84, 0.6, mix);
        col[i * 3 + 2] = lerp(1.0, 0.94, mix);
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      B.add(new THREE.Points(geo, new THREE.PointsMaterial({
        size: 0.062, map: T.soft, vertexColors: true, transparent: true, opacity: 0.6,
        depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
      })));
    })();

    (function sparkles() {
      for (var i = 0; i < 46; i++) {
        var s = new THREE.Sprite(new THREE.SpriteMaterial({
          map: T.soft, color: new THREE.Color().setHSL(0.73 + Math.random() * 0.14, 0.35, 0.82),
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.22
        }));
        var r = rnd(9, 26);
        var th = rnd(0, Math.PI * 2), ph = Math.acos(rnd(-1, 1));
        s.position.set(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.8, r * Math.sin(ph) * Math.sin(th));
        s.scale.setScalar(rnd(0.3, 1.1));
        B.add(s);
      }
    })();

    // 照片墙
    var cardGeo = new THREE.PlaneGeometry(0.78, 1.05);
    var COUNT = IS_SMALL ? 120 : 170;
    for (var i = 0; i < COUNT; i++) {
      var idx = i % PHOTOS.length;
      var mat = new THREE.MeshBasicMaterial({
        map: PHOTOS[idx].texCard, transparent: true, opacity: 0.95, depthWrite: false,
        side: THREE.DoubleSide
      });
      var mesh = new THREE.Mesh(cardGeo, mat);

      var rr = 4.0 + Math.pow(Math.random(), 0.7) * 3.5;
      var th = Math.random() * Math.PI * 2;
      var phi = Math.acos(rnd(-0.78, 0.78));
      var base = new THREE.Vector3(
        rr * Math.sin(phi) * Math.cos(th),
        rr * Math.cos(phi) * 0.7,
        rr * Math.sin(phi) * Math.sin(th)
      );

      mesh.position.copy(base);
      mesh.rotation.set(rnd(-0.3, 0.3), rnd(-Math.PI, Math.PI), rnd(-0.22, 0.22));
      var s = rnd(0.85, 1.15);
      mesh.scale.set(s, s, 1);

      var offQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-0.13, 0.13), rnd(-0.22, 0.22), rnd(-0.1, 0.1), 'YXZ'));

      mesh.userData.base = base.clone();
      mesh.userData.baseScale = s;
      mesh.userData.phase = Math.random() * Math.PI * 2;
      mesh.userData.drift = rnd(0.1, 0.34);
      mesh.userData.offQ = offQ;
      mesh.userData.baseQuat = mesh.quaternion.clone();
      mesh.userData.targetPos = base.clone();
      mesh.userData.targetQuat = mesh.quaternion.clone();
      mesh.userData.targetOpacity = 0.95;
      mesh.userData.spin = rnd(-0.04, 0.04);
      B.add(mesh);
      CARD_MESHES.push(mesh);
    }

    // 主相框
    var frameGroup = new THREE.Group();
    var frameGeo = new THREE.PlaneGeometry(2.3, 2.98);
    var fA = new THREE.Mesh(frameGeo, new THREE.MeshBasicMaterial({
      map: PHOTOS[0].texFrame, transparent: true, opacity: 1, depthWrite: false
    }));
    var fB = new THREE.Mesh(frameGeo, new THREE.MeshBasicMaterial({
      map: PHOTOS[1 % PHOTOS.length].texFrame, transparent: true, opacity: 0, depthWrite: false
    }));
    fB.position.z = 0.002;
    frameGroup.add(fA); frameGroup.add(fB);
    frameGroup.position.set(0, 0, 2.2);
    B.add(frameGroup);
    BN.frameGroup = frameGroup;
    BN.frameA = fA;
    BN.frameB = fB;
    BN.frameDist = 6.6;
    BN.frameIdx = 0;
    BN.frameTimer = 0;
    BN.frameSwap = 0;

    // 相框后光晕
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: T.glow, color: 0xc98cff, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: 0.22
    }));
    halo.scale.set(6.5, 7.5, 1);
    halo.position.set(0, 0, 1.2);
    B.add(halo);
    BN.halo = halo;
  }

  function updateSceneBAnim(t, dt) {
    if (!B.visible || phase === 'transition') return;

    for (var i = 0; i < CARD_MESHES.length; i++) {
      var m = CARD_MESHES[i], ud = m.userData;
      m.material.opacity = lerp(m.material.opacity, ud.targetOpacity, 0.12);
      var bp = ud.base;
      m.position.set(
        lerp(m.position.x, bp.x + Math.sin(t * 0.34 + ud.phase) * ud.drift, 0.07),
        lerp(m.position.y, bp.y + Math.cos(t * 0.27 + ud.phase * 1.7) * ud.drift * 0.8, 0.07),
        lerp(m.position.z, bp.z + Math.sin(t * 0.21 + ud.phase * 2.2) * ud.drift, 0.07)
      );

      if (m === FOCUSED) {
        camera.getWorldDirection(tmpV);
        ud.targetPos.copy(camera.position).addScaledVector(tmpV, 4.1);
        m.position.lerp(ud.targetPos, 0.16);
        m.quaternion.slerp(camera.quaternion, 0.18);
        m.scale.lerp(focusScale, 0.14);
      } else {
        // 面向相机的浮动照片（带轻微错位角）
        tmpQ.copy(camera.quaternion).multiply(ud.offQ);
        m.quaternion.slerp(tmpQ, 0.09);
        var sc = ud.baseScale;
        m.scale.lerp(tmpScale.set(sc, sc, 1), 0.1);
      }
    }

    if (BN.frameGroup) {
      var fg = BN.frameGroup;
      fg.visible = !FOCUSED;
      var fwd = tmpV.copy(camera.position);
      camera.getWorldDirection(fwd);
      fg.position.copy(camera.position).addScaledVector(fwd, BN.frameDist || 6.6);
      fg.position.y += Math.sin(t * 0.45) * 0.06;
      fg.quaternion.copy(camera.quaternion);
      fg.rotateY(-0.1);
      fg.rotateX(Math.sin(t * 0.5) * 0.04);

      BN.frameTimer += dt;
      if (BN.frameTimer > 3.4 && BN.frameSwap <= 0) {
        BN.frameTimer = 0;
        BN.frameIdx = (BN.frameIdx + 1) % PHOTOS.length;
        BN.frameB.material.map = PHOTOS[BN.frameIdx].texFrame;
        BN.frameB.material.needsUpdate = true;
        BN.frameB.material.opacity = 0;
        BN.frameSwap = 1;
      }
      if (BN.frameSwap > 0) {
        BN.frameSwap = Math.max(0, BN.frameSwap - dt / 0.85);
        BN.frameB.material.opacity = 1 - BN.frameSwap;
        if (BN.frameSwap === 0) {
          var tmpM = BN.frameA;
          BN.frameA = BN.frameB;
          BN.frameB = tmpM;
          BN.frameA.material.opacity = 1;
          BN.frameB.material.opacity = 0;
        }
      }
    }

    if (BN.halo) BN.halo.material.opacity = 0.18 + Math.sin(t * 0.9) * 0.06;
    if (BN.dust) BN.dust.rotation.y = t * 0.008;
  }

  /* ---------------- 交互 ---------------- */
  var raycaster = new THREE.Raycaster();
  var mouseNDC = new THREE.Vector2();
  var camDir = new THREE.Vector3();
  var ptr = { down: false, x: 0, y: 0, moved: 0, t0: 0, pointers: {}, lastDist: 0 };

  function ndc(ev) {
    var r = renderer.domElement.getBoundingClientRect();
    mouseNDC.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    mouseNDC.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
  }

  function onDown(ev) {
    ptr.pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
    if (Object.keys(ptr.pointers).length === 2) {
      var keys = Object.keys(ptr.pointers);
      var p1 = ptr.pointers[keys[0]], p2 = ptr.pointers[keys[1]];
      ptr.lastDist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
    }
    if (!ptr.down) {
      ptr.down = true; ptr.x = ev.clientX; ptr.y = ev.clientY;
      ptr.moved = 0; ptr.t0 = performance.now();
    }
  }

  function onMove(ev) {
    if (ptr.pointers[ev.pointerId]) { ptr.pointers[ev.pointerId].x = ev.clientX; ptr.pointers[ev.pointerId].y = ev.clientY; }
    var keys = Object.keys(ptr.pointers);
    if (keys.length === 2) {
      var p1 = ptr.pointers[keys[0]], p2 = ptr.pointers[keys[1]];
      var dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      if (ptr.lastDist > 0 && phase === 'nebula') {
        view.tRadius = clamp(view.tRadius * (ptr.lastDist / Math.max(dist, 1)), 7, 22);
      }
      ptr.lastDist = dist;
      return;
    }
    if (!ptr.down) return;
    var dx = ev.clientX - ptr.x, dy = ev.clientY - ptr.y;
    ptr.moved += Math.abs(dx) + Math.abs(dy);
    ptr.x = ev.clientX; ptr.y = ev.clientY;
    if (ptr.moved < 6) return;
    view.dragging = true; view.freeLook = true;
    if (phase === 'snow') {
      view.dragYaw = clamp(view.dragYaw - dx * 0.0015, -0.4, 0.4);
      view.dragPitch = clamp(view.dragPitch + dy * 0.0012, -0.12, 0.2);
    } else if (phase === 'nebula') {
      view.tyaw -= dx * 0.0042;
      view.tpitch = clamp(view.tpitch + dy * 0.0032, -0.6, 0.6);
      hideHint();
    }
  }

  function onUp(ev) {
    delete ptr.pointers[ev.pointerId];
    if (Object.keys(ptr.pointers).length < 2) ptr.lastDist = 0;
    if (!ptr.down) return;
    ptr.down = false;
    view.dragging = false;
    if (ptr.moved < 10 && performance.now() - ptr.t0 < 520) handleTap(ev);
  }

  window.__taps = 0;
  function handleTap(ev) {
    window.__taps++;
    if (phase === 'snow') { startReading(); return; }
    if (phase !== 'nebula') return;
    // 取屏幕上离点击点最近的照片（比逐面片射线更稳）
    var best = null, bestD = 1e9;
    for (var i = 0; i < CARD_MESHES.length; i++) {
      var m = CARD_MESHES[i];
      var wp = m.getWorldPosition(tmpV);
      var pv = wp.clone().project(camera);
      if (pv.z > 1) continue;
      var sx = (pv.x + 1) * 0.5 * window.innerWidth;
      var sy = (1 - pv.y) * 0.5 * window.innerHeight;
      var d = Math.hypot(sx - ev.clientX, sy - ev.clientY);
      if (d < bestD) { bestD = d; best = m; }
    }
    if (best && bestD < 110) focusCard(best);
    else clearFocus();
  }

  function focusCard(card) {
    if (FOCUSED && FOCUSED !== card) FOCUSED.userData.targetOpacity = 0.9;
    FOCUSED = card;
    camera.getWorldDirection(camDir);
    var target = camera.position.clone().add(camDir.multiplyScalar(4.2));
    card.userData.targetPos = target;
    card.userData.targetQuat = camera.quaternion.clone();
    card.userData.targetOpacity = 1;
    CARD_MESHES.forEach(function (m) { if (m !== card) m.userData.targetOpacity = 0.1; });
    hideHint();
  }

  function clearFocus() {
    if (!FOCUSED) return;
    FOCUSED.userData.targetPos = FOCUSED.userData.base.clone();
    FOCUSED.userData.targetQuat = FOCUSED.userData.baseQuat.clone();
    FOCUSED = null;
    CARD_MESHES.forEach(function (m) { m.userData.targetOpacity = 0.95; });
  }

  function hideHint() {
    var el = document.getElementById('hint');
    if (el) el.classList.add('gone');
  }

  var dom = renderer.domElement;
  dom.style.touchAction = 'none';
  dom.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  dom.addEventListener('wheel', function (ev) {
    ev.preventDefault();
    if (phase !== 'nebula') return;
    view.tRadius = clamp(view.tRadius + ev.deltaY * 0.006, 7, 22);
  }, { passive: false });

  var btnEnter = document.getElementById('enterHint');
  if (btnEnter) btnEnter.addEventListener('click', function (e) { e.stopPropagation(); startReading(); });
  var btnBack = document.getElementById('btnBack');
  if (btnBack) btnBack.addEventListener('click', function (e) { e.stopPropagation(); beginBack(); });

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.fov = fitFov();
    camera.updateProjectionMatrix();
    if (BN.frameGroup) BN.frameDist = camera.aspect < 0.9 ? 9.4 : 6.6;
    renderer.setSize(window.innerWidth, window.innerHeight);
    var DPR_CAP = (window.innerWidth < 620) ? 1.35 : 1.6;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
  });

  window.__goto = function (name) {
    if (name === 'nebula') {
      if (!B.visible) { B.visible = true; resetCameraForB(); }
      A.visible = false; phase = 'nebula';
      setGroupOpacity(B, 1); setGroupOpacity(A, 1);
      B.scale.setScalar(1); A.scale.setScalar(1);
      view.yaw = view.tyaw; view.pitch = view.tpitch; view.radius = view.tRadius;
      setFlash(0); hideTitle(); syncUI('nebula');
    } else if (name === 'snow') {
      A.visible = true; B.visible = false; phase = 'snow'; autoTimer = 0;
      resetShots(); resetCameraForB();
      if (actAEl) { actAEl.style.opacity = '1'; actAEl.style.transform = ''; }
      if (stageEl) stageEl.style.opacity = '0';
      setFlash(0); setGroupOpacity(A, 1); syncUI('snow'); showTitle();
    }
  };

  /* ---------------- 状态 ---------------- */
  var view = { yaw: 0.3, pitch: 0.02, radius: 13.6, tyaw: 0.3, tpitch: 0.02, tRadius: 13.6,
               dragYaw: 0, dragPitch: 0, dragging: false, freeLook: false };
  var phase = 'snow';
  var transT = -1;
  var futureSwap = false;
  var t0 = 0;

  /* A 幕不再用 3D 组，这里放一个空壳兼容旧交互代码 */
  var A = {
    visible: true,
    scale: { setScalar: function () {} },
    traverse: function () {},
    get visible() { return this._v; },
    set visible(v) { this._v = v; }
  };

  function resetCameraForB() {
    view.yaw = 0.3; view.pitch = 0.02; view.radius = 13.6;
    view.tyaw = 0.3; view.tpitch = 0.02; view.tRadius = 13.6;
  }

  /* ---------------- A 幕：DOM 分层视差 ---------------- */
  var AIMG = window.AIMG || { iw: 2291, ih: 1214 };
  var actAEl = document.getElementById('actA');
  var sceneEl = document.getElementById('sceneLayers');
  var lyrFar = document.getElementById('lyrFar');
  var lyrMid = document.getElementById('lyrMid');
  var lyrNear = document.getElementById('lyrNear');
  var lyrBloom = document.getElementById('lyrBloom');
  var fxc = document.getElementById('fx');
  var fxg = fxc.getContext('2d');
  var SMALL = Math.min(window.innerWidth, window.innerHeight) < 620;
  var DPR = SMALL ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
  var mapInfo = { s: 1, dx: 0, dy: 0, dw: 0, dh: 0 };
  var OXP = 0.5;

  /* 单张底板 + 底部前景区：同几何裁剪出近景带，做双层视差（避免整层合成花屏） */
  (function () {
    if (!lyrFar) return;
    function syncMid() {
      if (lyrMid && !lyrMid.dataset.synced && lyrFar.naturalWidth) {
        lyrMid.dataset.synced = '1';
        lyrMid.src = lyrFar.src;
      }
      if (lyrFar.naturalWidth) { AIMG.iw = lyrFar.naturalWidth; AIMG.ih = lyrFar.naturalHeight; }
    }
    if (lyrFar.complete) syncMid(); else lyrFar.addEventListener('load', syncMid);
  })();

  function computeMap() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var portrait = vw / vh < 0.9;
    OXP = portrait ? 0.39 : 0.5;
    var iw = AIMG.iw, ih = AIMG.ih;
    var s = Math.max(vw / iw, vh / ih) * 1.06;
    var dw = iw * s, dh = ih * s;
    var dx = -(dw - vw) * OXP, dy = -(dh - vh) * 0.5;
    mapInfo = { s: s, dx: dx, dy: dy, dw: dw, dh: dh };
  }

  var warmEl = document.getElementById('warmSpots');
  var warmSpots = [];
  (function () {
    if (!warmEl) return;
    var defs = [
      { u: 0.185, v: 0.752, r: 0.27, cls: '', d: 5.2, dl: 0 },
      { u: 0.300, v: 0.700, r: 0.13, cls: '', d: 6.6, dl: 0.8 },
      { u: 0.545, v: 0.720, r: 0.10, cls: '', d: 7.1, dl: 1.4 },
      { u: 0.757, v: 0.760, r: 0.22, cls: '', d: 6.2, dl: 2.0 },
      { u: 0.372, v: 0.520, r: 0.62, cls: 'tree', d: 7.8, dl: 0 }
    ];
    for (var i = 0; i < defs.length; i++) {
      var el = document.createElement('i');
      el.className = 'sp ' + defs[i].cls;
      el.style.animation = 'breathe2 ' + defs[i].d + 's ease-in-out infinite ' + defs[i].dl + 's';
      warmEl.appendChild(el);
      warmSpots.push({ el: el, def: defs[i] });
    }
  })();

  function layoutWarm() {
    var mi = mapInfo;
    for (var i = 0; i < warmSpots.length; i++) {
      var s = warmSpots[i], d = s.def;
      var px = mi.dx + d.u * mi.dw;
      var py = mi.dy + d.v * mi.dh;
      var size = d.r * mi.dh;
      s.el.style.left = px + 'px';
      s.el.style.top = py + 'px';
      s.el.style.width = size + 'px';
      s.el.style.height = size + 'px';
    }
  }

  var SHOT_OX = { shotFlowers: 0.50, shotRose: 0.45, shotCabin: 0.62, shotCouple: 0.40, shotFoot: 0.55 };
  function applyShotOX() {
    var portrait = window.innerWidth / window.innerHeight < 0.9;
    for (var k in SHOT_OX) {
      var el = document.getElementById(k);
      if (el) el.style.setProperty('--ox', ((portrait ? SHOT_OX[k] : 0.5) * 100) + '%');
    }
  }

  function fxResize() {
    var vw = window.innerWidth, vh = window.innerHeight;
    fxc.width = Math.round(vw * DPR);
    fxc.height = Math.round(vh * DPR);
    fxg.setTransform(DPR, 0, 0, DPR, 0, 0);
    computeMap();
    initFlakes();
    layoutWarm();
    if (actAEl) actAEl.style.setProperty('--ox', (OXP * 100) + '%');
    var starX = mapInfo.dx + 0.38 * mapInfo.dw, starY = mapInfo.dy + 0.26 * mapInfo.dh;
    if (actAEl) actAEl.style.transformOrigin = starX + 'px ' + starY + 'px';
    if (starFlashEl) {
      var side = Math.max(window.innerWidth, window.innerHeight) * 1.6;
      starFlashEl.style.left = starX + 'px';
      starFlashEl.style.top = starY + 'px';
      starFlashEl.style.width = side + 'px';
      starFlashEl.style.height = side + 'px';
    }
    applyShotOX();
  }

  /* 粒子贴图 */
  function sprite(size, stops) {
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (var i = 0; i < stops.length; i++) gr.addColorStop(stops[i][0], stops[i][1]);
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    return c;
  }
  var SPR_SNOW = sprite(64, [[0, 'rgba(255,255,255,.92)'], [0.28, 'rgba(238,244,255,.5)'], [0.62, 'rgba(220,232,255,.14)'], [1, 'rgba(220,232,255,0)']]);
  var SPR_WARM = sprite(64, [[0, 'rgba(255,246,224,1)'], [0.3, 'rgba(255,208,150,.62)'], [0.62, 'rgba(255,170,110,.18)'], [1, 'rgba(255,150,90,0)']]);
  var SPR_PETAL = sprite(64, [[0, 'rgba(255,232,240,.95)'], [0.35, 'rgba(255,192,214,.6)'], [0.68, 'rgba(250,168,198,.18)'], [1, 'rgba(250,160,196,0)']]);

  var flakes = [];
  function initFlakes() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var n = vw < 640 ? 72 : 150;
    flakes = [];
    for (var i = 0; i < n; i++) {
      var z = Math.random();
      flakes.push({
        x: Math.random() * vw,
        y: Math.random() * vh,
        z: z,
        r: (0.9 + z * 3.4) * (vw < 640 ? 0.8 : 1),
        sp: (10 + z * 34),
        sw: (0.5 + z * 1.5),
        ph: Math.random() * 6.28,
        a: 0.28 + z * 0.5
      });
    }
  }

  /* 树上灯点的闪烁（按树在图中的位置换算到屏幕） */
  var twinkles = [];
  (function () {
    var U0 = 0.30, U1 = 0.452, V0 = 0.265, V1 = 0.72;
    for (var i = 0; i < 38; i++) {
      var v = V0 + Math.random() * (V1 - V0);
      var k = v / V1;
      var halfW = ((U1 - U0) / 2) * (0.15 + (1 - k) * 0.85);
      var uc = (U0 + U1) / 2 + (Math.random() * 2 - 1) * halfW;
      twinkles.push({ u: uc, v: v, s: 0.5 + Math.random() * 1.1, ph: Math.random() * 6.28, sp: 1.2 + Math.random() * 2.2 });
    }
  })();

  function drawFX(t, dt, warmFade) {
    var vw = window.innerWidth, vh = window.innerHeight;
    if (warmFade === undefined) warmFade = 1;
    fxg.clearRect(0, 0, vw, vh);
    fxg.globalCompositeOperation = 'lighter';

    var ax = xfU * vw, ay = xfV * vh;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.sp * dt * (1 + (1 - f.z) * 0.15);
      f.x += Math.sin(t * 0.55 + f.ph) * f.sw * dt * 12 + 6 * dt * (0.3 + f.z);
      /* 第一段转场：雪花朝树灯缓缓汇聚、绕光旋转 */
      if (xfOn > 0.04 && xfKind === 'gold') {
        var ggx = ax - f.x, ggy = ay - f.y;
        var gd = Math.sqrt(ggx * ggx + ggy * ggy) + 90;
        var gf = xfOn * 0.9 * dt * (9000 / (gd * gd)) * 60;
        var sw2 = Math.sin(t * 1.9 + f.ph) * 0.55;
        f.x += (ggx / gd + -ggy / gd * sw2) * gf;
        f.y += (ggy / gd + ggx / gd * sw2) * gf;
      }
      if (f.y > vh + 12) { f.y = -12; f.x = Math.random() * vw; }
      if (f.x > vw + 12) f.x = -12;
      if (f.x < -12) f.x = vw + 12;
      var r = f.r * (1 + 0.06 * Math.sin(t * 1.4 + f.ph));
      fxg.globalAlpha = f.a * (1 - 0.35 * xfOn * (xfKind === 'gold' ? 1 : 0));
      fxg.drawImage(SPR_SNOW, f.x - r, f.y - r, r * 2, r * 2);
    }

    /* 第二段：淡粉花瓣从花心散开 */
    if (xfOn > 0.05 && xfKind === 'pink') {
      for (var pi2 = 0; pi2 < 16; pi2++) {
        var pa = pi2 * 2.399 + t * 0.25;
        var pd = xfOn * Math.min(vw, vh) * (0.10 + ((pi2 * 37) % 100) / 100 * 0.42);
        var px = ax + Math.cos(pa) * pd, py = ay + Math.sin(pa * 0.9) * pd * 0.7 - xfOn * 12;
        fxg.globalAlpha = xfOn * (0.32 + 0.28 * Math.sin(t * 3 + pi2));
        fxg.drawImage(SPR_PETAL, px - 7, py - 7, 14, 14);
      }
    }

    /* 第四段：极光里缓慢上升的光尘 */
    if (xfOn > 0.05 && (xfKind === 'aurora' || xfKind === 'soft')) {
      for (var di = 0; di < 22; di++) {
        var dx3 = (ax - vw * 0.45) + ((di * 73) % 100) / 100 * vw * 0.9;
        var dy3 = ay + vh * 0.22 - ((t * (6 + (di % 5) * 2.6) + di * 53) % (vh * 0.6));
        fxg.globalAlpha = xfOn * (0.18 + 0.22 * Math.sin(t * 1.6 + di));
        fxg.drawImage(SPR_WARM, dx3 - 9, dy3 - 9, 18, 18);
      }
    }

    var mi = mapInfo;
    for (var j = 0; j < twinkles.length; j++) {
      var w = twinkles[j];
      var sx = mi.dx + w.u * mi.dw;
      var sy = mi.dy + w.v * mi.dh;
      var k = 0.55 + 0.45 * Math.sin(t * w.sp + w.ph);
      var rr = w.s * 5 * (0.85 + k * 0.35);
      fxg.globalAlpha = (0.22 + k * 0.5) * warmFade;
      fxg.drawImage(SPR_WARM, sx - rr, sy - rr, rr * 2, rr * 2);
    }
    /* A → B：雪花变星点，向画面中心汇聚 */
    if (shiftOn > 0.02) {
      var cx = vw * 0.5, cy = vh * 0.46;
      for (var qi = 0; qi < 46; qi++) {
        var qq = ((qi * 41) % 100) / 100;
        var qa = qi * 2.399, qd0 = Math.min(vw, vh) * (0.62 - 0.5 * shiftP) * (0.55 + qq * 0.6);
        var qpx = cx + Math.cos(qa) * qd0 * 1.25, qpy = cy + Math.sin(qa) * qd0 * 0.78;
        var qr = 2.2 + qq * 2.4;
        fxg.globalAlpha = shiftOn * (0.35 + 0.55 * qq) * (1 - shiftP * 0.35);
        fxg.drawImage(SPR_WARM, qpx - qr, qpy - qr, qr * 2, qr * 2);
      }
    }
    fxg.globalAlpha = 1;
    fxg.globalCompositeOperation = 'source-over';
  }

  /* ================= A 幕 v3：一朵花 → 五千朵 → 唯一红玫瑰 → 花瓣 → 木屋 → 双人 → 脚印 ================= */
  var starFlashEl = document.getElementById('starflash');
  var tintEl = document.getElementById('xfTint');
  var shiftEl = document.getElementById('starshift');
  var cutEl = document.getElementById('cutflash');
  var xfKind = '', xfP = 0, xfU = 0.5, xfV = 0.5, xfOn = 0;
  var shiftOn = 0, shiftP = 0;

  var EF = function (x) { x = clamp(x, 0, 1); return 0.5 - 0.5 * Math.cos(Math.PI * x); };
  var SS = function (x, a, b) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  /* 每段：出现 a、淡入 fi、退出 b、淡出 fo（时间单位=旁白秒） */
  var SC = [
    { id: 'base',     a: -0.40, b: 0.28, fi: 0.01, fo: 0.24 },   /* v8 前：原始圣诞树全景 */
    { id: 'shotField',a: 0.00,  b: 4.24, fi: 0.26, fo: 0.58 },   /* 一 · 五千朵白玫瑰 0–4.09 */
    { id: 'shotRose', a: 3.60,  b: 8.44, fi: 0.50, fo: 0.28 },   /* 二 · 唯一红玫瑰 4.09–8.21 */
    { id: 'shotCabin',a: 8.18,  b: 10.45,fi: 0.26, fo: 0.34 },   /* 三 · 雪夜木屋与圣诞树 8.21–10.65 */
    { id: 'shotTree', a: 10.12, b: 12.57,fi: 0.44, fo: 0.36 },   /* 四 · 圣诞树细节 10.65–12.57 */
    { id: 'shotPath', a: 12.22, b: 15.93,fi: 0.34, fo: 0.40 },   /* 五 · 雪林小径 12.57–15.93 */
    { id: 'shotGaze', a: 15.55, b: 18.25,fi: 0.33, fo: 0.36 },   /* 六 · 两个人的相遇 15.93–18.25 */
    { id: 'shotHands',a: 17.88, b: 20.10,fi: 0.38, fo: 0.30 },   /* 七上 · 十指相扣 18.25–20.0 */
    { id: 'shotHands2',a:19.95, b: 21.45,fi: 0.34, fo: 0.30 },   /* 七下 · 俯拍 20.0–21.72 */
    { id: 'shotRoom', a: 21.40, b: 24.45,fi: 0.34, fo: 0.34 },   /* 八 · 木屋室内 21.72–24.45 */
    { id: 'shotHug',  a: 24.10, b: 27.60,fi: 0.33, fo: 0 }      /* 九 · 相拥收束 24.45–25.956 */
  ];

  /* 每个镜头的“摄影机”关键帧：[场景内秒, 缩放, 横移, 纵移] */
  var KFS = {
    base:       [[0, 1.00, 0, 0], [1.35, 1.05, 0, -0.004]],
    shotField:  [[0, 1.10, 0, 0.012], [1.20, 1.02, 0, 0], [4.10, 1.16, 0, 0.018]],
    shotRose:   [[0, 1.16, 0, 0.014], [1.60, 1.02, 0, 0], [4.30, 1.14, 0, 0.010], [4.86, 1.08, -0.245, -0.030]],
    shotCabin:  [[0, 1.06, 0, 0], [1.20, 1.00, 0, 0], [2.60, 1.10, 0, 0.008]],
    shotTree:   [[0, 1.14, -0.004, 0.008], [1.20, 1.02, 0, 0], [2.60, 1.12, -0.002, 0.006]],
    shotPath:   [[0, 1.12, 0, 0.010], [1.40, 1.00, 0, 0], [3.80, 1.14, 0, 0.014]],
    shotGaze:   [[0, 1.14, 0, 0.008], [1.20, 1.00, 0, 0], [2.80, 1.10, 0, 0.004]],
    shotHands:  [[0, 1.02, 0, -0.014], [1.60, 1.00, 0, -0.008]],
    shotHands2: [[0, 1.05, 0, -0.012], [1.50, 1.00, 0, -0.006]],
    shotRoom:   [[0, 1.04, 0.004, 0.004], [1.60, 1.00, 0, 0], [3.20, 1.06, 0.002, 0.008]],
    shotHug:    [[0, 1.16, 0, 0.008], [1.60, 1.04, 0, 0.002], [3.20, 1.10, 0, 0.004]]
  };

  var SC_EL = {};
  for (var sci = 0; sci < SC.length; sci++) {
    SC_EL[SC[sci].id] = (SC[sci].id === 'base') ? document.getElementById('sceneLayers') : document.getElementById('shot' + SC[sci].id.replace('shot', ''));
  }
  function sceneElOf(sc) { return sc.id === 'base' ? sceneEl : document.getElementById(sc.id); }

  function kf(id, lt) {
    var arr = KFS[id];
    if (!arr) return { s: 1, x: 0, y: 0 };
    var i = 0;
    for (; i < arr.length - 1; i++) if (lt < arr[i + 1][0]) break;
    var a = arr[i], b = arr[Math.min(i + 1, arr.length - 1)];
    var k = (b[0] > a[0]) ? EF((lt - a[0]) / (b[0] - a[0])) : 0;
    return { s: a[1] + (b[1] - a[1]) * k, x: a[2] + (b[2] - a[2]) * k, y: a[3] + (b[3] - a[3]) * k };
  }
  function sceneW(sc, tt) {
    if (tt < sc.a || tt > sc.b) return 0;
    var inK = sc.fi > 0 ? SS(tt, sc.a, sc.a + sc.fi) : 1;
    var outK = sc.fo > 0 ? Math.pow(1 - SS(tt, sc.b - sc.fo, sc.b), sc.oexp || 1) : 1;
    return inK * outK;
  }

  /* 花瓣（v8.2）：红玫瑰上轻轻脱落 → 前景自然掠过 → 离场，全部由音频时间决定 */
  var petalEl = document.getElementById('petalFly');
  var petalEl2 = document.getElementById('petalFly2');
  var petalEl3 = document.getElementById('petalFly3');
  var softVeilEl = document.getElementById('softVeil');

  function sm(x, a, b) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

  /* 每片返回：on / cx,cy(0-1) / size(占短边比例) / rot / flip / blur / op */
  function petalOne(i, tt) {
    if (i === 0) {
      /* 一、从红玫瑰花心边缘脱落，缓慢向下飘 */
      if (tt >= 7.68 && tt < 8.16) {
        var k = sm(tt, 7.68, 8.16);
        return { on: 1, cx: 0.548 + 0.013 * k + 0.005 * Math.sin(k * 3.6), cy: 0.436 + 0.050 * k,
                 size: 0.095 + 0.052 * k, rot: -10 + 20 * k, flip: 1, blur: 0.15 * k, op: 0.26 + 0.36 * k };
      }
      if (tt >= 8.16 && tt < 8.95) {
        var k2 = (tt - 8.16) / 0.79;
        return { on: 1, cx: 0.561 + 0.068 * k2 + 0.011 * Math.sin(k2 * 5.2), cy: 0.486 + 0.126 * k2,
                 size: 0.147 + 0.080 * k2, rot: 10 + 50 * k2, flip: 1,
                 blur: 0.5 + 1.5 * k2, op: 0.58 * (1 - sm(k2, 0.42, 1)) };
      }
      return { on: 0 };
    }
    if (i === 1) {
      /* 二、前景花瓣从画面右上斜向左下掠过镜头，近镜头处虚化 */
      if (tt >= 8.24 && tt < 8.92) {
        var b = sm(tt, 8.24, 8.91);
        return { on: 1, cx: 0.95 - 0.21 * b + 0.014 * Math.sin(b * 5.8), cy: 0.23 + 0.42 * b,
                 size: 0.22 + 0.12 * b, rot: 22 + 40 * b, flip: 0.88 + 0.26 * b,
                 blur: 0.6 + 1.8 * b, op: 0.46 * Math.sin(Math.min(b * 1.18, 1) * Math.PI) };
      }
      return { on: 0 };
    }
    /* 三、更近的一层大花瓣从左侧横过，重度虚化，只做空间纵深 */
    if (tt >= 8.44 && tt < 9.18) {
      var c = sm(tt, 8.44, 9.17);
      return { on: 1, cx: 0.06 + 0.26 * c, cy: 0.88 + 0.12 * c,
               size: 0.42 + 0.26 * c, rot: -14 - 30 * c, flip: 1.10 - 0.18 * c,
               blur: 1.6 + 2.4 * c, op: 0.32 * Math.sin(Math.min(c * 1.12, 1) * Math.PI) };
    }
    return { on: 0 };
  }

  function updateActA(t, dt, tt) {
    if (tt === undefined) tt = 0;
    var vw = window.innerWidth, vh = window.innerHeight;
    var amp = Math.min(vw, vh) * 0.02;
    var drag = view.dragYaw * 40 + view.dragPitch * 12;
    var sway = Math.sin(t * 0.045) * amp;
    var sway2 = Math.sin(t * 0.031 + 1.2) * amp * 0.6;

    if (SMALL) {
      lyrFar.style.transform = 'none';
      lyrMid.style.display = 'none';
      lyrNear.style.transform = 'none';
      lyrBloom.style.transform = 'none';
    } else {
      lyrFar.style.transform = 'translate3d(' + (sway * 0.30 + drag * 0.30) + 'px,' + (sway2 * 0.20) + 'px,0)';
      lyrMid.style.transform = 'translate3d(' + (sway * 0.58 + drag * 0.58) + 'px,' + (sway2 * 0.32) + 'px,0)';
      lyrNear.style.transform = 'translate3d(' + (sway * 0.94 + drag * 0.94) + 'px,' + (sway2 * 0.50) + 'px,0)';
      lyrBloom.style.transform = 'translate3d(' + (sway * 0.58 + drag * 0.58 + 1) + 'px,' + (sway2 * 0.32) + 'px,0)';
    }

    /* ---------- v8：九幕，按人声时间轴逐段揭示 ---------- */
    var damp = SMALL ? 0.72 : 1;

    var wA = [], sumW = 0;
    for (var si = 0; si < SC.length; si++) {
      var wv = sceneW(SC[si], tt);
      wA.push(wv); sumW += wv;
    }
    var wGaze = wA[SC.map(function (x) { return x.id; }).indexOf('shotGaze')] || 0;
    var wHug = wA[SC.map(function (x) { return x.id; }).indexOf('shotHug')] || 0;
    var norm = (sumW > 1.0001) ? (1 / sumW) : 1;   /* 同一时刻最多一个主画面，交叉时不叠加过亮 */

    for (var si2 = 0; si2 < SC.length; si2++) {
      var sc = SC[si2], el = sceneElOf(sc), w = wA[si2] * norm;
      if (!el) continue;
      if (w < 0.012) { el.style.opacity = '0'; continue; }
      el.style.opacity = String(w);
      if (sc.id === 'base') continue;               /* 底板另有视差处理 */
      var lt = tt - sc.a;
      var c = kf(sc.id, lt);
      el.style.transform = 'translate3d(' + (c.x * vw * damp).toFixed(1) + 'px,' +
        (c.y * vh * damp).toFixed(1) + 'px,0) scale(' + (1 + (c.s - 1) * damp).toFixed(4) + ')';
    }

    /* 底板（圣诞树）：点击前固定显示，开场 0.25s 内柔化退到花海 */
    var baseW = wA[0] * norm;
    if (sceneEl) {
      var c0 = kf('base', tt + 0.4);
      sceneEl.style.opacity = String(baseW);
      var swayA = Math.sin(t * 0.05) * 3 + view.dragYaw * 12;
      var swayB = Math.sin(t * 0.034 + 1.1) * 2;
      sceneEl.style.transform = 'translate3d(' + (swayA + c0.x * vw * damp).toFixed(1) + 'px,' +
        (swayB + c0.y * vh * damp).toFixed(1) + 'px,0) scale(' + (1 + (c0.s - 1) * damp).toFixed(4) + ')';
    }
    if (warmEl) warmEl.style.opacity = String(clamp(baseW, 0, 1));

    /* 竖屏十指相扣：沿交扣处横移，让两段像同一次握手的连续特写 */
    if (SMALL && SC_EL.shotHands2) {
      var hImg = SC_EL.shotHands2.querySelector('.pt');
      if (hImg) {
        var hk = EF(clamp((tt - 20.05) / 1.60, 0, 1));
        hImg.style.objectPosition = (44 + 9 * hk).toFixed(1) + '% 50%';
      }
    }

    /* 竖屏「木屋室内」：镜头沿窗台横移，先树与壁炉，再落到双杯（横屏整幅不动） */
    if (SMALL && SC_EL.shotRoom) {
      var roomImg = SC_EL.shotRoom.querySelector('.pt');
      if (roomImg) {
        var rk = EF(clamp((tt - 21.45) / 2.85, 0, 1));
        roomImg.style.objectPosition = (12 + 58 * rk).toFixed(1) + '% 50%';
      }
    }

    /* 花瓣：三片各自按时间函数推进，不做全屏放大遮罩 */
    var vmin = Math.min(vw, vh);
    var pEls = [petalEl, petalEl2, petalEl3];
    for (var pi = 0; pi < pEls.length; pi++) {
      var pe = pEls[pi]; if (!pe) continue;
      var pp = petalOne(pi, tt);
      if (!pp.on || pp.op <= 0.001) {
        if (pe.style.opacity !== '0') pe.style.opacity = '0';
        if (pe.style.width !== '10px') { pe.style.width = '10px'; pe.style.transform = 'translate(-50%,-50%)'; pe.style.filter = 'none'; }
        continue;
      }
      pe.style.opacity = String(clamp(pp.op, 0, 1));
      pe.style.width = (vmin * pp.size).toFixed(1) + 'px';
      pe.style.left = (pp.cx * 100).toFixed(2) + '%';
      pe.style.top = (pp.cy * 100).toFixed(2) + '%';
      pe.style.transform = 'translate(-50%,-50%) rotate(' + pp.rot.toFixed(1) + 'deg) scaleX(' + pp.flip.toFixed(2) + ')';
      var bq = pp.blur > 0.2 ? Math.round(pp.blur * 4) / 4 : 0;
      var fstr = bq > 0 ? 'blur(' + bq + 'px)' : 'none';
      if (pe.__f !== fstr) { pe.__f = fstr; pe.style.filter = fstr; }
    }

    /* 两处色彩呼应：红玫瑰的朱红 → 木屋窗光暖金；室内暖光 → 相拥的暖背光 */
    var redToWarm = SS(tt, 8.02, 8.30) * (1 - SS(tt, 8.52, 9.00));
    var roomToHug = SS(tt, 24.00, 24.42) * (1 - SS(tt, 24.70, 25.20));
    if (starFlashEl) {
      if (roomToHug > 0.02) {
        var side = Math.max(vw, vh) * 1.5;
        starFlashEl.style.width = side + 'px';
        starFlashEl.style.height = side + 'px';
        starFlashEl.style.left = (vw * 0.55) + 'px';
        starFlashEl.style.top = (vh * 0.52) + 'px';
        starFlashEl.style.background = 'radial-gradient(circle,rgba(255,224,178,.85) 0%,rgba(255,196,132,.42) 26%,rgba(255,168,104,.12) 50%,rgba(255,160,100,0) 70%)';
        starFlashEl.style.opacity = String(roomToHug * 0.40);
        starFlashEl.style.transform = 'translate(-50%,-50%) scale(' + (0.64 + 0.26 * roomToHug).toFixed(2) + ')';
      } else if (tt > 25.2 || tt < 24.0) {
        starFlashEl.style.opacity = '0';
      }
    }
    if (tintEl) {
      if (redToWarm > 0.02) {
        tintEl.style.background = 'radial-gradient(circle at 54% 52%, rgba(198,52,62,.42), rgba(176,62,52,.12) 44%, rgba(150,44,40,0) 74%)';
        tintEl.style.opacity = String(redToWarm * 0.42);
      } else if (roomToHug > 0.02) {
        tintEl.style.background = 'radial-gradient(circle at 52% 48%, rgba(255,206,150,.45), rgba(255,180,120,.12) 46%, rgba(255,170,110,0) 72%)';
        tintEl.style.opacity = String(roomToHug * 0.45);
      } else {
        tintEl.style.opacity = '0';
      }
    }
    xfOn = 0; xfKind = ''; xfP = 0;

    /* 人物镜头：环境占比更高、面部对比度略降，注意力落在关系上 */
    if (softVeilEl) {
      var veilW = clamp(Math.max(wGaze, wHug) * norm, 0, 1);
      softVeilEl.style.opacity = String(veilW);
    }

    lyrBloom.style.opacity = String(0.58 + Math.sin(t * 0.5) * 0.06);

    drawFX(t, dt, clamp(baseW, 0, 1));
  }

  /* ---------------- 独白（跟音频时间轴走） ---------------- */
  var MONO = window.MONO || [];
  var monoEl = document.getElementById('mono');
  var monoScrimEl = document.getElementById('monoScrim');
  var sentEls = [], clauseEls = [];
  var monoIdx = -1;
  var readT = 0;
  var readingStartT = -1;
  var titleOut = false;

  (function buildMono() {
    if (!monoEl) return;
    for (var i = 0; i < MONO.length; i++) {
      var s = document.createElement('div');
      s.className = 'msent';
      var row = [], cs = MONO[i].c || [];
      for (var j = 0; j < cs.length; j++) {
        var d = document.createElement('div');
        d.className = 'mclause';
        d.textContent = cs[j].x;
        s.appendChild(d); row.push(d);
      }
      monoEl.appendChild(s); sentEls.push(s); clauseEls.push(row);
    }
  })();

  function syncMono(ct) {
    var S = -1;
    for (var i = 0; i < MONO.length; i++) {
      if (ct >= MONO[i].c[0].t - 0.15) S = i;
    }
    /* 一句讲完就收，不再把上一句拖到下一镜里 */
    if (S >= 0 && MONO[S] && MONO[S].e !== undefined && ct > MONO[S].e + 0.32) S = -1;
    monoIdx = S;
    if (monoScrimEl) monoScrimEl.style.opacity = (S >= 0) ? '1' : '0';
    for (var i = 0; i < sentEls.length; i++) {
      var on = (i === S);
      sentEls[i].style.opacity = on ? '1' : '0';
      sentEls[i].style.transform = on ? 'translateY(0)' : (i < S ? 'translateY(-16px)' : 'translateY(18px)');
      var cs = MONO[i].c || [];
      var lastVis = -1;
      for (var jj = 0; jj < cs.length; jj++) if (on && ct >= cs[jj].t - 0.10) lastVis = jj;
      for (var j = 0; j < cs.length; j++) {
        var vis = on && ct >= cs[j].t - 0.10;
        /* 当前句 1.0；紧邻上一句 0.5；更早的 0.26 —— 不滞留，但留诗句层次 */
        var lv = 1;
        if (vis) { if (lastVis - j === 1) lv = 0.5; else if (lastVis - j > 1) lv = 0.26; }
        clauseEls[i][j].style.opacity = vis ? String(lv) : '0';
        clauseEls[i][j].style.transform = vis ? 'translateY(0)' : 'translateY(12px)';
        clauseEls[i][j].style.filter = vis ? 'blur(0)' : 'blur(5px)';
      }
    }
  }

  function resetShots() {
    var els = document.querySelectorAll('.shot');
    for (var i = 0; i < els.length; i++) {
      els[i].style.opacity = '0';
      els[i].style.transform = '';
    }
    if (sceneEl) { sceneEl.style.opacity = '1'; sceneEl.style.transform = ''; }
    if (starFlashEl) starFlashEl.style.opacity = '0';
    if (tintEl) tintEl.style.opacity = '0';
    if (petalEl) petalEl.style.opacity = '0';
    if (petalEl2) petalEl2.style.opacity = '0';
    if (petalEl3) petalEl3.style.opacity = '0';
    if (softVeilEl) softVeilEl.style.opacity = '0';
    if (shiftEl) shiftEl.style.opacity = '0';
    setFlash(0);
  }

  function startReading() {
    resetShots();
    if (phase !== 'snow') return;
    phase = 'reading'; readT = 0; monoIdx = -1; titleOut = false; readingStartT = -1;
    hideEnter();
    startAudio();
    syncMono(0);
    if (skipBtn) skipBtn.classList.toggle('show', replayMode);
  }

  function fadeTitle() {
    var el = document.getElementById('title');
    if (!el || titleOut) return;
    titleOut = true;
    el.style.transition = 'opacity 1.35s ease, transform 1.35s ease';
    el.style.opacity = '0';
    el.style.transform = 'translateY(-10px)';
  }

  function readClock(dt) {
    if (voiceEl) {
      var vt = voiceEl.currentTime || 0;
      if (voiceEl.ended) {
        /* 旁白播完：时钟继续走，才能触发 A→B 转场 */
        readT += dt; return readT;
      }
      if (voiceEl.paused) {
        /* 用户暂停：画面冻在当前这一帧，既不前进也不跳帧 */
        return readT;
      }
      if (vt > 0.08) { readT = vt; return vt; }   /* 播放中：音频是唯一基准 */
    }
    readT += dt;
    return readT;
  }

  function monoEnd() {
    return MONO.length ? MONO[MONO.length - 1].e : 26;
  }

  /* ---------------- 转场 ---------------- */
  var flashEl = document.getElementById('flash');
  var stageEl = document.getElementById('stage');
  if (stageEl) stageEl.style.pointerEvents = 'none';
  function setFlash(v) { if (flashEl) flashEl.style.opacity = String(clamp(v, 0, 1)); }

  function beginTransition() {
    if (phase !== 'snow' && phase !== 'reading') return;
    /* JS 逐帧控制透明度时关掉 CSS transition，否则两套补间互相追赶 */
    if (actAEl) actAEl.style.transition = 'none';
    if (stageEl) stageEl.style.transition = 'none';
    phase = 'transition'; transT = 0; futureSwap = true;
    hideTitle(); hideEnter(); hideMono();
    if (skipBtn) skipBtn.classList.remove('show');
  }

  function beginBack() {
    if (phase !== 'nebula') return;
    if (actAEl) actAEl.style.transition = 'none';
    if (stageEl) stageEl.style.transition = 'none';
    /* 关键：交接前把 A 幕复位到"未开始时"的干净状态，
       否则淡入的是上一轮结尾冻结的残帧（相拥画面），看起来就是闪了一下 */
    hideMono(); hideTitle();
    resetShots();
    if (softVeilEl) softVeilEl.style.opacity = '0';
    if (actAEl) { actAEl.style.opacity = '0'; actAEl.style.transform = ''; }
    if (stageEl) stageEl.style.opacity = '1';
    phase = 'transition'; transT = 0; futureSwap = false;
  }

  function hideTitle() {
    var el = document.getElementById('title');
    if (!el) return;
    el.style.transition = 'none';
    el.style.opacity = '0';
    el.classList.remove('in');
    el.classList.add('gone');
  }
  function showTitle() {
    var el = document.getElementById('title');
    if (!el) return;
    el.classList.remove('gone');
    el.classList.add('in');
    el.style.transition = 'opacity 1.6s ease, transform 1.6s ease';
    el.style.opacity = '';
    el.style.transform = '';
    titleOut = false;
  }
  function hideEnter() {
    var h = document.getElementById('enterHint');
    if (h) h.classList.add('gone');
  }
  function hideMono() {
    for (var k = 0; k < sentEls.length; k++) {
      sentEls[k].style.opacity = '0';
      var cs = MONO[k].c || [];
      for (var j = 0; j < cs.length; j++) clauseEls[k][j].style.opacity = '0';
    }
    monoIdx = -1;
    if (monoScrimEl) monoScrimEl.style.opacity = '0';
  }

  function syncUI(p) {
    var hint = document.getElementById('hint');
    var back = document.getElementById('btnBack');
    var enter = document.getElementById('enterHint');
    var snd = document.getElementById('snd');
    if (p === 'nebula') {
      if (hint) hint.textContent = '拖动旋转 · 滚轮缩放 · 点一张照片看大图';
      if (back) back.classList.add('show');
      if (hint) { hint.classList.remove('gone'); hint.classList.add('show'); }
      if (enter) enter.classList.add('gone');
      if (snd) snd.classList.add('show');
    } else {
      if (back) back.classList.remove('show');
      if (hint) { hint.classList.remove('show'); hint.classList.remove('gone'); }
      if (enter) enter.classList.remove('gone');
      if (snd) snd.classList.add('show');
    }
  }

  /* ---------------- 声音：人声独白 + B 幕氛围乐 ---------------- */
  var voiceEl = null;
  var bgmEl = null;
  var audioOn = false;

  function startAudio() {
    if (!voiceEl && window.VOICE) {
      voiceEl = new Audio(window.VOICE);
      voiceEl.preload = 'auto';
      voiceEl.volume = 1.0;
    }
    if (voiceEl) {
      try { if (voiceEl.ended || voiceEl.currentTime > 0.3) voiceEl.currentTime = 0; } catch (e) {}
      voiceEl.play().catch(function () {});
    }
    if (!bgmEl && window.AURAUDIO) {
      bgmEl = new Audio(window.AURAUDIO);
      bgmEl.loop = true;
      bgmEl.volume = 0.0;
    }
    audioOn = true;
    var snd = document.getElementById('snd');
    if (snd) snd.classList.add('on');
  }

  function fadeBgm(to, dur) {
    if (!bgmEl) return;
    var from = bgmEl.volume, n = 0, steps = Math.max(1, Math.round(dur * 10));
    var iv = setInterval(function () {
      n++; bgmEl.volume = clamp(from + (to - from) * (n / steps), 0, 1);
      if (n >= steps) clearInterval(iv);
    }, 100);
  }

  /* A 幕人声（含它自带的歌）一直放到自然结束，B 幕音乐在转场时淡入，形成交叉 */
  function toBgm() {
    if (bgmEl) { bgmEl.play().catch(function () {}); fadeBgm(0.34, 3.6); }
  }

  var sndBtn = document.getElementById('snd');
  if (sndBtn) {
    sndBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!voiceEl && !bgmEl) { startAudio(); return; }
      if (audioOn) {
        if (voiceEl) voiceEl.pause();
        if (bgmEl) bgmEl.pause();
        audioOn = false; sndBtn.classList.remove('on');
      } else {
        if (voiceEl && phase !== 'nebula') voiceEl.play().catch(function () {});
        if (bgmEl) bgmEl.play().catch(function () {});
        audioOn = true; sndBtn.classList.add('on');
      }
    });
  }

  var tmpScale = new THREE.Vector3(1, 1, 1);
  var focusScale = new THREE.Vector3(1.7, 1.7, 1);
  var tmpQ = new THREE.Quaternion();
  var tmpV = new THREE.Vector3();

  /* ---------------- 相机 B ---------------- */
  function updateCameraB(t) {
    view.yaw = lerp(view.yaw, view.tyaw, 0.055);
    view.pitch = lerp(view.pitch, view.tpitch, 0.055);
    view.radius = lerp(view.radius, view.tRadius, 0.055);
    var horiz = Math.cos(view.pitch) * view.radius;
    camera.position.set(Math.sin(view.yaw) * horiz, Math.sin(view.pitch) * view.radius, Math.cos(view.yaw) * horiz);
    camera.lookAt(0, 0, 1.2);
  }

  /* ---------------- 主循环 ---------------- */
  var lastT = 0;
  function frameLoop() {
    var now = performance.now() / 1000;
    var dt = lastT ? Math.min(now - lastT, 0.06) : 0.016;
    lastT = now;
    t0 = t0 || now;
    var t = now - t0;

    if (phase === 'snow' || phase === 'reading') {
      if (phase === 'reading' && readingStartT < 0) readingStartT = t;
      if (phase === 'reading') {
        if (readingStartT < 0) readingStartT = t;
        var ct = readClock(dt);
        updateActA(t, dt, ct);
        syncMono(ct);
        if (ct > 1.35) fadeTitle();
        if (ct > monoEnd() + 0.85) beginTransition();
      } else {
        updateActA(t, dt, 0);
      }
    } else if (phase === 'transition') {
      transT += dt / 1.75;      /* A→B 放慢：五段式展开 */
      var p = clamp(transT, 0, 1);
      var s2 = function (x, a, b) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

      if (futureSwap) {
        if (p > 0.40 && !B.visible) { B.visible = true; resetCameraForB(); }
        /* 1 雪地微光 → 2 光点汇聚 → 3 变星点 → 4 星海展开 → 5 稳定 */
        if (actAEl) actAEl.style.opacity = String(1 - s2(p, 0.30, 0.76));
        if (stageEl) stageEl.style.opacity = String(s2(p, 0.46, 0.88));
        var pf = 1 - s2(p, 0.12, 0.52);
        if (petalEl) petalEl.style.opacity = String(pf);
        if (petalEl2) petalEl2.style.opacity = String(pf);
        if (petalEl3) petalEl3.style.opacity = String(pf);
        B.scale.setScalar(0.70 + 0.30 * easeOutCubic(s2(p, 0.42, 1)));
        shiftOn = Math.pow(s2(p, 0.10, 0.50), 0.8) * (1 - s2(p, 0.72, 0.98));
        shiftP = p;
        if (shiftEl) {
          var wy = 78 - 30 * s2(p, 0.04, 0.70);
          var a1 = 0.55 * (1 - s2(p, 0.55, 0.92));
          var a2 = 0.30 * s2(p, 0.18, 0.55);
          var a3 = 0.42 * s2(p, 0.34, 0.80);
          shiftEl.style.background = 'radial-gradient(circle at 50% ' + wy.toFixed(1) + '%, rgba(255,242,218,' +
            (0.85 * shiftOn).toFixed(3) + ') 0%, rgba(198,214,255,' + a2.toFixed(3) + ') 24%, rgba(58,72,150,' +
            a3.toFixed(3) + ') 56%, rgba(5,7,22,0) 84%)';
          shiftEl.style.opacity = String(Math.max(a1, shiftOn * 0.9));
        }
        setFlash(0);
        updateCameraB(t);
      } else {
        if (p > 0.02) B.visible = true;
        /* 两幕严格互补：A 幕每升一点，B 幕就退一点，总和恒为 1，不会黑也不会白闪 */
        var backIn = s2(p, 0.04, 0.58);
        if (actAEl) actAEl.style.opacity = String(backIn);
        if (stageEl) stageEl.style.opacity = String(1 - backIn);
        B.scale.setScalar(1 - 0.30 * easeOutCubic(s2(p, 0.0, 0.55)));
        shiftOn = Math.pow(s2(p, 0.0, 0.40), 0.8) * (1 - s2(p, 0.44, 0.86)) * 0.7;
        shiftP = p;
        if (shiftEl) {
          var wy2 = 50 + 30 * s2(p, 0.10, 0.80);
          shiftEl.style.background = 'radial-gradient(circle at 50% ' + wy2.toFixed(1) + '%, rgba(255,240,212,' +
            (0.7 * shiftOn).toFixed(3) + ') 0%, rgba(206,220,255,' + (0.22 * shiftOn).toFixed(3) +
            ') 26%, rgba(40,54,120,' + (0.28 * shiftOn).toFixed(3) + ') 60%, rgba(5,7,22,0) 84%)';
          shiftEl.style.opacity = String(shiftOn * 0.95);
        }
        setFlash(0);
        updateCameraB(t);
      }

      if (transT >= 1) {
        phase = futureSwap ? 'nebula' : 'snow';
        if (actAEl) actAEl.style.transition = 'none';
        if (stageEl) stageEl.style.transition = 'none';
        if (skipBtn) skipBtn.classList.remove('show');
        if (phase === 'nebula') toBgm();
        if (phase === 'snow') {
          B.visible = false; markReplay();
          resetShots();                       /* 回到圣诞树全景，不留任何上一轮镜头 */
          resetCameraForB();                  /* B 幕相机归位，下次进入不继承缩放 */
          if (actAEl) { actAEl.style.opacity = '1'; actAEl.style.transform = ''; }
          if (stageEl) stageEl.style.opacity = '0';
          showTitle();
          var eh = document.getElementById('enterHint');
          if (eh) eh.classList.remove('gone');
          var hint2 = document.getElementById('hint');
          if (hint2) { hint2.classList.remove('show'); hint2.classList.add('gone'); }
        }
        setFlash(0);
        shiftOn = 0;
        if (shiftEl) shiftEl.style.opacity = '0';
        B.scale.setScalar(1);
        if (stageEl) stageEl.style.pointerEvents = phase === 'nebula' ? 'auto' : 'none';
        if (actAEl) actAEl.style.pointerEvents = phase === 'nebula' ? 'none' : 'auto';
        syncUI(phase);
      }
    } else if (phase === 'nebula') {
      updateCameraB(t);
      if (!view.dragging) view.tyaw += 0.0005;
    }

    if (B.visible) {
      updateSceneBAnim(t, dt);
      renderer.render(scene, camera);   /* A 幕不跑 3D，把 GPU 全留给图层动画 */
    }
    requestAnimationFrame(frameLoop);
  }

  /* ---------------- A 交互：轻点下一句 / 二次进入点击跳过 ---------------- */
  var skipBtn = document.getElementById('skipA');
  var replayMode = false;
  function markReplay() {
    replayMode = true;
    var h = document.getElementById('enterHint');
    if (h) h.textContent = '轻点 · 再看一遍';
  }
  function resetReplay() {
    replayMode = false;
    var h = document.getElementById('enterHint');
    if (h) h.textContent = '轻点 · 开始';
  }
  function skipReading() {
    if (phase !== 'reading') return;
    var endT = Math.max(0, monoEnd() - 0.5);
    if (voiceEl) { try { voiceEl.currentTime = endT; } catch (e) {} }
    readT = endT;
    monoIdx = -2;
    syncMono(endT + 0.01);
    if (skipBtn) skipBtn.classList.remove('show');
  }
  if (skipBtn) {
    skipBtn.addEventListener('click', function (e) { e.stopPropagation(); skipReading(); });
  }

  actAEl && actAEl.addEventListener('pointerup', function () {
    if (phase !== 'reading') return;
    if (replayMode) { skipReading(); beginTransition(); return; }
    var ni = monoIdx + 1;
    if (ni < 0 || ni >= MONO.length) return;
    var nt = MONO[ni].c[0].t;
    if (voiceEl && !voiceEl.paused) { try { voiceEl.currentTime = nt; } catch (e) {} }
    if (nt > readT) readT = nt;
    syncMono(nt + 0.01);
  });

  window.__act = function () {
    return { phase: phase, mono: monoIdx, n: MONO.length, ct: readT, voice: !!voiceEl, on: audioOn, vt: voiceEl ? +voiceEl.currentTime.toFixed(2) : -1, vp: voiceEl ? voiceEl.paused : true };
  };

  window.__goto = function (name) {
    if (name === 'nebula') {
      if (!B.visible) { B.visible = true; resetCameraForB(); }
      phase = 'nebula';
      if (actAEl) actAEl.style.opacity = '0';
      if (stageEl) { stageEl.style.opacity = '1'; stageEl.style.pointerEvents = 'auto'; }
      if (actAEl) actAEl.style.pointerEvents = 'none';
      B.scale.setScalar(1);
      view.yaw = view.tyaw; view.pitch = view.tpitch; view.radius = view.tRadius;
      setFlash(0); hideTitle(); hideMono(); syncUI('nebula'); toBgm();
      if (skipBtn) skipBtn.classList.remove('show');
    } else if (name === 'snow') {
      B.visible = false; phase = 'snow'; t0 = 0; readT = 0; readingStartT = -1; resetShots();
      if (actAEl) { actAEl.style.opacity = '1'; actAEl.style.pointerEvents = 'auto'; }
      if (stageEl) { stageEl.style.opacity = '0'; stageEl.style.pointerEvents = 'none'; }
      setFlash(0); syncUI('snow'); var te=document.getElementById('title');
      if (te) { te.classList.add('in'); te.style.opacity = ''; te.style.transform = ''; }
      titleOut = false; hideMono(); markReplay();
      if (voiceEl) { try { voiceEl.pause(); voiceEl.currentTime = 0; voiceEl.volume = 1; } catch (e) {} }
      if (bgmEl) { bgmEl.pause(); bgmEl.volume = 0; }
      var eh = document.getElementById('enterHint');
      if (eh) eh.classList.remove('gone');
    }
  };

  /* ---------------- 启动 ---------------- */
  function loadImage(src) {
    return new Promise(function (res, rej) {
      var img = new Image();
      img.onload = function () { res(img); };
      img.onerror = rej;
      img.src = src;
    });
  }

  function boot() {
    if (!PHOTOS.length) return;

    /* 花瓣与竖屏复用同一份内嵌资源，避免重复内嵌 */
    if (petalEl && petalEl2 && !petalEl2.getAttribute('src')) petalEl2.src = petalEl.src;
    if (petalEl && petalEl3 && !petalEl3.getAttribute('src')) petalEl3.src = petalEl.src;

    /* 竖屏复用横图：同一份内嵌资源只存一次 */
    var pts = document.querySelectorAll('.shot img.pt');
    for (var pi = 0; pi < pts.length; pi++) {
      var lp = pts[pi].parentElement.querySelector('.lp');
      if (lp && (!pts[pi].getAttribute('src')) && lp.getAttribute('src')) pts[pi].src = lp.getAttribute('src');
    }
    /* 预热所有镜头图的解码，播放途中不再出现"第一次显示时卡一下" */
    (function warmDecode() {
      var imgs = document.querySelectorAll('#actA img');
      for (var wi = 0; wi < imgs.length; wi++) {
        var im = imgs[wi];
        if (im.decode) { try { im.decode().catch(function () {}); } catch (e) {} }
      }
    })();

    fxResize();
    window.addEventListener('resize', function () {
      fxResize();
      if (BN.frameGroup) BN.frameDist = camera.aspect < 0.9 ? 9.4 : 6.6;
    });
    Promise.all(PHOTOS.map(function (p) { return loadImage(p.src); })).then(function (imgs) {
      PHOTOS.forEach(function (p, i) {
        p.texCard = buildCardTexture(imgs[i], p.caption, i);
        p.texFrame = buildFrameTexture(imgs[i], p.caption, 'No.' + ('0' + (i + 1)).slice(-2));
      });
      buildSceneB();
      /* 提前编译着色器 + 真正上传一次纹理，避免第一次进 B 幕时卡住 */
      try {
        var pvB = B.visible, prB = renderer.getPixelRatio();
        B.visible = true;
        renderer.setPixelRatio(0.25);
        renderer.compile(scene, camera);
        renderer.render(scene, camera);
        renderer.setPixelRatio(prB);
        B.visible = pvB;
        for (var qi = 0; qi < PHOTOS.length; qi++) {
          if (renderer.initTexture) {
            if (PHOTOS[qi].texCard) renderer.initTexture(PHOTOS[qi].texCard);
            if (PHOTOS[qi].texFrame) renderer.initTexture(PHOTOS[qi].texFrame);
          }
        }
      } catch (e) {}
      AIMG.iw = lyrFar.naturalWidth || AIMG.iw;
      AIMG.ih = lyrFar.naturalHeight || AIMG.ih;
      computeMap();
      initFlakes();
      frameLoop();
      setTimeout(function () {
        var el = document.getElementById('title');
        if (el) el.classList.add('in');
        var eh = document.getElementById('enterHint');
        if (eh) eh.style.opacity = '1';
        var snd = document.getElementById('snd');
        if ((window.VOICE || window.AURAUDIO) && snd) snd.classList.add('show');
      }, 320);
      var ld = document.getElementById('loader');
      if (ld) ld.classList.add('gone');
    }).catch(function (err) { console.error('图片加载失败', err); });
  }

  boot();
})();