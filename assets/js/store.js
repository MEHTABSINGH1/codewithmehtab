/* =========================================================
   Code with Mehtab — browser data store (PROTOTYPE)
   Everything lives in localStorage on this device.
   For a real launch, swap these functions for a backend
   (e.g. Firebase / Supabase) — the rest of the site only
   talks to window.CWM, so pages don't need to change.
   ========================================================= */
(function () {
  const DB_KEY = "cwm-db-v2";
  const SESSION_KEY = "cwm-session";
  const now = () => new Date().toISOString();
  const uid = (p) => p + "-" + Math.random().toString(36).slice(2, 9);

  const seed = () => ({
    users: [
      { id: "u-admin", name: "Mehtab Singh", email: "admin@demo.local", role: "admin", demo: true, created: now() },
      { id: "u-teacher", name: "Demo Teacher", email: "teacher@demo.local", role: "teacher", demo: true, created: now() },
      { id: "u-student", name: "Demo Student", email: "student@demo.local", role: "student", demo: true, created: now() },
    ],
    announcements: [
      { id: "a1", by: "Mehtab Singh", text: "Welcome to Code with Mehtab! Stage 0 · Lesson 1 is live — start there.", at: now() },
    ],
    courseStatus: { frontend: "live", backend: "soon", dsa: "soon", uiux: "soon" },
    customLessons: [], // added by teachers: { id, stage, title, kind }
    progress: {}, // userId -> { lessons: {lessonId: {done, quizBest}}, xp: {key: amount}, days: [YYYY-MM-DD], notes: {lessonId: text} }
    doubts: [], // { id, userId, userName, lessonId, text, answer, answeredBy, at }
    log: [],
  });

  const load = () => {
    try { return JSON.parse(localStorage.getItem(DB_KEY)) || seed(); } catch { return seed(); }
  };
  let db = load();
  const save = () => localStorage.setItem(DB_KEY, JSON.stringify(db));
  if (!localStorage.getItem(DB_KEY)) save();
  const log = (text) => { db.log.unshift({ text, at: now() }); db.log = db.log.slice(0, 50); };

  async function hash(pw, salt) {
    const data = new TextEncoder().encode(salt + ":" + pw);
    const buf = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  /* ---------- auth ---------- */
  const auth = {
    current() {
      const id = localStorage.getItem(SESSION_KEY);
      return db.users.find((u) => u.id === id) || null;
    },
    async signup({ name, email, password, role = "student" }) {
      email = email.trim().toLowerCase();
      if (!name.trim() || !email || password.length < 6) throw new Error("Fill every field. Password needs at least 6 characters.");
      if (db.users.some((u) => u.email === email)) throw new Error("An account with this email already exists.");
      const salt = uid("s");
      const user = { id: uid("u"), name: name.trim(), email, role, salt, pass: await hash(password, salt), created: now() };
      db.users.push(user);
      log(`${user.name} joined as ${role}`);
      save();
      return user;
    },
    async login(email, password, role) {
      email = email.trim().toLowerCase();
      const u = db.users.find((x) => x.email === email);
      if (!u || u.demo || u.pass !== (await hash(password, u.salt))) throw new Error("Email or password is incorrect.");
      if (role && u.role !== role) throw new Error(`This account is a ${u.role} account — pick “${u.role}” above.`);
      localStorage.setItem(SESSION_KEY, u.id);
      auth.touch();
      return u;
    },
    loginDemo(role) {
      const u = db.users.find((x) => x.demo && x.role === role);
      localStorage.setItem(SESSION_KEY, u.id);
      auth.touch();
      return u;
    },
    logout() { localStorage.removeItem(SESSION_KEY); },
    touch() {
      const u = auth.current();
      if (!u) return;
      const p = prog(u.id), today = new Date().toISOString().slice(0, 10);
      if (!p.days.includes(today)) { p.days.push(today); save(); }
    },
    /** Redirects to login if the visitor isn't one of `roles`. */
    require(roles, root = "") {
      const u = auth.current();
      if (!u || (roles && !roles.includes(u.role))) {
        location.href = root + "login.html?next=" + encodeURIComponent(location.pathname);
        return null;
      }
      return u;
    },
  };

  /* ---------- progress / XP ---------- */
  function prog(userId) {
    db.progress[userId] ||= { lessons: {}, xp: {}, days: [], notes: {} };
    return db.progress[userId];
  }
  const me = () => auth.current();
  const GUEST = "guest";
  const pid = () => (me() ? me().id : GUEST);

  const progress = {
    of: (userId) => prog(userId || pid()),
    isDone: (lessonId, userId) => !!prog(userId || pid()).lessons[lessonId]?.done,
    setDone(lessonId, v) {
      const p = prog(pid());
      p.lessons[lessonId] = { ...(p.lessons[lessonId] || {}), done: v };
      if (v) progress.award("done-" + lessonId, 50, "Lesson complete");
      save();
    },
    quizBest: (lessonId) => prog(pid()).lessons[lessonId]?.quizBest ?? null,
    setQuiz(lessonId, score) {
      const p = prog(pid());
      const cur = p.lessons[lessonId] || {};
      p.lessons[lessonId] = { ...cur, quizBest: Math.max(score, cur.quizBest ?? 0) };
      save();
    },
    /** Award XP once per unique key. Returns true if newly awarded. */
    award(key, amount, label) {
      const p = prog(pid());
      if (p.xp[key]) return false;
      p.xp[key] = amount;
      save();
      window.CWM.toast(`+${amount} XP · ${label}`);
      return true;
    },
    xp: (userId) => Object.values(prog(userId || pid()).xp).reduce((a, b) => a + b, 0),
    level: (xp) => Math.floor(xp / 200) + 1,
    streak(userId) {
      const days = new Set(prog(userId || pid()).days);
      let n = 0, d = new Date();
      while (days.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); }
      return n;
    },
    note: (lessonId) => prog(pid()).notes[lessonId] || "",
    setNote(lessonId, text) { prog(pid()).notes[lessonId] = text; save(); },
  };

  /* ---------- admin / teacher data ---------- */
  const data = {
    db: () => db,
    save,
    log,
    reset() { db = seed(); save(); localStorage.removeItem(SESSION_KEY); },
    users: () => db.users,
    async addUser(fields) { return auth.signup(fields); },
    setRole(id, role) { const u = db.users.find((x) => x.id === id); if (u) { u.role = role; log(`${u.name} is now ${role}`); save(); } },
    removeUser(id) { const u = db.users.find((x) => x.id === id); db.users = db.users.filter((x) => x.id !== id); delete db.progress[id]; if (u) log(`Removed ${u.name}`); save(); },
    announce(text) { const u = me(); db.announcements.unshift({ id: uid("a"), by: u?.name || "Admin", text, at: now() }); save(); },
    removeAnnouncement(id) { db.announcements = db.announcements.filter((a) => a.id !== id); save(); },
    setCourseStatus(id, status) { db.courseStatus[id] = status; log(`Course ${id} → ${status}`); save(); },
    addLesson(stage, title, kind) { db.customLessons.push({ id: uid("c"), stage: +stage, title, kind }); log(`New lesson “${title}” in stage ${stage}`); save(); },
    removeLesson(id) { db.customLessons = db.customLessons.filter((l) => l.id !== id); save(); },
    askDoubt(lessonId, text) { const u = me(); db.doubts.unshift({ id: uid("d"), userId: pid(), userName: u?.name || "Guest", lessonId, text, answer: "", at: now() }); save(); },
    answerDoubt(id, answer) { const d = db.doubts.find((x) => x.id === id); if (d) { d.answer = answer; d.answeredBy = me()?.name; save(); } },
  };

  window.CWM = Object.assign(window.CWM || {}, { auth, progress, data, toast: () => {} });
})();
