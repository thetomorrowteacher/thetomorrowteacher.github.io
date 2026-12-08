(function () {
if (!window.supabase || !window.TT_SUITE) { document.getElementById("v-loading").textContent = "Sign in is unavailable right now. Please email info@thetomorrowteacher.org."; return; }
const { createClient } = window.supabase;
const cfg = window.TT_SUITE;
const sb = createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { flowType: "pkce", detectSessionInUrl: true, persistSession: true } });
const $ = (id) => document.getElementById(id);
const views = ["v-loading", "v-out", "v-pending", "v-in"];
const show = (v) => views.forEach((x) => ($(x).hidden = x !== v));
const LOGOS = { trellis: "logo-trellis.png", "prototype-flx": "logo-pflx.png", "nexus-studio": "logo-nexus.png", helm: "logo-helm.png", morpheus: "logo-morpheus.png" };

async function render() {
  try { await renderInner(); } catch (e) { $("v-loading").textContent = "Something went wrong loading the suite. Please refresh."; show("v-loading"); }
}
async function renderInner() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return show("v-out");
  const email = (session.user.email || "").toLowerCase();
  document.querySelectorAll(".who").forEach((n) => (n.textContent = email || "your GitHub account"));
  const { data: me } = await sb.from("suite_members").select("role").maybeSingle();
  if (!me) {
    const { data: req } = await sb.from("suite_requests").select("created_at").maybeSingle();
    $("req-form").hidden = !!req; $("req-done").hidden = !req;
    return show("v-pending");
  }
  const { data: apps, error } = await sb.from("suite_apps").select("slug,name,launch_url").order("sort");
  const grid = $("apps"); grid.textContent = "";
  if (error) { grid.textContent = "Could not load the suite. Please refresh."; return show("v-in"); }
  apps.forEach((a, i) => {
    const el = document.createElement(a.launch_url ? "a" : "div");
    el.className = "cell";
    if (a.launch_url) { el.href = a.launch_url; el.target = "_blank"; el.rel = "noopener"; }
    el.innerHTML = `<span class="num">0${i + 1}</span><img class="applogo" alt="" src="../assets/img/suite/${LOGOS[a.slug] || ""}"><h3></h3><p class="beta-note">Beta</p><span class="arw"></span>`;
    el.querySelector("h3").textContent = a.name;
    el.querySelector(".arw").innerHTML = a.launch_url ? "Launch <span>&rarr;</span>" : "Launch link coming soon";
    grid.appendChild(el);
  });
  show("v-in");
}

$("signin").addEventListener("click", async () => {
  await sb.auth.signInWithOAuth({ provider: "github", options: { redirectTo: location.origin + location.pathname } });
});
document.querySelectorAll(".signout").forEach((b) => b.addEventListener("click", async () => { await sb.auth.signOut(); render(); }));
$("req-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const { data: { user } } = await sb.auth.getUser();
  const { error } = await sb.from("suite_requests").insert({
    user_id: user.id, email: (user.email || "").toLowerCase(),
    full_name: user.user_metadata?.full_name || user.user_metadata?.user_name || null,
    reason: $("reason").value.slice(0, 500) || null,
  });
  $("req-msg").textContent = error ? "That didn't go through. Please try again." : "";
  if (!error) { $("req-form").hidden = true; $("req-done").hidden = false; }
});
sb.auth.onAuthStateChange(() => render());
render();
})();
