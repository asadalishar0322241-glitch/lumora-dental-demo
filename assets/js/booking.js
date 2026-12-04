/* ==========================================================================
   Booking request flow (/book/)
   - Multi-step form with per-step validation and an accessible error summary.
   - Sends a JSON POST to SITE.booking.endpoint when configured.
   - With no endpoint: on localhost a clearly labelled preview success is shown;
     on a live site the patient is told online requests are unavailable and to call.
   - Nothing is stored in the browser.
   ========================================================================== */
(function () {
  "use strict";
  const S = window.SITE, U = window.SITE_UTILS;
  const form = document.getElementById("booking-form");
  if (!S || !U || !form) return;

  const B = S.booking || {};
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const isDemo = isLocal || S.demoMode === true;

  /* ---------- External scheduler takes precedence ---------- */
  if (U.isSet(B.externalSchedulerUrl) && /^https:\/\//.test(B.externalSchedulerUrl)) {
    const box = $("#external-scheduler");
    $("#external-link").href = B.externalSchedulerUrl;
    box.hidden = false;
    form.hidden = true;
    return;
  }
  form.hidden = false;

  const panels = $$(".step-panel", form);
  const total = panels.length;
  let current = 1;
  let attempted = new Set();

  const LABELS = {
    type: { checkup: "Check-up & clean", "new-patient": "New patient visit", cosmetic: "Cosmetic consultation", aligners: "Clear aligner assessment", restorative: "Restorative consultation", urgent: "Toothache or urgent problem", other: "Something else" },
    patient: { new: "New patient", returning: "Returning patient" },
    time: { morning: "Morning", afternoon: "Afternoon", any: "Any time" },
    contactMethod: { phone: "Phone", email: "Email" },
  };

  /* ---------- Locations (only when more than one is configured) ---------- */
  const locations = Array.isArray(S.locations) ? S.locations.filter((l) => l && l.name) : [];
  if (locations.length > 1) {
    $("#fs-location").hidden = false;
    $("#location-options").innerHTML = locations.map((l, i) =>
      `<label class="option"><input type="radio" name="location" value="${U.esc(l.name)}"${i === 0 ? " required" : ""}><span class="option-label"><strong>${U.esc(l.name)}</strong>${l.area ? `<small>${U.esc(l.area)}</small>` : ""}</span></label>`).join("");
  }

  /* ---------- Date limits: tomorrow → 12 months ---------- */
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const minDate = new Date(today); minDate.setDate(minDate.getDate() + 1);
  const maxDate = new Date(today); maxDate.setFullYear(maxDate.getFullYear() + 1);
  const dateInput = $("#date");
  dateInput.min = iso(minDate);
  dateInput.max = iso(maxDate);

  /* ---------- Prefill from ?type= (e.g. links from service pages) ---------- */
  const preType = new URLSearchParams(location.search).get("type");
  const preRadio = preType && form.querySelector(`input[name="type"][value="${CSS.escape(preType)}"]`);
  if (preRadio) preRadio.checked = true;

  /* ---------- Urgent note ---------- */
  const urgentNote = $("#urgent-note");
  const syncUrgent = () => { urgentNote.hidden = form.elements.type.value !== "urgent"; };
  form.addEventListener("change", (e) => { if (e.target.name === "type") syncUrgent(); });
  syncUrgent();

  /* ---------- Validation ---------- */
  const val = (name) => (form.elements[name]?.value || "").trim();
  const NAME_RE = /^[\p{L}\p{M}' .-]{1,60}$/u;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const rules = {
    1: () => (val("type") ? [] : [{ id: "fs-type", msg: "Choose what you'd like to book." }]),
    2: () => {
      const e = [];
      if (!val("patient")) e.push({ id: "fs-patient", msg: "Tell us whether you're a new or returning patient." });
      if (locations.length > 1 && !val("location")) e.push({ id: "fs-location", msg: "Choose a preferred location." });
      return e;
    },
    3: () => {
      const e = [], d = val("date");
      if (!d) e.push({ id: "f-date", field: "date", msg: "Choose a preferred date." });
      else {
        const picked = new Date(d + "T00:00:00");
        if (isNaN(picked)) e.push({ id: "f-date", field: "date", msg: "Enter a valid date." });
        else if (picked < minDate) e.push({ id: "f-date", field: "date", msg: "Choose a date from tomorrow onwards." });
        else if (picked > maxDate) e.push({ id: "f-date", field: "date", msg: "Choose a date within the next 12 months." });
        else if ((B.closedDays || []).includes(picked.getDay())) e.push({ id: "f-date", field: "date", msg: `We're closed on ${picked.toLocaleDateString("en-US", { weekday: "long" })}s. Please choose another day.` });
      }
      if (!val("time")) e.push({ id: "fs-time", msg: "Choose a preferred time of day." });
      return e;
    },
    4: () => {
      const e = [];
      if (!val("firstName")) e.push({ id: "f-firstName", field: "firstName", msg: "Enter your first name." });
      else if (!NAME_RE.test(val("firstName"))) e.push({ id: "f-firstName", field: "firstName", msg: "First name can only include letters, spaces, hyphens and apostrophes." });
      if (!val("lastName")) e.push({ id: "f-lastName", field: "lastName", msg: "Enter your last name." });
      else if (!NAME_RE.test(val("lastName"))) e.push({ id: "f-lastName", field: "lastName", msg: "Last name can only include letters, spaces, hyphens and apostrophes." });
      if (!val("email")) e.push({ id: "f-email", field: "email", msg: "Enter your email address." });
      else if (!EMAIL_RE.test(val("email"))) e.push({ id: "f-email", field: "email", msg: "Enter an email address in the format name@example.com." });
      const digits = val("phone").replace(/\D/g, "");
      if (!val("phone")) e.push({ id: "f-phone", field: "phone", msg: "Enter your phone number." });
      else if (!/^[+\d\s().-]+$/.test(val("phone")) || digits.length < 7 || digits.length > 15) e.push({ id: "f-phone", field: "phone", msg: "Enter a valid phone number." });
      if (!form.elements.consent.checked) e.push({ id: "f-consent", field: "consent", msg: "Please agree so we can contact you about your request." });
      return e;
    },
    5: () => [],
  };

  function clearErrors(panel) {
    $$(".is-invalid", panel).forEach((el) => el.classList.remove("is-invalid"));
    $$(".fieldset-invalid", panel).forEach((el) => el.classList.remove("fieldset-invalid"));
    $$("[aria-invalid]", panel).forEach((el) => el.removeAttribute("aria-invalid"));
    $$(".field-error", panel).forEach((el) => { el.hidden = true; el.textContent = ""; });
  }

  function showErrors(step, errors, { summary = true } = {}) {
    const panel = panels[step - 1];
    clearErrors(panel);
    const box = $("#error-summary");
    if (!errors.length) { box.hidden = true; return true; }
    errors.forEach((err) => {
      const wrap = document.getElementById(err.id);
      if (!wrap) return;
      if (wrap.tagName === "FIELDSET") wrap.classList.add("fieldset-invalid");
      else wrap.classList.add("is-invalid");
      if (err.field) {
        const input = form.elements[err.field];
        input.setAttribute("aria-invalid", "true");
        const msg = document.getElementById(`${err.field}-error`);
        if (msg) { msg.textContent = err.msg; msg.hidden = false; }
      }
    });
    if (summary) {
      $("ul", box).innerHTML = errors.map((err) => `<li><a href="#${err.field || err.id}">${U.esc(err.msg)}</a></li>`).join("");
      box.hidden = false;
      box.focus();
    }
    return false;
  }

  // Summary links: focus the field (or first radio in a fieldset)
  $("#error-summary").addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    e.preventDefault();
    const target = document.getElementById(a.getAttribute("href").slice(1));
    const focusEl = target?.matches("input, textarea, select") ? target : target?.querySelector("input:not([type=hidden])");
    focusEl?.focus();
  });

  // Re-validate live once a step has been attempted
  form.addEventListener("input", () => { if (attempted.has(current)) showErrors(current, rules[current](), { summary: false }) && ($("#error-summary").hidden = true); });
  form.addEventListener("change", () => { if (attempted.has(current)) showErrors(current, rules[current](), { summary: false }) && ($("#error-summary").hidden = true); });

  /* ---------- Step navigation ---------- */
  function go(step) {
    current = Math.min(Math.max(step, 1), total);
    panels.forEach((p, i) => { p.hidden = i + 1 !== current; });
    const panel = panels[current - 1];
    $("#progress-label").textContent = `Step ${current} of ${total}`;
    $("#progress-name").textContent = panel.dataset.name;
    $("#progress-fill").style.width = `${(current / total) * 100}%`;
    $("#error-summary").hidden = true;
    if (current === total) buildReview();
    $("#status").textContent = `Step ${current} of ${total}: ${panel.dataset.name}`;
    const title = $(".step-title", panel);
    const top = form.getBoundingClientRect().top + window.scrollY - 110;
    if (window.scrollY > top) window.scrollTo({ top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    title.focus({ preventScroll: true });
  }

  form.addEventListener("click", (e) => {
    if (e.target.closest("[data-next]")) {
      attempted.add(current);
      if (showErrors(current, rules[current]())) go(current + 1);
    } else if (e.target.closest("[data-back]")) {
      go(current - 1);
    } else if (e.target.closest("[data-edit]")) {
      go(Number(e.target.closest("[data-edit]").dataset.edit));
    }
  });
  // Enter key in a text input moves forward instead of submitting early
  form.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches("input:not([type=checkbox]):not([type=radio])") && current < total) {
      e.preventDefault();
      panels[current - 1].querySelector("[data-next]")?.click();
    }
  });

  /* ---------- Review ---------- */
  function formatDate(d) {
    if (!d) return "";
    return new Date(d + "T00:00:00").toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }
  function buildReview() {
    const rows = [
      ["Appointment", LABELS.type[val("type")], 1],
      ["Patient", LABELS.patient[val("patient")] + (locations.length > 1 ? ` · ${val("location")}` : ""), 2],
      ["Preferred time", `${formatDate(val("date"))} · ${LABELS.time[val("time")]}${form.elements.flexible.checked ? " · Flexible" : ""}`, 3],
      ["Name", `${val("firstName")} ${val("lastName")}`, 4],
      ["Contact", `${val("email")}<br>${U.esc(val("phone"))} · prefers ${LABELS.contactMethod[val("contactMethod")].toLowerCase()}`, 4, true],
    ];
    if (val("notes")) rows.push(["Notes", val("notes"), 4]);
    $("#review").innerHTML = rows.map(([k, v, step, raw]) => {
      const safe = raw ? v.split("<br>").map((part, i) => (i === 0 ? U.esc(part) : part)).join("<br>") : U.esc(v);
      return `<div><dt>${k}</dt><dd>${safe}</dd><button type="button" data-edit="${step}">Edit<span class="visually-hidden"> ${k.toLowerCase()}</span></button></div>`;
    }).join("");
  }

  /* ---------- Submit ---------- */
  const submitBtn = $("#submit-btn");
  const submitLabel = submitBtn.innerHTML;
  const setLoading = (on) => {
    submitBtn.disabled = on;
    form.setAttribute("aria-busy", String(on));
    submitBtn.innerHTML = on ? '<span class="spinner" aria-hidden="true"></span> Sending…' : submitLabel;
    $("#status").textContent = on ? "Sending your request…" : "";
  };

  function payload() {
    return {
      appointmentType: val("type"),
      patientStatus: val("patient"),
      location: locations.length > 1 ? val("location") : null,
      preferredDate: val("date"),
      preferredTime: val("time"),
      flexible: form.elements.flexible.checked,
      firstName: val("firstName"),
      lastName: val("lastName"),
      email: val("email"),
      phone: val("phone"),
      contactMethod: val("contactMethod"),
      notes: val("notes").slice(0, 500),
      consent: form.elements.consent.checked,
      submittedAt: new Date().toISOString(),
      source: location.href,
    };
  }

  function showResult(kind, opts = {}) {
    form.hidden = true;
    const box = document.getElementById(kind === "success" ? "result-success" : "result-error");
    if (kind === "success") {
      $("#result-name").textContent = val("firstName");
      $("#result-method").textContent = LABELS.contactMethod[val("contactMethod")].toLowerCase();
      $("#demo-note").hidden = !opts.demo;
    } else if (opts.message) {
      $("#result-error-msg").textContent = opts.message;
    }
    box.hidden = false;
    box.focus();
    box.scrollIntoView({ block: "center" });
  }

  async function send(data) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(B.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data),
        signal: ctrl.signal,
        credentials: "omit",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } finally { clearTimeout(timer); }
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (current !== total) return;
    // Re-validate every step before sending
    for (let s = 1; s < total; s++) {
      const errs = rules[s]();
      if (errs.length) { go(s); attempted.add(s); showErrors(s, errs); return; }
    }
    // Honeypot: bots fill hidden fields — quietly drop
    if (val("website")) { showResult("success"); return; }

    setLoading(true);
    try {
      if (U.isSet(B.endpoint) && /^https:\/\//.test(B.endpoint)) {
        await send(payload());
        showResult("success");
      } else if (isDemo) {
        await new Promise((r) => setTimeout(r, 900));
        showResult("success", { demo: true });
      } else {
        showResult("error", { message: "Online appointment requests aren't available at the moment, and your details have not been sent. Please call the clinic to book." });
      }
    } catch (err) {
      showResult("error");
    } finally {
      setLoading(false);
    }
  });

  $("#retry-btn").addEventListener("click", () => {
    $("#result-error").hidden = true;
    form.hidden = false;
    go(total);
  });

  go(1);
  // Don't steal focus on initial load
  document.activeElement?.blur();
})();
