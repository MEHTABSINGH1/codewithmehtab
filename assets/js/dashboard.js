/* Role-based dashboard: student / teacher / admin */
(function () {
  const user = CWM.auth.require(null, "");
  if (!user) return;
  const { progress, data } = CWM;
  const db = data.db;
  const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ago = (iso) => {
    const m = Math.round((Date.now() - new Date(iso)) / 60000);
    return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " d ago";
  };
  const lessons = () => frontendStages().flatMap((s) => s.lessons.map((l) => ({ ...l, stage: s.n })));
  const lessonTitle = (id) => lessons().find((l) => l.id === id)?.title || id;
  const doneCount = (uid) => lessons().filter((l) => progress.isDone(l.id, uid)).length;

  const view = document.getElementById("dash-view");
  const nav = document.getElementById("dash-nav");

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
  const bindAnnouncements = () => {
    const f = document.getElementById("ann-form");
    if (f) f.onsubmit = (e) => { e.preventDefault(); data.announce(f.text.value.trim()); CWM.toast("Announcement posted"); render(); };
    view.querySelectorAll("[data-del-ann]").forEach((b) => (b.onclick = () => { data.removeAnnouncement(b.dataset.delAnn); render(); }));
  };

  const studentsTable = () => {
    const students = db().users.filter((u) => u.role === "student");
    const total = lessons().filter((l) => l.href).length || 1;
    return `<div class="card"><h3 style="margin-top:0">Students (${students.length})</h3><div class="table-wrap"><table>
      <thead><tr><th>Name</th><th>Email</th><th>Lessons done</th><th>XP</th><th>Level</th><th>Streak</th><th>Joined</th></tr></thead>
      <tbody>${students.map((s) => {
        const xp = progress.xp(s.id);
        return `<tr><td><strong>${esc(s.name)}</strong></td><td class="muted">${esc(s.email)}</td>
          <td>${doneCount(s.id)} / ${total}</td><td>${xp}</td><td>${progress.level(xp)}</td><td>${progress.streak(s.id)} d</td><td class="muted">${ago(s.created)}</td></tr>`;
      }).join("") || `<tr><td colspan="7" class="empty">No students yet.</td></tr>`}</tbody></table></div></div>`;
  };

  const doubtsPanel = (canAnswer) => {
    const list = canAnswer ? db().doubts : db().doubts.filter((d) => d.userId === user.id);
    return `<div class="card"><h3 style="margin-top:0">${canAnswer ? "Doubts inbox" : "My doubts"}</h3><ul class="list-plain">
      ${list.map((d) => `<li>
        <div class="muted" style="font-size:.85rem">${esc(d.userName)} · ${esc(lessonTitle(d.lessonId))} · ${ago(d.at)}</div>
        <div style="font-weight:600">Q: ${esc(d.text)}</div>
        ${d.answer ? `<div style="margin-top:.3rem;padding:.5rem .7rem;border-left:3px solid var(--green);background:var(--paper-2)">A: ${esc(d.answer)} <span class="muted" style="font-size:.85rem">— ${esc(d.answeredBy || "")}</span></div>`
          : canAnswer ? `<form data-answer="${d.id}" style="display:flex;gap:.5rem;margin-top:.4rem"><input class="input" name="a" placeholder="Write an answer…" required /><button class="btn btn-sm btn-primary">Reply</button></form>`
          : `<div class="tag tag-y" style="margin-top:.3rem">Waiting for a teacher</div>`}
      </li>`).join("") || `<li class="empty">${canAnswer ? "Inbox zero. Nice." : "You haven't asked anything yet — use “Ask a doubt” at the end of any lesson."}</li>`}
    </ul></div>`;
  };
  const bindDoubts = () => view.querySelectorAll("[data-answer]").forEach((f) => (f.onsubmit = (e) => {
    e.preventDefault(); data.answerDoubt(f.dataset.answer, f.a.value.trim()); CWM.toast("Reply sent"); render();
  }));

  /* ---------------- student ---------------- */
  const BADGES = [
    { id: "first", name: "First Steps", g: "1", test: (p) => Object.values(p.lessons).some((l) => l.done) },
    { id: "ace", name: "Quiz Ace", g: "A+", test: (p) => Object.keys(p.xp).some((k) => k.startsWith("quiz-perfect")) },
    { id: "lab", name: "Lab Rat", g: "</>", test: (p) => Object.keys(p.xp).some((k) => k.startsWith("lab-")) },
    { id: "curious", name: "Curious Mind", g: "?", test: () => db().doubts.some((d) => d.userId === user.id) },
    { id: "notes", name: "Note Taker", g: "✎", test: (p) => Object.values(p.notes).some((n) => n.trim()) },
    { id: "streak3", name: "3-Day Streak", g: "3", test: () => progress.streak() >= 3 },
    { id: "lvl3", name: "Level 3", g: "L3", test: () => progress.xp() >= 400 },
  ];
  const student = {
    overview() {
      const xp = progress.xp(), lvl = progress.level(xp), into = xp % 200;
      const all = lessons(), next = all.find((l) => l.href && !progress.isDone(l.id)) || all.find((l) => !progress.isDone(l.id));
      const days = new Set(progress.of().days);
      const week = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return days.has(d.toISOString().slice(0, 10)); });
      return `<h1>Hey ${esc(user.name.split(" ")[0])} <span class="scribble">— keep going</span></h1>
        <p class="muted">Here's your notebook at a glance.</p>
        <div class="grid g4" style="margin:1.4rem 0">
          <div class="card kpi"><strong>${xp}</strong><span>XP earned</span></div>
          <div class="card kpi"><strong>Lv ${lvl}</strong><span>${200 - into} XP to level ${lvl + 1}</span><div class="meter" style="margin-top:.4rem"><div style="width:${into / 2}%"></div></div></div>
          <div class="card kpi"><strong>${progress.streak()}🔥</strong><span>day streak</span><div class="streak" style="margin-top:.4rem">${week.map((on) => `<i class="${on ? "on" : ""}"></i>`).join("")}</div></div>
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
      const stages = frontendStages();
      return `<h1>My courses</h1><div class="card" style="margin-top:1rem">
        <h3 style="margin-top:0">Frontend Engineering</h3>
        ${stages.map((s) => {
          const d = s.lessons.filter((l) => progress.isDone(l.id)).length;
          return `<div style="display:grid;grid-template-columns:1fr 2fr auto;gap:1rem;align-items:center;padding:.5rem 0">
            <span><strong>Stage ${s.n}</strong> · ${esc(s.title)}</span><div class="meter"><div style="width:${(d / s.lessons.length) * 100}%"></div></div><span class="muted">${d}/${s.lessons.length}</span></div>`;
        }).join("")}
        <a class="btn btn-primary" style="margin-top:1rem" href="courses/frontend/index.html">Open course</a></div>`;
    },
    badges() {
      const p = progress.of();
      return `<h1>Badges</h1><p class="muted">Earned by doing, not by watching.</p><div class="badge-grid" style="margin-top:1rem">
        ${BADGES.map((b) => `<div class="badge-item ${b.test(p) ? "" : "locked"}"><div class="b-ico">${b.g}</div>${b.name}</div>`).join("")}</div>`;
    },
    doubts: () => doubtsPanel(false),
    notes() {
      const notes = Object.entries(progress.of().notes).filter(([, t]) => t.trim());
      return `<h1>My notes</h1><div class="grid g2" style="margin-top:1rem">${notes.map(([id, t]) => `
        <div class="card"><span class="eyebrow">${esc(lessonTitle(id))}</span><p style="white-space:pre-wrap">${esc(t)}</p></div>`).join("") || `<p class="empty">No notes yet. Every lesson has a notes box at the end.</p>`}</div>`;
    },
  };

  /* ---------------- teacher ---------------- */
  const teacher = {
    overview() {
      const students = db().users.filter((u) => u.role === "student");
      const open = db().doubts.filter((d) => !d.answer).length;
      const avg = students.length ? Math.round(students.reduce((a, s) => a + progress.xp(s.id), 0) / students.length) : 0;
      return `<h1>Teacher desk</h1><p class="muted">Frontend Engineering · your batch</p>
        <div class="grid g4" style="margin:1.4rem 0">
          <div class="card kpi"><strong>${students.length}</strong><span>students</span></div>
          <div class="card kpi"><strong>${open}</strong><span>open doubts</span></div>
          <div class="card kpi"><strong>${avg}</strong><span>avg XP per student</span></div>
          <div class="card kpi"><strong>${lessons().length}</strong><span>lessons in course</span></div>
        </div>${announcementsPanel(true)}`;
    },
    students: studentsTable,
    lessons() {
      const custom = db().customLessons;
      return `<h1>Manage lessons</h1><p class="muted">Add lessons to any stage. They appear on the course page as “coming soon” until the page is written.</p>
        <div class="card" style="margin:1rem 0"><form id="lesson-form" class="grid" style="grid-template-columns:2fr 1fr 1fr auto;align-items:end;gap:.7rem">
          <label class="field" style="margin:0">Lesson title<input class="input" name="title" required placeholder="e.g. CSS Clamp & Fluid Type" /></label>
          <label class="field" style="margin:0">Stage<select class="select" name="stage">${FRONTEND.stages.map((s) => `<option value="${s.n}">${s.n} · ${s.title}</option>`).join("")}</select></label>
          <label class="field" style="margin:0">Type<select class="select" name="kind"><option value="lesson">Lesson</option><option value="optional">Optional</option></select></label>
          <button class="btn btn-primary">Add</button></form></div>
        <div class="card"><h3 style="margin-top:0">Lessons you've added</h3><ul class="list-plain">
          ${custom.map((c) => `<li style="display:flex;justify-content:space-between;gap:1rem"><span><span class="tag">Stage ${c.stage}</span> ${esc(c.title)} ${c.kind === "optional" ? '<span class="tag tag-soon">optional</span>' : ""}</span><button class="btn btn-sm" data-del-lesson="${c.id}">Remove</button></li>`).join("") || `<li class="empty">None yet.</li>`}
        </ul></div>`;
    },
    doubts: () => doubtsPanel(true),
  };
  const bindLessons = () => {
    const f = document.getElementById("lesson-form");
    if (f) f.onsubmit = (e) => { e.preventDefault(); data.addLesson(f.stage.value, f.title.value.trim(), f.kind.value); CWM.toast("Lesson added"); render(); };
    view.querySelectorAll("[data-del-lesson]").forEach((b) => (b.onclick = () => { data.removeLesson(b.dataset.delLesson); render(); }));
  };

  /* ---------------- admin ---------------- */
  const admin = {
    overview() {
      const us = db().users, by = (r) => us.filter((u) => u.role === r).length;
      const completions = us.reduce((a, u) => a + doneCount(u.id), 0);
      return `<h1>Admin console</h1><p class="muted">Everything happening across Code with Mehtab.</p>
        <div class="grid g4" style="margin:1.4rem 0">
          <div class="card kpi"><strong>${us.length}</strong><span>total users</span></div>
          <div class="card kpi"><strong>${by("student")} / ${by("teacher")} / ${by("admin")}</strong><span>students / teachers / admins</span></div>
          <div class="card kpi"><strong>${Object.values(db().courseStatus).filter((s) => s === "live").length}</strong><span>live courses</span></div>
          <div class="card kpi"><strong>${completions}</strong><span>lesson completions</span></div>
        </div>
        <div class="grid g2">${announcementsPanel(true)}
          <div class="card"><h3 style="margin-top:0">Recent activity</h3><ul class="list-plain">${db().log.slice(0, 8).map((l) => `<li>${esc(l.text)} <span class="muted" style="font-size:.85rem">· ${ago(l.at)}</span></li>`).join("") || `<li class="empty">Quiet so far.</li>`}</ul></div>
        </div>`;
    },
    users() {
      return `<h1>Users</h1>
        <div class="card" style="margin:1rem 0"><h3 style="margin-top:0">Add a user</h3>
          <form id="user-form" class="grid" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));align-items:end;gap:.7rem">
            <label class="field" style="margin:0">Name<input class="input" name="name" required /></label>
            <label class="field" style="margin:0">Email<input class="input" name="email" type="email" required /></label>
            <label class="field" style="margin:0">Temporary password<input class="input" name="password" type="password" minlength="6" required autocomplete="new-password" /></label>
            <label class="field" style="margin:0">Role<select class="select" name="role"><option>student</option><option>teacher</option><option>admin</option></select></label>
            <button class="btn btn-primary">Create</button>
          </form><div class="form-msg" id="user-msg"></div></div>
        <div class="card"><div class="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>XP</th><th></th></tr></thead><tbody>
          ${db().users.map((u) => `<tr><td><strong>${esc(u.name)}</strong> ${u.demo ? '<span class="tag tag-soon">demo</span>' : ""}</td><td class="muted">${esc(u.email)}</td>
            <td><select class="select" style="width:auto;padding:.3rem" data-role-for="${u.id}" ${u.id === user.id ? "disabled" : ""}>${["student", "teacher", "admin"].map((r) => `<option ${r === u.role ? "selected" : ""}>${r}</option>`).join("")}</select></td>
            <td>${progress.xp(u.id)}</td>
            <td>${u.id === user.id || u.demo ? "" : `<button class="btn btn-sm" data-del-user="${u.id}">Remove</button>`}</td></tr>`).join("")}
        </tbody></table></div></div>`;
    },
    courses() {
      const st = db().courseStatus;
      return `<h1>Courses</h1><p class="muted">Switch a course live or hide it as “coming soon”.</p><div class="grid g2" style="margin-top:1rem">
        ${CATALOG.map((c) => `<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:1rem">
          <div><h3 style="margin:0">${c.title}</h3><span class="muted">${c.level}${c.href ? "" : " · no pages yet"}</span></div>
          <select class="select" style="width:auto" data-course="${c.id}"><option value="live" ${st[c.id] === "live" ? "selected" : ""}>Live</option><option value="soon" ${st[c.id] !== "live" ? "selected" : ""}>Coming soon</option></select></div>`).join("")}
        </div>
        <div class="card" style="margin-top:2rem;border-color:var(--bad)"><h3 style="margin-top:0;color:var(--bad)">Danger zone</h3>
          <p class="muted">Wipe every account, progress and post in this browser and restore the demo data.</p><button class="btn" id="reset-db">Reset all data</button></div>`;
    },
    students: studentsTable,
    lessons: teacher.lessons,
    doubts: () => doubtsPanel(true),
  };
  const bindAdmin = () => {
    const f = document.getElementById("user-form");
    if (f) f.onsubmit = async (e) => {
      e.preventDefault();
      try { await data.addUser({ name: f.name.value, email: f.email.value, password: f.password.value, role: f.role.value }); CWM.toast("User created"); render(); }
      catch (err) { document.getElementById("user-msg").className = "form-msg err"; document.getElementById("user-msg").textContent = err.message; }
    };
    view.querySelectorAll("[data-role-for]").forEach((s) => (s.onchange = () => { data.setRole(s.dataset.roleFor, s.value); CWM.toast("Role updated"); }));
    view.querySelectorAll("[data-del-user]").forEach((b) => (b.onclick = () => { if (confirm("Remove this user and their progress?")) { data.removeUser(b.dataset.delUser); render(); } }));
    view.querySelectorAll("[data-course]").forEach((s) => (s.onchange = () => { data.setCourseStatus(s.dataset.course, s.value); CWM.toast("Course updated"); }));
    const r = document.getElementById("reset-db");
    if (r) r.onclick = () => { if (confirm("Reset ALL data in this browser?")) { data.reset(); location.href = "index.html"; } };
  };

  /* ---------------- router ---------------- */
  const MENUS = {
    student: [["overview", "Overview"], ["courses", "My courses"], ["badges", "Badges"], ["doubts", "My doubts"], ["notes", "My notes"]],
    teacher: [["overview", "Overview"], ["students", "Students"], ["lessons", "Lessons"], ["doubts", "Doubts"]],
    admin: [["overview", "Overview"], ["users", "Users"], ["courses", "Courses"], ["students", "Students"], ["lessons", "Lessons"], ["doubts", "Doubts"]],
  };
  const PANELS = { student, teacher, admin }[user.role];
  let current = location.hash.slice(1) || "overview";

  function render() {
    if (!PANELS[current]) current = "overview";
    nav.innerHTML = MENUS[user.role].map(([k, label]) => `<button class="dash-link ${k === current ? "on" : ""}" data-k="${k}">${label}</button>`).join("") +
      `<a class="dash-link" href="courses/index.html">Browse courses ↗</a>`;
    nav.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => { current = b.dataset.k; history.replaceState(null, "", "#" + current); render(); }));
    view.innerHTML = PANELS[current]();
    bindAnnouncements(); bindDoubts(); bindLessons(); bindAdmin();
  }
  window.addEventListener("hashchange", () => { current = location.hash.slice(1) || "overview"; render(); });
  render();
})();
