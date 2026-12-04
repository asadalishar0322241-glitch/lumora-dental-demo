/* ==========================================================================
   Shared layout components: announcement, header, mobile drawer, footer,
   mobile sticky CTA. Renders into placeholders:
     <div data-site-header></div>   <div data-site-footer></div>
   Requires site-config.js loaded first.
   ========================================================================== */
(function () {
  "use strict";
  const S = window.SITE;
  if (!S) return;

  /* ---------- Helpers ---------- */
  const isSet = (v) => typeof v === "string" && v.trim() !== "" && !/^\[.*\]$/.test(v.trim());
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ph = (v) => (isSet(v) ? esc(v) : `<span class="is-placeholder" title="Placeholder — client to confirm">${esc(v)}</span>`);
  // Dialable link; a 10-digit number gets the country code from SITE.phoneCountryCode (US default) so it works from abroad
  const telHref = (v) => { const d = v.replace(/[^\d+]/g, ""); return "tel:" + (d.startsWith("+") ? d : d.length === 10 ? "+" + (S.phoneCountryCode || "1") + d : d); };
  const path = location.pathname.replace(/index\.html$/, "");
  const isCurrent = (href) => href !== "/" && path.startsWith(href);

  const icon = {
    mark: '<svg class="brand-mark" viewBox="0 0 40 40" fill="none" aria-hidden="true"><circle cx="20" cy="20" r="19" stroke="currentColor" stroke-width="1.5"/><path d="M13 14.5c0-2.2 1.8-3.5 3.8-3.5 1.4 0 2.2.6 3.2.6s1.8-.6 3.2-.6c2 0 3.8 1.3 3.8 3.5 0 3-1 5-1.6 7.6-.5 2.4-.8 6.4-2.4 6.4-1.8 0-1.6-5.2-3-5.2s-1.2 5.2-3 5.2c-1.6 0-1.9-4-2.4-6.4C14 19.5 13 17.5 13 14.5Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="m2.5 4.5 3.5 3.5 3.5-3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 8h16M4 16h16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  };

  const brand = `<a class="brand" href="/" aria-label="${esc(S.name)} — home">${icon.mark}<span>${ph(S.name)}</span></a>`;
  const phoneLink = (cls = "") =>
    isSet(S.phone) ? `<a class="${cls}" href="${telHref(S.phone)}">${icon.phone}<span>${esc(S.phone)}</span></a>`
                   : `<span class="${cls}">${icon.phone}${ph(S.phone)}</span>`;

  /* ---------- Header ---------- */
  function renderHeader() {
    const navItems = S.nav.map((item, i) => {
      const cur = isCurrent(item.href) ? ' aria-current="page"' : "";
      if (!item.children) return `<li class="nav-item"><a class="nav-link" href="${item.href}"${cur}>${esc(item.label)}</a></li>`;
      const id = `dd-${i}`;
      const kids = item.children.map((c) => `<li><a href="${c.href}">${esc(c.label)}${c.desc ? `<small>${esc(c.desc)}</small>` : ""}</a></li>`).join("");
      const all = item.allLabel ? `<li><a class="dropdown-all" href="${item.href}">${esc(item.allLabel)}</a></li>` : "";
      return `<li class="nav-item has-dropdown">
        <button class="nav-link" aria-expanded="false" aria-controls="${id}"${cur}>${esc(item.label)}${icon.chev}</button>
        <ul class="dropdown" id="${id}" role="list">${kids}${all}</ul></li>`;
    }).join("");

    const drawerItems = S.nav.map((item, i) => {
      if (!item.children) return `<li><a class="drawer-link" href="${item.href}">${esc(item.label)}</a></li>`;
      const id = `dsub-${i}`;
      const kids = item.children.map((c) => `<li><a href="${c.href}">${esc(c.label)}</a></li>`).join("");
      const all = item.allLabel ? `<li><a href="${item.href}"><strong>${esc(item.allLabel)}</strong></a></li>` : "";
      return `<li><button class="drawer-acc" aria-expanded="false" aria-controls="${id}">${esc(item.label)}${icon.chev}</button>
        <ul class="drawer-sub" id="${id}" role="list" hidden>${kids}${all}</ul></li>`;
    }).join("");

    const ann = S.announcement
      ? `<div class="announce">${esc(S.announcement.text)}${S.announcement.link ? ` <a href="${S.announcement.link.href}">${esc(S.announcement.link.label)}</a>` : ""}</div>`
      : "";

    return `${ann}
<header class="site-header">
  <div class="container header-inner">
    ${brand}
    <nav class="primary-nav" aria-label="Main"><ul class="nav-list" role="list">${navItems}</ul></nav>
    <div class="header-actions">
      ${phoneLink("header-phone")}
      <a class="btn btn--sm header-cta" href="${S.bookingUrl}">Book Appointment</a>
      <button class="menu-toggle" aria-expanded="false" aria-controls="mobile-drawer" aria-label="Open menu">${icon.menu}</button>
    </div>
  </div>
</header>
<div class="drawer" id="mobile-drawer" role="dialog" aria-modal="true" aria-label="Menu" hidden>
  <div class="drawer-top">${brand}<button class="menu-toggle drawer-close" aria-label="Close menu">${icon.close}</button></div>
  <div class="drawer-body"><nav aria-label="Mobile"><ul class="drawer-list" role="list">${drawerItems}</ul></nav></div>
  <div class="drawer-foot">
    <a class="btn btn--block" href="${S.bookingUrl}">${icon.cal}Book Appointment</a>
    ${isSet(S.phone) ? `<a class="btn btn--secondary btn--block" href="${telHref(S.phone)}">${icon.phone}Call ${esc(S.phone)}</a>` : ""}
  </div>
</div>`;
  }

  /* ---------- Footer ---------- */
  function renderFooter() {
    const a = S.address;
    const addr = `${ph(a.street)}<br>${ph(a.city)}, ${ph(a.region)} ${ph(a.postcode)}`;
    const addrBlock = isSet(S.mapUrl)
      ? `<a href="${esc(S.mapUrl)}" target="_blank" rel="noopener">${addr}<span class="visually-hidden"> (opens map in new tab)</span></a>` : `<span>${addr}</span>`;
    const email = isSet(S.email) ? `<a href="mailto:${esc(S.email)}">${esc(S.email)}</a>` : ph(S.email);
    const phone = isSet(S.phone) ? `<a href="${telHref(S.phone)}">${esc(S.phone)}</a>` : ph(S.phone);
    const hours = S.hours.map(([d, h]) => `<span>${esc(d)}</span><span>${ph(h)}</span>`).join("");
    const cols = Object.entries(S.footerLinks).map(([title, links]) => `
      <div><h2 class="footer-title">${esc(title)}</h2>
        <ul class="footer-links" role="list">${links.map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join("")}</ul></div>`).join("");
    const social = S.social.length ? `<ul class="cluster" role="list">${S.social.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join("")}</ul>` : "";
    const legal = S.legalLinks.map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join("");
    const placeholdersLeft = JSON.stringify(S).match(/"\[[^\]]+\]"/);

    return `
<footer class="site-footer">
  <div class="container">
    <div class="footer-cta">
      <div class="footer-cta-inner">
        <h2>Ready when you are. Book your next visit.</h2>
        <div class="cluster">
          <a class="btn btn--light btn--lg" href="${S.bookingUrl}">Book Appointment</a>
          ${isSet(S.phone) ? `<a class="btn btn--ghost-light btn--lg" href="${telHref(S.phone)}">Call ${esc(S.phone)}</a>` : ""}
        </div>
      </div>
    </div>
    <div class="footer-main">
      <div class="stack">
        ${brand}
        <p>${ph(S.tagline)}</p>
        ${social}
      </div>
      ${cols}
      <div>
        <h2 class="footer-title">Visit &amp; Contact</h2>
        <address class="footer-contact">${addrBlock}<span>${phone}</span><span>${email}</span>
          <div class="footer-hours">${hours}</div></address>
      </div>
    </div>
    <div class="footer-bottom">
      <p>&copy; ${new Date().getFullYear()} ${ph(S.name)}. All rights reserved.</p>
      <ul role="list">${legal}</ul>
    </div>
    <p class="footer-disclaimer">${S.demoMode === true ? `<strong>Portfolio demo:</strong> ${esc(S.name)} is a fictional clinic. The people, address details, prices and credentials shown are sample content, not a real practice. ` : ""}Information on this website is general in nature and is not a substitute for a professional dental examination or advice.${placeholdersLeft ? " Highlighted items are placeholders awaiting confirmation by the clinic." : ""}</p>
  </div>
</footer>
<nav class="sticky-cta" aria-label="Quick actions">
  ${isSet(S.phone) ? `<a class="btn btn--secondary" href="${telHref(S.phone)}">${icon.phone}Call</a>` : `<a class="btn btn--secondary" href="/contact/">Contact</a>`}
  <a class="btn" href="${S.bookingUrl}">${icon.cal}Book</a>
</nav>`;
  }

  /* ---------- Behaviour ---------- */
  function initHeader(root) {
    const header = root.querySelector(".site-header");
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // Desktop dropdowns: click/keyboard toggles, hover opens on pointer devices
    const items = root.querySelectorAll(".nav-item.has-dropdown");
    const closeAll = (except) => items.forEach((it) => {
      if (it === except) return;
      it.classList.remove("is-open");
      it.querySelector("button").setAttribute("aria-expanded", "false");
    });
    items.forEach((it) => {
      const btn = it.querySelector("button");
      const set = (open) => { closeAll(it); it.classList.toggle("is-open", open); btn.setAttribute("aria-expanded", String(open)); };
      let hoverOpenedAt = 0;
      btn.addEventListener("click", () => {
        // A click right after hover-open should keep the menu open, not close it
        if (Date.now() - hoverOpenedAt < 400) return set(true);
        set(!it.classList.contains("is-open"));
      });
      if (matchMedia("(hover: hover)").matches) {
        let t;
        it.addEventListener("mouseenter", () => {
          clearTimeout(t);
          if (!it.classList.contains("is-open")) hoverOpenedAt = Date.now();
          set(true);
        });
        it.addEventListener("mouseleave", () => { t = setTimeout(() => set(false), 120); });
      }
      it.addEventListener("focusout", (e) => { if (!it.contains(e.relatedTarget)) set(false); });
    });
    document.addEventListener("click", (e) => { if (!e.target.closest(".nav-item")) closeAll(); });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const open = root.querySelector(".nav-item.is-open");
      if (open) { closeAll(); open.querySelector("button").focus(); }
    });

    // Mobile drawer
    const drawer = root.querySelector("#mobile-drawer");
    const toggle = root.querySelector(".header-actions .menu-toggle");
    const closeBtn = drawer.querySelector(".drawer-close");
    const focusables = () => drawer.querySelectorAll("a[href], button:not([disabled])");
    const openDrawer = () => {
      drawer.hidden = false;
      toggle.setAttribute("aria-expanded", "true");
      document.body.classList.add("no-scroll");
      // Focus only once the drawer is visible: a visibility:hidden element can't take focus
      requestAnimationFrame(() => { drawer.classList.add("is-open"); closeBtn.focus(); });
    };
    const closeDrawer = () => {
      drawer.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("no-scroll");
      setTimeout(() => { drawer.hidden = true; }, 260);
      toggle.focus();
    };
    toggle.addEventListener("click", openDrawer);
    closeBtn.addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer.classList.contains("is-open")) closeDrawer(); });
    drawer.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const f = [...focusables()].filter((el) => el.offsetParent !== null);
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    drawer.querySelectorAll(".drawer-acc").forEach((btn) => btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      document.getElementById(btn.getAttribute("aria-controls")).hidden = open;
    }));
    matchMedia("(min-width: 1024px)").addEventListener("change", (e) => { if (e.matches && !drawer.hidden) closeDrawer(); });
  }

  /* ---------- Mount ---------- */
  const h = document.querySelector("[data-site-header]");
  const f = document.querySelector("[data-site-footer]");
  if (h) { h.outerHTML = renderHeader(); initHeader(document); }
  if (f) {
    f.outerHTML = renderFooter();
    // No sticky "Book" bar on the booking page itself
    if (path.startsWith(S.bookingUrl)) document.querySelector(".sticky-cta")?.remove();
    else document.body.classList.add("has-sticky-cta");
  }

  // Fill any inline business-info slots: <span data-site="phone"></span>
  document.querySelectorAll("[data-site]").forEach((el) => {
    const v = el.dataset.site.split(".").reduce((o, k) => (o ? o[k] : undefined), S);
    if (typeof v === "string") el.innerHTML = ph(v);
  });

  // Call buttons: <a data-phone-cta>Call</a> — linked when a phone is set, hidden otherwise
  document.querySelectorAll("[data-phone-cta]").forEach((el) => {
    if (isSet(S.phone)) { el.href = telHref(S.phone); el.querySelector("[data-phone-text]")?.replaceChildren(S.phone); }
    else el.remove();
  });
  // Print buttons on the patient forms: <button data-print>
  document.querySelectorAll("[data-print]").forEach((el) => el.addEventListener("click", () => window.print()));

  // Opening hours: <div class="hours" data-site-hours></div>
  document.querySelectorAll("[data-site-hours]").forEach((el) => {
    el.innerHTML = S.hours.map(([d, h]) => `<span>${esc(d)}</span><span>${ph(h)}</span>`).join("");
  });
  // Full address: <span data-site-address></span>
  document.querySelectorAll("[data-site-address]").forEach((el) => {
    const a = S.address;
    el.innerHTML = `${ph(a.street)}<br>${ph(a.city)}, ${ph(a.region)} ${ph(a.postcode)}`;
  });
  const get = (key) => key.split(".").reduce((o, k) => (o ? o[k] : undefined), S);
  const safeUrl = (v) => /^(https:\/\/|\/)/.test(v);
  // Links from config: <a data-site-link="phone|email|map|patient.portalUrl|…">
  // Unset values: buttons are removed, inline links lose their href.
  document.querySelectorAll("[data-site-link]").forEach((el) => {
    const k = el.dataset.siteLink, v = k === "map" ? S.mapUrl : get(k);
    const ok = isSet(v) && (k === "phone" || k === "email" || safeUrl(v));
    if (!ok) { el.classList.contains("btn") ? el.remove() : el.removeAttribute("href"); return; }
    el.href = k === "phone" ? telHref(v) : k === "email" ? "mailto:" + v : v;
  });
  // Conditional blocks: <div data-if-set="patient.portalUrl"> / <div data-if-unset="…">
  document.querySelectorAll("[data-if-set], [data-if-unset]").forEach((el) => {
    const setKey = el.dataset.ifSet, unsetKey = el.dataset.ifUnset;
    const v = get(setKey || unsetKey);
    const isOn = isSet(v);
    if ((setKey && !isOn) || (unsetKey && isOn)) el.remove();
  });
  // Patient forms list: <ul data-patient-forms>
  document.querySelectorAll("[data-patient-forms]").forEach((el) => {
    const forms = (S.patient && S.patient.forms) || [];
    el.innerHTML = forms.map((f) => {
      const linked = isSet(f.url) && safeUrl(f.url);
      const action = linked
        ? `<a class="btn btn--secondary btn--sm" href="${esc(f.url)}"${f.url.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${esc(f.action || "Open form")}${f.url.startsWith("http") ? '<span class="visually-hidden"> (opens in new tab)</span>' : ""}</a>`
        : `<span class="small">${ph(f.url || "[FORM LINK]")}</span>`;
      return `<li class="form-row"><div><h3 class="h4">${esc(f.name)}</h3><p class="small muted">${esc(f.desc || "")}</p></div>${action}</li>`;
    }).join("");
  });
  // Map embed: <div data-site-map> — iframe only when a real embed URL is configured
  document.querySelectorAll("[data-site-map]").forEach((el) => {
    if (!isSet(S.mapEmbedUrl)) return;
    el.innerHTML = `<iframe src="${esc(S.mapEmbedUrl)}" title="Map showing ${esc(S.name)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
  });

  // Structured data (schema.org Dentist) on the homepage and locations page.
  // Only emitted once the core business details are real — never from placeholders.
  const a = S.address || {};
  if ((path === "/" || path.startsWith("/locations/")) && [S.name, S.phone, a.street, a.city].every(isSet)) {
    const ld = {
      "@context": "https://schema.org",
      "@type": "Dentist",
      name: S.name,
      url: location.origin + "/",
      telephone: S.phone,
      address: Object.fromEntries(Object.entries({
        "@type": "PostalAddress", streetAddress: a.street, addressLocality: a.city,
        addressRegion: a.region, postalCode: a.postcode,
      }).filter(([, v]) => isSet(v))),
    };
    if (isSet(S.email)) ld.email = S.email;
    if (isSet(S.mapUrl) && safeUrl(S.mapUrl)) ld.hasMap = S.mapUrl;
    const s = document.createElement("script");
    s.type = "application/ld+json";
    s.textContent = JSON.stringify(ld).replace(/</g, "\\u003c");
    document.head.appendChild(s);
  }

  // Scroll reveal — progressive enhancement, skipped for reduced motion
  const revealEls = document.querySelectorAll("[data-reveal]");
  if (revealEls.length && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("js-reveal");
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach((el) => io.observe(el));
  }

  window.SITE_UTILS = { isSet, esc, ph, telHref };

  // Demo chat & voice assistant, loaded on every page (set SITE.assistant = false to turn it off)
  if (S.assistant !== false && !document.querySelector('script[src="/assets/js/assistant.js"]')) {
    const a = document.createElement("script");
    a.src = "/assets/js/assistant.js";
    a.defer = true;
    document.body.appendChild(a);
  }
})();
