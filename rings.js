/* Wild Oak Ventures: oak growth rings that bend around a "knot"
   wherever the cursor, a finger, or keyboard focus goes.
   The page works fully without this file. */
(function () {
  "use strict";

  // ---- Copy-address button (progressive enhancement) ----
  var copyBtn = document.querySelector(".copy");
  var emailLink = document.querySelector(".email");
  var statusEl = document.querySelector(".status");
  if (copyBtn && emailLink && navigator.clipboard && window.isSecureContext) {
    copyBtn.hidden = false;
    var clearTimer;
    copyBtn.addEventListener("click", function () {
      var address = emailLink.getAttribute("href").replace(/^mailto:/, "");
      navigator.clipboard.writeText(address).then(function () {
        statusEl.textContent = "Address copied.";
      }, function () {
        statusEl.textContent = "Couldn’t copy. The address is shown on this page.";
      });
      clearTimeout(clearTimer);
      clearTimer = setTimeout(function () { statusEl.textContent = ""; }, 4000);
    });
  }

  // ---- Growth rings ----
  var canvas = document.querySelector(".rings");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;
  document.documentElement.classList.add("js-rings");

  var reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  var hint = document.querySelector(".hint");
  var TAU = Math.PI * 2;

  // Seeded random so the "tree" looks the same on every visit.
  var seed = 20180823;
  function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // Shared low-frequency wobble: keeps rings nested like real wood.
  var waves = [];
  for (var k = 2; k <= 6; k++) {
    waves.push({ k: k, a: (0.05 / k) * (0.6 + rand() * 0.8), p: rand() * TAU });
  }
  function wobble(t) {
    var s = 0;
    for (var i = 0; i < waves.length; i++) s += waves[i].a * Math.sin(waves[i].k * t + waves[i].p);
    return s;
  }

  // Ring radii with uneven spacing (good years and lean years).
  var radii = [];
  var jitter = [];
  (function () {
    var r = 10;
    for (var i = 0; i < 140; i++) {
      r += 13 + rand() * 16;
      radii.push(r);
      jitter.push({ p: rand() * TAU, a: 0.6 + rand() * 1.6, k: 7 + Math.floor(rand() * 5) });
    }
  })();

  var W = 0, H = 0, dpr = 1, cx = 0, cy = 0, maxR = 0, shapes = [];

  var knot = { x: 0, y: 0, tx: 0, ty: 0, s: 0, ts: 0 };
  var intro = 0;        // 0..1 growth-in animation
  var introStart = 0;
  var running = false;

  function readCenter() {
    var cs = getComputedStyle(document.documentElement);
    var rx = parseFloat(cs.getPropertyValue("--ring-x")) || 72;
    var ry = parseFloat(cs.getPropertyValue("--ring-y")) || 50;
    cx = (rx / 100) * W;
    cy = (ry / 100) * H;
  }

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    readCenter();
    maxR = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 40;

    // Pre-compute each ring's resting outline.
    shapes = [];
    for (var i = 0; i < radii.length && radii[i] < maxR / 0.9; i++) {
      var R = radii[i];
      var n = Math.max(48, Math.min(320, Math.round((TAU * R) / 9)));
      var pts = new Float32Array(n * 2);
      var j = jitter[i];
      for (var q = 0; q < n; q++) {
        var t = (q / n) * TAU;
        var rr = R * (1 + wobble(t)) + j.a * Math.sin(j.k * t + j.p);
        pts[q * 2] = Math.cos(t) * rr;
        pts[q * 2 + 1] = Math.sin(t) * rr;
      }
      shapes.push({ pts: pts, n: n, late: i % 5 === 4 });
    }
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = "round";

    var ks = knot.s;
    var kx = knot.x - cx, ky = knot.y - cy;
    var sigma = 125, push = 58 * ks;
    var inv2s2 = 1 / (sigma * sigma);
    var count = shapes.length;
    var grown = intro * count;

    for (var i = 0; i < count; i++) {
      var g = Math.min(1, Math.max(0, grown - i + 1));
      if (g <= 0) break;
      var s = shapes[i];
      var p = s.pts;
      ctx.beginPath();
      for (var q = 0; q < s.n; q++) {
        var x = p[q * 2] * (0.85 + 0.15 * g);
        var y = p[q * 2 + 1] * (0.85 + 0.15 * g);
        if (push > 0.05) {
          var dx = x - kx, dy = y - ky;
          var d2 = dx * dx + dy * dy;
          if (d2 < 9 * sigma * sigma) {
            var d = Math.sqrt(d2) + 0.001;
            var f = push * Math.exp(-d2 * inv2s2);
            x += (dx / d) * f;
            y += (dy / d) * f;
          }
        }
        if (q === 0) ctx.moveTo(cx + x, cy + y); else ctx.lineTo(cx + x, cy + y);
      }
      ctx.closePath();
      ctx.strokeStyle = s.late
        ? "rgba(236,229,204," + (0.2 * g).toFixed(3) + ")"
        : "rgba(236,229,204," + (0.095 * g).toFixed(3) + ")";
      ctx.lineWidth = s.late ? 1.25 : 1;
      ctx.stroke();
    }

    // The knot itself: a few tight rings where the grain bends.
    if (ks > 0.02) {
      for (var m = 1; m <= 4; m++) {
        ctx.beginPath();
        ctx.ellipse(knot.x, knot.y, m * 5.5 * ks, m * 4 * ks, 0.5, 0, TAU);
        ctx.strokeStyle = "rgba(236,229,204," + (0.45 * ks * (1 - m / 6)).toFixed(3) + ")";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  function frame(now) {
    if (!introStart) introStart = now;
    intro = Math.min(1, (now - introStart) / 1600);
    intro = 1 - Math.pow(1 - intro, 3);

    knot.x += (knot.tx - knot.x) * 0.14;
    knot.y += (knot.ty - knot.y) * 0.14;
    knot.s += (knot.ts - knot.s) * (knot.ts > knot.s ? 0.12 : 0.035);

    draw();

    var settling = intro < 1 || Math.abs(knot.ts - knot.s) > 0.004 ||
      Math.abs(knot.tx - knot.x) > 0.3 || Math.abs(knot.ty - knot.y) > 0.3;
    if (settling && !document.hidden) {
      requestAnimationFrame(frame);
    } else {
      running = false;
    }
  }

  function kick() {
    if (reduceMQ.matches) { draw(); return; }
    if (!running) { running = true; requestAnimationFrame(frame); }
  }

  function aim(x, y, strength) {
    if (reduceMQ.matches) return;
    if (knot.s < 0.02) { knot.x = x; knot.y = y; }
    knot.tx = x; knot.ty = y; knot.ts = strength;
    kick();
  }
  function release() { knot.ts = 0; kick(); }

  // Mouse and pen: the knot follows the cursor.
  window.addEventListener("pointermove", function (e) {
    aim(e.clientX, e.clientY, 1);
  }, { passive: true });
  var touchTimer;
  // Touch: a tap or drag presses a knot into the grain, which slowly heals.
  window.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "touch") { clearTimeout(touchTimer); aim(e.clientX, e.clientY, 1); }
  }, { passive: true });
  // Hold the knot briefly after a quick tap so it is visible, then let it heal.
  window.addEventListener("pointerup", function (e) {
    if (e.pointerType !== "touch") return;
    clearTimeout(touchTimer);
    touchTimer = setTimeout(release, 450);
  }, { passive: true });
  window.addEventListener("pointercancel", release, { passive: true });
  document.documentElement.addEventListener("pointerleave", function (e) {
    if (e.pointerType !== "touch") release();
  });
  window.addEventListener("blur", release);

  // Keyboard: focusing the contact controls draws the grain toward them.
  document.addEventListener("focusin", function (e) {
    var el = e.target;
    if (!el.matches || !el.matches(".email, .copy")) return;
    var focusVisible = true;
    try { focusVisible = el.matches(":focus-visible"); } catch (err) { /* old browsers */ }
    if (!focusVisible) return;
    var r = el.getBoundingClientRect();
    aim(r.left + r.width / 2, r.top + r.height / 2, 0.8);
  });
  document.addEventListener("focusout", release);

  var resizeQueued = false;
  window.addEventListener("resize", function () {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(function () {
      resizeQueued = false;
      layout();
      if (running) return;
      draw();
    });
  });

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) kick();
  });

  function applyMotionPref() {
    if (hint) hint.hidden = reduceMQ.matches;
    if (reduceMQ.matches) {
      intro = 1;
      knot.s = knot.ts = 0;
      draw();
    }
  }
  if (reduceMQ.addEventListener) reduceMQ.addEventListener("change", applyMotionPref);
  else if (reduceMQ.addListener) reduceMQ.addListener(applyMotionPref);

  if (hint) {
    hint.textContent = window.matchMedia("(hover: hover)").matches
      ? "Move across the rings" : "Touch the rings";
  }

  layout();
  applyMotionPref();
  if (!reduceMQ.matches) kick();
  // If animation frames are throttled (background tab), finish growing anyway.
  setTimeout(function () {
    if (intro < 1) { introStart = -1e9; intro = 1; draw(); kick(); }
  }, 2500);
})();
