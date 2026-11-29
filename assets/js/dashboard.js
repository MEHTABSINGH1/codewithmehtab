/* Dashboard: student, teacher and admin views (live, from Firestore) */
CWM.ready.then(() => {
  const user = CWM.auth.require(null, "");
  if (!user) return;
  const { progress, data } = CWM;
  const db = data.db;
  const view = document.getElementById("dash-view");
  const nav = document.getElementById("dash-nav");
  const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ago = (iso) => {
    if (!iso) return "never";
    const m = Math.round((Date.now() - new Date(iso)) / 60000);
    return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " d ago";
  };
  const lessons = () => frontendStages().flatMap((s) => s.lessons.map((l) => ({ ...l, stage: s.n })));
  const lessonTitle = (id) => lessons().find((l) => l.id === id)?.title || id || "a lesson";
  const liveLessons = () => lessons().filter((l) => l.href);
  const doneCount = (id) => lessons().filter((l) => progress.isDone(l.id, id)).length;
  const students = () => db().users.filter((u) => u.role === "student");
  const nameOf = (email) => db().users.find((u) => u.email === email)?.name || email;
  const toast = (m) => CWM.toast(m);
  const fail = (e) => { console.error(e); toast("Couldn't save — check your connection"); };

  const describe = (a) => {
    switch (a.type) {
      case "open": return `opened <b>${esc(lessonTitle(a.lessonId))}</b>`;
      case "xp": return `earned <b>+${a.amount} XP</b> · ${esc(a.label)}`;
      case "quiz": return `scored <b>${a.score}/${a.total}</b> on the ${esc(lessonTitle(a.lessonId))} checkpoint`;
      case "complete": return `completed <b>${esc(lessonTitle(a.lessonId))}</b>`;
      case "uncomplete": return `un-marked ${esc(lessonTitle(a.lessonId))}`;
      case "doubt": return `asked a doubt on ${esc(lessonTitle(a.lessonId))}: “${esc(a.text)}”`;
      case "snippet": return `saved a Code Lab snippet “${esc(a.name)}”`;
      case "video": return `watched the ${esc(lessonTitle(a.lessonId))} lecture`;
      default: return esc(a.type);
    }
  };
  const feed = (items, withName = true) => `<ul class="list-plain feed">${items.map((a) => `
      <li><span class="dot ${a.type}"></span><div>${withName ? `<a class="row-link" href="#student=${encodeURIComponent(a.email)}">${esc(a.name || a.email)}</a> ` : ""}${describe(a)}
      <div class="muted" style="font-size:.82rem">${ago(a.at)}</div></div></li>`).join("") || `<li class="empty">Nothing yet. Activity shows up here the moment a student does something.</li>`}</ul>`;

  /* ---------------- shared panels ---------------- */
  const announcementsPanel = (canPost) => `
    <div class="card">
      <h3 style="margin-top:0">Announcements</h3>
      ${canPost ? `<form id="ann-form" style="display:flex;gap:.5rem;margin-bottom:1rem"><input class="input" name="text" placeholder="Post something to every student…" required /><button class="btn btn-primary">Post</button></form>` : ""}
      <ul class="list-plain">${db().announcements.map((a) => `
        <li><div>${esc(a.text)}</div><div class="muted" style="font-size:.85rem">${esc(a.by)} · ${ago(a.at)}
          ${canPost ? `<button class="btn btn-sm" style="margin-left:.6rem" data-del-ann="${a.id}">Remove</button>` : ""}</div></li>`).join("") || `<li class="empty">No announcements yet.</li>`}
      </ul>
    </div>`;

  const doubtsPanel = (teacher) => {
    const list = db().doubts;
    return `<h1>${teacher ? "Doubts inbox" : "My doubts"}</h1><div class="card" style="margin-top:1rem"><ul class="list-plain">
      ${list.map((d) => `<li>
        <div class="muted" style="font-size:.85rem">${teacher ? `<a class="row-link" href="#student=${encodeURIComponent(d.email)}">${esc(d.name)}</a> · ` : ""}${esc(lessonTitle(d.lessonId))} · ${ago(d.at)}</div>
        <div style="font-weight:600">Q: ${esc(d.text)}</div>
        ${d.answer ? `<div style="margin-top:.3rem;padding:.5rem .7rem;border-left:3px solid var(--green);background:var(--paper-2)">A: ${esc(d.answer)} <span class="muted" style="font-size:.85rem">— ${esc(d.answeredBy || "")}</span></div>`
          : teacher ? `<form data-answer="${d.id}" style="display:flex;gap:.5rem;margin-top:.4rem"><input class="input" name="a" placeholder="Write an answer…" required /><button class="btn btn-sm btn-primary">Reply</button></form>`
          : `<div class="tag tag-y" style="margin-top:.3rem">Waiting for a teacher</div>`}
      </li>`).join("") || `<li class="empty">${teacher ? "Inbox zero. Nice." : "You haven't asked anything yet — use “Ask a doubt” at the end of any lesson."}</li>`}
    </ul></div>`;
  };

  /* ---------------- student ---------------- */
  const BADGES = [
    { name: "First Steps", g: "1", test: (p) => Object.values(p.lessons).some((l) => l.done) },
    { name: "Quiz Ace", g: "A+", test: (p) => Object.keys(p.xp).some((k) => k.startsWith("quiz-perfect")) },
    { name: "Lab Rat", g: "</>", test: (p) => Object.keys(p.xp).some((k) => k.startsWith("lab-")) },
    { name: "Curious Mind", g: "?", test: () => db().doubts.some((d) => d.email === user.email) },
    { name: "Note Taker", g: "✎", test: (p) => Object.values(p.notes).some((n) => n.trim()) },
    { name: "3-Day Streak", g: "3", test: () => progress.streak() >= 3 },
    { name: "Level 3", g: "L3", test: () => progress.xp() >= 400 },
  ];
  const weekStrip = (id) => {
    const days = new Set(progress.of(id).days);
    return [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return `<i class="${days.has(d.toISOString().slice(0, 10)) ? "on" : ""}"></i>`; }).join("");
  };
  const student = {
    overview() {
      const xp = progress.xp(), lvl = progress.level(xp), into = xp % 200;
      const all = lessons(), next = all.find((l) => l.href && !progress.isDone(l.id)) || all.find((l) => !progress.isDone(l.id));
      return `<h1>Hey ${esc(user.name.split(" ")[0])} <span class="scribble">— keep going</span></h1>
        <p class="muted">Here's your notebook at a glance.</p>
        <div class="grid g4" style="margin:1.4rem 0">
          <div class="card kpi"><strong>${xp}</strong><span>XP earned</span></div>
          <div class="card kpi"><strong>Lv ${lvl}</strong><span>${200 - into} XP to level ${lvl + 1}</span><div class="meter" style="margin-top:.4rem"><div style="width:${into / 2}%"></div></div></div>
          <div class="card kpi"><strong>${progress.streak()}🔥</strong><span>day streak</span><div class="streak" style="margin-top:.4rem">${weekStrip()}</div></div>
          <div class="card kpi"><strong>${doneCount(user.id)}</strong><span>lessons completed</span></div>
        </div>
        <div class="grid g2">
          <div class="card" style="background:var(--yellow);color:#1b1a17">
            <span class="eyebrow" style="color:#1b1a17">Continue learning</span>
            <h3 style="font-size:1.5rem;margin:.4rem 0">${esc(next?.title || "All caught up!")}</h3>
            <p style="margin:0 0 1rem">Frontend Engineering · Stage ${next?.stage ?? "-"}</p>
            ${next?.href ? `<a class="btn btn-dark" href="courses/frontend/${next.href}">Open lesson →</a>` : `<a class="btn" href="courses/frontend/index.html">See the course</a>`}
          </div>
          ${announcementsPanel(false)}
        </div>`;
    },
    courses() {
      return `<h1>My courses</h1><div class="card" style="margin-top:1rem">
        <h3 style="margin-top:0">Frontend Engineering</h3>
        ${frontendStages().map((s) => {
          const d = s.lessons.filter((l) => progress.isDone(l.id)).length;
          return `<div style="display:grid;grid-template-columns:1fr 2fr auto;gap:1rem;align-items:center;padding:.5rem 0">
            <span><strong>Stage ${s.n}</strong> · ${esc(s.title)}</span><div class="meter"><div style="width:${(d / s.lessons.length) * 100}%"></div></div><span class="muted">${d}/${s.lessons.length}</span></div>`;
        }).join("")}
        <a class="btn btn-primary" style="margin-top:1rem" href="courses/frontend/index.html">Open course</a></div>`;
    },
    badges() {
      const p = progress.of();
      return `<h1>Badges</h1><p class="muted">Earned by doing, not by watching.</p><div class="badge-grid" style="margin-top:1rem">
        ${BADGES.map((b) => `<div class="badge-item ${b.test(p) ? "" : "locked"}"><div class="b-ico">${esc(b.g)}</div>${b.name}</div>`).join("")}</div>`;
    },
    doubts: () => doubtsPanel(false),
    notes() {
      const notes = Object.entries(progress.of().notes).filter(([, t]) => t.trim());
      return `<h1>My notes</h1><div class="grid g2" style="margin-top:1rem">${notes.map(([id, t]) => `
        <div class="card"><span class="eyebrow">${esc(lessonTitle(id))}</span><p style="white-space:pre-wrap">${esc(t)}</p></div>`).join("") || `<p class="empty">No notes yet. Every lesson has a notes box at the end.</p>`}</div>`;
    },
  };

  /* ---------------- teacher ---------------- */
  const lastSeen = (email) => {
    const a = db().activity.find((x) => x.email === email);
    return a?.at || progress.of(email).updatedAt;
  };
  const XP_NAMES = { watch: "Watched the lecture", journey: "Played the URL journey", sort: "Sorted frontend vs backend", sprint: "Speed round", "quiz-pass": "Passed the checkpoint", "quiz-perfect": "Perfect checkpoint score", cards: "Reviewed all flashcards", note: "Wrote notes", done: "Completed the lesson", "lab-first-save": "Saved first Code Lab snippet" };
  const xpLabel = (email, key) => {
    const a = db().activity.find((x) => x.email === email && x.type === "xp" && x.key === key);
    if (a) return a.label;
    const m = key.match(/^lab-[^-]+-[^-]+-(.+)$/);
    if (m) return m[1] === "xray" ? "X-ray lab explorer" : `Code lab ${m[1].replace("m", "mission ")}`;
    const base = Object.keys(XP_NAMES).find((n) => key.startsWith(n));
    return base ? XP_NAMES[base] : key;
  };
  const teacher = {
    overview() {
      const st = students();
      const open = db().doubts.filter((d) => !d.answer).length;
      const activeToday = st.filter((s) => (progress.of(s.id).days || []).includes(new Date().toISOString().slice(0, 10))).length;
      return `<h1>${user.role === "admin" ? "Admin console" : "Teacher desk"}</h1><p class="muted"><span class="live-dot"></span>Live — updates the moment students do something.</p>
        <div class="grid g4" style="margin:1.4rem 0">
          <div class="card kpi"><strong>${st.length}</strong><span>students</span></div>
          <div class="card kpi"><strong>${activeToday}</strong><span>active today</span></div>
          <div class="card kpi"><strong>${open}</strong><span>open doubts</span></div>
          <div class="card kpi"><strong>${st.reduce((a, s) => a + doneCount(s.id), 0)}</strong><span>lessons completed</span></div>
        </div>
        <div class="grid g2">
          <div class="card"><h3 style="margin-top:0">Latest activity</h3>${feed(db().activity.filter((a) => a.role === "student").slice(0, 12))}
            <a class="btn btn-sm" href="#activity" style="margin-top:.6rem">See all activity</a></div>
          ${announcementsPanel(true)}
        </div>`;
    },
    students() {
      const total = liveLessons().length || 1;
      return `<h1>Students</h1><p class="muted">Click a name to see everything they've done.</p>
        <div class="card" style="margin-top:1rem"><div class="table-wrap"><table>
        <thead><tr><th>Student</th><th>Lessons done</th><th>Best quiz (L1)</th><th>XP</th><th>Streak</th><th>Last active</th></tr></thead>
        <tbody>${students().map((s) => {
          const xp = progress.xp(s.id), q = progress.of(s.id).lessons["s0-l1"];
          return `<tr><td><a class="row-link" href="#student=${encodeURIComponent(s.email)}">${esc(s.name)}</a><div class="muted" style="font-size:.82rem">${esc(s.email)}</div></td>
            <td>${doneCount(s.id)} / ${total}</td><td>${q?.quizBest != null ? `${q.quizBest}/${q.quizTotal || 6}` : "—"}</td>
            <td>${xp} <span class="muted">(Lv ${progress.level(xp)})</span></td><td>${progress.streak(s.id)} d</td><td class="muted">${ago(lastSeen(s.email))}</td></tr>`;
        }).join("") || `<tr><td colspan="6" class="empty">No students yet — add them under Members.</td></tr>`}</tbody></table></div></div>`;
    },
    student(email) {
      const s = db().users.find((u) => u.email === email);
      if (!s) return `<h1>Not found</h1><p class="muted">${esc(email)} isn't a member.</p>`;
      const p = progress.of(email), xp = progress.xp(email);
      const notes = Object.entries(p.notes || {}).filter(([, t]) => t.trim());
      const theirDoubts = db().doubts.filter((d) => d.email === email);
      return `<a class="btn btn-sm" href="#students">← All students</a>
        <h1 style="margin-top:1rem">${esc(s.name)}</h1><p class="muted">${esc(s.email)} · ${s.role} · last active ${ago(lastSeen(email))}</p>
        <div class="grid g4" style="margin:1.2rem 0">
          <div class="card kpi"><strong>${xp}</strong><span>XP · level ${progress.level(xp)}</span></div>
          <div class="card kpi"><strong>${doneCount(email)}</strong><span>lessons completed</span></div>
          <div class="card kpi"><strong>${progress.streak(email)}🔥</strong><span>day streak</span><div class="streak" style="margin-top:.4rem">${weekStrip(email)}</div></div>
          <div class="card kpi"><strong>${theirDoubts.length}</strong><span>doubts asked</span></div>
        </div>
        <div class="grid g2">
          <div class="card"><h3 style="margin-top:0">Lessons</h3><div class="table-wrap"><table><thead><tr><th>Lesson</th><th>Status</th><th>Quiz best / last</th><th>Tries</th></tr></thead><tbody>
            ${liveLessons().map((l) => { const r = p.lessons[l.id] || {}; return `<tr><td>${esc(l.title)}</td><td>${r.done ? '<span class="done-mark">✓ done</span>' : "in progress"}</td><td>${r.quizBest != null ? `${r.quizBest} / ${r.quizLast}` : "—"}</td><td>${r.quizTries || 0}</td></tr>`; }).join("")}
          </tbody></table></div>
          <h3>XP earned</h3><ul class="list-plain">${Object.entries(p.xp || {}).map(([k, v]) => `<li>+${v} · ${esc(xpLabel(email, k))}</li>`).join("") || `<li class="empty">None yet.</li>`}</ul></div>
          <div class="card"><h3 style="margin-top:0">Activity</h3>${feed(db().activity.filter((a) => a.email === email).slice(0, 30), false)}</div>
        </div>
        <div class="grid g2" style="margin-top:1.3rem">
          <div class="card"><h3 style="margin-top:0">Notes</h3>${notes.map(([id, t]) => `<div style="margin-bottom:.8rem"><span class="eyebrow">${esc(lessonTitle(id))}</span><p style="white-space:pre-wrap;margin:.2rem 0">${esc(t)}</p></div>`).join("") || `<p class="empty">No notes yet.</p>`}</div>
          <div class="card"><h3 style="margin-top:0">Doubts</h3><ul class="list-plain">${theirDoubts.map((d) => `<li><strong>Q:</strong> ${esc(d.text)}<br />${d.answer ? `<span style="color:var(--ok)"><strong>A:</strong> ${esc(d.answer)}</span>` : `<a class="row-link" href="#doubts">Answer in inbox →</a>`}</li>`).join("") || `<li class="empty">None.</li>`}</ul></div>
        </div>`;
    },
    activity: () => `<h1>Activity</h1><p class="muted"><span class="live-dot"></span>Every action by every student, newest first.</p><div class="card" style="margin-top:1rem">${feed(db().activity.filter((a) => a.role === "student"))}</div>`,
    doubts: () => doubtsPanel(true),
    lessons() {
      const custom = db().customLessons;
      return `<h1>Manage lessons</h1><p class="muted">Add lessons to any stage. They show on the course page as “coming soon” until the page is written.</p>
        <div class="card" style="margin:1rem 0"><form id="lesson-form" class="grid" style="grid-template-columns:2fr 1fr 1fr auto;align-items:end;gap:.7rem">
          <label class="field" style="margin:0">Lesson title<input class="input" name="title" required placeholder="e.g. CSS Clamp & Fluid Type" /></label>
          <label class="field" style="margin:0">Stage<select class="select" name="stage">${FRONTEND.stages.map((s) => `<option value="${s.n}">${s.n} · ${s.title}</option>`).join("")}</select></label>
          <label class="field" style="margin:0">Type<select class="select" name="kind"><option value="lesson">Lesson</option><option value="optional">Optional</option></select></label>
          <button class="btn btn-primary">Add</button></form></div>
        <div class="card"><h3 style="margin-top:0">Lessons you've added</h3><ul class="list-plain">
          ${custom.map((c) => `<li style="display:flex;justify-content:space-between;gap:1rem"><span><span class="tag">Stage ${c.stage}</span> ${esc(c.title)} ${c.kind === "optional" ? '<span class="tag tag-soon">optional</span>' : ""}</span><button class="btn btn-sm" data-del-lesson="${c.id}">Remove</button></li>`).join("") || `<li class="empty">None yet.</li>`}
        </ul></div>`;
    },
    payments() {
      const orders = db().orders;
      const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");
      const pending = orders.filter((o) => o.status === "pending");
      const paid = orders.filter((o) => o.status === "paid");
      const total = paid.reduce((a, o) => a + o.amount, 0);
      const tag = (st) => st === "paid" ? '<span class="tag tag-live">paid</span>' : st === "rejected" ? '<span class="tag tag-soon">rejected</span>' : '<span class="tag tag-y">pending</span>';
      return `<h1>Payments</h1><p class="muted">Check each UPI reference (UTR) in your bank app, then verify. Verifying gives the buyer course access straight away.</p>
        <div class="grid g4" style="margin:1.2rem 0">
          <div class="card kpi"><strong>${pending.length}</strong><span>waiting for you</span></div>
          <div class="card kpi"><strong>${paid.length}</strong><span>verified</span></div>
          <div class="card kpi"><strong>${inr(total)}</strong><span>collected</span></div>
          <div class="card kpi"><strong>${paid.filter((o) => o.couponApplied).length}</strong><span>used a code</span></div>
        </div>
        <div class="card"><div class="row" style="display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap"><h3 style="margin:0">Orders</h3>
          ${orders.length ? '<button class="btn btn-sm" id="dl-all">⬇ Download all receipts</button>' : ""}</div>
        <div class="table-wrap"><table><thead><tr><th>Receipt</th><th>Buyer</th><th>Amount</th><th>UTR</th><th>Status</th><th></th></tr></thead><tbody>
        ${orders.map((o) => `<tr>
          <td><code>${esc(o.id)}</code><div class="muted" style="font-size:.8rem">${ago(o.createdAt)}</div></td>
          <td><strong>${esc(o.name)}</strong><div class="muted" style="font-size:.82rem">${esc(o.email)} · ${esc(o.phone)}</div></td>
          <td>${inr(o.amount)}${o.discount ? `<div class="muted" style="font-size:.8rem">−${inr(o.discount)} code</div>` : ""}</td>
          <td><code>${esc(o.utr)}</code></td>
          <td>${tag(o.status)}</td>
          <td style="white-space:nowrap">${o.status === "pending" ? `<button class="btn btn-sm btn-primary" data-verify="${esc(o.id)}">Verify &amp; give access</button> <button class="btn btn-sm" data-reject="${esc(o.id)}">Reject</button> ` : ""}<button class="btn btn-sm" data-receipt="${esc(o.id)}">⬇ Receipt</button></td>
        </tr>`).join("") || `<tr><td colspan="6" class="empty">No orders yet. They appear here the moment someone pays.</td></tr>`}
        </tbody></table></div></div>`;
    },
    members() {
      return `<h1>Members</h1><p class="muted">Only these Google accounts can open the site. Anyone else is signed out straight away.</p>
        <div class="card" style="margin:1rem 0"><form id="member-form" class="grid" style="grid-template-columns:2fr 1fr auto;align-items:end;gap:.7rem">
          <label class="field" style="margin:0">Gmail address<input class="input" name="email" type="email" required placeholder="name@gmail.com" /></label>
          <label class="field" style="margin:0">Role<select class="select" name="role"><option>student</option><option>teacher</option><option>admin</option></select></label>
          <button class="btn btn-primary">Give access</button></form></div>
        <div class="card"><div class="table-wrap"><table><thead><tr><th>Account</th><th>Role</th><th>Last active</th><th></th></tr></thead><tbody>
          ${db().users.map((u) => `<tr><td><strong>${esc(u.name)}</strong><div class="muted" style="font-size:.82rem">${esc(u.email)}</div></td>
            <td>${u.owner ? '<span class="tag tag-o">owner · admin</span>' : `<select class="select" style="width:auto;padding:.3rem" data-role-for="${esc(u.email)}">${["student", "teacher", "admin"].map((r) => `<option ${r === u.role ? "selected" : ""}>${r}</option>`).join("")}</select>`}</td>
            <td class="muted">${ago(lastSeen(u.email))}</td>
            <td>${u.owner ? "" : `<button class="btn btn-sm" data-del-member="${esc(u.email)}">Remove access</button>`}</td></tr>`).join("")}
        </tbody></table></div></div>`;
    },
    courses() {
      const st = db().courseStatus;
      return `<h1>Courses</h1><p class="muted">Switch a course live or hide it as “coming soon”.</p><div class="grid g2" style="margin-top:1rem">
        ${CATALOG.map((c) => `<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:1rem">
          <div><h3 style="margin:0">${c.title}</h3><span class="muted">${c.level}${c.href ? "" : " · no pages yet"}</span></div>
          <select class="select" style="width:auto" data-course="${c.id}"><option value="live" ${st[c.id] === "live" ? "selected" : ""}>Live</option><option value="soon" ${st[c.id] !== "live" ? "selected" : ""}>Coming soon</option></select></div>`).join("")}
        </div>`;
    },
  };

  /* ---------------- wiring ---------------- */
  function bind() {
    const f = (id) => document.getElementById(id);
    if (f("ann-form")) f("ann-form").onsubmit = (e) => { e.preventDefault(); data.announce(e.target.text.value.trim()).then(() => toast("Announcement posted"), fail); e.target.reset(); };
    view.querySelectorAll("[data-del-ann]").forEach((b) => (b.onclick = () => data.removeAnnouncement(b.dataset.delAnn).catch(fail)));
    view.querySelectorAll("[data-answer]").forEach((fm) => (fm.onsubmit = (e) => { e.preventDefault(); data.answerDoubt(fm.dataset.answer, fm.a.value.trim()).then(() => toast("Reply sent"), fail); }));
    if (f("lesson-form")) f("lesson-form").onsubmit = (e) => { e.preventDefault(); const t = e.target; data.addLesson(t.stage.value, t.title.value.trim(), t.kind.value).then(() => toast("Lesson added"), fail); t.reset(); };
    view.querySelectorAll("[data-del-lesson]").forEach((b) => (b.onclick = () => data.removeLesson(b.dataset.delLesson).catch(fail)));
    if (f("member-form")) f("member-form").onsubmit = (e) => { e.preventDefault(); const t = e.target; data.addMember(t.email.value, t.role.value).then(() => toast("Access given"), fail); t.reset(); };
    view.querySelectorAll("[data-role-for]").forEach((s) => (s.onchange = () => data.setRole(s.dataset.roleFor, s.value).then(() => toast("Role updated"), fail)));
    view.querySelectorAll("[data-del-member]").forEach((b) => (b.onclick = () => { if (confirm(`Remove access for ${b.dataset.delMember}? Their progress is kept.`)) data.removeMember(b.dataset.delMember).then(() => toast("Access removed"), fail); }));
    const orderById = (id) => db().orders.find((o) => o.id === id);
    view.querySelectorAll("[data-verify]").forEach((b) => (b.onclick = async () => {
      const o = orderById(b.dataset.verify);
      if (!o || !confirm(`Did ₹${o.amount} with UTR ${o.utr} reach your bank? This gives ${o.email} access.`)) return;
      try {
        const done = await data.markPaid(o);
        CWMReceipt.download(done);
        toast("Verified — access given and receipt saved");
        if (CWMMail.ready) CWMMail.sendReceipt(done, "paid").then(() => toast(`Receipt emailed to ${done.email}`), (e) => { console.error(e); toast("Verified, but the email didn't send"); });
      } catch (e) { fail(e); }
    }));
    view.querySelectorAll("[data-reject]").forEach((b) => (b.onclick = () => {
      const o = orderById(b.dataset.reject);
      if (o && confirm(`Reject order ${o.id}? No access is given.`)) data.rejectOrder(o).then(() => toast("Order rejected"), fail);
    }));
    view.querySelectorAll("[data-receipt]").forEach((b) => (b.onclick = () => CWMReceipt.download(orderById(b.dataset.receipt))));
    if (f("dl-all")) f("dl-all").onclick = async () => {
      for (const o of db().orders) { CWMReceipt.download(o); await new Promise((r) => setTimeout(r, 400)); }
    };
    view.querySelectorAll("[data-course]").forEach((s) => (s.onchange = () => data.setCourseStatus(s.dataset.course, s.value).then(() => toast("Course updated"), fail)));
  }

  const MENUS = {
    student: [["overview", "Overview"], ["courses", "My courses"], ["badges", "Badges"], ["doubts", "My doubts"], ["notes", "My notes"]],
    teacher: [["overview", "Overview"], ["students", "Students"], ["activity", "Activity"], ["doubts", "Doubts"], ["lessons", "Lessons"]],
    admin: [["overview", "Overview"], ["payments", "Payments"], ["students", "Students"], ["activity", "Activity"], ["doubts", "Doubts"], ["lessons", "Lessons"], ["members", "Members"], ["courses", "Courses"]],
  };
  const staff = CWM.auth.isStaff();
  const PANELS = staff ? teacher : student;
  const route = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    if (staff && h.startsWith("student=")) return { key: "students", html: () => teacher.student(h.slice(8)) };
    const allowed = MENUS[user.role].map(([k]) => k);
    const key = PANELS[h] && allowed.includes(h) ? h : "overview";
    return { key, html: PANELS[key] };
  };

  let dirty = false;
  function render() {
    const active = document.activeElement;
    if (active && view.contains(active) && /INPUT|TEXTAREA|SELECT/.test(active.tagName)) { dirty = true; return; }
    dirty = false;
    const r = route();
    nav.innerHTML = MENUS[user.role].map(([k, label]) => `<a class="dash-link ${k === r.key ? "on" : ""}" href="#${k}">${label}</a>`).join("") +
      `<a class="dash-link" href="courses/index.html">Browse courses ↗</a>`;
    view.innerHTML = r.html();
    bind();
  }
  view.addEventListener("focusout", () => setTimeout(() => { if (dirty) render(); }, 50));
  window.addEventListener("hashchange", render);
  CWM.onChange(render);
  render();
});
