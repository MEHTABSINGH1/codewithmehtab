/* Course catalog + Frontend curriculum (Code with Mehtab's own structure).
   A lesson becomes clickable once it has an `href`. Teachers can add lessons from the dashboard. */
window.ENQUIRE_EMAIL = "codewithmehtab70@gmail.com";
window.CATALOG = [
  { id: "frontend", title: "Frontend Engineering", level: "Beginner → Job-ready", tag: "Web", color: "#f6c945", glyph: "{ }",
    blurb: "From your first tag to a production Next.js app. 8 stages, 8 things you build and ship.", hours: 120, href: "frontend/index.html",
    fee: 4000, offer: "Limited offer" },
  { id: "backend", title: "Backend with Node.js", level: "Intermediate", tag: "Web", color: "#a7c4a0", glyph: "⌁",
    blurb: "APIs, databases, authentication and deployment — the half of the web nobody sees.", hours: 90 },
  { id: "dsa", title: "Problem Solving & DSA", level: "All levels", tag: "CS", color: "#f4a3b4", glyph: "∑",
    blurb: "Arrays to graphs, explained with drawings and solved step by step in JavaScript.", hours: 80 },
  { id: "uiux", title: "UI Design for Developers", level: "Beginner", tag: "Design", color: "#9cc3e6", glyph: "◐",
    blurb: "Spacing, type, colour and layout rules that make your projects look designed.", hours: 30 },
];

window.FRONTEND = {
  id: "frontend",
  title: "Frontend Engineering",
  stages: [
    { n: 0, title: "Launch Pad", sub: "How the web works, your tools, and Git",
      lessons: [
        { id: "s0-l1", title: "How the Web Works — and Where Frontend Fits", href: "lessons/s0-l1-how-the-web-works.html", mins: 35 },
        { id: "s0-l2", title: "Your Dev Kit: VS Code, Browser & Terminal" },
        { id: "s0-l3", title: "Git in Plain English: Snapshots & History" },
        { id: "s0-l4", title: "GitHub: Push, Branch & Pull Request" },
      ],
      build: "Hello, Internet — publish a one-page site to a live link" },
    { n: 1, title: "Content with Meaning", sub: "HTML that browsers, search engines and screen readers understand",
      lessons: [
        { id: "s1-l1", title: "Elements, Tags & Attributes" },
        { id: "s1-l2", title: "Headings, Paragraphs & Inline Text" },
        { id: "s1-l3", title: "Links & Navigation" },
        { id: "s1-l4", title: "Images, Audio & Video" },
        { id: "s1-l5", title: "Lists & Tables" },
        { id: "s1-l6", title: "Forms & Inputs" },
        { id: "s1-l7", title: "Semantic Layout: header, main, article, footer" },
        { id: "s1-l8", title: "Accessibility Basics: alt text, labels, landmarks" },
      ],
      build: "Recipe Card — a fully semantic, accessible recipe page" },
    { n: 2, title: "Style & Layout", sub: "CSS from the cascade to responsive grids",
      lessons: [
        { id: "s2-l1", title: "How CSS Connects to HTML" },
        { id: "s2-l2", title: "Selectors & the Cascade" },
        { id: "s2-l3", title: "The Box Model: Content, Padding, Border, Margin" },
        { id: "s2-l4", title: "Colour, Fonts & Units" },
        { id: "s2-l5", title: "Display, Position & Z-index" },
        { id: "s2-l6", title: "Flexbox" },
        { id: "s2-l7", title: "Grid" },
        { id: "s2-l8", title: "Responsive Design & Media Queries" },
        { id: "s2-l9", title: "CSS Variables & Simple Animations", optional: true },
      ],
      build: "Personal Landing Page — responsive from 320px to 1440px" },
    { n: 3, title: "Thinking in JavaScript", sub: "Logic, data and functions",
      lessons: [
        { id: "s3-l1", title: "Running JS: Console, Script Tags & DevTools" },
        { id: "s3-l2", title: "Values, Variables & Types" },
        { id: "s3-l3", title: "Operators & Expressions" },
        { id: "s3-l4", title: "Making Decisions: if, else, switch" },
        { id: "s3-l5", title: "Loops" },
        { id: "s3-l6", title: "Functions" },
        { id: "s3-l7", title: "Arrays & Array Methods" },
        { id: "s3-l8", title: "Objects" },
        { id: "s3-l9", title: "Modern Syntax: Destructuring, Spread & Modules" },
      ],
      build: "Number Guessing Game — with hints, scores and replay" },
    { n: 4, title: "The Browser as a Platform", sub: "DOM, events, storage and APIs",
      lessons: [
        { id: "s4-l1", title: "The DOM Tree" },
        { id: "s4-l2", title: "Selecting & Updating Elements" },
        { id: "s4-l3", title: "Creating & Removing Elements" },
        { id: "s4-l4", title: "Events & Event Delegation" },
        { id: "s4-l5", title: "Form Validation with JavaScript" },
        { id: "s4-l6", title: "localStorage: Remembering Things" },
        { id: "s4-l7", title: "Async JS: Callbacks, Promises & async/await" },
        { id: "s4-l8", title: "fetch & JSON: Talking to APIs" },
        { id: "s4-l9", title: "Deploying Static Sites" },
      ],
      build: "Weather Dashboard — live API data, loading & error states" },
    { n: 5, title: "TypeScript Safety Net", sub: "Catch bugs while you type",
      lessons: [
        { id: "s5-l1", title: "Why Types?" },
        { id: "s5-l2", title: "Primitive Types & Inference" },
        { id: "s5-l3", title: "Typing Functions" },
        { id: "s5-l4", title: "Object Types, Aliases & Interfaces" },
        { id: "s5-l5", title: "Unions, Literals & Narrowing" },
        { id: "s5-l6", title: "Generics, Gently" },
        { id: "s5-l7", title: "Utility Types", optional: true },
        { id: "s5-l8", title: "Setting Up a TypeScript Project" },
      ],
      build: "Expense Tracker — fully typed, with categories and totals" },
    { n: 6, title: "Components with React & Next.js", sub: "Build interfaces from reusable pieces",
      lessons: [
        { id: "s6-l1", title: "Why a Framework?" },
        { id: "s6-l2", title: "Next.js Project Setup" },
        { id: "s6-l3", title: "Components & JSX" },
        { id: "s6-l4", title: "Props" },
        { id: "s6-l5", title: "State" },
        { id: "s6-l6", title: "Events & Forms" },
        { id: "s6-l7", title: "Lists, Keys & Conditional UI" },
        { id: "s6-l8", title: "Effects" },
        { id: "s6-l9", title: "Pages & Routing" },
        { id: "s6-l10", title: "Dynamic Routes & Data Loading" },
      ],
      build: "Movie Watchlist — search, save and rate films" },
    { n: 7, title: "Ship Like a Pro", sub: "Performance, SEO and real deployment",
      lessons: [
        { id: "s7-l1", title: "What “Production-Ready” Means" },
        { id: "s7-l2", title: "Measuring with Lighthouse" },
        { id: "s7-l3", title: "Images & Fonts" },
        { id: "s7-l4", title: "Server vs Client Components" },
        { id: "s7-l5", title: "Rendering Strategies & Caching" },
        { id: "s7-l6", title: "Code Splitting" },
        { id: "s7-l7", title: "SEO, Metadata & Share Cards" },
        { id: "s7-l8", title: "Accessibility Audit" },
      ],
      build: "Capstone — your own product website, 90+ Lighthouse" },
  ],
};

/** Stages with teacher-added lessons merged in. */
window.frontendStages = function () {
  const extra = CWM.data.db().customLessons;
  return FRONTEND.stages.map((s) => ({
    ...s,
    lessons: [
      ...s.lessons,
      ...extra.filter((c) => c.stage === s.n).map((c) => ({ id: c.id, title: c.title, optional: c.kind === "optional", custom: true })),
    ],
  }));
};

const inr = (n) => "₹" + n.toLocaleString("en-IN");

/** One course card. Visitors see it locked with the fee; members see it open. */
window.courseCardHTML = function (c, prefix, extra = "") {
  const member = !!CWM.auth.current();
  const live = CWM.data.db().courseStatus[c.id] === "live" && c.href;
  const status = !live ? `<span class="tag tag-soon">Coming soon</span>`
    : member ? `<span class="tag tag-live">Enrolled ✓</span>`
    : `<span class="tag lock-tag">🔒 Locked</span>`;
  const price = live && c.fee && !member
    ? `<div class="price"><b>${inr(c.fee)}</b><span class="tag tag-o">${c.offer || ""}</span></div>` : "";
  const tagName = live ? "a" : "div";
  const href = live ? ` href="${prefix}${c.href}"` : "";
  return `<${tagName}${href} class="card course-card ${live ? "" : "soon"} ${live && !member ? "locked-card" : ""}">
    <div class="course-cover" style="background:${c.color}"><big>${c.glyph}</big>${c.tag}</div>
    <div>${status} <span class="tag">${c.level}</span></div>
    <h3>${c.title}</h3><p>${c.blurb}</p>${price}${extra}
    <div class="course-meta"><span>⏱ ~${c.hours} hrs</span>${live && !member ? "<span>See syllabus →</span>" : ""}</div>
  </${tagName}>`;
};
