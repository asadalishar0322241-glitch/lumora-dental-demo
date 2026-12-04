/* ==========================================================================
   Insurance, pricing & financing (/insurance/)
   Renders SITE.finance. Nothing is invented: empty values render as labelled
   placeholders, and sections switched off with `offered: false` are removed.
   ========================================================================== */
(function () {
  "use strict";
  const S = window.SITE, U = window.SITE_UTILS;
  if (!S || !U || !S.finance) return;
  const F = S.finance;
  const get = (key) => key.split(".").reduce((o, k) => (o ? o[k] : undefined), F);
  const $$ = (sel) => [...document.querySelectorAll(sel)];

  // Text slots
  $$("[data-finance]").forEach((el) => {
    const v = get(el.dataset.finance);
    if (typeof v === "string") el.innerHTML = U.ph(v);
  });

  // Pill lists (insurers, payment methods)
  $$("[data-finance-list]").forEach((el) => {
    const key = el.dataset.financeList;
    const items = (get(key) || []).filter(Boolean);
    const label = key === "insurers" ? "[INSURANCE PROVIDERS — verified only]" : "[PAYMENT METHODS]";
    el.innerHTML = items.length ? items.map((i) => `<li>${U.esc(i)}</li>`).join("") : `<li>${U.ph(label)}</li>`;
  });

  // Price table
  const tbody = document.querySelector("[data-finance-prices]");
  if (tbody) {
    const prices = (F.prices || []).filter((p) => p && p.item);
    const rows = prices.length
      ? prices.map((p) => [U.esc(p.item), U.isSet(p.price) ? U.esc(p.price) : U.ph(p.price || "[PRICE]"), p.note ? U.esc(p.note) : ""])
      : (F.priceCategories || []).map((c) => [U.esc(c), U.ph("[PRICE]"), U.ph("[NOTES]")]);
    tbody.innerHTML = rows.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td class="price">${b}</td><td class="note">${c}</td></tr>`).join("");
  }

  // Financing link (https only)
  $$("[data-finance-link]").forEach((el) => {
    const v = get(el.dataset.financeLink);
    if (U.isSet(v) && /^https:\/\//.test(v)) el.href = v;
    else if (U.isSet(v) && /^\/(?!\/)/.test(v)) { el.href = v; el.removeAttribute("target"); el.querySelector(".visually-hidden")?.remove(); }
    else el.replaceWith(Object.assign(document.createElement("p"), { className: "small", innerHTML: U.ph(v || "[FINANCING APPLICATION URL]") }));
  });

  // Membership plans
  const plansEl = document.querySelector("[data-finance-plans]");
  if (plansEl) {
    const plans = (F.membership && F.membership.plans || []).filter((p) => p && p.name);
    plansEl.innerHTML = plans.length
      ? plans.map((p) => `<article class="card plan"><h3 class="h4">${U.esc(p.name)}</h3><p class="plan-price">${U.esc(p.price || "")}</p>
          <ul class="check-list small">${(p.includes || []).map((i) => `<li>${U.esc(i)}</li>`).join("")}</ul>
          <a class="btn btn--secondary" href="/contact/">Ask about this plan</a></article>`).join("")
      : `<article class="card plan"><p>${U.ph("[MEMBERSHIP PLAN DETAILS — this section is shown only if the clinic offers a membership plan]")}</p></article>`;
  }

  // Sections switched off by the clinic
  ["financing", "membership"].forEach((key) => {
    const conf = F[key];
    if (conf && conf.offered === false) {
      document.querySelector(`[data-finance-section="${key}"]`)?.remove();
      document.querySelector(`[data-section-link="${key}"]`)?.remove();
    }
  });
})();
