# Computing activities: handover for Claude Code

This repo holds Simon's interactive GCSE Computer Science activities for his classes at Broadland High Ormiston Academy (OCR J277). Read this file before making any change.

## Where things live

- **GitHub organisation:** `classroom-resource`. Simon set it up so his classroom sites have a professional address instead of his personal username. It has two repos:
  - `classroom-resource/computing-activities` (this repo): https://classroom-resource.github.io/computing-activities/
  - `classroom-resource/history-activities`: whole-class History activities (the living graph) for Broadland and CNS. Not covered here.
- **Hosting:** GitHub Pages, deploying from the `main` branch, root folder. There is no build step. Every file is served as it is, and a push to `main` is live about a minute later.
- **Origin:** this repo is a copy of `Notsofastmatey/python-practice`, Simon's personal repo. His current classes already have links to that personal copy, so **leave it alone**. The two copies are not synced: new work goes here only, unless Simon asks for a fix in both.
- **Access:** if you can't push to `classroom-resource`, the Claude GitHub app is probably not installed on the organisation yet. Tell Simon. Don't push to the personal repo instead.

## What's in the repo

| Path | What it is |
|---|---|
| `index.html` | Home page: a card for every activity. **Must be kept up to date** (see below). |
| `for-loops.html` | For loops practice |
| `while-loops.html` | While loops practice |
| `lists.html` | Lists and 2D lists practice |
| `y11-mock/index.html` | Year 11 winter mock feedback, question by question |

## How an activity page is built

Each activity is **one self-contained HTML file**: markup, CSS and JavaScript together, with no framework and no build. To make a new one, **copy the closest existing page** (`while-loops.html` is a good base) and replace its content. Keep the engine as it is.

- **Python runs in the browser** through Pyodide (`https://cdn.jsdelivr.net/npm/pyodide@0.26.4/`) in a Web Worker, with a run timeout (`RUN_TIMEOUT`). Keep the same version unless there is a reason to change it.
- **Content is data.** Everything pupils see comes from the `SECTIONS` array. Each section has `id`, `title`, `key` (the key idea, with `**bold**` for key terms), `example` + `exampleOut`, optional `parts` (label each part of the example) and `tip`, and `tasks`.
- **Task types used:** `predict` (multiple-choice output with feedback on every wrong option), `gap` (fill the `[[n]]` gaps; `accept` lists, `output`, `hints`), `parsons` (reorder lines), `trace` (trace-table columns), and `code` (write or modify code, with `kind` = Modify / Make / Problem, plus `starter`, `expected`, `require` regex checks with messages, `hints` and `solution`). Mark stretch tasks `plus: true`.
- Follow the existing order of difficulty in each section: predict → gap → parsons/trace → modify → make, then a `plus` problem.
- **Progress saves only in the pupil's browser** (localStorage). Give every new page its own key, `STORE_KEY = "bhoa-<topic>-v1"`, so pages don't overwrite each other. No data ever leaves the browser: no analytics, no forms, no external requests except the Pyodide CDN.
- **Style:** Broadland High *Accessible by Design*. Use the same CSS variables as the existing pages (`--surface #f3f3f3`, `--ink #212121`, `--accent #008741`, `--heading #00642d`, `--surface-card #d9f3d0`, `--label #8cc841`) and the green "Aspiration · Respect · Kindness" footer. Sentence case, bold for emphasis only (no italics or capitals), short numbered instructions, nothing that relies on colour alone.
- Every page has a clear `<title>` and `<h1>` that name the topic, e.g. "Functions and procedures practice".

## The next job: functions and procedures

Make `functions-procedures.html` (or two pages if it is too big for one), matching the existing pages.

- **Use J277 terms precisely.** A **subroutine** is a named block of code. A **procedure** is a subroutine that does a job and does **not** return a value. A **function** returns a value. Teach `return`, passing values in, and why subroutines help: reuse, decomposition, easier testing and maintenance.
- **Parameters and arguments:** use the correct terms, but explain the difference **once** and don't build tasks around it; Simon doesn't major on it at GCSE.
- **Local and global variables:** include them, but as a **small part** of the activity (one short section or a couple of tasks). They are worth a mark or two at most.
- **Python wording:** Simon tells pupils that in Python we just call both of them functions (both are written with `def`). Use that wording; don't bring in `None` or other technical detail.
- **Misconceptions to target** with `predict` options and feedback: `print` vs `return` (a function that prints but doesn't return); calling a subroutine before it is defined; expecting a local variable to exist outside the subroutine; thinking parameter names must match the argument names; forgetting the brackets in a call; forgetting to use the returned value.
- **Simon's teaching style:** use close comparisons (function vs procedure: where are they the same, where are they different, and where does the comparison break down?), analogies with their limits stated, and the prerequisite knowledge (variables, selection, loops) recalled at the start.
- Check the Python in every `expected`, `exampleOut` and `solution` by actually running it.

## Rule: keep the home page cards up to date

**Whenever you add, rename, move or remove an activity, update `index.html` in the same commit.** A page with no card is invisible to pupils, and a card with a broken link looks unprofessional.

Cards sit in grids under section headings. Put each card in the right section, in teaching order. Add a new section heading if no existing one fits, such as "Subroutines" or "Programming fundamentals":

```html
<h2>Python practice</h2>
<div class="grid">
  <a class="card" href="for-loops.html"><b>For loops</b>Predict the output, fill the gaps and write your own loops over ranges and strings.</a>
  …
  <a class="card" href="functions-procedures.html"><b>Functions and procedures</b>One short sentence on what pupils do.</a>
</div>
```

- `<b>` holds the page's name, in sentence case. The description is one sentence of **what pupils do**, under about 15 words.
- The `href` is relative (no leading slash). Use `folder/` for an activity that is a folder with its own `index.html`.
- Don't change the home page's look; add cards only.
- The footer sentence and the lead line must stay true for every page (progress stays in the browser; nothing is sent anywhere).

## Definition of done

1. The new page works: open it locally in a browser, load Python, and run every `code` task's solution so it passes its own check.
2. `index.html` has a card for it, in the right section, and **every** card's link opens a real file (check them all, not just the new one).
3. Commit with a clear message and push to `main`.
4. About a minute later, open https://classroom-resource.github.io/computing-activities/ and the new page's live address, and check both load.
5. Give Simon the live link to the new page.
