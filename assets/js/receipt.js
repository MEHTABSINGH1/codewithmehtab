/* Receipt image: draws a Code with Mehtab receipt on a canvas and saves it as PNG.
   order = { id, name, email, phone, course, price, discount, amount, utr, status, createdAt, paidAt } */
window.CWMReceipt = (function () {
  const W = 1080, H = 1420;
  const INK = "#1b1a17", PAPER = "#fffdf7", BG = "#f5f1e8", ACCENT = "#e4572e", YELLOW = "#f6c945", GREEN = "#2d6a4f", MUTED = "#6b665c";
  const COURSES = { frontend: "Frontend Engineering — full course" };
  const inr = (n) => "Rs. " + Number(n).toLocaleString("en-IN");
  const fmt = (iso) => new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

  function box(ctx, x, y, w, h, fill, r = 14, shadow = 10) {
    ctx.fillStyle = INK;
    roundRect(ctx, x + shadow, y + shadow, w, h, r); ctx.fill();
    ctx.fillStyle = fill;
    roundRect(ctx, x, y, w, h, r); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function text(ctx, s, x, y, size, weight = 400, color = INK, align = "left", family = "Segoe UI, Arial, sans-serif") {
    ctx.font = `${weight} ${size}px ${family}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y);
  }

  function draw(o) {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);

    // header
    ctx.save(); ctx.translate(110, 120); ctx.rotate(-0.07);
    box(ctx, -45, -45, 90, 90, ACCENT, 12, 6);
    text(ctx, "</>", 0, 12, 34, 700, "#fff", "center", "Consolas, monospace");
    ctx.restore();
    text(ctx, "Code with Mehtab", 185, 118, 50, 800, INK, "left", "Georgia, serif");
    text(ctx, "Learn it. Build it. Ship it.", 187, 160, 26, 400, MUTED);

    const paid = o.status === "paid";
    box(ctx, 60, 230, W - 120, 1090, PAPER);
    text(ctx, "RECEIPT", 110, 320, 64, 800, INK, "left", "Georgia, serif");
    // status stamp
    ctx.save(); ctx.translate(W - 250, 290); ctx.rotate(0.08);
    ctx.lineWidth = 6; ctx.strokeStyle = paid ? GREEN : ACCENT;
    roundRect(ctx, -150, -42, 300, 84, 10); ctx.stroke();
    text(ctx, paid ? "PAID" : "PENDING", 0, 16, 44, 800, paid ? GREEN : ACCENT, "center");
    ctx.restore();

    text(ctx, "Receipt no.", 110, 390, 24, 400, MUTED);
    text(ctx, o.id, 110, 428, 32, 700, INK, "left", "Consolas, monospace");
    text(ctx, "Date", 640, 390, 24, 400, MUTED);
    text(ctx, fmt(o.createdAt), 640, 428, 28, 600);

    ctx.fillStyle = "#d9d2c3"; ctx.fillRect(110, 470, W - 220, 3);
    text(ctx, "Billed to", 110, 525, 24, 400, MUTED);
    text(ctx, o.name, 110, 565, 34, 700);
    text(ctx, o.email, 110, 605, 26, 400);
    if (o.phone) text(ctx, o.phone, 110, 642, 26, 400);

    // line items
    ctx.fillStyle = YELLOW; ctx.fillRect(110, 690, W - 220, 60);
    text(ctx, "Item", 130, 730, 26, 700);
    text(ctx, "Amount", W - 130, 730, 26, 700, INK, "right");
    text(ctx, COURSES[o.course] || o.course, 130, 800, 28, 600);
    text(ctx, inr(o.price), W - 130, 800, 28, 600, INK, "right");
    let y = 860;
    if (o.discount > 0) {
      text(ctx, "Coupon discount", 130, y, 28, 400, GREEN);
      text(ctx, "- " + inr(o.discount), W - 130, y, 28, 600, GREEN, "right");
      y += 60;
    }
    ctx.fillStyle = INK; ctx.fillRect(110, y - 20, W - 220, 4);
    text(ctx, "Total", 130, y + 40, 36, 800);
    text(ctx, inr(o.amount), W - 130, y + 40, 44, 800, INK, "right", "Georgia, serif");

    // payment
    const py = y + 120;
    text(ctx, "Paid via", 110, py, 24, 400, MUTED);
    text(ctx, "UPI · msrandhawa760@okhdfcbank", 110, py + 38, 28, 600);
    text(ctx, "UPI reference (UTR)", 110, py + 95, 24, 400, MUTED);
    text(ctx, o.utr, 110, py + 133, 30, 700, INK, "left", "Consolas, monospace");
    text(ctx, paid ? `Verified on ${fmt(o.paidAt || o.createdAt)}. Sign in with ${o.email} to start learning.`
                   : "Payment submitted. Access is given once the payment is verified.", 110, py + 200, 24, 600, paid ? GREEN : ACCENT);

    text(ctx, "Code with Mehtab · mehtabsingh1.github.io/codewithmehtab", W / 2, H - 50, 22, 400, MUTED, "center");
    return c;
  }

  function download(o) {
    const a = document.createElement("a");
    a.href = draw(o).toDataURL("image/png");
    a.download = `receipt-${o.id}${o.status === "paid" ? "-paid" : ""}.png`;
    document.body.appendChild(a); a.click(); a.remove();
  }

  return { draw, download };
})();
