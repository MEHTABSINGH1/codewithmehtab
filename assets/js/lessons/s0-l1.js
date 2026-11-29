/* Stage 0 · Lesson 1 — How the Web Works: interactive pieces */
CWM.ready.then(function () {
  const L = "s0-l1";
  const { progress, data } = CWM;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- XP + beats tracker ---------- */
  const keys = () => Object.keys(progress.of().xp);
  const has = (k) => keys().includes(k);
  const beats = {
    watch: () => has(`watch-${L}`),
    explore: () => has(`journey-${L}`) && has(`sort-${L}`),
    lab: () => keys().some((k) => k.startsWith(`lab-${L}`)) || has(`sprint-${L}`),
    checkpoint: () => has(`quiz-pass-${L}`),
    keep: () => has(`cards-${L}`) || has(`note-${L}`),
  };
  function refresh() {
    $$(".beat-pill").forEach((p) => {
      const ok = beats[p.dataset.beat]();
      p.classList.toggle("done", ok);
      p.querySelector("i").textContent = ok ? "✓" : "";
    });
    const xp = progress.xp();
    $("#xp-now").textContent = `${xp} XP · Lv ${progress.level(xp)}`;
  }
  const award = (k, amt, label) => { progress.award(k, amt, label); refresh(); };
  refresh();
  CWM.track("open", { lessonId: L });

  /* ---------- 01 Watch ---------- */
  const video = $("#lecture");
  video.addEventListener("error", () => { video.classList.add("hidden"); $("#video-fallback").classList.remove("hidden"); });
  video.addEventListener("ended", () => { CWM.track("video", { lessonId: L }); award(`watch-${L}`, 20, "Lecture watched"); });
  $("#mark-watched").onclick = () => award(`watch-${L}`, 20, "Lecture watched");

  /* ---------- 02A Journey ---------- */
  (() => {
    const steps = [
      { cap: "<b>1 · Enter</b> You type <code>codewithmehtab.dev</code> and press Enter. Your browser knows the <em>name</em> — but not where that computer actually is.", lit: ["n-browser"] },
      { cap: "<b>2 · Ask DNS</b> The browser asks DNS: “What's the address for codewithmehtab.dev?” Like looking a friend up in your contacts.", lit: ["n-browser", "n-dns"], move: { path: "p-dns", dir: 1, label: "where?" } },
      { cap: "<b>3 · DNS answers</b> DNS replies with a numeric IP address such as <code>203.0.113.7</code> — the server's real location on the internet.", lit: ["n-dns", "n-browser"], move: { path: "p-dns", dir: -1, label: "203.0.113.7" } },
      { cap: "<b>4 · Request</b> The browser sends an <strong>HTTP request</strong> to that address: “GET / — please send me the home page.”", lit: ["n-browser", "n-server"], move: { path: "p-srv", dir: 1, label: "GET /" } },
      { cap: "<b>5 · Response</b> The server sends back <strong>files</strong>: the HTML, plus the CSS and JavaScript it links to. These files are what you'll write in this course.", lit: ["n-server", "n-browser"], move: { path: "p-srv", dir: -1, label: "HTML · CSS · JS", files: true } },
      { cap: "<b>6 · Build the DOM</b> The browser reads the HTML and builds the <strong>DOM</strong> — a live tree of every element. Later, JavaScript will reach into this tree to change the page.", lit: ["n-browser"], show: "dom-tree" },
      { cap: "<b>7 · Paint</b> CSS is applied, pixels are painted and JavaScript starts running. The page appears — usually in well under a second. 🎉", lit: ["n-browser"], show: "painted" },
    ];
    const packet = $("#packet"), label = $("#pk-label"), cap = $("#j-caption"), dots = $("#j-dots");
    dots.innerHTML = steps.map(() => "<i></i>").join("");
    let at = -1, busy = false, playing = false;

    const move = (pathId, dir, ms = 1000) => new Promise((resolve) => {
      const path = document.getElementById(pathId), len = path.getTotalLength();
      const t0 = performance.now();
      packet.setAttribute("opacity", 1);
      const frame = (t) => {
        const k = Math.min(1, (t - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        const p = path.getPointAtLength(dir > 0 ? e * len : (1 - e) * len);
        packet.setAttribute("transform", `translate(${p.x} ${p.y})`);
        k < 1 ? requestAnimationFrame(frame) : resolve();
      };
      requestAnimationFrame(frame);
    });

    async function go(i) {
      busy = true;
      const s = steps[i];
      $$("#journey .d-node").forEach((n) => n.classList.remove("lit"));
      s.lit.forEach((id) => document.getElementById(id).classList.add("lit"));
      $$("#journey .d-path").forEach((p) => p.classList.remove("lit"));
      cap.innerHTML = s.cap;
      $$("i", dots).forEach((d, j) => d.classList.toggle("on", j <= i));
      if (s.move) {
        document.getElementById(s.move.path).classList.add("lit");
        label.textContent = s.move.label;
        $("#pk-css").setAttribute("opacity", s.move.files ? 1 : 0);
        $("#pk-js").setAttribute("opacity", s.move.files ? 1 : 0);
        $("#pk-css").setAttribute("cx", s.move.dir > 0 ? -16 : 16);
        $("#pk-js").setAttribute("cx", s.move.dir > 0 ? -30 : 30);
        await move(s.move.path, s.move.dir);
        packet.setAttribute("opacity", 0);
      }
      if (s.show) document.getElementById(s.show).setAttribute("opacity", 1);
      at = i;
      if (i === steps.length - 1) award(`journey-${L}`, 20, "Journey complete");
      busy = false;
    }
    const reset = () => {
      at = -1; playing = false;
      ["dom-tree", "painted", "packet"].forEach((id) => document.getElementById(id).setAttribute("opacity", 0));
      $$("#journey .d-node, #journey .d-path").forEach((n) => n.classList.remove("lit"));
      $$("i", dots).forEach((d) => d.classList.remove("on"));
      cap.innerHTML = "Press <b>Play</b> to start the journey.";
    };
    $("#j-step").onclick = () => { if (busy) return; if (at >= steps.length - 1) reset(); go(at + 1); };
    $("#j-reset").onclick = () => { if (!busy) reset(); };
    $("#j-play").onclick = async () => {
      if (busy || playing) return;
      playing = true;
      if (at >= steps.length - 1) reset(), (playing = true);
      while (playing && at < steps.length - 1) { await go(at + 1); await sleep(1300); }
      playing = false;
    };
  })();

  /* ---------- 02B Sort ---------- */
  (() => {
    const items = [
      ["Dark-mode switch", "front"], ["Button hover colour", "front"], ["Image slider", "front"], ["“Invalid email” message", "front"],
      ["Storing passwords", "back"], ["Processing a payment", "back"], ["Sending order emails", "back"], ["Product database", "back"],
    ];
    const pool = $("#sort-pool"), fb = $("#sort-fb");
    let selected = null;
    const build = () => {
      $$(".sort-chip").forEach((c) => c.remove());
      [...items].sort(() => Math.random() - 0.5).forEach(([t, ans], i) => {
        const c = document.createElement("button");
        c.className = "sort-chip"; c.textContent = t; c.dataset.ans = ans; c.draggable = true; c.id = "chip" + i; c.type = "button";
        c.ondragstart = (e) => e.dataTransfer.setData("text", c.id);
        c.onclick = (e) => { e.stopPropagation(); selected?.classList.remove("sel"); selected = selected === c ? null : c; selected?.classList.add("sel"); };
        pool.appendChild(c);
      });
      fb.textContent = "";
    };
    const place = (chip, bucket) => { chip.classList.remove("sel", "right", "wrong"); bucket.appendChild(chip); selected = null; };
    $$(".bucket").forEach((b) => {
      b.ondragover = (e) => { e.preventDefault(); b.classList.add("over"); };
      b.ondragleave = () => b.classList.remove("over");
      b.ondrop = (e) => { e.preventDefault(); b.classList.remove("over"); place(document.getElementById(e.dataTransfer.getData("text")), b); };
      b.onclick = () => selected && place(selected, b);
    });
    pool.ondragover = (e) => e.preventDefault();
    pool.ondrop = (e) => { e.preventDefault(); place(document.getElementById(e.dataTransfer.getData("text")), pool); };
    $("#sort-check").onclick = () => {
      if ($$(".sort-chip", pool).length) { fb.className = "feedback bad"; fb.textContent = "Place every card first."; return; }
      let right = 0;
      $$(".bucket .sort-chip").forEach((c) => {
        const ok = c.dataset.ans === c.closest(".bucket").dataset.bucket;
        c.classList.toggle("right", ok); c.classList.toggle("wrong", !ok); if (ok) right++;
      });
      if (right === items.length) { fb.className = "feedback ok"; fb.textContent = "8/8 — you can tell the dining room from the kitchen."; award(`sort-${L}`, 20, "Sorted!"); }
      else { fb.className = "feedback bad"; fb.textContent = `${right}/8. Ask: does it happen in the visitor's browser, or on a far-away machine with secret data?`; }
    };
    $("#sort-reset").onclick = build;
    build();
  })();

  /* ---------- 02C X-ray lab ---------- */
  (() => {
    const cafe = $("#cafe"), noHtml = $("#no-html"), note = $("#xray-note"), stage = $("#xray"), tag = $("#xray-label");
    const sw = { html: $("#sw-html"), css: $("#sw-css"), js: $("#sw-js"), inspect: $("#sw-inspect") };
    let items = 0;
    const update = () => {
      cafe.classList.toggle("hidden", !sw.html.checked);
      noHtml.classList.toggle("hidden", sw.html.checked);
      cafe.classList.toggle("css", sw.css.checked);
      if (!sw.html.checked) note.textContent = "HTML off: no elements exist, so CSS has nothing to style and JS has nothing to wire up. HTML always comes first.";
      else if (!sw.css.checked && !sw.js.checked) note.textContent = "Just HTML: all the content is there — names, prices, buttons — but it looks like a plain document and nothing reacts.";
      else if (!sw.css.checked) note.textContent = "CSS off: same content, same working buttons — but it's back to browser defaults. CSS only controls looks.";
      else if (!sw.js.checked) note.textContent = "JS off: looks perfect… now click “Add” or 🌙. Nothing happens. Looks can't count or switch modes.";
      else note.textContent = "Everything is on. Try “Add”, try 🌙 — then start switching layers off.";
      const all = ["html", "css", "js"].every((k) => sw[k].checked);
      if (!all) award(`lab-${L}-xray`, 15, "X-ray explorer");
    };
    Object.values(sw).forEach((s) => (s.onchange = update));
    cafe.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (!sw.js.checked) { note.textContent = "🤷 Clicked — nothing happened. There's no JavaScript listening."; return; }
      if (b.id === "night-btn") { cafe.classList.toggle("night"); b.textContent = cafe.classList.contains("night") ? "☀ Day" : "🌙 Night"; }
      else { items++; $("#cart-n").textContent = items; }
    });
    stage.addEventListener("mousemove", (e) => {
      $$(".xray-outline", stage).forEach((x) => x.classList.remove("xray-outline"));
      if (!sw.inspect.checked || !e.target.closest("#cafe")) { tag.style.display = "none"; return; }
      const el = e.target;
      el.classList.add("xray-outline");
      const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
      tag.textContent = "<" + el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + ">";
      tag.style.display = "block";
      tag.style.left = r.left - s.left + "px";
      tag.style.top = Math.max(0, r.top - s.top - 18) + "px";
    });
    stage.addEventListener("mouseleave", () => { tag.style.display = "none"; $$(".xray-outline", stage).forEach((x) => x.classList.remove("xray-outline")); });
  })();

  /* ---------- 03 Code lab ---------- */
  (() => {
    const START = {
      html: `<h1>Hello, world</h1>\n<p>I'm learning frontend at Code with Mehtab.</p>\n<p>Clicks: <span id="count">0</span></p>\n<button id="btn">Click me</button>`,
      css: `body {\n  font-family: sans-serif;\n  background: #ffffff;\n  padding: 24px;\n}\n\nh1 {\n  color: #e4572e;\n}`,
      js: `// Mission 3: make the button count clicks.\n// Un-comment these lines (remove the //) and fill in the gap:\n\n// const btn = document.getElementById("btn");\n// const count = document.getElementById("count");\n// let clicks = 0;\n// btn.addEventListener("click", () => {\n//   clicks = clicks + 1;\n//   count.textContent = clicks;\n// });`,
    };
    const KEY = "cwm-lab-" + L;
    let code = JSON.parse(localStorage.getItem(KEY) || "null") || { ...START };
    let tab = "html", timer;
    const ed = $("#ed"), frame = $("#preview"), err = $("#lab-err");
    const doc = () =>
      `<!doctype html><html><head><style>${code.css}</style></head><body>${code.html}` +
      `<script>window.onerror=function(m){parent.postMessage({labErr:String(m)},"*")};<\/script>` +
      `<script>${code.js.replace(/<\/script/gi, "<\\/script")}<\/script></body></html>`;
    const run = () => { err.textContent = ""; frame.srcdoc = doc(); localStorage.setItem(KEY, JSON.stringify(code)); };
    window.addEventListener("message", (e) => { if (e.data?.labErr) err.textContent = "JS error: " + e.data.labErr; });
    const show = () => { ed.value = code[tab]; $$(".ed-tab").forEach((t) => t.classList.toggle("on", t.dataset.ed === tab)); };
    $$(".ed-tab").forEach((t) => (t.onclick = () => { tab = t.dataset.ed; show(); }));
    ed.oninput = () => { code[tab] = ed.value; clearTimeout(timer); timer = setTimeout(run, 400); };
    ed.onkeydown = (e) => {
      if (e.key === "Tab") { e.preventDefault(); const s = ed.selectionStart; ed.setRangeText("  ", s, ed.selectionEnd, "end"); ed.oninput(); }
    };
    $("#lab-reset").onclick = () => { code = { ...START }; show(); run(); };
    $("#lab-open").onclick = () => localStorage.setItem("cwm-lab-code", JSON.stringify(code));

    const check = {
      m1: (d) => { const t = d.querySelector("h1")?.textContent.trim(); return t && t !== "Hello, world"; },
      m2: (d) => { const bg = d.defaultView.getComputedStyle(d.body).backgroundColor; return !["rgb(255, 255, 255)", "rgba(0, 0, 0, 0)"].includes(bg); },
      m3: (d) => +(d.getElementById("count")?.textContent || 0) > 0,
    };
    const names = { m1: "Mission 1 done", m2: "Mission 2 done", m3: "Mission 3 — your first JavaScript!" };
    setInterval(() => {
      const d = frame.contentDocument;
      if (!d || !d.body) return;
      $$("#missions li").forEach((li) => {
        const m = li.dataset.m, key = `lab-${L}-${m}`;
        let ok = false;
        try { ok = check[m](d); } catch {}
        if (ok) award(key, 20, names[m]);
        const done = has(key);
        li.classList.toggle("done", done);
        li.querySelector("i").textContent = done ? "✓" : "";
      });
    }, 700);
    show(); run();
  })();

  /* ---------- 03 Speed round ---------- */
  (() => {
    const POOL = [
      ["A list of menu items", "H"], ["A link to the contact page", "H"], ["The paragraphs of a blog post", "H"], ["A product photo", "H"], ["An email input box", "H"],
      ["Text turns bold on hover", "C"], ["3 columns on laptop, 1 on phone", "C"], ["Rounded corners on cards", "C"], ["The brand's font and colours", "C"], ["A gentle fade-in when the page loads", "C"],
      ["A countdown timer that ticks", "J"], ["Show / hide password toggle", "J"], ["Results update as you type", "J"], ["Cart still full after you reload", "J"],
    ];
    const NAME = { H: "HTML", C: "CSS", J: "JavaScript" };
    const card = $("#sprint-card"), bar = $("#sprint-time"), fb = $("#sprint-fb"), scoreEl = $("#sprint-score"), btns = $$(".sprint-keys .btn");
    let deck = [], cur = null, score = 0, seen = 0, left = 0, tick = null;
    const next = () => {
      cur = deck.pop();
      if (!cur) return end();
      card.textContent = cur[0];
    };
    const answer = (k) => {
      if (!cur) return;
      seen++;
      if (k === cur[1]) { score++; fb.className = "feedback ok"; fb.textContent = "✓ " + NAME[k]; }
      else { fb.className = "feedback bad"; fb.textContent = `✗ “${cur[0]}” is ${NAME[cur[1]]}`; }
      scoreEl.textContent = `Score: ${score}/${seen}`;
      next();
    };
    function end() {
      clearInterval(tick); cur = null;
      btns.forEach((b) => (b.disabled = true));
      card.innerHTML = `Time! You got <strong>&nbsp;${score} / ${seen}&nbsp;</strong>`;
      $("#sprint-start").textContent = "Play again";
      if (score >= 7) award(`sprint-${L}`, 30, "Speed round master");
      else fb.textContent = (fb.textContent ? fb.textContent + " · " : "") + "Get 7+ for the XP.";
    }
    $("#sprint-start").onclick = () => {
      deck = [...POOL].sort(() => Math.random() - 0.5).slice(0, 10);
      score = 0; seen = 0; left = 45; fb.textContent = ""; scoreEl.textContent = "Score: 0/0";
      btns.forEach((b) => (b.disabled = false));
      bar.style.transition = "none"; bar.style.width = "100%";
      clearInterval(tick);
      tick = setInterval(() => { left--; bar.style.transition = "width 1s linear"; bar.style.width = (left / 45) * 100 + "%"; if (left <= 0) end(); }, 1000);
      next();
    };
    btns.forEach((b) => (b.onclick = () => answer(b.dataset.k)));
    document.addEventListener("keydown", (e) => {
      if (!cur || /input|textarea/i.test(document.activeElement.tagName)) return;
      const k = e.key.toUpperCase();
      if (["H", "C", "J"].includes(k)) answer(k);
    });
  })();

  /* ---------- Road map ---------- */
  $("#road").innerHTML = FRONTEND.stages.map((s) => `<div class="road-stop ${s.n === 0 ? "here" : ""}"><b>${s.n}</b>${s.title}${s.n === 0 ? "<small>you are here</small>" : ""}</div>`).join("");

  /* ---------- 04 Checkpoint ---------- */
  (() => {
    const QS = [
      { q: "In the restaurant analogy, the frontend is…", a: ["The kitchen", "The dining room", "The delivery driver", "The cash register"], c: 1, why: "The dining room is what guests see and use — just as the frontend is what visitors see and use in their browser." },
      { q: "In the X-ray lab you switched off CSS. What happened?", a: ["The page vanished", "Content stayed, but it looked plain", "The buttons stopped working", "The prices changed"], c: 1, why: "CSS only controls appearance. The HTML content and the JavaScript behaviour were untouched." },
      { q: "What happens FIRST after you press Enter on a URL?", a: ["The server sends files", "The browser paints pixels", "DNS turns the name into an IP address", "The DOM is built"], c: 2, why: "The browser can't contact a server until DNS tells it the server's numeric address." },
      { q: "Where does your frontend code run?", a: ["On the web server", "In the database", "In the visitor's browser", "Only on GitHub"], c: 2, why: "The server just delivers your files. The browser on the visitor's device actually runs them." },
      { q: "A little eye icon shows or hides your password. Which language makes it work?", a: ["HTML", "CSS", "JavaScript"], c: 2, why: "It reacts to a click and changes the page — that's behaviour, so it's JavaScript." },
      { q: "What is the DOM?", a: ["A type of image file", "The browser's live tree of the page's elements", "A CSS framework", "The server's IP address"], c: 1, why: "The browser builds the DOM from your HTML. JavaScript reads and changes it to update the page." },
    ];
    const form = $("#quiz"), submit = $("#quiz-submit"), retry = $("#quiz-retry"), box = $("#score");
    const render = () => {
      form.innerHTML = QS.map((x, i) => `<div class="q"><p>${i + 1}. ${x.q}</p>${x.a.map((o, j) => `<label><input type="radio" name="q${i}" value="${j}" /> ${o}</label>`).join("")}<div class="why">💡 ${x.why}</div></div>`).join("");
      submit.classList.remove("hidden"); retry.classList.add("hidden"); box.classList.add("hidden");
    };
    submit.onclick = (e) => {
      e.preventDefault();
      const picks = QS.map((_, i) => form.querySelector(`input[name=q${i}]:checked`));
      if (picks.some((p) => !p)) { box.classList.remove("hidden"); $("#score-n").textContent = "!"; $("#score-msg").textContent = "Answer every question first."; $("#score-best").textContent = ""; return; }
      let score = 0;
      QS.forEach((x, i) => {
        const q = form.children[i], labels = $$("label", q), p = +picks[i].value;
        q.classList.add("checked");
        labels[x.c].classList.add("right");
        if (p !== x.c) labels[p].classList.add("wrong"); else score++;
        $$("input", q).forEach((inp) => (inp.disabled = true));
      });
      progress.setQuiz(L, score, QS.length);
      const pass = score >= 4;
      if (pass) award(`quiz-pass-${L}`, 30, "Checkpoint passed");
      if (score === QS.length) award(`quiz-perfect-${L}`, 20, "Perfect score");
      box.classList.remove("hidden");
      $("#score-n").textContent = `${score}/${QS.length}`;
      $("#score-n").style.color = pass ? "var(--ok)" : "var(--bad)";
      $("#score-msg").textContent = score === QS.length ? "Perfect. You own this lesson." : pass ? "Passed! Read the 💡 notes on any you missed." : "Not yet — read the 💡 notes and try again.";
      $("#score-best").textContent = `Best: ${progress.quizBest(L)}/${QS.length}`;
      submit.classList.add("hidden"); retry.classList.remove("hidden");
    };
    retry.onclick = (e) => { e.preventDefault(); render(); };
    render();
  })();

  /* ---------- 05 Keep ---------- */
  (() => {
    const CARDS = [
      ["Frontend", "Everything that runs in the visitor's browser — what they see and interact with."],
      ["Backend", "Servers and databases on a remote machine: storage, passwords, payments."],
      ["HTML", "Structure and meaning: what exists on the page."],
      ["CSS", "Presentation: how it looks and how it adapts to screens."],
      ["JavaScript", "Behaviour: reacting, deciding, remembering, fetching."],
      ["DNS", "Turns a domain name into the server's numeric IP address."],
      ["HTTP request", "The browser's message to a server asking for a file, e.g. GET /"],
      ["DOM", "The browser's live tree of the page's elements, built from the HTML."],
    ];
    let i = 0;
    const flipped = new Set();
    const flash = $("#flash");
    const show = () => { flash.classList.remove("flipped"); $("#flash-front").textContent = CARDS[i][0]; $("#flash-back").textContent = CARDS[i][1]; $("#flash-count").textContent = `${i + 1} / ${CARDS.length} · flipped ${flipped.size}`; };
    flash.onclick = () => {
      flash.classList.toggle("flipped"); flipped.add(i);
      $("#flash-count").textContent = `${i + 1} / ${CARDS.length} · flipped ${flipped.size}`;
      if (flipped.size === CARDS.length) award(`cards-${L}`, 10, "All cards reviewed");
    };
    $("#flash-prev").onclick = () => { i = (i - 1 + CARDS.length) % CARDS.length; show(); };
    $("#flash-next").onclick = () => { i = (i + 1) % CARDS.length; show(); };
    show();

    const notes = $("#notes");
    notes.value = progress.note(L);
    let t;
    notes.oninput = () => {
      $("#notes-saved").textContent = "Saving…";
      clearTimeout(t);
      t = setTimeout(() => { progress.setNote(L, notes.value); $("#notes-saved").textContent = "Saved."; if (notes.value.trim().length > 20) award(`note-${L}`, 10, "Note taker"); }, 500);
    };

    const list = $("#my-doubts"), me = () => CWM.auth.current().email;
    const drawDoubts = () => {
      list.innerHTML = data.db().doubts.filter((d) => d.lessonId === L && d.email === me()).map((d) =>
        `<li><strong>Q:</strong> ${esc(d.text)}<br />${d.answer ? `<span style="color:var(--ok)"><strong>A:</strong> ${esc(d.answer)}</span>` : '<span class="muted">Waiting for a teacher…</span>'}</li>`).join("");
    };
    $("#doubt-form").onsubmit = (e) => {
      e.preventDefault();
      const f = e.target;
      data.askDoubt(L, f.q.value.trim()).then(() => CWM.toast("Sent to your teacher! Replies show here and on your dashboard."), () => CWM.toast("Couldn't send — check your connection"));
      f.reset();
    };
    drawDoubts();
    CWM.onChange(drawDoubts);

    const btn = $("#complete");
    const paint = () => { const d = progress.isDone(L); btn.textContent = d ? "✓ Completed (undo)" : "✓ Mark complete"; };
    btn.onclick = () => { progress.setDone(L, !progress.isDone(L)); paint(); refresh(); };
    paint();
  })();
});
