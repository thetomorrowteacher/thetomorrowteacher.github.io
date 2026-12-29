/* The Tomorrow Teacher: AI voice guide.
   A British AI voice greets visitors on each page, with a soft HUD hum and blips
   made live in the browser (Web Audio, no sound files). Browsers only allow sound
   after a tap, so the guide starts from the "Start guide" button; once on, it
   carries on to the next page after the visitor's first tap there.
   Voice clips live in assets/voice/<key>.mp3. Until a clip exists, the device's
   own British voice reads the line. */
(function () {
  "use strict";
  var LINES = {
    home: "Welcome to The Tomorrow Teacher. I'll be your guide. This is where the future of education is shaped by dynamic, immersive learning. Scroll to explore our mission, our approach, and the Prototype Suite: apps built for tomorrow's classroom. Use the menu at any time, and I'll meet you on every page.",
    about: "This is our team: future-ready educators and builders, led by founder Ennis V. Johnson Junior. Every element has its own way of moving. So does every learner.",
    portfolios: "Welcome to the portfolios. Here is the work itself: the learning journey, the innovation plan, and the credentials behind it.",
    suite: "You've entered the Prototype Suite. Five apps, arriving January 11, 2027, built for schools, educators and students: Trellis, Prototype FLX, Nexus Studio, Helm, and MORPHEUS. Select any app to see it up close, or sign in to the suite to launch them.",
    trellis: "Trellis. Curriculum and professional development, managed in one place. Talk or type through a course, and Trellis builds the units, rubrics and assessment map from verified standards.",
    pflx: "Prototype FLX. Learn like a video game. A gamified learning platform, and the Global Digital Internship.",
    nexus: "Nexus Studio. A digital media production studio for students: video, sound, art, design and 3D games, from entry level to advanced, all in one app.",
    helm: "Helm. Take the helm of learning. Beam each step to the projector and to students' screens, and see the whole class at a glance.",
    morpheus: "MORPHEUS. A second brain for the educator's week: your schedule, your tasks, and what to do next.",
    services: "Here are four ways to work with us: professional development, edtech consultation, content and instructional design, and custom platforms."
  };
  var ROUTES = [
    ["/prototypes/trellis/", "trellis"], ["/prototypes/prototype-flx/", "pflx"],
    ["/prototypes/nexus-studio/", "nexus"], ["/prototypes/helm/", "helm"],
    ["/prototypes/morpheus/", "morpheus"], ["/prototypes/", "suite"],
    ["/about/approach/", null], ["/about/", "about"], ["/portfolios/badges/", null],
    ["/portfolios/", "portfolios"], ["/services/", "services"]
  ];
  var STORE = "tt.guide";
  var me = document.currentScript;
  var base = me ? new URL(".", me.src).href : "assets/";

  function pageKey() {
    var p = location.pathname.replace(/index\.html$/, "");
    if (!/\/$/.test(p)) p += "/";
    for (var i = 0; i < ROUTES.length; i++) {
      if (p.slice(-ROUTES[i][0].length) === ROUTES[i][0]) return ROUTES[i][1];
    }
    return document.querySelector(".mast-nav") && /\/$/.test(p) && !/\/(blog|events|swag|suite)\/$/.test(p) ? "home" : null;
  }
  var key = pageKey();
  function isOn() { try { return localStorage.getItem(STORE) === "on"; } catch (e) { return false; } }
  function setOn(v) { try { localStorage.setItem(STORE, v ? "on" : "off"); } catch (e) {} }

  /* ---------- UI ---------- */
  var css = "" +
    ".ttg{position:fixed;left:18px;bottom:18px;z-index:60;display:flex;align-items:center;gap:10px;font-family:var(--f-hud,'Barlow Condensed',sans-serif);color:var(--paper,#E7EBFC)}" +
    ".ttg-orb{position:relative;width:54px;height:54px;border-radius:50%;border:1px solid var(--rule-hot,rgba(12,174,207,.45));background:radial-gradient(circle at 50% 50%,rgba(12,174,207,.55),rgba(116,53,198,.25) 45%,rgba(4,5,13,.92) 70%);cursor:pointer;box-shadow:0 0 18px rgba(12,174,207,.35);padding:0}" +
    ".ttg-orb::before,.ttg-orb::after{content:'';position:absolute;inset:-7px;border-radius:50%;border:1px dashed rgba(12,174,207,.45);animation:ttgspin 14s linear infinite}" +
    ".ttg-orb::after{inset:-13px;border:1px solid rgba(124,144,229,.18);border-top-color:rgba(253,177,2,.7);animation-duration:6s;animation-direction:reverse}" +
    ".ttg-orb i{position:absolute;inset:19px;border-radius:50%;background:#bff4ff;box-shadow:0 0 12px #0CAECF,0 0 26px #0CAECF;transition:transform .08s}" +
    ".ttg.speaking .ttg-orb{box-shadow:0 0 28px rgba(12,174,207,.7)}" +
    ".ttg-panel{max-width:min(360px,calc(100vw - 110px));background:var(--panel,rgba(8,10,22,.82));backdrop-filter:blur(8px);border:1px solid var(--rule,rgba(124,144,229,.22));clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);padding:8px 12px}" +
    ".ttg-tag{font-size:.68rem;letter-spacing:.22em;text-transform:uppercase;color:var(--cyan,#0CAECF);display:flex;gap:10px;align-items:center}" +
    ".ttg-tag button{all:unset;cursor:pointer;color:var(--dim,#8E97BE);letter-spacing:.14em}.ttg-tag button:hover,.ttg-tag button:focus-visible{color:var(--amber,#FDB102)}" +
    ".ttg-cap{font-family:var(--f-body,Barlow,sans-serif);font-size:.86rem;line-height:1.35;margin-top:3px;color:var(--paper,#E7EBFC)}" +
    ".ttg-cap:empty{display:none}" +
    "@keyframes ttgspin{to{transform:rotate(360deg)}}" +
    "@media (prefers-reduced-motion:reduce){.ttg-orb::before,.ttg-orb::after{animation:none}}" +
    "@media (max-width:560px){.ttg-cap{font-size:.8rem}.ttg{left:10px;bottom:10px}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var dock = document.createElement("div");
  dock.className = "ttg";
  dock.innerHTML = '<button class="ttg-orb" type="button" aria-label="Start the AI voice guide"><i></i></button>' +
    '<div class="ttg-panel" role="status" aria-live="polite"><div class="ttg-tag"><span class="ttg-state">AI guide</span>' +
    '<button type="button" class="ttg-replay" hidden>Replay</button><button type="button" class="ttg-off" hidden>Sound off</button></div>' +
    '<div class="ttg-cap"></div></div>';
  var orb = dock.querySelector(".ttg-orb"), core = orb.querySelector("i"),
      stateEl = dock.querySelector(".ttg-state"), cap = dock.querySelector(".ttg-cap"),
      replayBtn = dock.querySelector(".ttg-replay"), offBtn = dock.querySelector(".ttg-off");

  /* ---------- Audio ---------- */
  var ctx, master, amb, voiceIn, analyser, running = false, voiceEl, blipTimer;

  function impulse(sec, decay) {
    var len = Math.floor(ctx.sampleRate * sec), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }
  function boot() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);

    // HUD ambience: low detuned drones through a slowly moving filter, plus faint air.
    amb = ctx.createGain(); amb.gain.value = 0; amb.connect(master);
    var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420; lp.Q.value = 6; lp.connect(amb);
    [55, 82.4, 110.3].forEach(function (f, i) {
      var o = ctx.createOscillator(); o.type = i === 1 ? "triangle" : "sine"; o.frequency.value = f;
      o.detune.value = (i - 1) * 7; var g = ctx.createGain(); g.gain.value = i === 2 ? 0.08 : 0.16;
      o.connect(g); g.connect(lp); o.start();
    });
    var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 260;
    lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    var nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0);
    for (var i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    var ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true;
    var bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2400; bp.Q.value = 0.7;
    var ng = ctx.createGain(); ng.gain.value = 0.018; ns.connect(bp); bp.connect(ng); ng.connect(amb); ns.start();

    // Voice chain: slight "AI" band shaping, then a dry path, a ping-pong echo and a hall.
    voiceIn = ctx.createGain(); voiceIn.gain.value = 1;
    var hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 140;
    var pk = ctx.createBiquadFilter(); pk.type = "peaking"; pk.frequency.value = 3200; pk.gain.value = 4; pk.Q.value = 1;
    voiceIn.connect(hp); hp.connect(pk);
    var dry = ctx.createGain(); dry.gain.value = 0.85; pk.connect(dry); dry.connect(master);
    var dl = ctx.createDelay(1), dr = ctx.createDelay(1), fb = ctx.createGain(), eg = ctx.createGain(), ef = ctx.createBiquadFilter();
    dl.delayTime.value = 0.19; dr.delayTime.value = 0.29; fb.gain.value = 0.32; eg.gain.value = 0.3;
    ef.type = "lowpass"; ef.frequency.value = 3600;
    var mg = ctx.createChannelMerger(2);
    pk.connect(dl); dl.connect(ef); ef.connect(dr); dr.connect(fb); fb.connect(dl);
    dl.connect(mg, 0, 0); dr.connect(mg, 0, 1); mg.connect(eg); eg.connect(master);
    var cv = ctx.createConvolver(), cg = ctx.createGain(); cv.buffer = impulse(2.4, 2.6); cg.gain.value = 0.22;
    pk.connect(cv); cv.connect(cg); cg.connect(master);
    analyser = ctx.createAnalyser(); analyser.fftSize = 256; pk.connect(analyser);
  }
  function fadeAmb(v, t) { if (!amb) return; amb.gain.cancelScheduledValues(ctx.currentTime); amb.gain.setTargetAtTime(v, ctx.currentTime, t || 0.6); }

  function tone(type, f1, f2, dur, vol, delay) {
    if (!ctx || !running) return;
    var t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  var sfx = {
    boot: function () { tone("sawtooth", 80, 640, 0.9, 0.05); tone("sine", 880, 1760, 0.18, 0.05, 0.75); tone("sine", 1320, 2640, 0.14, 0.04, 0.9); },
    blip: function () { tone("sine", 1900, 2600, 0.05, 0.025); },
    click: function () { tone("square", 1200, 600, 0.07, 0.03); tone("sine", 2400, 2400, 0.04, 0.02, 0.05); },
    chirp: function () {
      var n = 2 + Math.floor(Math.random() * 4), b = 1400 + Math.random() * 1600;
      for (var i = 0; i < n; i++) tone("sine", b + Math.random() * 900, b + Math.random() * 900, 0.04, 0.012, i * 0.07);
    }
  };
  function scheduleChirps() {
    clearTimeout(blipTimer);
    blipTimer = setTimeout(function () { if (running) { sfx.chirp(); scheduleChirps(); } }, 4000 + Math.random() * 7000);
  }

  /* ---------- Speaking ---------- */
  var raf, capTimer;
  function pulse() {
    if (!analyser) return;
    var a = new Uint8Array(analyser.frequencyBinCount); analyser.getByteFrequencyData(a);
    var s = 0; for (var i = 0; i < a.length; i++) s += a[i];
    core.style.transform = "scale(" + (1 + Math.min(0.9, s / a.length / 90)) + ")";
    raf = requestAnimationFrame(pulse);
  }
  function speaking(on) {
    dock.classList.toggle("speaking", on);
    if (on) { fadeAmb(0.18, 0.3); cancelAnimationFrame(raf); pulse(); }
    else { fadeAmb(0.5, 1.2); cancelAnimationFrame(raf); core.style.transform = ""; clearTimeout(capTimer); capTimer = setTimeout(function () { if (!dock.classList.contains("speaking")) cap.textContent = ""; }, 5000); }
  }
  function speakFallback(text) {
    if (!("speechSynthesis" in window)) { speaking(false); return; }
    var u = new SpeechSynthesisUtterance(text), vs = speechSynthesis.getVoices();
    var pick = vs.filter(function (v) { return /en-GB/i.test(v.lang) && /female|Serena|Kate|Stephanie|Martha|Libby|Sonia|Google UK English Female/i.test(v.name); })[0] ||
               vs.filter(function (v) { return /en-GB/i.test(v.lang); })[0];
    if (pick) u.voice = pick; u.lang = "en-GB"; u.rate = 0.96; u.pitch = 1.05;
    u.onend = u.onerror = function () { speaking(false); };
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }
  function say() {
    if (!key || !LINES[key]) return;
    cap.textContent = LINES[key];
    replayBtn.hidden = false;
    speaking(true);
    if (!voiceEl) {
      voiceEl = new Audio(); voiceEl.preload = "auto"; voiceEl.crossOrigin = "anonymous";
      ctx.createMediaElementSource(voiceEl).connect(voiceIn);
      voiceEl.addEventListener("ended", function () { speaking(false); });
    }
    voiceEl.onerror = function () { speakFallback(LINES[key]); };
    voiceEl.src = base + "voice/" + key + ".mp3";
    voiceEl.currentTime = 0;
    setTimeout(function () {
      var p = voiceEl.play(); if (p && p.catch) p.catch(function () { speakFallback(LINES[key]); });
    }, 700);
  }

  function start() {
    boot(); if (!ctx) return;
    running = true; setOn(true); startedAt = Date.now();
    stateEl.textContent = "AI guide online"; offBtn.hidden = false;
    orb.setAttribute("aria-label", "Replay the AI voice guide");
    sfx.boot(); fadeAmb(0.5, 1.5); scheduleChirps(); say();
  }
  function stop() {
    running = false; setOn(false); clearTimeout(blipTimer);
    if (voiceEl) voiceEl.pause();
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    if (ctx) { fadeAmb(0, 0.3); speaking(false); }
    stateEl.textContent = "AI guide · Tap to start"; offBtn.hidden = true; replayBtn.hidden = true; cap.textContent = "";
    orb.setAttribute("aria-label", "Start the AI voice guide");
  }

  var startedAt = 0;
  orb.addEventListener("click", function () { if (!running) start(); else if (Date.now() - startedAt > 400) say(); });
  replayBtn.addEventListener("click", function () { if (running) say(); });
  offBtn.addEventListener("click", stop);

  // Quiet HUD blips on the site's own controls once the guide is on.
  document.addEventListener("pointerover", function (e) {
    if (running && e.target.closest && e.target.closest("a,button") && !dock.contains(e.target)) sfx.blip();
  });
  document.addEventListener("click", function (e) {
    if (running && e.target.closest && e.target.closest("a,button") && !dock.contains(e.target)) sfx.click();
  }, true);

  function mount() {
    document.body.appendChild(dock);
    if (isOn()) {
      stateEl.textContent = key ? "AI guide · Tap anywhere to continue" : "AI guide · Tap to start";
      var go = function () {
        document.removeEventListener("pointerdown", go, true); document.removeEventListener("keydown", go, true);
        if (!running) start();
      };
      document.addEventListener("pointerdown", go, true); document.addEventListener("keydown", go, true);
    } else {
      stateEl.textContent = "AI guide · Tap to start";
    }
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
