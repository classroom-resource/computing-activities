/* ===== Progress kit v1: keep this block identical on every Python practice page ===== */
/* Name, one progress file for all Python pages (save, load with merge), reminders to save,
   close warning, active time, misconception tags and error tracking. Nothing is sent anywhere. */
var KIT = (function(){
const PUPIL_KEY = "bhoa-pupil-v1", FORMAT = "bhoa-python-progress", NUDGE_EVERY = 5, IDLE_MS = 120000, TICK = 5;
@@ANALYSE@@
let quiet = false, blocked = false, lastAct = Date.now(), ticks = 0, memPupil = null;
function readPupil(){
  let p = memPupil ? JSON.parse(memPupil) : {};
  if (!memPupil) try { p = JSON.parse(localStorage.getItem(PUPIL_KEY) || "{}") || {}; } catch(e){}
  return Object.assign({ name:"", dev:"", lastExport:null, doneSince:0, nextNudge:NUDGE_EVERY, dirty:false }, p);
}
function writePupil(p){ try { localStorage.setItem(PUPIL_KEY, JSON.stringify(p)); memPupil = null; } catch(e){ memPupil = JSON.stringify(p); } }
function updPupil(f){ const p = readPupil(); f(p); writePupil(p); return p; }
if (!readPupil().dev) updPupil(p => { p.dev = Math.random().toString(36).slice(2, 10); });
const DEV = readPupil().dev;
function normName(s){ return String(s || "").toLowerCase().replace(/[^a-zÀ-ɏ]+/g, " ").trim(); }

/* ---- page description, so a progress file explains itself ---- */
function pageMeta(){
  return { python: true, v: 1, title: ($(".brand") || {}).textContent || document.title, file: location.pathname.split("/").pop() || "",
    sections: SECTIONS.map(s => ({ id: s.id, title: s.title, tasks: s.tasks.map(t => {
      const tags = new Set(t.tags || []);
      (t.options || []).forEach((o, i) => { if (o.tag && i !== t.answer) tags.add(o.tag); });
      return { id: t.id, title: t.title, type: t.type, kind: t.kind || null, plus: !!t.plus, tags: [...tags], ttags: t.tags || [] };
    }) })) };
}
state.meta = pageMeta();

/* ---- wrap engine functions (all declared in this same scope) ---- */
const _save = save;
save = function(){ if (blocked) return; if (!quiet) state.updatedAt = Date.now(); _save(); };
function quietSave(){ quiet = true; save(); quiet = false; }
const _setStatus = setStatus;
setStatus = function(id, s){
  const before = (state.tasks[id] || {}).status;
  _setStatus(id, s);
  const r = state.tasks[id];
  if (r && r.status !== before){
    r.doneAt = Date.now(); save();
    const p = updPupil(p => { p.doneSince = (p.doneSince || 0) + 1; p.dirty = true; });
    refresh();
    if (p.doneSince >= (p.nextNudge || NUDGE_EVERY)) setTimeout(showNudge, 400);
  }
};
const _buildNav = buildNav;
buildNav = function(){ _buildNav(); mountPanel(); };
const _refreshChrome = refreshChrome;
refreshChrome = function(){ _refreshChrome(); refresh(); };
const _renderIntro = renderIntro;
renderIntro = function(main){ _renderIntro(main); introExtras(main); };
const _renderFinish = renderFinish;
renderFinish = function(main){ _renderFinish(main); finishExtras(main); };

/* ---- recorders called from small hooks in the engine ---- */
function wrong(t, i){
  const o = t.options && t.options[i]; if (!o || !o.tag || isDone(t.id)) return;
  const r = ts(t.id); (r.tags = r.tags || []).push({ tag: o.tag, at: Date.now() });
}
function errCategory(res){
  if (res.kind === "timeout" || res.kind === "toomuch") return "infinite-loop";
  if (res.kind === "noinput") return "no-input";
  const s = (res.ex && (res.ex.last || "")) || "";
  const rules = [[/Indentation|unindent|inconsistent use of tabs/, "indentation"], [/expected ':'/, "colon"], [/NoneType/, "no-return"],
    [/can only concatenate str|unsupported operand type\(s\) for \+: '(int|str)' and '(int|str)'/, "str-join"],
    [/positional argument/, "arguments"], [/NameError/, "name"], [/IndexError/, "index"], [/invalid literal for int/, "int-input"],
    [/never closed|unmatched|does not match|unexpected EOF/, "brackets"], [/unterminated string|EOL while scanning/, "quotes"],
    [/Maybe you meant '=='/, "equals"], [/SyntaxError/, "syntax"]];
  for (const [re, c] of rules) if (re.test(s)) return c;
  return "other";
}
function runError(id, res){
  if (!res || res.kind === "ok") return;
  const r = ts(id), c = errCategory(res); r.errs = r.errs || {}; r.errs[c] = (r.errs[c] || 0) + 1; save();
}
function habit(id, kind){ const r = ts(id); r.habits = r.habits || {}; r.habits[kind] = (r.habits[kind] || 0) + 1; save(); }

/* ---- active time: counts only while this tab is visible and the pupil was active in the last 2 minutes ---- */
["pointerdown", "keydown", "wheel", "scroll", "touchstart", "mousemove"].forEach(ev => addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
setInterval(() => {
  if (document.hidden || Date.now() - lastAct > IDLE_MS) return;
  const v = state.view, sec = SECTIONS.find(s => s.id === v.page);
  let bucket;
  if (sec){ const t = sec.tasks[Math.min(v.task || 0, sec.tasks.length - 1)]; const r = ts(t.id); bucket = r.secs = r.secs || {}; }
  else bucket = state.pageSecs = state.pageSecs || {};
  bucket[DEV] = (bucket[DEV] || 0) + TICK;
  state.lastActive = Date.now();
  if (++ticks % 6 === 0) quietSave();
}, TICK * 1000);
addEventListener("pagehide", () => { quietSave(); });

/* ---- close warning when tasks have been done since the last save to a file ---- */
addEventListener("beforeunload", e => { if (!blocked && readPupil().dirty){ e.preventDefault(); e.returnValue = ""; } });

/* ---- collect, merge, export, import ---- */
function isPythonState(k, v){ return /^bhoa-/.test(k) && k !== PUPIL_KEY && !/y11mock/.test(k) && v && typeof v === "object" && v.tasks && typeof v.tasks === "object"; }
function lsKeys(){ const a = []; try { for (let i = 0; i < localStorage.length; i++) a.push(localStorage.key(i)); } catch(e){} return a; }
function lsGet(k){ try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } }
function collect(){
  const pages = {};
  for (const k of lsKeys()){ const v = lsGet(k); if (isPythonState(k, v)) pages[k] = v; }
  pages[STORE_KEY] = state;
  return pages;
}
function fileName(name){ return "python-practice-" + (String(name).trim().replace(/[^A-Za-z0-9À-ɏ]+/g, "-").replace(/^-+|-+$/g, "") || "progress") + ".json"; }
function buildExport(){
  state.meta = pageMeta(); quietSave();
  return { format: FORMAT, version: 1, name: readPupil().name, exportedAt: new Date().toISOString(), device: DEV, pages: collect() };
}
function exportFile(){
  const p = readPupil();
  if (!p.name){ askName(exportFile); return; }
  const data = buildExport();
  const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
  const a = el("a", { href: url, download: fileName(p.name) }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  updPupil(q => { q.lastExport = data.exportedAt; q.doneSince = 0; q.nextNudge = NUDGE_EVERY; q.dirty = false; });
  const n = $("#kitnudge"); if (n) n.remove();
  refresh();
  toast("Saved " + fileName(p.name) + ". It is usually in your **Downloads** folder: move it to **OneDrive**, or hand it in on **Teams**.");
}
function pickFile(){
  const inp = el("input", { type: "file", accept: ".json,application/json", hidden: true });
  inp.addEventListener("change", () => { const f = inp.files && inp.files[0]; inp.remove(); if (f) f.text().then(loadText, () => toast("That file couldn't be read.")); });
  document.body.append(inp); inp.click();
}
function loadText(text){
  let d = null; try { d = JSON.parse(text); } catch(e){}
  if (!d || d.format !== FORMAT || !d.pages){ toast("That isn't a Python practice progress file. Look for a file called **python-practice-** followed by your name."); return; }
  const p = readPupil();
  if (p.name && d.name && normName(p.name) !== normName(d.name)){
    if (!confirm("This file belongs to " + d.name + ", but this computer has " + p.name + "'s progress. Loading it will mix the two together.\n\nLoad it anyway?")) return;
  }
  let n = 0;
  for (const [k, v] of Object.entries(d.pages)){
    if (!isPythonState(k, v)) continue;
    n++;
    if (k === STORE_KEY){ state = mergeState(state, v); state.meta = pageMeta(); }
    else { const cur = lsGet(k); try { localStorage.setItem(k, JSON.stringify(mergeState(cur, v))); } catch(e){} }
  }
  if (!p.name && d.name) updPupil(q => { q.name = d.name; });
  save(); render();
  toast("Progress loaded from your file: " + n + " page" + (n === 1 ? "" : "s") + ". Anything you had already done on this computer has been kept too.");
}
function startFresh(){
  if (!confirm("Start fresh?\n\nThis removes the name and all Python practice progress from this computer. If this is your work, press Cancel and save your progress file first.")) return;
  blocked = true;
  const keys = lsKeys().filter(k => k === PUPIL_KEY || isPythonState(k, lsGet(k)));
  keys.forEach(k => { try { localStorage.removeItem(k); } catch(e){} });
  location.reload();
}

/* ---- name ---- */
function askName(then){
  const d = el("dialog", { class: "kitdlg", "aria-labelledby": "kitdlgh" });
  const inp = el("input", { type: "text", id: "kitname", maxlength: "60", autocomplete: "name", value: readPupil().name });
  const err = el("p", { class: "kiterr", role: "alert" });
  const ok = () => { const v = inp.value.trim().replace(/\s+/g, " "); if (v.length < 2){ err.textContent = "Type your first name and surname."; inp.focus(); return; } updPupil(p => { p.name = v; }); d.close(); d.remove(); refresh(); render(); if (then) then(); };
  inp.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); ok(); } });
  inp.addEventListener("input", () => { err.textContent = ""; });
  d.append(el("h2", { id: "kitdlgh" }, "What's your name?"),
    el("label", { for: "kitname", class: "lbl" }, "First name and surname"), inp, err,
    el("p", { class: "kitnote" }, "It is only kept on this computer and in your progress file, so your teacher knows whose work it is."),
    el("div", { class: "btnrow" }, el("button", { class: "btn primary", onclick: ok }, "Save my name"), el("button", { class: "btn quiet", onclick: () => { d.close(); d.remove(); } }, "Cancel")));
  document.body.append(d); d.showModal(); inp.focus();
}

/* ---- sidebar panel ---- */
function ago(iso){
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now"; if (m < 60) return m + " minute" + (m === 1 ? "" : "s") + " ago";
  const h = Math.round(m / 60); if (h < 24) return h + " hour" + (h === 1 ? "" : "s") + " ago";
  const dd = Math.round(h / 24); return dd + " day" + (dd === 1 ? "" : "s") + " ago";
}
function mountPanel(){
  const nav = $("nav.sections"); if (!nav || $("#kitpanel")) return;
  nav.append(el("div", { id: "kitpanel", "aria-label": "Your progress file" }));
  refresh();
}
function refresh(){
  const box = $("#kitpanel"); if (!box) return;
  const p = readPupil(); box.innerHTML = "";
  if (p.name) box.append(el("p", { class: "kitname" }, el("span", { class: "kitlbl" }, "Your name"), el("b", null, p.name), el("button", { class: "kitlink", onclick: startFresh }, "Not you? Start fresh")));
  else box.append(el("button", { class: "btn quiet kitbtn", onclick: () => askName() }, "Add your name"));
  box.append(el("button", { class: "btn primary kitbtn", onclick: exportFile }, "⤓ Save my progress"),
             el("button", { class: "btn quiet kitbtn", onclick: pickFile }, "⤒ Load progress"));
  const warn = p.doneSince > 0;
  box.append(el("p", { class: "kitstatus" + (warn ? " warn" : "") }, p.lastExport ? "Last saved " + ago(p.lastExport) + "." + (warn ? " " + p.doneSince + " task" + (p.doneSince === 1 ? "" : "s") + " done since." : "") : warn ? "Not saved to a file yet. " + p.doneSince + " task" + (p.doneSince === 1 ? "" : "s") + " done." : "Save at the end of every lesson."));
}

/* ---- reminders and messages ---- */
function toast(text){
  const old = $("#kittoast"); if (old) old.remove();
  const t = el("div", { id: "kittoast", class: "msg info", role: "status" }, el("p", { html: md(text) }), el("button", { class: "btn quiet", onclick: () => t.remove() }, "OK"));
  const main = $("main"); main.prepend(t); t.scrollIntoView({ block: "nearest" });
}
function showNudge(){
  if ($("#kitnudge")) return;
  const p = readPupil();
  const card = el("div", { id: "kitnudge", class: "msg info", role: "status" },
    el("h3", null, "Time to save"),
    el("p", { html: md("You've done **" + p.doneSince + " tasks** since you last saved. Save your progress so you can carry on from any computer, and hand it in on Teams.") }),
    el("div", { class: "btnrow" }, el("button", { class: "btn primary", onclick: exportFile }, "⤓ Save now"),
      el("button", { class: "btn quiet", onclick: () => { updPupil(q => { q.nextNudge = (q.doneSince || 0) + NUDGE_EVERY; }); card.remove(); } }, "Later")));
  const nn = $(".nav-next"); if (nn) nn.before(card); else $("main").append(card);
}

/* ---- intro and finish additions ---- */
function introExtras(main){
  const steps = $("ol.steps", main);
  if (steps) steps.append(el("li", { html: md("At the end of each lesson, press **Save my progress** (in the menu). It saves **all** your Python pages in one file. Hand it in on Teams, and use **Load progress** to carry on from another computer.") }));
  const p = readPupil();
  const head = $(".sechead", main);
  if (!p.name){
    const inp = el("input", { type: "text", id: "kitintroname", maxlength: "60", autocomplete: "name" });
    const err = el("p", { class: "kiterr", role: "alert" });
    const go2 = () => { const v = inp.value.trim().replace(/\s+/g, " "); if (v.length < 2){ err.textContent = "Type your first name and surname."; inp.focus(); return; } updPupil(q => { q.name = v; }); refresh(); render(); };
    inp.addEventListener("keydown", e => { if (e.key === "Enter") go2(); });
    inp.addEventListener("input", () => { err.textContent = ""; });
    const card = el("div", { class: "card kitwho" }, el("h2", null, "What's your name?"),
      el("label", { for: "kitintroname", class: "lbl" }, "First name and surname"), inp, err,
      el("p", { class: "kitnote" }, "It is only kept on this computer and in your progress file. Coming from another computer? Load your file instead."),
      el("div", { class: "btnrow" }, el("button", { class: "btn primary", onclick: go2 }, "Save my name"), el("button", { class: "btn quiet", onclick: pickFile }, "⤒ Load my file")));
    if (head) head.after(card); else main.prepend(card);
  } else if (head) head.after(el("p", { class: "kitwelcome", html: md("Welcome, **" + p.name + "**. ") }, el("button", { class: "kitlink", onclick: startFresh }, "Not you? Start fresh")));
}
function finishExtras(main){
  const p = readPupil();
  const card = $(".card", main);
  const mins = Math.round(pageSecs(state) / 60);
  const big = $(".bigstat", main);
  if (big) big.append(el("div", null, el("b", null, String(mins)), "minutes on this page"));
  if (card && p.name) card.querySelector("h2").after(el("p", { class: "kitfinname" }, "Name: ", el("b", null, p.name)));
  const sv = el("div", { class: "card kitfin" }, el("h2", null, "Save and hand in"),
    el("ol", { class: "steps" },
      el("li", { html: md("Press **Save my progress**. The file covers **all** your Python pages.") }),
      el("li", { html: md("Hand in the file on **Teams**, and keep a copy in **OneDrive**.") })),
    el("div", { class: "btnrow" }, el("button", { class: "btn primary", onclick: exportFile }, "⤓ Save my progress")));
  const watch = tagEvidence(collect()).filter(x => x.level === "showing").slice(0, 5);
  if (watch.length) sv.append(el("h3", null, "Things to watch"),
    el("p", { class: "kitnote" }, "Ideas that tripped you up. Keep them in mind; they will come up again."),
    el("ul", { class: "qs" }, watch.map(w => el("li", { html: md("**" + (TAGS[w.tag] || [w.tag])[0] + ".** " + ((TAGS[w.tag] || [])[1] || "")) }))));
  if (card) card.after(sv); else main.append(sv);
}
return { wrong, runError, habit, codeAt: (r) => { r.codeAt = Date.now(); },
  test: { buildExport, loadText, mergeState, collect, tagEvidence, readPupil, showNudge } };
})();
/* ===== end progress kit ===== */
