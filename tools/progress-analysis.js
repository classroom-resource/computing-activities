/* Shared by the practice pages (Finish screen) and python-overview.html. Keep identical in both. */
const TAGS = {
  "quotes-vs-variable":   ["Text in quotes vs a variable or calculation", "Without quotes, Python uses the value a name holds, or works the calculation out. With quotes, it prints the text exactly."],
  "indentation-scope":    ["Which lines are inside a loop or if", "Only the indented lines belong to the loop or the if. A line that isn't indented runs once, afterwards."],
  "loop-variable":        ["What the loop variable holds each time round", "Each time round, the loop variable holds the next character, item or number, one at a time."],
  "loop-count":           ["How many times a loop runs", "Count the characters, items or numbers. The indented lines run once for each one."],
  "range-start":          ["range() starts at 0, and the start number is included", "range(4) starts at 0. range(2, 6) starts at 2, and 2 is included."],
  "range-stop":           ["range() stops before the stop number", "range() stops before the stop number: range(1, 4) gives 1, 2, 3."],
  "range-step":           ["Steps and counting down with range()", "The third number is the step. A negative step counts down, and the stop number is still never reached."],
  "condition-boundary":   ["< or <= at the edge of a condition", "Check the last value carefully: does < or <= let it through?"],
  "condition-first":      ["A while condition is checked before the loop runs", "A while loop checks its condition first, so it can run zero times."],
  "update-order":         ["The order of lines inside a loop", "Trace the lines in order: does the print come before or after the update?"],
  "infinite-loop":        ["Why a loop never ends", "Something inside the loop must change the variable in the condition, so it can become False."],
  "selection-logic":      ["Which branch of an if runs", "Only one branch of an if, elif and else runs: the first one whose condition is True."],
  "plus-adds-or-joins":   ["+ adds numbers but joins text", "+ adds two numbers, but joins two pieces of text."],
  "index-from-zero":      ["List indexes start at 0", "The first item is at index 0, so index 1 is the second item."],
  "index-one-item":       ["An index gives one item", "An index picks one item from the list, not the whole list."],
  "index-vs-value":       ["An index is a position, not a value", "The number in square brackets is a position. In a for loop over a list, the variable holds the items themselves."],
  "append-vs-change":     ["append adds; an index with = replaces", "append adds a new item to the end. names[2] = \"x\" replaces the item at index 2."],
  "row-then-item":        ["2D lists: the row comes first", "In a 2D list, the first index picks the row and the second picks the item in it."],
  "rows-are-lists":       ["2D lists: each row is a list", "Each row of a 2D list is a list of its own. len() counts the rows."],
  "def-not-run":          ["def doesn't run the code until it's called", "def only defines a subroutine. Its body runs each time it is called."],
  "call-brackets":        ["A call needs brackets", "To call a subroutine, write its name with brackets: greet()."],
  "define-before-call":   ["Define a subroutine before calling it", "Python reads from the top, so the def must come before the first call."],
  "argument-passing":     ["Passing values in: names don't have to match", "The value in the call is copied into the parameter. The names don't have to match."],
  "argument-order":       ["Passing values in: they are matched in order", "Values are matched in order: the first value goes into the first parameter."],
  "print-vs-return":      ["print vs return", "print shows a value on the screen. return sends it back to the program so it can be used."],
  "use-return-value":     ["Using a returned value", "Store a returned value in a variable, print it, or use it in a calculation. Otherwise it is lost."],
  "return-stops":         ["return stops the function", "As soon as Python reaches return, the function stops."],
  "function-or-procedure":["Telling a function from a procedure", "Ask: does it send a value back with return? If yes, it is a function. If not, it is a procedure."],
  "local-variables":      ["Local and global variables", "A variable made inside a subroutine is local: the rest of the program can't see it. Return the value instead."],
  "why-subroutines":      ["Why we use subroutines", "Subroutines let you reuse code, break a problem into parts, and test and fix each part on its own."]
};
const ERR_LABELS = {
  "indentation": "Indentation", "colon": "Missing colon", "str-join": "Joining text and numbers without str()",
  "brackets": "Brackets", "quotes": "Quote marks", "equals": "= instead of ==", "name": "Unknown names (spelling, or used before created)",
  "no-return": "Using a function that didn't return", "arguments": "Wrong number of values passed in", "index": "List index out of range",
  "int-input": "int() given text", "infinite-loop": "Loops that never end", "no-input": "Asked for more input than given",
  "syntax": "Other syntax errors", "other": "Other errors", "comma": "Commas in print instead of +", "forbid": "A shortcut the task asked them not to use"
};
function taskSecs(r){ let n = 0; if (r && r.secs) for (const v of Object.values(r.secs)) n += v; return n; }
function pageSecs(st){ let n = 0; for (const r of Object.values(st.tasks || {})) n += taskSecs(r); if (st.pageSecs) for (const v of Object.values(st.pageSecs)) n += v; return n; }
/* Misconception evidence across all of one pupil's pages.
   A hit: a wrong predict option with that tag, or a tagged task where the answer was shown or it took 3+ tries.
   Resolved: a later task with that tag done first time, with no hints. */
function tagEvidence(pages){
  const ev = {};
  const get = (tag) => ev[tag] || (ev[tag] = { hits: [], oks: [], strong: false });
  for (const st of Object.values(pages)){
    if (!st || !st.meta) continue;
    for (const sec of st.meta.sections) for (const mt of sec.tasks){
      const r = (st.tasks || {})[mt.id]; if (!r) continue;
      const when = r.doneAt || st.updatedAt || 0;
      for (const h of (r.tags || [])) get(h.tag).hits.push({ at: h.at || when, task: mt.id, page: st.meta.title });
      if ((mt.ttags || []).length && (r.status === "helped" || (r.attempts || 0) >= 3))
        for (const tag of mt.ttags){ const e = get(tag); e.hits.push({ at: when, task: mt.id, page: st.meta.title }); e.strong = true; }
      if (r.status === "done" && !(r.attempts || 0) && !(r.hints || 0))
        for (const tag of (mt.tags || [])) get(tag).oks.push(when);
    }
  }
  const out = [];
  for (const [tag, e] of Object.entries(ev)){
    if (!e.hits.length) continue;
    const last = Math.max(...e.hits.map(h => h.at || 0));
    const resolved = e.oks.some(t => t > last);
    const level = resolved ? "resolved" : (e.hits.length >= 2 || e.strong) ? "showing" : "once";
    out.push({ tag, level, hits: e.hits });
  }
  return out;
}
/* Merging progress: the better result wins for each task; counts, tags, errors and time are combined without double counting. */
function rank(s){ return s === "done" ? 2 : s === "helped" ? 1 : 0; }
function maxMap(a, b){ const m = {}; for (const src of [a || {}, b || {}]) for (const [k, v] of Object.entries(src)) m[k] = Math.max(m[k] || 0, v); return m; }
function mergeTask(x, y, yNewer){
  if (!x) return y; if (!y) return x;
  const rx = rank(x.status), ry = rank(y.status);
  const base = (ry > rx || (ry === rx && yNewer)) ? y : x, other = base === y ? x : y;
  const m = Object.assign({}, other, base);
  m.attempts = Math.max(x.attempts || 0, y.attempts || 0);
  m.hints = Math.max(x.hints || 0, y.hints || 0);
  if (x.revealed || y.revealed) m.revealed = true;
  if (x.wrong || y.wrong) m.wrong = [...new Set([...(x.wrong || []), ...(y.wrong || [])])];
  if (x.tags || y.tags){ const seen = new Set(); m.tags = [...(x.tags || []), ...(y.tags || [])].filter(z => { const k = z.tag + "@" + z.at; if (seen.has(k)) return false; seen.add(k); return true; }); }
  for (const f of ["errs", "habits", "secs"]) if (x[f] || y[f]) m[f] = maxMap(x[f], y[f]);
  if (x.code != null && y.code != null){ const yc = (y.codeAt || 0) > (x.codeAt || 0); m.code = yc ? y.code : x.code; m.codeAt = Math.max(x.codeAt || 0, y.codeAt || 0); }
  if (x.doneAt || y.doneAt) m.doneAt = base.doneAt || other.doneAt;
  return m;
}
function mergeState(a, b){
  if (!a) return b; if (!b) return a;
  const yNewer = (b.updatedAt || 0) > (a.updatedAt || 0);
  const m = Object.assign({}, a);
  m.tasks = {};
  for (const id of new Set([...Object.keys(a.tasks || {}), ...Object.keys(b.tasks || {})])) m.tasks[id] = mergeTask((a.tasks || {})[id], (b.tasks || {})[id], yNewer);
  m.pageSecs = maxMap(a.pageSecs, b.pageSecs);
  m.updatedAt = Math.max(a.updatedAt || 0, b.updatedAt || 0);
  m.lastActive = Math.max(a.lastActive || 0, b.lastActive || 0);
  if (a.started && b.started) m.started = a.started < b.started ? a.started : b.started; else m.started = a.started || b.started || null;
  m.meta = a.meta || b.meta;
  return m;
}
