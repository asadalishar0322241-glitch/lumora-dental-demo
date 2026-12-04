/* ==========================================================================
   Contact form (/contact/)
   Sends a JSON POST to SITE.contact.endpoint when configured. Without one:
   labelled preview success on localhost; on a live site, an honest error.
   Nothing is stored in the browser.
   ========================================================================== */
(function () {
  "use strict";
  const S = window.SITE, U = window.SITE_UTILS;
  const form = document.getElementById("contact-form");
  if (!S || !U || !form) return;
  form.hidden = false;

  const $ = (sel, root = document) => root.querySelector(sel);
  const val = (n) => (form.elements[n]?.value || "").trim();
  const endpoint = (S.contact || {}).endpoint;
  const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const isDemo = isLocal || S.demoMode === true;
  let attempted = false;

  function validate() {
    const e = [];
    if (!val("name")) e.push(["name", "Enter your name."]);
    else if (!/^[\p{L}\p{M}' .-]{1,100}$/u.test(val("name"))) e.push(["name", "Name can only include letters, spaces, hyphens and apostrophes."]);
    if (!val("email")) e.push(["email", "Enter your email address."]);
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val("email"))) e.push(["email", "Enter an email address in the format name@example.com."]);
    if (val("phone")) {
      const d = val("phone").replace(/\D/g, "");
      if (!/^[+\d\s().-]+$/.test(val("phone")) || d.length < 7 || d.length > 15) e.push(["phone", "Enter a valid phone number, or leave it blank."]);
    }
    if (!val("topic")) e.push(["topic", "Choose a topic."]);
    if (!val("message")) e.push(["message", "Enter your message."]);
    if (!form.elements.consent.checked) e.push(["consent", "Please agree so we can reply to you."]);
    return e;
  }

  function render(errors, summary) {
    form.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
    form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
    form.querySelectorAll(".field-error").forEach((el) => { el.hidden = true; el.textContent = ""; });
    const box = $("#error-summary");
    errors.forEach(([f, msg]) => {
      $(`#f-${f}`)?.classList.add("is-invalid");
      form.elements[f].setAttribute("aria-invalid", "true");
      const m = $(`#${f}-error`); if (m) { m.textContent = msg; m.hidden = false; }
    });
    if (!errors.length) { box.hidden = true; return true; }
    if (summary) {
      $("ul", box).innerHTML = errors.map(([f, msg]) => `<li><a href="#${f}">${U.esc(msg)}</a></li>`).join("");
      box.hidden = false; box.focus();
    }
    return false;
  }

  $("#error-summary").addEventListener("click", (e) => {
    const a = e.target.closest("a"); if (!a) return;
    e.preventDefault(); document.getElementById(a.getAttribute("href").slice(1))?.focus();
  });
  ["input", "change"].forEach((ev) => form.addEventListener(ev, () => { if (attempted) render(validate(), false); }));

  const btn = $("#submit-btn"), label = btn.innerHTML;
  const loading = (on) => {
    btn.disabled = on; form.setAttribute("aria-busy", String(on));
    btn.innerHTML = on ? '<span class="spinner" aria-hidden="true"></span> Sending…' : label;
    $("#status").textContent = on ? "Sending your message…" : "";
  };
  const show = (id, opts = {}) => {
    form.hidden = true;
    const box = document.getElementById(id);
    if (opts.demo !== undefined) $("#demo-note").hidden = !opts.demo;
    if (opts.message) $("#result-error-msg").textContent = opts.message;
    box.hidden = false; box.focus();
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    attempted = true;
    if (!render(validate(), true)) return;
    if (val("website")) { show("result-success", { demo: false }); return; } // honeypot
    loading(true);
    try {
      if (U.isSet(endpoint) && /^https:\/\//.test(endpoint)) {
        const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 15000);
        try {
          const res = await fetch(endpoint, {
            method: "POST", credentials: "omit", signal: ctrl.signal,
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ name: val("name"), email: val("email"), phone: val("phone"), topic: val("topic"), message: val("message").slice(0, 1000), consent: true, submittedAt: new Date().toISOString(), source: location.href }),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
        } finally { clearTimeout(t); }
        show("result-success", { demo: false });
      } else if (isDemo) {
        await new Promise((r) => setTimeout(r, 800));
        show("result-success", { demo: true });
      } else {
        show("result-error", { message: "Online messages aren't available at the moment, and your message has not been sent. Please call or email the clinic." });
      }
    } catch (err) {
      show("result-error");
    } finally { loading(false); }
  });

  $("#retry-btn").addEventListener("click", () => { $("#result-error").hidden = true; form.hidden = false; btn.focus(); });
})();
