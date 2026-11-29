/* Shared page chrome: header, footer, theme, toast.
   Each page has <header class="site-header" data-root="../"> and <footer class="site-footer">. */
(function () {
  const root = document.querySelector(".site-header")?.dataset.root ?? "";
  const here = location.pathname;
  const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* toast */
  const toastEl = document.createElement("div");
  toastEl.className = "toast";
  document.body.appendChild(toastEl);
  let t;
  CWM.toast = (msg) => {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(t);
    t = setTimeout(() => toastEl.classList.remove("show"), 2600);
  };

  const sun = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const moon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';

  function renderHeader() {
    const header = document.querySelector(".site-header");
    if (!header) return;
    const u = CWM.auth.current();
    const link = (href, label, match) => `<a href="${root}${href}" class="${match && here.includes(match) ? "active" : ""}">${label}</a>`;
    const initials = u ? u.name.split(" ").map((s) => s[0]).join("").slice(0, 2).toUpperCase() : "";
    const avatar = u && u.photo ? `<img class="avatar" src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer" />` : `<span class="avatar">${esc(initials)}</span>`;
    const userArea = u
      ? `<a class="user-chip" href="${root}dashboard.html" title="Dashboard">${avatar}<span class="uname">${esc(u.name.split(" ")[0])} <span class="role-tag">${u.role}</span></span></a>
         <button class="icon-btn" id="logout-btn" title="Sign out">⎋</button>`
      : `<a class="btn btn-sm btn-primary" href="${root}login.html">Sign in</a>`;
    header.innerHTML = `
      <nav class="container nav">
        <a href="${root}index.html" class="brand"><span class="brand-mark">&lt;/&gt;</span><span class="brand-text">Code with Mehtab</span></a>
        <div class="nav-links">
          ${u ? link("courses/index.html", "Courses", "/courses/") + link("lab.html", "Code Lab", "lab.html") + link("dashboard.html", "Dashboard", "dashboard")
              : link("index.html#about", "About") + link("courses/index.html", "Courses", "/courses/")}
        </div>
        <div class="nav-right">
          <button class="icon-btn" id="theme-toggle" aria-label="Toggle dark mode"></button>
          ${userArea}
          <button class="icon-btn menu-btn" id="menu-toggle" aria-label="Menu">☰</button>
        </div>
      </nav>`;
    const html = document.documentElement;
    const themeBtn = header.querySelector("#theme-toggle");
    const paint = () => (themeBtn.innerHTML = html.dataset.theme === "dark" ? sun : moon);
    paint();
    themeBtn.onclick = () => {
      html.dataset.theme = html.dataset.theme === "dark" ? "light" : "dark";
      localStorage.setItem("cwm-theme", html.dataset.theme);
      paint();
    };
    header.querySelector("#menu-toggle")?.addEventListener("click", () => header.querySelector(".nav-links").classList.toggle("open"));
    header.querySelector("#logout-btn")?.addEventListener("click", async () => {
      await CWM.auth.logout();
      location.href = root + "login.html";
    });
  }

  function renderFooter() {
    const footer = document.querySelector(".site-footer");
    if (!footer) return;
    footer.innerHTML = `<div class="container">
      <div><strong style="font-family:var(--display)">Code with Mehtab</strong><div class="muted">Learn it. Build it. Ship it. © ${new Date().getFullYear()}</div></div>
      <div class="muted">${CWM.auth.current() ? "Signed in with Google" : `Enrolled? <a href="${root}login.html">Sign in</a>`}</div>
    </div>`;
  }

  CWM.ready.then(() => { renderHeader(); renderFooter(); });
})();
