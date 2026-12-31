/* ==========================================================================
   Site behaviour: navigation, motion preference, forms, and the home flight.
   ========================================================================== */
(function(){
'use strict';

var prefersStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var stored = null;
try { stored = localStorage.getItem('tt-motion'); } catch(e){}
var still = stored ? (stored === 'off') : prefersStill;

var habitat = null, isFlight = false;

/* ---------- visit counter: no cookies, no names, nothing kept on the visitor's device ----------
   Sends the page address, the site the visitor came from, the country (Cloudflare's own two letters for
   this visit) and the link's tag (?s=ig-one-sign-in, or utm_source and utm_content).
   Totals show in Morpheus, under Site traffic. */
(function(){
  try{
    if (!/(^|\.)thetomorrowteacher\.org$/.test(location.hostname)) return;
    var q = new URLSearchParams(location.search), from = '', sent = false;
    try { from = document.referrer ? new URL(document.referrer).hostname : ''; } catch(e){}
    var send = function(country){
      if (sent) return;
      sent = true;
      fetch('https://hyxiagexyptzvetqjmnj.supabase.co/functions/v1/site-visits', {
        method: 'POST', mode: 'no-cors', credentials: 'omit', referrerPolicy: 'origin', keepalive: true,
        body: JSON.stringify({ p: location.pathname, r: from, c: country || '', s: q.get('s') || '', us: q.get('utm_source') || '',
          uc: q.get('utm_content') || q.get('utm_campaign') || '', b: navigator.webdriver ? 1 : 0 })
      }).catch(function(){});
    };
    var count = function(){
      fetch('/cdn-cgi/trace').then(function(r){ return r.text(); })
        .then(function(t){ send((/^loc=([A-Z]{2})$/m.exec(t) || [])[1]); })
        .catch(function(){ send(''); });
      setTimeout(function(){ send(''); }, 1500);
      window.addEventListener('pagehide', function(){ send(''); }, {once:true});
    };
    if (document.prerendering) document.addEventListener('prerenderingchange', count, {once:true});
    else count();
  }catch(e){}
})();

/* ---------- mobile navigation ---------- */
var navBtn = document.querySelector('.navtoggle');
var nav = document.querySelector('.mast-nav');
if (navBtn && nav){
  navBtn.addEventListener('click', function(){
    var open = nav.classList.toggle('open');
    navBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    navBtn.textContent = open ? 'Close' : 'Menu';
  });
  nav.addEventListener('click', function(e){
    if (e.target.tagName === 'A' && nav.classList.contains('open')){
      nav.classList.remove('open');
      navBtn.setAttribute('aria-expanded','false');
      navBtn.textContent = 'Menu';
    }
  });
}

/* ---------- motion toggle ---------- */
var motionBtn = document.getElementById('motion');
function applyMotion(){
  document.body.classList.toggle('still', still);
  if (motionBtn){
    motionBtn.setAttribute('aria-pressed', still ? 'true' : 'false');
    motionBtn.innerHTML = 'Motion <b>' + (still ? 'off' : 'on') + '</b>';
  }
  if (habitat){
    if (isFlight && still) habitat.jump(Habitat.Z0 + Habitat.ZSPAN*0.65);
    habitat.freeze(still);
  }
  if (isFlight) flightLayout();
}
if (motionBtn){
  motionBtn.addEventListener('click', function(){
    still = !still;
    try { localStorage.setItem('tt-motion', still ? 'off' : 'on'); } catch(e){}
    if (isFlight && !still) window.scrollTo(0,0);
    applyMotion();
  });
}

/* ---------- newsletter / contact ---------- */
Array.prototype.forEach.call(document.querySelectorAll('form[data-mailto]'), function(f){
  f.addEventListener('submit', function(e){
    e.preventDefault();
    var email = (f.querySelector('input[type="email"]') || {}).value || '';
    var subject = f.getAttribute('data-subject') || 'Website enquiry';
    window.location.href = 'mailto:info@thetomorrowteacher.org'
      + '?subject=' + encodeURIComponent(subject)
      + '&body=' + encodeURIComponent('From: ' + email + '\n\n');
    var note = f.parentNode.querySelector('.formnote');
    if (note) note.textContent = 'Opening your mail app — or write to info@thetomorrowteacher.org directly.';
  });
});

/* ---------- favicon tinted for dark tab bars ---------- */
(function(){
  var im = new Image();
  im.onload = function(){
    try{
      var c = document.createElement('canvas');
      c.width = c.height = 128;
      var g = c.getContext('2d');
      g.drawImage(im,0,0,128,128);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = '#0CAECF';
      g.fillRect(0,0,128,128);
      var lk = document.querySelector('link[rel="icon"]') || document.createElement('link');
      lk.rel = 'icon'; lk.type = 'image/png'; lk.href = c.toDataURL('image/png');
      document.head.appendChild(lk);
    }catch(e){}
  };
  im.src = '/assets/img/tt-mark.png';
})();

/* ---------- current year ---------- */
Array.prototype.forEach.call(document.querySelectorAll('[data-year]'), function(el){
  el.textContent = new Date().getFullYear();
});

/* ==========================================================================
   Home page: the flight
   ========================================================================== */
var track = document.getElementById('track');
if (track && window.Habitat){
  isFlight = true;
  var SECTORS = ['The Tomorrow Teacher','Our mission','Our pedagogy',
                 'Disruptive innovation ready','Learner-centered','The Way of Every Element',
                 'Prototype FLX','The Prototype Suite','Where to start','Get in touch'];
  var ACTS = Habitat.ACTS;
  var panels = [].slice.call(document.querySelectorAll('.panel'));
  var cueEl = document.getElementById('cue');
  var footEl = document.getElementById('flightfoot');
  var railEl = document.getElementById('hud-rail');
  var secEl  = document.getElementById('hud-sector');
  var velEl  = document.getElementById('t-vel');
  var depEl  = document.getElementById('t-depth');
  var amarkEl = document.getElementById('amark');

  var actH = 0, trackH = 0, activeAct = -1, scrollY = 0;
  var notches = [];
  for (var i=0;i<ACTS;i++){
    var d = document.createElement('span');
    d.className = 'notch';
    d.innerHTML = '<em>' + (i<9?'0':'') + (i+1) + '</em><i></i>';
    railEl.appendChild(d); notches.push(d);
  }

  habitat = Habitat.init({
    mode: 'flight',
    onFrame: function(cam, vel){
      var v = String(Math.round(Math.abs(vel)*0.42));
      if (v !== velEl.textContent) velEl.textContent = v;
      var dd = ((cam.z - Habitat.Z0)*0.0016).toFixed(2);
      if (dd !== depEl.textContent) depEl.textContent = dd;
    }
  });

  window.flightLayout = flightLayout;
  function flightLayout(){
    if (still){ track.style.height = '0px'; return; }
    actH = Math.round(window.innerHeight * 1.65);
    trackH = actH*ACTS + window.innerHeight;
    track.style.height = trackH + 'px';
    onScroll();
  }

  function onScroll(){
    if (still) return;
    scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
    var p = Math.max(0, Math.min(1, scrollY / Math.max(1, actH*ACTS)));
    habitat.setTarget(Habitat.Z0 + p*Habitat.ZSPAN);

    var x = scrollY/Math.max(actH,1), i = Math.floor(x), f = x - i;
    if (i >= ACTS){ i = ACTS-1; f = 0.5; }
    // the last act holds to the foot of the page rather than fading into a dead tail
    var want = (i >= 0 && f < (i === ACTS-1 ? 1.01 : 0.84)) ? i : -1;
    if (want !== activeAct){
      if (activeAct >= 0 && panels[activeAct]) panels[activeAct].classList.remove('on');
      if (want >= 0) panels[want].classList.add('on');
      activeAct = want;
    }
    if (secEl.textContent !== SECTORS[i]){
      secEl.textContent = SECTORS[i];
      for (var k=0;k<ACTS;k++)
        notches[k].className = 'notch' + (k===i ? ' now' : (k<i ? ' past' : ''));
    }
    cueEl.classList.toggle('gone', scrollY > 40);
    footEl.classList.toggle('on', i >= ACTS-1);
    amarkEl.classList.toggle('on', activeAct === ACTS-1);
  }

  window.addEventListener('scroll', onScroll, {passive:true});
  var rt=0;
  window.addEventListener('resize', function(){
    clearTimeout(rt); rt = setTimeout(flightLayout, 150);
  }, {passive:true});

  try { history.scrollRestoration = 'manual'; } catch(e){}
}

/* ==========================================================================
   Interior pages: the habitat idles behind the content
   ========================================================================== */
var stage = document.getElementById('stage');
if (!isFlight && stage && window.Habitat){
  habitat = Habitat.init({
    mode: 'ambient',
    z: parseFloat(stage.getAttribute('data-z') || '0.4'),
    dim: parseFloat(stage.getAttribute('data-dim') || '0.52')
  });
}

applyMotion();
})();
