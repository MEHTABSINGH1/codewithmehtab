/* =========================================================
   Code with Mehtab — data layer (Firebase)
   - Google sign-in only; access limited to the members list.
   - Firestore holds members, progress, doubts, activity,
     announcements and site settings. Security rules live in
     firestore.rules at the project root.
   Pages talk only to window.CWM and wait for CWM.ready.
   ========================================================= */
(function () {
  // The owner is always an admin and seeds the first members on first sign-in.
  const OWNER = "codewithmehtab70@gmail.com";
  const SEED_MEMBERS = {
    "rohith56847@gmail.com": "student",
    "msrandhawa760@gmail.com": "student",
  };

  const root = document.querySelector(".site-header")?.dataset.root ?? "";
  const onLoginPage = /\/login\.html$/.test(location.pathname);
  // Pages marked <body data-public> (home/about and the course catalog) are open to visitors.
  const isPublic = onLoginPage || document.body.hasAttribute("data-public");
  const STAFF = ["teacher", "admin"];
  const now = () => new Date().toISOString();
  const today = () => new Date().toISOString().slice(0, 10);
  const listeners = new Set();
  let emitTimer;
  const emit = () => {
    clearTimeout(emitTimer);
    emitTimer = setTimeout(() => listeners.forEach((f) => { try { f(); } catch (e) { console.error(e); } }), 60);
  };

  const cfg = window.FIREBASE_CONFIG;
  const configured = !!(cfg && cfg.apiKey && window.firebase);
  let fauth = null, fs = null;
  if (configured) {
    firebase.initializeApp(cfg);
    fauth = firebase.auth();
    fs = firebase.firestore();
  }

  const cache = {
    members: {},
    progress: {},
    doubts: [],
    activity: [],
    announcements: [],
    orders: [],
    site: { courseStatus: { frontend: "live", backend: "soon", dsa: "soon", uiux: "soon" }, customLessons: [] },
  };
  let me = null; // { id (= email), email, name, role, photo }
  const unsubs = [];
  const live = (q, fn) => unsubs.push(q.onSnapshot((snap) => { if (me) fn(snap); }, console.error));

  const blank = (email, name) => ({ email, name, lessons: {}, xp: {}, days: [], notes: {}, updatedAt: null });

  /* ---------- writes ---------- */
  let saveTimer;
  function flush() {
    if (!me || !fs) return;
    clearTimeout(saveTimer);
    const p = cache.progress[me.id];
    p.updatedAt = now();
    fs.collection("progress").doc(me.id).set(p).catch(console.error);
  }
  function saveMine() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 700);
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });

  function track(type, detail = {}) {
    if (!me || !fs) return;
    fs.collection("activity").add({ email: me.email, name: me.name, role: me.role, type, ...detail, at: now() }).catch(console.error);
  }

  /* ---------- load ---------- */
  async function seedMembers() {
    const batch = fs.batch();
    let n = 0;
    for (const [email, role] of Object.entries(SEED_MEMBERS)) {
      const ref = fs.collection("members").doc(email);
      if (!(await ref.get()).exists) { batch.set(ref, { role, addedAt: now(), addedBy: me.email }); n++; }
    }
    if (n) await batch.commit();
  }

  async function loadData() {
    const teacher = STAFF.includes(me.role);
    if (me.email === OWNER) await seedMembers();
    const [site, mine] = await Promise.all([fs.collection("site").doc("config").get(), fs.collection("progress").doc(me.id).get()]);
    if (site.exists) Object.assign(cache.site, site.data());
    const p = (cache.progress[me.id] = { ...blank(me.email, me.name), ...(mine.exists ? mine.data() : {}) });
    p.name = me.name;
    p.photo = me.photo;
    if (!p.days.includes(today())) p.days.push(today());
    flush();

    live(fs.collection("announcements").orderBy("at", "desc").limit(30), (s) => {
      cache.announcements = s.docs.map((d) => ({ id: d.id, ...d.data() }));
      emit();
    });
    live(fs.collection("site").doc("config"), (d) => { if (d.exists) Object.assign(cache.site, d.data()); emit(); });

    if (teacher) {
      live(fs.collection("members"), (s) => {
        cache.members = {};
        s.docs.forEach((d) => (cache.members[d.id] = { id: d.id, email: d.id, ...d.data() }));
        emit();
      });
      live(fs.collection("progress"), (s) => {
        s.docs.forEach((d) => { if (d.id !== me.id) cache.progress[d.id] = { ...blank(d.id, d.id), ...d.data() }; });
        emit();
      });
      live(fs.collection("doubts").orderBy("at", "desc").limit(300), (s) => {
        cache.doubts = s.docs.map((d) => ({ id: d.id, ...d.data() }));
        emit();
      });
      if (me.role === "admin") {
        live(fs.collection("orders").orderBy("createdAt", "desc").limit(300), (s) => {
          cache.orders = s.docs.map((d) => ({ id: d.id, ...d.data() }));
          emit();
        });
      }
      live(fs.collection("activity").orderBy("at", "desc").limit(300), (s) => {
        cache.activity = s.docs.map((d) => ({ id: d.id, ...d.data() }));
        emit();
      });
    } else {
      live(fs.collection("doubts").where("email", "==", me.email), (s) => {
        cache.doubts = s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => b.at.localeCompare(a.at));
        emit();
      });
    }
  }

  async function loadPublic() {
    try {
      const d = await fs.collection("site").doc("config").get();
      if (d.exists) Object.assign(cache.site, d.data());
    } catch (e) { /* visitors fall back to the defaults */ }
  }

  /* ---------- auth + gate ---------- */
  const ready = new Promise((resolve) => {
    const open = () => { document.documentElement.classList.remove("cwm-loading"); resolve(); };
    const toLogin = () => location.replace(root + "login.html?next=" + encodeURIComponent(location.pathname + location.hash));
    if (!configured) { isPublic ? open() : toLogin(); return; }
    let settled = false;
    fauth.onAuthStateChanged(async (u) => {
      if (settled) return;
      if (!u) { settled = true; if (!isPublic) return toLogin(); await loadPublic(); return open(); }
      const email = (u.email || "").toLowerCase();
      let role = null;
      try {
        if (email === OWNER) role = "admin";
        else {
          const m = await fs.collection("members").doc(email).get();
          if (m.exists) role = m.data().role;
        }
      } catch (e) { console.error(e); }
      settled = true;
      if (!role) {
        sessionStorage.setItem("cwm-denied", email);
        await fauth.signOut();
        if (!isPublic) return toLogin();
        await loadPublic();
        return open();
      }
      me = { id: email, email, name: u.displayName || email.split("@")[0], role, photo: u.photoURL || "" };
      try { await loadData(); } catch (e) { console.error(e); }
      open();
    });
  });

  const auth = {
    configured,
    current: () => me,
    isStaff: () => !!me && STAFF.includes(me.role),
    isAdmin: () => !!me && me.role === "admin",
    async google() {
      const provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      sessionStorage.removeItem("cwm-denied");
      await fauth.signInWithPopup(provider);
    },
    async logout() { flush(); unsubs.splice(0).forEach((u) => { try { u(); } catch (e) {} }); me = null; await fauth.signOut(); },
    touch() {},
    /** Sends anyone without one of `roles` back to their dashboard. */
    require(roles, r = root) {
      if (!me) { location.replace(r + "login.html"); return null; }
      if (roles && !roles.includes(me.role)) { location.replace(r + "dashboard.html"); return null; }
      return me;
    },
  };

  /* ---------- progress / XP ---------- */
  const mine = () => cache.progress[me?.id] || blank("", "");
  const of = (id) => (id ? cache.progress[id] || blank(id, id) : mine());
  const progress = {
    of,
    isDone: (lessonId, id) => !!of(id).lessons[lessonId]?.done,
    setDone(lessonId, v) {
      const p = mine();
      p.lessons[lessonId] = { ...(p.lessons[lessonId] || {}), done: v, doneAt: v ? now() : null };
      saveMine();
      track(v ? "complete" : "uncomplete", { lessonId });
      if (v) progress.award("done-" + lessonId, 50, "Lesson complete");
    },
    quizBest: (lessonId) => mine().lessons[lessonId]?.quizBest ?? null,
    setQuiz(lessonId, score, total) {
      const p = mine();
      const cur = p.lessons[lessonId] || {};
      p.lessons[lessonId] = { ...cur, quizBest: Math.max(score, cur.quizBest ?? 0), quizLast: score, quizTotal: total, quizTries: (cur.quizTries || 0) + 1 };
      saveMine();
      track("quiz", { lessonId, score, total });
    },
    award(key, amount, label) {
      const p = mine();
      if (p.xp[key]) return false;
      p.xp[key] = amount;
      saveMine();
      track("xp", { key, amount, label });
      window.CWM.toast(`+${amount} XP · ${label}`);
      return true;
    },
    xp: (id) => Object.values(of(id).xp).reduce((a, b) => a + b, 0),
    level: (xp) => Math.floor(xp / 200) + 1,
    streak(id) {
      const days = new Set(of(id).days);
      let n = 0;
      const d = new Date();
      while (days.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); }
      return n;
    },
    note: (lessonId) => mine().notes[lessonId] || "",
    setNote(lessonId, text) { mine().notes[lessonId] = text; saveMine(); },
  };

  /* ---------- shared data ---------- */
  const data = {
    db: () => ({
      users: [
        { id: OWNER, email: OWNER, role: "admin", owner: true },
        ...Object.values(cache.members).filter((m) => m.id !== OWNER),
      ].map((u) => ({ ...u, name: cache.progress[u.id]?.name || u.name || u.email.split("@")[0], photo: cache.progress[u.id]?.photo || "" })),
      progress: cache.progress,
      doubts: cache.doubts,
      announcements: cache.announcements,
      activity: cache.activity,
      orders: cache.orders,
      courseStatus: cache.site.courseStatus,
      customLessons: cache.site.customLessons || [],
    }),
    announce: (text) => fs.collection("announcements").add({ by: me.name, text, at: now() }),
    removeAnnouncement: (id) => fs.collection("announcements").doc(id).delete(),
    setCourseStatus: (id, status) => fs.collection("site").doc("config").set({ courseStatus: { ...cache.site.courseStatus, [id]: status } }, { merge: true }),
    addLesson(stage, title, kind) {
      const list = [...(cache.site.customLessons || []), { id: "c-" + Date.now().toString(36), stage: +stage, title, kind, by: me.email }];
      return fs.collection("site").doc("config").set({ customLessons: list }, { merge: true });
    },
    removeLesson(id) {
      return fs.collection("site").doc("config").set({ customLessons: (cache.site.customLessons || []).filter((l) => l.id !== id) }, { merge: true });
    },
    askDoubt(lessonId, text) {
      track("doubt", { lessonId, text });
      return fs.collection("doubts").add({ email: me.email, name: me.name, lessonId, text, answer: "", at: now() });
    },
    answerDoubt: (id, answer) => fs.collection("doubts").doc(id).update({ answer, answeredBy: me.name, answeredAt: now() }),
    /** Anyone (signed in or not) can submit an order; only admins can read it. */
    createOrder: (o) => fs.collection("orders").doc(o.id).set(o),
    async markPaid(o) {
      const batch = fs.batch();
      const paidAt = now();
      batch.update(fs.collection("orders").doc(o.id), { status: "paid", paidAt, verifiedBy: me.email });
      if (!cache.members[o.email]) batch.set(fs.collection("members").doc(o.email), { role: "student", addedAt: paidAt, addedBy: me.email, order: o.id });
      await batch.commit();
      return { ...o, status: "paid", paidAt };
    },
    rejectOrder: (o) => fs.collection("orders").doc(o.id).update({ status: "rejected", verifiedBy: me.email, rejectedAt: now() }),
    addMember: (email, role) => fs.collection("members").doc(email.trim().toLowerCase()).set({ role, addedAt: now(), addedBy: me.email }),
    setRole: (email, role) => fs.collection("members").doc(email).set({ role }, { merge: true }),
    removeMember: (email) => fs.collection("members").doc(email).delete(),
  };

  window.CWM = Object.assign(window.CWM || {}, {
    ready,
    auth,
    progress,
    data,
    track,
    onChange: (fn) => listeners.add(fn),
    toast: () => {},
  });
})();
