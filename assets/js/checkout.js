/* Checkout: details → UPI payment → receipt. Payment is confirmed by an admin in Dashboard → Payments. */
CWM.ready.then(() => {
  const UPI_ID = "msrandhawa760@okhdfcbank";
  const PAYEE = "Mehtab Singh";
  const course = CATALOG.find((c) => c.id === "frontend");
  const PRICE = course.fee;
  // Only a fingerprint of the code lives here, never the code itself.
  const COUPONS = { def89a41dc8017cdc937111448de29f3c8e54130a90bcbff306ba55df32c5911: 2000 };
  const $ = (id) => document.getElementById(id);
  const inr = (n) => "₹" + n.toLocaleString("en-IN");
  let discount = 0, order = null;

  if (CWM.auth.current()) {
    $("step-1").innerHTML = `<h1 style="margin:0 0 .6rem;font-size:2rem">You're already enrolled 🎉</h1><p>You're signed in as ${CWM.auth.current().email}.</p><a class="btn btn-primary" href="index.html">Go to the course →</a>`;
  }

  const paint = () => {
    $("s-price").textContent = inr(PRICE);
    $("s-disc-row").style.display = discount ? "flex" : "none";
    $("s-disc").textContent = "− " + inr(discount);
    $("s-total").textContent = inr(PRICE - discount);
  };
  paint();

  async function fingerprint(code) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("cwm-coupon:" + code.trim().toUpperCase()));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  async function applyCoupon() {
    const code = $("coupon").value;
    const msg = $("coupon-msg");
    if (!code.trim()) { discount = 0; msg.textContent = ""; paint(); return; }
    const off = COUPONS[await fingerprint(code)];
    discount = off || 0;
    msg.className = "form-msg " + (off ? "ok" : "err");
    msg.textContent = off ? `Code applied — you save ${inr(off)}.` : "That code isn't valid.";
    paint();
  }
  $("apply").onclick = applyCoupon;

  const show = (n) => document.querySelectorAll(".step").forEach((s) => s.classList.toggle("on", s.id === "step-" + n));
  const newId = () => {
    const d = new Date();
    const ymd = d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
    const rnd = [...crypto.getRandomValues(new Uint8Array(3))].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    return `CWM-${ymd}-${rnd}`;
  };

  $("details-form").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target, msg = $("details-msg");
    const name = f.name.value.trim(), email = f.email.value.trim().toLowerCase(), phone = f.phone.value.replace(/\D/g, "");
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.length < 10) {
      msg.className = "form-msg err"; msg.textContent = "Please fill in your name, a valid Gmail and a 10-digit phone number."; return;
    }
    await applyCoupon();
    const amount = PRICE - discount;
    order = { id: newId(), name, email, phone, course: "frontend", price: PRICE, discount, amount, couponApplied: discount > 0 };
    const note = `${order.id} Frontend course`;
    const upi = `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(PAYEE)}&am=${amount}.00&cu=INR&tn=${encodeURIComponent(note)}`;
    const qr = qrcode(0, "M"); qr.addData(upi); qr.make();
    $("qr").innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    $("upi-id").textContent = UPI_ID;
    $("upi-link").href = upi;
    $("pay-amount").textContent = inr(amount);
    show(2);
  };
  $("back").onclick = () => show(1);

  $("utr-form").onsubmit = async (e) => {
    e.preventDefault();
    const utr = e.target.utr.value.replace(/\s/g, ""), msg = $("utr-msg");
    if (!/^[A-Za-z0-9]{10,22}$/.test(utr)) { msg.className = "form-msg err"; msg.textContent = "Enter the UPI reference number shown in your payment app (usually 12 digits)."; return; }
    msg.className = "form-msg"; msg.textContent = "Saving your order…";
    order = { ...order, utr, status: "pending", createdAt: new Date().toISOString() };
    try {
      await CWM.data.createOrder(order);
    } catch (err) {
      console.error(err);
      msg.className = "form-msg err"; msg.textContent = "Couldn't save your order — check your connection and try again."; return;
    }
    CWMReceipt.download(order);
    $("receipt-preview").replaceChildren(CWMReceipt.draw(order));
    $("done-email").textContent = order.email;
    show(3);
    const note = $("mail-note");
    if (CWMMail.ready) {
      note.textContent = `Sending a copy to ${order.email}…`;
      CWMMail.sendReceipt(order, "submitted").then(
        () => (note.textContent = `A copy has been emailed to ${order.email}.`),
        (err) => { console.error(err); note.textContent = "We couldn't email a copy, but your order is saved."; });
    }
  };
  $("dl-again").onclick = () => order && CWMReceipt.download(order);
});
