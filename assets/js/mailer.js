/* Email receipts through EmailJS (sends from the connected Gmail).
   Keys live in emailjs-config.js. If they're missing, sending is skipped quietly. */
window.CWMMail = (function () {
  const cfg = window.EMAILJS_CONFIG;
  const ready = !!(cfg && cfg.publicKey && cfg.serviceId && cfg.templateId && window.emailjs);
  if (ready) emailjs.init({ publicKey: cfg.publicKey });
  const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");
  const fmt = (iso) => new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const SITE = "https://mehtabsingh1.github.io/codewithmehtab/";

  /** kind: "submitted" (buyer just paid) or "paid" (admin verified). */
  async function sendReceipt(o, kind) {
    if (!ready) return { sent: false, reason: "not-configured" };
    const paid = kind === "paid";
    await emailjs.send(cfg.serviceId, cfg.templateId, {
      to_email: o.email,
      to_name: o.name,
      subject: paid ? `Payment verified — welcome to Frontend Engineering (${o.id})` : `Your receipt ${o.id} — payment received, verification pending`,
      headline: paid ? "Payment verified. You're in!" : "Thanks! We've received your payment details.",
      status: paid ? "PAID" : "PENDING VERIFICATION",
      status_color: paid ? "#2d6a4f" : "#e4572e",
      receipt_id: o.id,
      date: fmt(paid ? o.paidAt || o.createdAt : o.createdAt),
      course: "Frontend Engineering — full course",
      price: inr(o.price),
      discount: o.discount ? "− " + inr(o.discount) : "—",
      amount: inr(o.amount),
      utr: o.utr,
      phone: o.phone,
      next_step: paid
        ? `Sign in with Google using ${o.email} to start learning: ${SITE}login.html`
        : "Your teacher will verify the payment shortly. You'll get another email when your access is ready.",
      site_url: SITE,
    });
    return { sent: true };
  }
  return { ready, sendReceipt };
})();
