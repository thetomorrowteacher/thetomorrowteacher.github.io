/* ==========================================================================
   Interactive widgets: the PFLX console preview and the platform configurator.
   Both are self-contained, no-backend, and no-op if their markup isn't present.
   ========================================================================== */
(function(){
'use strict';

/* ---------------------------------------------------------------- console */
Array.prototype.forEach.call(document.querySelectorAll('[data-console]'), function(root){
  var tabs = root.querySelectorAll('.console-tab');
  var panes = root.querySelectorAll('.console-pane');
  Array.prototype.forEach.call(tabs, function(tab){
    tab.addEventListener('click', function(){
      var key = tab.getAttribute('data-tab');
      Array.prototype.forEach.call(tabs, function(t){
        t.classList.toggle('is-active', t === tab);
        t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
      });
      Array.prototype.forEach.call(panes, function(p){
        p.classList.toggle('is-active', p.getAttribute('data-pane') === key);
      });
    });
  });

  var nodes = root.querySelectorAll('.tree-node');
  var detail = root.querySelector('.tree-detail');
  Array.prototype.forEach.call(nodes, function(node){
    node.addEventListener('click', function(){
      Array.prototype.forEach.call(nodes, function(n){ n.setAttribute('aria-pressed','false'); });
      node.setAttribute('aria-pressed','true');
      if (detail){
        detail.innerHTML = '<b>' + node.getAttribute('data-title') + '</b>' + node.getAttribute('data-desc');
      }
    });
  });
});

/* -------------------------------------------------------------- wizard */
var wiz = document.querySelector('[data-wizard]');
if (wiz){
  var steps = [].slice.call(wiz.querySelectorAll('.wizard-step'));
  var progress = [].slice.call(wiz.querySelectorAll('.wizard-progress i'));
  var backBtn = wiz.querySelector('[data-action="back"]');
  var nextBtn = wiz.querySelector('[data-action="next"]');
  var summary = wiz.querySelector('[data-summary]');
  var summaryBody = wiz.querySelector('[data-summary-body]');
  var summaryCta = wiz.querySelector('[data-summary-cta]');
  var restartBtn = wiz.querySelector('[data-action="restart"]');
  var nav = wiz.querySelector('.wizard-nav');
  var cur = 0;
  var picks = {};

  var AUDIENCE = {
    k12: 'a K&ndash;12 school or district',
    highered: 'a higher-ed or training program',
    corporate: 'a corporate learning &amp; development team',
    community: 'an individual-facing or creator community'
  };
  var GOAL = {
    skills: {label:'skill development and portfolios', sentence:'a system centered on skill-tree pathways and a living portfolio that proves what your people can do'},
    pdmgmt: {label:'professional development management', sentence:'a season-to-checkpoint-to-project structure that plans, assigns, and tracks development on a real cadence'},
    community: {label:'community and competition', sentence:'a space built around collaboration, live challenges, and healthy competitive pressure'},
    certification: {label:'onboarding and certification', sentence:'a guided, gated path that verifies competency before someone is certified or cleared'}
  };
  var DEPTH = {
    light: {label:'light gamification', sentence:'clear progress tracking and recognition, without a full game economy'},
    full: {label:'a full console experience', sentence:'a living economy with currency, ranks, and competitive arenas layered on top'}
  };
  var NEEDS = {
    ai: 'An AI guide that adapts to each person&rsquo;s progress',
    cohort: 'Live cohort and checkpoint management for hosts and admins',
    integrations: 'Integration with the tools you already run',
    network: 'A global or cross-organization community layer'
  };

  function showStep(i){
    steps.forEach(function(s,idx){ s.classList.toggle('is-active', idx===i); });
    progress.forEach(function(p,idx){ p.classList.toggle('on', idx<=i); });
    backBtn.disabled = i===0;
    nextBtn.textContent = i===steps.length-1 ? 'See what we’d build' : 'Next';
  }

  wiz.addEventListener('click', function(e){
    var opt = e.target.closest('.wizard-option');
    if (!opt) return;
    var group = opt.closest('.wizard-options');
    var multi = group.getAttribute('data-multi') === 'true';
    var key = group.getAttribute('data-group');
    if (!multi){
      Array.prototype.forEach.call(group.querySelectorAll('.wizard-option'), function(o){
        o.classList.remove('picked'); o.setAttribute('aria-pressed','false');
      });
      opt.classList.add('picked'); opt.setAttribute('aria-pressed','true');
      picks[key] = opt.getAttribute('data-value');
    } else {
      opt.classList.toggle('picked');
      opt.setAttribute('aria-pressed', opt.classList.contains('picked') ? 'true' : 'false');
      var set = picks[key] || (picks[key] = []);
      var v = opt.getAttribute('data-value');
      var at = set.indexOf(v);
      if (opt.classList.contains('picked')){ if (at<0) set.push(v); }
      else if (at>=0){ set.splice(at,1); }
    }
  });

  function buildSummary(){
    var a = AUDIENCE[picks.audience] || 'your organization';
    var g = GOAL[picks.goal] || GOAL.skills;
    var d = DEPTH[picks.depth] || DEPTH.light;
    var needs = picks.needs || [];

    var p = 'For ' + a + ', we’d build a platform centered on ' + g.sentence +
      ', at ' + d.label + '.';
    summaryBody.innerHTML = '<p>' + p + '</p>' +
      (needs.length ? '<ul>' + needs.map(function(n){ return '<li>' + NEEDS[n] + '</li>'; }).join('') + '</ul>' : '');

    var plain = 'Audience: ' + a.replace(/&ndash;/g,'-').replace(/&amp;/g,'&') + '\n' +
      'Goal: ' + g.label + '\n' +
      'Gamification depth: ' + d.label + '\n' +
      (needs.length ? 'Also want: ' + needs.map(function(n){ return NEEDS[n].replace(/&rsquo;/g,'’'); }).join('; ') + '\n' : '') +
      '\nTell us more about what you have in mind:\n';
    var body = 'Hi — I used the platform configurator on your site. Here is what I’m thinking:\n\n' + plain;
    summaryCta.href = 'mailto:info@thetomorrowteacher.org?subject=' +
      encodeURIComponent('Custom platform enquiry') + '&body=' + encodeURIComponent(body);
  }

  nextBtn.addEventListener('click', function(){
    if (cur < steps.length-1){ cur++; showStep(cur); }
    else {
      buildSummary();
      nav.style.display = 'none';
      wiz.querySelector('.wizard-progress').style.display = 'none';
      steps[cur].classList.remove('is-active');
      summary.classList.add('is-active');
    }
  });
  backBtn.addEventListener('click', function(){ if (cur>0){ cur--; showStep(cur); } });
  if (restartBtn){
    restartBtn.addEventListener('click', function(){
      picks = {}; cur = 0;
      Array.prototype.forEach.call(wiz.querySelectorAll('.wizard-option'), function(o){
        o.classList.remove('picked'); o.setAttribute('aria-pressed','false');
      });
      summary.classList.remove('is-active');
      nav.style.display = ''; wiz.querySelector('.wizard-progress').style.display = '';
      showStep(0);
    });
  }
  showStep(0);
}
})();
