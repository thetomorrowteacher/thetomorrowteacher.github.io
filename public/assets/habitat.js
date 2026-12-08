/* ==========================================================================
   Habitat — interior flythrough of a rotating O'Neill-cylinder habitat.

   The city is built on the inside of the hull, so it curves up over your head.
   Longitudinal window strips between districts look out onto stars and a
   planet. Two modes:

     flight   the home page. Scroll position IS camera position along the axis.
     ambient  every other page. The camera parks in one neighbourhood and the
              habitat rotates slowly around it, behind the content.

   Habitat.init({ mode:'ambient', z:0.42, dim:0.55 })
   ========================================================================== */
window.Habitat = (function(){
'use strict';

var SRC = (document.currentScript && document.currentScript.src) || '';
var ASSETS = SRC.replace(/[^/]*$/, '') + 'img/';

/* ---- world constants ---- */
var R = 300, Z0 = -420, ZSPAN = 9500, ZEND = Z0 + ZSPAN;
var TAU = Math.PI*2, THIRD = TAU/3;
var ACTS = 10, NEARZ = 10, FOGD = 540;

var C_CYAN=[12,174,207], C_VIOLET=[116,53,198], C_PERI=[124,144,229],
    C_AMBER=[253,177,2], C_PAPER=[231,235,252], C_VOID=[4,5,13];
var ACCENTS = [C_CYAN, C_VIOLET, C_PERI, C_AMBER];
var ACT_TINT = [C_CYAN,C_CYAN,C_PERI,C_VIOLET,C_PERI,C_VIOLET,C_AMBER,C_AMBER,C_CYAN,C_PERI];

function clamp(v,a,b){return v<a?a:(v>b?b:v)}
function lerp(a,b,t){return a+(b-a)*t}
function smoothstep(e0,e1,x){var t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t)}
function mul32(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);
  t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function mix(a,b,t){return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]}
function rgb(c){return 'rgb('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+')'}
function rgba(c,a){return 'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+a.toFixed(3)+')'}

/* ---- how the city changes along the axis ---- */
function prog(z){return clamp((z-Z0)/ZSPAN,0,1)}
function closure(z){var p=prog(z);
  return (0.34 + 0.66*smoothstep(0.0,0.26,p)) * (1 - 0.34*smoothstep(0.90,1.0,p))}
function halfAngle(z){return (Math.PI/3) * (0.30 + 0.56*closure(z))}
function density(z){var p=prog(z);
  var base = (0.34 + 0.92*closure(z)) * (0.74 + 0.95*Math.exp(-Math.pow((p-0.66)/0.20,2)));
  var clearing = 1 - 0.58*Math.exp(-Math.pow((p-0.700)/0.050,2));
  return base * clearing}
function heightScale(z){var p=prog(z);
  return 0.55 + 0.80*closure(z) + 0.55*Math.exp(-Math.pow((p-0.66)/0.17,2))}
function actStartZ(i){return Z0 + i*(ZSPAN/ACTS)}

/* ==========================================================================
   Build the habitat once. Deterministic, so it is the same city every visit
   and the same city on every page.
   ========================================================================== */
var props = null, PCZ = null;
function buildWorld(){
  if (props) return;
  props = [];
  var rnd = mul32(20260822);
  for (var z = Z0-300; z < ZEND+1000; z += 16){
    var d = density(z), ha = halfAngle(z), hs = heightScale(z), pz = prog(z);
    for (var s = 0; s < 3; s++){
      var base = s*THIRD, n = d*1.35, count = (n|0) + (rnd() < n-(n|0) ? 1 : 0);
      for (var k = 0; k < count; k++){
        var bias = rnd()*rnd();
        var th = base + (rnd()<0.5?-1:1) * bias * ha;
        var h  = Math.min(R*0.55, (18 + Math.pow(rnd(),1.7)*136) * hs);
        var r1 = rnd(), ai;
        if (pz < 0.30)      ai = r1 < 0.58 ? 0 : (r1<0.88 ? 2 : 1);
        else if (pz < 0.42) ai = r1 < 0.50 ? 0 : (r1<0.84 ? 2 : 1);
        else if (pz < 0.52) ai = r1 < 0.55 ? 1 : (r1<0.85 ? 2 : 0);
        else if (pz < 0.60) ai = r1 < 0.50 ? 2 : (r1<0.82 ? 0 : 1);
        else if (pz < 0.80) ai = r1 < 0.44 ? 3 : (r1<0.78 ? 0 : 1);
        else                ai = r1 < 0.60 ? 0 : (r1<0.85 ? 2 : 3);
        props.push({k:0, th:th, dth:0.030 + rnd()*0.075, z:z + rnd()*14, dz:20 + rnd()*58,
                    h:h, ai:ai, win:2 + (rnd()*4|0), beacon: rnd()<0.14, lit:0.35 + rnd()*0.65});
      }
    }
  }
  for (var g = 0; g < ACTS; g++)
    props.push({k:1, z: actStartZ(g)+110, ai: (g>=6 && g<=7) ? 3 : 0, dz:0, big: g===6});
  props.push({k:1, z: ZEND+240, ai:0, dz:0, big:true});

  var SECT = ['INTRO','MISSION','PEDAGOGY','INNOVATION','LEARNER-CENTERED',
              'THE WAY','PROTOTYPE FLX','PROTOTYPE SUITE','SERVICES','CONTACT'];
  for (var q = 0; q < ACTS; q++)
    props.push({k:2, z: actStartZ(q)+300, dz:0, x:(q%2?118:96),
                y:(q%3===0?-54:(q%3===1?46:-8)), w:120, h:30,
                idx:(q<10?'0':'')+q, text:SECT[q].toUpperCase(), ai: (q===6||q===7)?3:0});

  props.push({k:3, z: actStartZ(6)+760, dz:0});                     /* the FLX core */
  props.push({k:4, z: 640, dz:0, size:235, a:0.42});                /* habitat insignia */
  props.push({k:4, z: actStartZ(9)+430, dz:0, size:300, a:0.34});

  props.forEach(function(p){ p.cz = p.z + (p.dz||0)*0.5 });
  props.sort(function(a,b){ return a.cz - b.cz });
  PCZ = new Float64Array(props.length);
  for (var i=0;i<props.length;i++) PCZ[i]=props[i].cz;
}
function lowerBound(v){var lo=0,hi=PCZ.length;
  while(lo<hi){var m=(lo+hi)>>1; if(PCZ[m]<v) lo=m+1; else hi=m;} return lo}

/* ==========================================================================
   Instance
   ========================================================================== */
function init(opts){
  opts = opts || {};
  var AMB = opts.mode !== 'flight';
  var cv = document.querySelector(opts.canvas || '#stage');
  if (!cv) return null;
  var ctx = cv.getContext('2d', {alpha:false});
  buildWorld();

  var MOB  = window.innerWidth < 820 || window.matchMedia('(pointer:coarse)').matches;
  var FARZ = AMB ? (MOB ? 820 : 1150) : (MOB ? 1050 : 1600);
  var DIM  = AMB ? (opts.dim != null ? opts.dim : 0.52) : 0;
  var LOGB = 1/Math.log(FARZ/NEARZ);

  /* traffic, camera-relative */
  var traffic = [], TN = AMB ? (MOB?26:64) : (MOB?55:130), rnd = mul32(4242);
  for (var t0=0;t0<TN;t0++)
    traffic.push({th:rnd()*TAU, r:R*(0.20+rnd()*0.68), d:60+rnd()*(FARZ*0.85),
                  v:(rnd()<0.42?-1:1)*(1.4+rnd()*5.2), len:14+rnd()*54,
                  ai: rnd()<0.22?3:(rnd()<0.6?0:2), a:0.25+rnd()*0.6});

  var coreImg = new Image(); coreImg.src = ASSETS + 'flx-core.png';
  var ttImg = new Image(), ttSprite = null;
  ttImg.onload = function(){
    var c = document.createElement('canvas');
    c.width = ttImg.naturalWidth; c.height = ttImg.naturalHeight;
    var g = c.getContext('2d');
    g.drawImage(ttImg,0,0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#a6e9f8'; g.fillRect(0,0,c.width,c.height);
    ttSprite = c;
  };
  ttImg.src = ASSETS + 'tt-mark.png';

  var W=0,H=0,W2=0,H2=0,DPR=1,F=900,starCv=null,starW=0,vignette=null;
  var cam = {x:0,y:0,z:Z0,bank:0};
  var roll=0, tt=0, lastT=0, prevZ=Z0, vel=0, running=false, frozen=false;
  var camTarget = Z0, dtG=0.016, hidden=false, lastDraw=0;
  var AMB_FPS = MOB ? 24 : 30;

  if (AMB){ cam.z = camTarget = prevZ = Z0 + clamp(opts.z||0.4,0,1)*ZSPAN; }

  /* ---------- viewport ---------- */
  function buildStars(){
    starCv = document.createElement('canvas');
    starCv.width = Math.max(2,W|0); starCv.height = Math.max(2,H|0);
    starW = starCv.width;
    var sc = starCv.getContext('2d'), sr = mul32(77123);
    var n = Math.round((W*H)/2100);
    for (var i=0;i<n;i++){
      var x=sr()*W, y=sr()*H, m=sr();
      var sz = m>0.985?2.1:(m>0.90?1.4:1);
      var a  = 0.28 + Math.pow(sr(),1.5)*0.72;
      var tint = m>0.93 ? (sr()<0.5?C_PERI:C_CYAN) : C_PAPER;
      sc.fillStyle = rgba(tint,a); sc.fillRect(x,y,sz,sz);
    }
    var gd = sc.createLinearGradient(0,H*0.1,W,H*0.9);
    gd.addColorStop(0,'rgba(116,53,198,0)');
    gd.addColorStop(0.45,'rgba(116,53,198,0.085)');
    gd.addColorStop(0.62,'rgba(12,174,207,0.055)');
    gd.addColorStop(1,'rgba(116,53,198,0)');
    sc.fillStyle = gd; sc.fillRect(0,0,W,H);
  }
  function buildVignette(){
    vignette = ctx.createRadialGradient(W2,H2,Math.min(W,H)*0.22,W2,H2,Math.max(W,H)*0.78);
    vignette.addColorStop(0,'rgba(4,5,13,0)');
    vignette.addColorStop(0.62,'rgba(4,5,13,0.15)');
    vignette.addColorStop(1,'rgba(4,5,13,0.62)');
  }
  function resize(){
    DPR = Math.min(window.devicePixelRatio||1, MOB?1.4:(AMB?1.5:1.75));
    W = window.innerWidth; H = window.innerHeight; W2 = W/2; H2 = H/2;
    cv.width = Math.round(W*DPR); cv.height = Math.round(H*DPR);
    cv.style.width = W+'px'; cv.style.height = H+'px';
    F = H * (MOB ? 0.86 : 0.78);
    buildStars(); buildVignette();
  }

  /* ---------- depth colour tables ---------- */
  var BK = 26;
  var BASE_FACE = [[26,31,56],[11,14,29],[36,43,76]];
  var faceLUT=[[],[],[]], edgeLUT=[[],[],[],[]], bkFog=new Float32Array(BK);
  function bucketOf(dz){var b=(Math.log(dz/NEARZ)*LOGB*BK)|0; return b<0?0:(b>=BK?BK-1:b)}
  function buildLUT(fog){
    for (var b=0;b<BK;b++){
      var dz = NEARZ*Math.pow(FARZ/NEARZ,(b+0.5)/BK);
      var f = 1 - Math.exp(-dz/FOGD);
      bkFog[b] = f;
      for (var j=0;j<3;j++) faceLUT[j][b] = rgb(mix(BASE_FACE[j], fog, f*0.80));
      for (var a=0;a<4;a++) edgeLUT[a][b] = rgba(ACCENTS[a], (1-f)*0.95 + 0.06);
    }
  }

  /* ---------- render ---------- */
  function render(){
    var p = clamp((cam.z - Z0)/ZSPAN, 0, 1);
    var x = clamp(p,0,0.9999)*ACTS, ai=x|0;
    var tint = mix(ACT_TINT[ai], ACT_TINT[Math.min(ACTS-1,ai+1)], x-ai);
    var fog = mix(C_VOID, tint, 0.155);
    fog = [fog[0]*0.82+2, fog[1]*0.82+3, fog[2]*0.82+8];
    buildLUT(fog);

    ctx.setTransform(DPR,0,0,DPR,0,0);
    ctx.fillStyle = rgb(C_VOID); ctx.fillRect(0,0,W,H);
    ctx.save();
    ctx.translate(W2,H2); ctx.rotate(cam.bank); ctx.scale(1.07,1.07); ctx.translate(-W2,-H2);

    var slabs = [], zz = 72;
    while (zz < FARZ){ slabs.push(zz); zz *= 1.17; }
    slabs.push(FARZ);
    var ring = [];
    for (var i=0;i<slabs.length;i++){
      var dz = slabs[i], s = F/dz;
      ring.push({s:s, cx:W2-cam.x*s, cy:H2-cam.y*s, r:R*s, ha:halfAngle(cam.z+dz), dz:dz});
    }

    /* window strips onto open space */
    var gaps = new Path2D(), any=false;
    for (i=0;i<ring.length-1;i++){
      var A=ring[i], B=ring[i+1];
      for (var s3=0;s3<3;s3++){
        var g0 = s3*THIRD + A.ha + roll, g1 = (s3+1)*THIRD - B.ha + roll;
        if (g1-g0 < 0.012) continue;
        any = true;
        gaps.moveTo(A.cx+Math.cos(g0)*A.r, A.cy+Math.sin(g0)*A.r);
        gaps.arc(A.cx,A.cy,A.r,g0,g1,false);
        gaps.arc(B.cx,B.cy,B.r,g1,g0,true);
        gaps.closePath();
      }
    }
    if (any){
      ctx.save(); ctx.clip(gaps);
      var off = ((tt*7) % starW + starW) % starW;
      ctx.drawImage(starCv,-off,0,starW,H);
      ctx.drawImage(starCv,starW-off,0,starW,H);
      drawPlanet();
      ctx.restore();
    }

    /* hull bands */
    for (i=0;i<ring.length-1;i++){
      var A2=ring[i], B2=ring[i+1];
      ctx.fillStyle = faceLUT[1][bucketOf(A2.dz)];
      ctx.beginPath();
      for (s3=0;s3<3;s3++){
        var c0=s3*THIRD-A2.ha+roll, c1=s3*THIRD+A2.ha+roll;
        var d0=s3*THIRD-B2.ha+roll, d1=s3*THIRD+B2.ha+roll;
        ctx.moveTo(A2.cx+Math.cos(c0)*A2.r, A2.cy+Math.sin(c0)*A2.r);
        ctx.arc(A2.cx,A2.cy,A2.r,c0,c1,false);
        ctx.lineTo(B2.cx+Math.cos(d1)*B2.r, B2.cy+Math.sin(d1)*B2.r);
        ctx.arc(B2.cx,B2.cy,B2.r,d1,d0,true);
        ctx.closePath();
      }
      ctx.fill();
    }

    /* longitudinal seams — the depth cue a tube lives on */
    var GRD=6, chunks=[[1,7],[6,13],[12,ring.length-1]];
    for (var ch=0;ch<3;ch++){
      var lo3=chunks[ch][0], hi3=Math.min(chunks[ch][1], ring.length-1);
      if (hi3<=lo3) continue;
      ctx.strokeStyle = rgba(mix(C_PERI,tint,0.42), (1-bkFog[bucketOf(ring[lo3].dz)])*0.15);
      ctx.lineWidth = 1; ctx.beginPath();
      for (s3=0;s3<3;s3++){
        for (var j=0;j<GRD;j++){
          var u=(j+0.5)/GRD*2-1;
          for (var m=lo3;m<=hi3;m++){
            var Rr=ring[m], ang=s3*THIRD+u*Rr.ha+roll;
            var xx=Rr.cx+Math.cos(ang)*Rr.r, yy=Rr.cy+Math.sin(ang)*Rr.r;
            if (m===lo3) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy);
          }
        }
      }
      ctx.stroke();
    }

    /* structural ribs */
    ctx.lineWidth = 1;
    for (i=1;i<ring.length;i++){
      var A3=ring[i];
      if (A3.r > Math.max(W,H)*3.0) continue;
      ctx.strokeStyle = rgba(mix(C_PERI,tint,0.5), (1-bkFog[bucketOf(A3.dz)])*0.30);
      ctx.beginPath(); ctx.arc(A3.cx,A3.cy,A3.r*0.998,0,TAU); ctx.stroke();
    }

    /* haze cap, then the light at the far end */
    var farR = ring[ring.length-1];
    ctx.fillStyle = rgb(mix(BASE_FACE[1], fog, 0.985));
    ctx.beginPath(); ctx.arc(farR.cx,farR.cy,farR.r*1.03,0,TAU); ctx.fill();

    var glowR = Math.max(W,H)*0.34;
    var gg = ctx.createRadialGradient(farR.cx,farR.cy,0,farR.cx,farR.cy,glowR);
    gg.addColorStop(0, rgba(tint,0.22));
    gg.addColorStop(0.22, rgba(tint,0.065));
    gg.addColorStop(1, rgba(tint,0));
    ctx.fillStyle = gg;
    ctx.fillRect(farR.cx-glowR, farR.cy-glowR, glowR*2, glowR*2);

    /* the city, far to near */
    var hi = lowerBound(cam.z+FARZ), lo = lowerBound(cam.z+NEARZ-60);
    for (i=hi-1;i>=lo;i--){
      var pr = props[i];
      if (pr.k===0) drawBuilding(pr);
      else if (pr.k===1) drawGate(pr);
      else if (pr.k===3) drawCore(pr);
      else if (pr.k===4) drawMark(pr);
      else drawSign(pr);
    }

    /* traffic */
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (i=0;i<traffic.length;i++) drawSpark(traffic[i]);
    ctx.lineCap = 'butt';
    var bg = ctx.createRadialGradient(farR.cx,farR.cy,0,farR.cx,farR.cy,glowR*0.75);
    bg.addColorStop(0, rgba(tint,0.11)); bg.addColorStop(1, rgba(tint,0));
    ctx.fillStyle = bg; ctx.fillRect(farR.cx-glowR, farR.cy-glowR, glowR*2, glowR*2);
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();

    ctx.fillStyle = vignette; ctx.fillRect(0,0,W,H);
    if (DIM > 0){ ctx.fillStyle = rgba(C_VOID, DIM); ctx.fillRect(0,0,W,H); }
  }

  function drawPlanet(){
    var a = tt*0.008 + 0.55;
    var px = W2 + Math.cos(a)*W*0.52 + W*0.16;
    var py = H2 + Math.sin(a*0.61)*H*0.50 - H*0.10;
    var pr = Math.min(W,H)*0.29;
    if (px < -pr*1.3 || px > W+pr*1.3 || py < -pr*1.3 || py > H+pr*1.3) return;

    var halo = ctx.createRadialGradient(px,py,pr*0.96,px,py,pr*1.30);
    halo.addColorStop(0,'rgba(12,174,207,0.13)');
    halo.addColorStop(1,'rgba(12,174,207,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(px-pr*1.35, py-pr*1.35, pr*2.7, pr*2.7);

    var g = ctx.createRadialGradient(px-pr*0.42, py-pr*0.46, pr*0.04, px, py, pr*1.02);
    g.addColorStop(0,'#4a6cba'); g.addColorStop(0.30,'#2b4784');
    g.addColorStop(0.58,'#1d2c5e'); g.addColorStop(0.82,'#151c40');
    g.addColorStop(1,'#121734');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px,py,pr,0,TAU); ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.arc(px,py,pr,0,TAU); ctx.clip();
    ctx.strokeStyle = 'rgba(124,144,229,0.13)';
    for (var i=-3;i<=3;i++){
      ctx.lineWidth = (i%2?1:2.2);
      ctx.beginPath(); ctx.ellipse(px, py+i*pr*0.24, pr*0.99, pr*0.13, 0, 0, TAU); ctx.stroke();
    }
    var term = ctx.createLinearGradient(px-pr*0.2, py-pr, px+pr, py+pr*0.7);
    term.addColorStop(0,'rgba(4,5,13,0)');
    term.addColorStop(0.55,'rgba(4,5,13,0.26)');
    term.addColorStop(1,'rgba(4,5,13,0.52)');
    ctx.fillStyle = term; ctx.fillRect(px-pr,py-pr,pr*2,pr*2);
    ctx.restore();

    ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(124,144,229,0.20)';
    ctx.beginPath(); ctx.arc(px,py,pr*1.004,0,TAU); ctx.stroke();
    ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(12,174,207,0.42)';
    ctx.beginPath(); ctx.arc(px,py,pr*1.004,-2.5,0.35); ctx.stroke();
  }

  function drawBuilding(b){
    var dz0 = b.z - cam.z;
    if (dz0 < NEARZ || dz0 > FARZ) return;
    var sN = F/dz0, sF = F/(dz0+b.dz);
    var wpx = R*b.dth*sN, hpx = b.h*sN;
    if (wpx < 0.7 || hpx < 0.7) return;

    var a0 = b.th+roll, a1 = a0+b.dth;
    var ca0=Math.cos(a0), sa0=Math.sin(a0), ca1=Math.cos(a1), sa1=Math.sin(a1);
    var r1 = R-b.h, cx=cam.x, cy=cam.y, bk=bucketOf(dz0);

    var oN0x=W2+(R*ca0-cx)*sN,  oN0y=H2+(R*sa0-cy)*sN;
    var oN1x=W2+(R*ca1-cx)*sN,  oN1y=H2+(R*sa1-cy)*sN;
    var iN0x=W2+(r1*ca0-cx)*sN, iN0y=H2+(r1*sa0-cy)*sN;
    var iN1x=W2+(r1*ca1-cx)*sN, iN1y=H2+(r1*sa1-cy)*sN;
    var iF0x=W2+(r1*ca0-cx)*sF, iF0y=H2+(r1*sa0-cy)*sF;
    var iF1x=W2+(r1*ca1-cx)*sF, iF1y=H2+(r1*sa1-cy)*sF;

    ctx.fillStyle = faceLUT[0][bk];
    ctx.beginPath();
    ctx.moveTo(iN0x,iN0y); ctx.lineTo(iN1x,iN1y); ctx.lineTo(iF1x,iF1y); ctx.lineTo(iF0x,iF0y);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = faceLUT[2][bk];
    ctx.beginPath();
    ctx.moveTo(oN0x,oN0y); ctx.lineTo(oN1x,oN1y); ctx.lineTo(iN1x,iN1y); ctx.lineTo(iN0x,iN0y);
    ctx.closePath(); ctx.fill();

    if (-sa0*cx + ca0*cy < -0.5){
      var oF0x=W2+(R*ca0-cx)*sF, oF0y=H2+(R*sa0-cy)*sF;
      ctx.fillStyle = faceLUT[1][bk];
      ctx.beginPath();
      ctx.moveTo(oN0x,oN0y); ctx.lineTo(iN0x,iN0y); ctx.lineTo(iF0x,iF0y); ctx.lineTo(oF0x,oF0y);
      ctx.closePath(); ctx.fill();
    } else if (sa1*cx - ca1*cy < -0.5){
      var oF1x=W2+(R*ca1-cx)*sF, oF1y=H2+(R*sa1-cy)*sF;
      ctx.fillStyle = faceLUT[1][bk];
      ctx.beginPath();
      ctx.moveTo(oN1x,oN1y); ctx.lineTo(iN1x,iN1y); ctx.lineTo(iF1x,iF1y); ctx.lineTo(oF1x,oF1y);
      ctx.closePath(); ctx.fill();
    }

    if (hpx <= 8 || wpx <= 2.2) return;

    ctx.strokeStyle = edgeLUT[b.ai][bk];
    ctx.lineWidth = dz0 < 220 ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(iN0x,iN0y); ctx.lineTo(iN1x,iN1y); ctx.lineTo(iF1x,iF1y); ctx.lineTo(iF0x,iF0y);
    ctx.closePath();
    ctx.moveTo(oN0x,oN0y); ctx.lineTo(iN0x,iN0y);
    ctx.moveTo(oN1x,oN1y); ctx.lineTo(iN1x,iN1y);
    ctx.stroke();

    if (dz0 < 430 && hpx > 26){
      var n = b.win;
      ctx.strokeStyle = rgba(mix(ACCENTS[b.ai],C_PAPER,0.35), (1-bkFog[bk])*0.55*b.lit);
      ctx.lineWidth = Math.max(0.7, Math.min(2.4, hpx/(n*7)));
      ctx.beginPath();
      for (var j=0;j<n;j++){
        var rj = R + (r1-R)*((j+0.72)/n);
        ctx.moveTo(W2+(rj*ca0-cx)*sN, H2+(rj*sa0-cy)*sN);
        ctx.lineTo(W2+(rj*ca1-cx)*sN, H2+(rj*sa1-cy)*sN);
      }
      ctx.stroke();
    }

    if (b.beacon && dz0 < 700){
      var br = Math.max(0.9, Math.min(4.2, 260/dz0));
      var pulse = 0.45 + 0.55*Math.abs(Math.sin(tt*1.7 + b.z*0.05));
      ctx.fillStyle = rgba(ACCENTS[b.ai], (1-bkFog[bk])*pulse);
      ctx.beginPath(); ctx.arc((iN0x+iN1x)*0.5,(iN0y+iN1y)*0.5,br,0,TAU); ctx.fill();
    }
  }

  function drawGate(g){
    var dz = g.z - cam.z;
    if (dz < 24 || dz > FARZ) return;
    var s = F/dz, cx = W2-cam.x*s, cy = H2-cam.y*s, rr = R*s;
    if (rr > Math.max(W,H)*3.6) return;
    var fade = 1 - bkFog[bucketOf(dz)], col = ACCENTS[g.ai];

    ctx.strokeStyle = rgba(col, fade*0.22);
    ctx.lineWidth = Math.max(1, Math.min(9, 2.4*s));
    ctx.beginPath();
    var spokes = g.big?12:8;
    for (var k=0;k<spokes;k++){
      var a = k*TAU/spokes + roll*0.6;
      ctx.moveTo(cx+Math.cos(a)*rr*0.995, cy+Math.sin(a)*rr*0.995);
      ctx.lineTo(cx+Math.cos(a)*rr*0.58,  cy+Math.sin(a)*rr*0.58);
    }
    ctx.stroke();

    ctx.strokeStyle = rgba(col, fade*0.30);
    ctx.lineWidth = Math.max(1.2, Math.min(46, 9*s));
    ctx.beginPath(); ctx.arc(cx,cy,rr*0.975,0,TAU); ctx.stroke();

    ctx.strokeStyle = rgba(mix(col,C_PAPER,0.3), fade*0.55);
    ctx.lineWidth = Math.max(1, Math.min(4, 0.9*s));
    ctx.beginPath(); ctx.arc(cx,cy,rr*0.40,0,TAU); ctx.stroke();
    if (g.big){ ctx.beginPath(); ctx.arc(cx,cy,rr*0.24,0,TAU); ctx.stroke(); }

    var lights=30, lr=rr*0.90, dot=Math.max(0.8, Math.min(9, 3.4*s));
    for (k=0;k<lights;k++){
      var an = k*TAU/lights + roll*1.5 + tt*0.42;
      var pulse = 0.35 + 0.65*Math.pow(Math.abs(Math.sin(an*3 - tt*2.4)),3);
      ctx.fillStyle = rgba(mix(col,C_PAPER,0.25), fade*pulse);
      ctx.beginPath(); ctx.arc(cx+Math.cos(an)*lr, cy+Math.sin(an)*lr, dot, 0, TAU); ctx.fill();
    }
  }

  function drawSign(g){
    var dz = g.z - cam.z;
    if (dz < 26 || dz > 1150) return;
    var s = F/dz, w = g.w*s, h = g.h*s;
    if (w < 10) return;
    var a = smoothstep(1150,820,dz) * smoothstep(26,150,dz);
    if (a < 0.004) return;
    var cx = W2+(g.x-cam.x)*s, cy = H2+(g.y-cam.y)*s;
    if (cx < -w || cx > W+w || cy < -h*3 || cy > H+h*3) return;
    var col = ACCENTS[g.ai], x0 = cx-w/2, y0 = cy-h/2;

    ctx.fillStyle = rgba(col, a*0.05); ctx.fillRect(x0,y0,w,h);
    var L = Math.min(w,h)*0.32;
    ctx.strokeStyle = rgba(col, a*0.7);
    ctx.lineWidth = Math.max(1, Math.min(2.6, h*0.04));
    ctx.beginPath();
    ctx.moveTo(x0,y0+L);     ctx.lineTo(x0,y0);     ctx.lineTo(x0+L,y0);
    ctx.moveTo(x0+w-L,y0);   ctx.lineTo(x0+w,y0);   ctx.lineTo(x0+w,y0+L);
    ctx.moveTo(x0+w,y0+h-L); ctx.lineTo(x0+w,y0+h); ctx.lineTo(x0+w-L,y0+h);
    ctx.moveTo(x0+L,y0+h);   ctx.lineTo(x0,y0+h);   ctx.lineTo(x0,y0+h-L);
    ctx.stroke();

    if (h > 16){
      ctx.textBaseline = 'middle';
      var pad = h*0.26, fs = h*0.30;
      ctx.font = '600 '+fs.toFixed(1)+'px Jura, sans-serif';
      ctx.fillStyle = rgba(col, a*0.95);
      ctx.fillText(g.idx, x0+pad, cy);
      var tx = x0 + pad + ctx.measureText(g.idx).width + h*0.36;
      var avail = (x0+w-pad) - tx, fs2 = h*0.27;
      ctx.letterSpacing = (fs2*0.13).toFixed(2)+'px';
      ctx.font = '500 '+fs2.toFixed(1)+'px Jura, sans-serif';
      var tw = ctx.measureText(g.text).width;
      if (tw > avail && avail > 4){
        fs2 *= avail/tw;
        ctx.letterSpacing = (fs2*0.13).toFixed(2)+'px';
        ctx.font = '500 '+fs2.toFixed(1)+'px Jura, sans-serif';
      }
      ctx.fillStyle = rgba(C_PAPER, a*0.9);
      ctx.fillText(g.text, tx, cy);
      ctx.letterSpacing = '0px';
    }
  }

  function drawCore(g){
    if (!coreImg.complete || !coreImg.naturalWidth) return;
    var dz = g.z - cam.z;
    if (dz < 26 || dz > 2700) return;
    var a = smoothstep(2700,1500,dz) * smoothstep(26,150,dz) * 0.93;
    if (a < 0.006) return;
    var s = F/dz, size = 460*s, cx = W2-cam.x*s, cy = H2-cam.y*s;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var gr = ctx.createRadialGradient(cx,cy,0,cx,cy,size*0.66);
    gr.addColorStop(0, rgba(C_CYAN, a*0.34));
    gr.addColorStop(0.45, rgba(C_CYAN, a*0.12));
    gr.addColorStop(1, rgba(C_CYAN,0));
    ctx.fillStyle = gr;
    ctx.fillRect(cx-size*0.62, cy-size*0.62, size*1.24, size*1.24);
    ctx.translate(cx,cy); ctx.rotate(tt*0.085); ctx.globalAlpha = a;
    ctx.drawImage(coreImg, -size/2, -size/2, size, size);
    ctx.restore();
  }

  function drawMark(g){
    if (!ttSprite) return;
    var dz = g.z - cam.z;
    if (dz < 24 || dz > 2400) return;
    var a = smoothstep(2400,1300,dz) * smoothstep(24,200,dz) * g.a;
    if (a < 0.006) return;
    var s = F/dz, size = g.size*s, cx = W2-cam.x*s, cy = H2-cam.y*s;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var gr = ctx.createRadialGradient(cx,cy,0,cx,cy,size*0.72);
    gr.addColorStop(0, rgba(C_CYAN, a*0.11));
    gr.addColorStop(0.5, rgba(C_CYAN, a*0.03));
    gr.addColorStop(1, rgba(C_CYAN,0));
    ctx.fillStyle = gr;
    ctx.fillRect(cx-size*0.72, cy-size*0.72, size*1.44, size*1.44);
    ctx.globalAlpha = a;
    ctx.drawImage(ttSprite, cx-size/2, cy-size/2, size, size);
    ctx.restore();
  }

  function drawSpark(p){
    if (!frozen){
      p.d += p.v * dtG * 34;
      var span = FARZ*0.85 - 50;
      if (p.d > FARZ*0.85) p.d -= span; else if (p.d < 50) p.d += span;
    }
    var dz = p.d;
    if (dz < 26) return;
    var bk = bucketOf(dz), al = p.a*(1-bkFog[bk])*0.85;
    if (al < 0.012) return;
    var s = F/dz, s2 = F/(dz+p.len), a = p.th+roll;
    var x = p.r*Math.cos(a)-cam.x, y = p.r*Math.sin(a)-cam.y;
    ctx.strokeStyle = rgba(ACCENTS[p.ai], al);
    ctx.lineWidth = Math.max(0.8, Math.min(3.4, 300/dz));
    ctx.beginPath(); ctx.moveTo(W2+x*s,H2+y*s); ctx.lineTo(W2+x*s2,H2+y*s2); ctx.stroke();
  }

  /* ---------- loop ---------- */
  function step(now){
    if (!running) return;
    requestAnimationFrame(step);
    if (hidden) { lastT = now; return; }
    if (AMB && now - lastDraw < 1000/AMB_FPS) return;
    lastDraw = now;

    var dt = Math.min(0.05,(now-lastT)/1000); lastT = now; dtG = dt;
    tt += dt; roll += dt*0.0625;

    if (AMB){
      cam.x = Math.sin(tt*0.13)*20;
      cam.y = Math.cos(tt*0.101)*17;
      cam.bank = Math.sin(tt*0.07)*0.012;
    } else {
      cam.z += (camTarget - cam.z) * (1 - Math.pow(0.0009, dt));
      var oldX = cam.x;
      cam.x = Math.sin(tt*0.19)*22  + Math.sin(cam.z*0.00135)*30;
      cam.y = Math.cos(tt*0.151)*19 + Math.cos(cam.z*0.00108 + 1.7)*26;
      var vx = (cam.x-oldX)/Math.max(dt,1e-4);
      var bankT = clamp(-vx*0.00055, -0.062, 0.062);
      cam.bank += (bankT - cam.bank)*Math.min(1, dt*3);
      vel += ((cam.z-prevZ)/Math.max(dt,1e-4) - vel)*Math.min(1, dt*3.5);
      prevZ = cam.z;
    }
    render();
    if (opts.onFrame) opts.onFrame(cam, vel);
  }

  var api = {
    resize: function(){ resize(); if (frozen) render(); },
    setTarget: function(z){ camTarget = z; },
    freeze: function(v){
      frozen = v;
      if (v){ running = false; render(); }
      else if (!running){ running = true; lastT = performance.now(); lastDraw = 0;
                          requestAnimationFrame(step); }
    },
    jump: function(z){ cam.z = camTarget = prevZ = z; render(); },
    Z0:Z0, ZSPAN:ZSPAN, ACTS:ACTS, actStartZ:actStartZ,
    get z(){ return cam.z; },
    get velocity(){ return vel; }
  };

  document.addEventListener('visibilitychange', function(){
    hidden = document.hidden;
    if (!hidden) lastT = performance.now();
  });
  var rt = 0;
  window.addEventListener('resize', function(){
    clearTimeout(rt); rt = setTimeout(api.resize, 140);
  }, {passive:true});

  resize();
  if (document.fonts && document.fonts.ready)
    document.fonts.ready.then(function(){ if (frozen) render(); });
  ttImg.addEventListener('load', function(){ if (frozen) render(); });
  coreImg.addEventListener('load', function(){ if (frozen) render(); });

  api.freeze(!!opts.frozen);
  return api;
}

return { init: init, Z0:Z0, ZSPAN:ZSPAN, ACTS:ACTS, actStartZ:actStartZ };
})();
