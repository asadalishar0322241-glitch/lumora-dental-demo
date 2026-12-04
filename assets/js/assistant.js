/* ==========================================================================
   Lumora Assistant (demo) — a rule-based chat and voice helper.
   - Answers ONLY from this website's information (window.SITE + the facts below,
     copied from the site's own pages). It never invents answers: anything it
     doesn't know goes to "please call the clinic".
   - Off-topic requests get a polite "sorry"; no medical or medication advice.
   - Books appointment REQUESTS in conversation (same rules as /book/).
   - Voice demo uses the browser's own speech features (no paid API).
   - No AI service, no network requests, nothing stored in the browser.
   ========================================================================== */
(function () {
  "use strict";
  const S = window.SITE;
  if (!S || document.querySelector(".lm-assist")) return;

  /* ---------- Facts from the site's pages (keep in step with them) ---------- */
  const DENTISTS = [
    { key: /elena|marsh/, name: "Dr. Elena Marsh", role: "Principal Dentist", url: "/dentists/elena-marsh/",
      line: "DDS, 14 years' experience. Special interest in general, preventive and cosmetic dentistry. Speaks English and Spanish." },
    { key: /daniel|okafor/, name: "Dr. Daniel Okafor", role: "Associate Dentist", url: "/dentists/daniel-okafor/",
      line: "DMD, 10 years' experience. Focuses on restorative dentistry and dental implants, and takes extra time with nervous patients. Speaks English and French." },
    { key: /priya|raman/, name: "Dr. Priya Raman", role: "Associate Dentist", url: "/dentists/priya-raman/",
      line: "DDS, 8 years' experience. Clear aligners and family dentistry, with a gentle approach for children and anxious adults. Speaks English, Hindi and Tamil." },
  ];
  const SERVICES = [
    { key: /whiten|bleach|veneer|bonding|cosmetic|smile makeover/, name: "Cosmetic Dentistry", url: "/services/cosmetic-dentistry/",
      line: "Professional whitening, porcelain veneers and composite bonding, planned around your goals." },
    { key: /aligner|invisalign|straighten|braces|crooked|orthodont/, name: "Clear Aligners", url: "/services/clear-aligners/",
      line: "Removable clear trays that gradually straighten teeth for suitable patients, with an assessment and digital plan first." },
    { key: /crown|bridge|implant|root canal|denture|extraction|pull(ed)? (a |my )?tooth|wisdom|missing tooth|restor/, name: "Restorative & Implants", url: "/services/restorative-dentistry/",
      line: "Crowns, bridges, implants, root canal treatment, dentures and tooth extractions." },
    { key: /clean|check ?-?up|exam|x-?ray|filling|cavit|gum|guard|grind|hygien|prevent/, name: "General & Preventive", url: "/services/general-dentistry/",
      line: "Examinations, professional cleaning, X-rays, tooth-coloured fillings, gum care and night or sports guards." },
  ];
  const PRICE_KEYS = [
    [/whiten|bleach/, "Teeth whitening"], [/crown/, "Crown"], [/implant/, "Dental implant"],
    [/aligner|invisalign|straighten|braces/, "Clear aligner treatment"], [/filling|cavit/, "Tooth-coloured filling"],
    [/x-?ray/, "Dental X-rays"], [/clean|check ?-?up/, "Check-up & professional cleaning"], [/exam|new patient/, "New patient examination"],
  ];
  const BOOK_TYPES = [
    ["checkup", "Check-up & clean", /check|clean|hygien|routine/],
    ["new-patient", "New patient visit", /new patient|first (visit|exam)/],
    ["cosmetic", "Cosmetic consultation", /cosmetic|whiten|veneer|bond/],
    ["aligners", "Clear aligner assessment", /aligner|invisalign|straight|braces/],
    ["restorative", "Restorative consultation", /restor|crown|bridge|implant|root|denture|filling|extract/],
    ["urgent", "Toothache or urgent problem", /pain|ache|urgent|emergenc|broken|chipped|swell/],
    ["other", "Something else", /else|other/],
  ];
  const TZ = "America/New_York";

  /* ---------- Helpers ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const isSet = (v) => typeof v === "string" && v.trim() !== "" && !/^\[.*\]$/.test(v.trim());
  const link = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`;
  // A "read more" link at the end of an answer: shown in chat, skipped when read aloud.
  const more = (href, text) => `<a class="lm-more" href="${esc(href)}">${esc(text)}</a>`;
  const phone = () => (isSet(S.phone) ? S.phone : "the clinic");
  const tel = () => link("tel:+" + (S.phoneCountryCode || "1") + S.phone.replace(/\D/g, ""), phone());
  const F = S.finance || {};
  const price = (item) => (F.prices || []).find((p) => p.item === item);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const longDate = (d) => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const closedDays = (S.booking && S.booking.closedDays) || [];

  /* Opening hours parsed from SITE.hours, e.g. ["Mon – Fri", "8:00 am – 6:00 pm"] */
  const DAY = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  const toMin = (t) => { const m = t.match(/(\d+)(?::(\d+))?\s*(am|pm)/i); if (!m) return null; let h = +m[1] % 12; if (/pm/i.test(m[3])) h += 12; return h * 60 + (+m[2] || 0); };
  const schedule = {};
  (S.hours || []).forEach(([days, time]) => {
    const ds = days.toLowerCase().match(/sun|mon|tue|wed|thu|fri|sat/g) || [];
    const list = ds.length === 2 && /[–-]/.test(days) ? range(DAY[ds[0]], DAY[ds[1]]) : ds.map((d) => DAY[d]);
    const [a, b] = time.split(/[–-]/);
    list.forEach((d) => { schedule[d] = /closed/i.test(time) ? null : [toMin(a), toMin(b), time]; });
  });
  function range(a, b) { const r = []; for (let i = a; i !== b; i = (i + 1) % 7) r.push(i); r.push(b); return r; }
  function openNow() {
    try {
      const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
      const day = DAY[p.weekday.toLowerCase().slice(0, 3)], min = (+p.hour % 24) * 60 + +p.minute, s = schedule[day];
      if (s && min >= s[0] && min < s[1]) return "We're open right now (New York time).";
      return "We're closed right now (New York time).";
    } catch (e) { return ""; }
  }
  const hoursHtml = () => "<ul>" + (S.hours || []).map(([d, t]) => `<li><strong>${esc(d)}:</strong> ${esc(t)}</li>`).join("") + "</ul>";

  /* ---------- Understanding a message ---------- */
  // A treatment named in a question ("is whitening safe?", "how long do veneers last?").
  const TREAT = /filling|crown|implant|root canal|whiten|bleach|veneer|bonding|aligner|invisalign|braces|extraction|pulled|wisdom|denture|bridge|clean|x-?ray|treatment|procedure/;
  const withTreat = (re) => ({ test: (s) => re.test(s) && TREAT.test(s) });
  const AFTERCARE = [[/filling/, "filling", "After a filling"], [/extract|pull(ed)?|removal|wisdom/, "extraction", "After an extraction"], [/whiten|bleach/, "whitening", "After teeth whitening"], [/crown|temporar/, "crown", "Crowns & temporary restorations"], [/root canal/, "root-canal", "After root canal treatment"], [/clean/, "cleaning", "After a deep cleaning"]];
  const DENTAL = /tooth|teeth|dental|dentist|smile|gum|mouth|jaw|clinic|lumora|appointment|implant|crown|whiten|aligner|brace|veneer|filling|cleaning|treatment|insurance/;
  const OFF_TOPIC = /\b(flight|hotel|restaurant|pizza|burger|food|eat out|movie|cinema|ticket|uber|taxi|weather|football|cricket|song|music|recipe|website|web site|app|software|code|program|homework|essay|bitcoin|crypto|stock|shopping|clothes|loan|job)\b/;
  const INTENTS = [
    ["severe", 10, [/(can'?t|cannot|hard to|trouble|difficulty) (breathe|breathing|swallow|swallowing)/, /bleeding (that )?(won'?t|will not|doesn'?t|does not) stop/, /swell\w*.*\b(eye|breath|swallow)/, /(fever|temperature).*swell|swell.*(fever|temperature)/, /(serious|bad|major) (face|facial|head) injur/, /broken jaw|jaw (is )?broken/]],
    ["meds", 6, [/medicine|medication|antibiotic|pain ?killer|ibuprofen|paracetamol|acetaminophen|tylenol|advil|amoxicillin|dosage|\bdose\b|prescri|what should i take/]],
    ["emergency", 4, [/emergenc/, /urgent/, /tooth ?ache|\bpain\b|hurts?|hurting|\baches?\b|aching/, /broken|chipped|cracked|knocked[- ]?out|fell out|lost (a |my )?(filling|crown)/, /swollen|swelling|abscess|bleeding|infection/]],
    ["aftercare", 6, [/after ?care/, /after (a |an |my |the |getting |having )?(filling|extraction|tooth (removal|extraction)|tooth (was )?pulled|wisdom tooth|whitening|crown|root canal|deep clean|cleaning|implant)/]],
    ["treatq", 5, [withTreat(/\bsafe\b|side effects?|\brisks?\b/), withTreat(/how long (does|do|will|is|are|would|until)|how many (visits|appointments|sessions)|\blast(s)?\b/), withTreat(/(does|will|would) (it|this|that) hurt|\bpainful\b|is it pain/), withTreat(/recover|heal/)]],
    ["cancel", 6, [/(cancel|reschedul\w*|change|move) (my |an |the )?(appointment|booking|visit)/, /reschedul/]],
    ["book", 3, [/\b(book|booking|appointment|schedule|reserve)\b/, /see (a|the) (dentist|doctor)/]],
    ["membership", 5, [/membership|member plan|subscription|no insurance|without insurance|uninsured|(don'?t|do not) have (dental )?insurance/]],
    ["price", 4, [/\b(price|prices|pricing|cost|costs|how much|fees?|charge|expensive|cheap|afford)\b|\$/]],
    ["insurance", 4, [/insurance|insured|\bppo\b|\bhmo\b|dhmo|medicaid|medicare|coverage|\bcover(ed)?\b|claim|in[- ]network|out[- ]of[- ]network|delta dental|aetna|cigna|metlife|guardian|united ?health/]],
    ["payment", 3, [/\bpay\b|payment|credit card|debit|visa|mastercard|amex|cash|apple pay|google pay|\bhsa\b|\bfsa\b|financ|install?ment|monthly|interest|0%/]],
    ["newpt", 5, [/new patient|first (visit|time|appointment)|what (should|do) i bring|what to bring|what to expect|accepting new/]],
    ["forms", 4, [/\bforms?\b|paperwork|registration|medical history|consent/]],
    ["anxiety", 4, [/nervous|anxious|anxiety|scared|afraid|\bfear|phobia/]],
    ["kids", 3, [/\bkids?\b|child|children|baby|toddler|teen|family|my son|my daughter/]],
    ["dentists", 3, [/dentists?\b|doctors?\b|\bdr\b|\bteam\b|staff|who (will|would) (see|treat)/, /elena|marsh|daniel|okafor|priya|raman/, /spanish|french|hindi|tamil|languages?|\bspeaks?\b/]],
    ["hours", 3, [/\bhours?\b|\bopen\b|opening|closing|\bclose\b|closed|timings?|when are you|sunday|saturday|weekend|weekday|right now|today/]],
    ["location", 3, [/where|address|located|location|directions?|parking|\bpark\b|subway|train|grand central|\bmap\b|find you|wheelchair|accessib|step[- ]free|elevator|floor/]],
    ["contact", 3, [/\bphone\b|\bcall\b|\bnumber\b|e-?mail|contact|reach you|(human|person|someone|receptionist)|whatsapp/]],
    ["service", 3, [/services?|treatments?|what do you (do|offer)|do you (do|offer|have)/, ...SERVICES.map((s) => s.key)]],
    ["bot", 5, [/are you (a )?(bot|robot|human|real|ai|person)\b|\b(who|what) are you\b|\byour name\b/]],
    ["greet", 2, [/^(hi|hello|hey|hiya|good (morning|afternoon|evening)|salam|assalam|as-salam)\b/]],
    ["thanks", 2, [/thanks|thank you|\bthx\b|shukriya|appreciate/]],
    ["bye", 2, [/\b(bye|goodbye|see you)\b/]],
  ];
  function detect(t) {
    let best = { id: null, score: 0 };
    for (const [id, w, res] of INTENTS) {
      const score = res.reduce((n, re) => n + (re.test(t) ? w : 0), 0);
      if (score > best.score) best = { id, score };
    }
    if (OFF_TOPIC.test(t) && !DENTAL.test(t) && !["severe", "emergency", "meds"].includes(best.id)) return { id: "offtopic", score: 9 };
    return best;
  }

  /* ---------- Answers (only from website information) ---------- */
  const R = {
    welcome: () => ({ html: `Hi, I'm the ${esc(S.name)} assistant. I can answer questions about the clinic from this website, or help you request an appointment.`, chips: ["Book an appointment", "Opening hours", "Prices", "Insurance", "Our dentists", "Dental emergency"] }),
    offtopic: () => ({ html: `Sorry, I can only help with ${esc(S.name)}: appointments, treatments, prices, insurance and visiting the clinic.`, chips: ["Book an appointment", "Our services", "Opening hours"] }),
    unknown: () => ({ html: `Sorry, I don't have that information on this website. Please call us on ${tel()} and our team will help.`, chips: ["Book an appointment", "Our services", "Contact details"] }),
    severe: () => ({ html: `<strong>This may need urgent medical care.</strong> Call <a href="tel:911">911</a> or go to the nearest hospital emergency department now. Do not wait for a dental appointment.`, chips: [] }),
    meds: () => ({ html: `Sorry, I can't give medical or medication advice. For pain or another urgent problem, please call us on ${tel()} so a dentist can advise you. If you have trouble breathing or swallowing, call <a href="tel:911">911</a>.`, chips: ["Dental emergency", "Opening hours"] }),
    emergency: () => ({ html: `For dental pain, a broken tooth or another urgent problem, please <strong>call ${tel()}</strong> as early in the day as you can. We keep time aside every day for urgent problems. Swelling that affects breathing, swallowing or your eye needs <a href="tel:911">911</a> or a hospital straight away. ${more("/services/emergency-dentistry/", "What to do until you see us")}`, chips: ["Opening hours", "Directions"] }),
    cancel: () => ({ html: `${esc(S.patient.cancellationPolicy)} To change or cancel, please call ${tel()}${isSet(S.email) ? ` or email ${link("mailto:" + S.email, S.email)}` : ""}.`, chips: ["Opening hours"] }),
    hours: (t) => {
      const m = t.match(/\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\b/);
      if (m) {
        const day = DAY[m[1]], s = schedule[day], name = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"][day];
        const first = s === undefined ? "" : s ? `Yes, on ${name} we're open ${esc(s[2])}.` : `No, we're closed on ${name}.`;
        return { html: `${first} Our full hours:${hoursHtml()}`, chips: ["Book an appointment", "Directions"] };
      }
      return { html: `Our opening hours:${hoursHtml()}${openNow()}`, chips: ["Book an appointment", "Directions"] };
    },
    location: (t) => {
      const a = S.address, d = S.directions || {};
      let extra = /park/.test(t) ? d.parking : /subway|train|grand central|transit/.test(t) ? d.transit : /wheelchair|accessib|step|elevator|floor/.test(t) ? d.accessibility : d.landmarks;
      return { html: `We're at <strong>${esc(a.street)}, ${esc(a.city)}, ${esc(a.region)} ${esc(a.postcode)}</strong>. ${esc(extra || "")} ${more("/locations/", "Map & directions")}`, chips: ["Parking", "Opening hours"] };
    },
    contact: () => ({ html: `Phone: ${tel()}<br>Email: ${isSet(S.email) ? link("mailto:" + S.email, S.email) : "see our contact page"}<br>${more("/contact/", "Send us a message")}`, chips: ["Opening hours", "Book an appointment"] }),
    price: (t) => {
      if (/veneer/.test(t)) return { html: `Porcelain veneers start from <strong>$1,200 per tooth</strong>. You'll get a written estimate before any treatment begins. ${more("/insurance/", "All prices")}`, chips: ["Book a consultation", "Payment options"] };
      if (/bonding/.test(t)) return { html: `The price of composite bonding isn't listed on our website. We'll give you a written estimate at your consultation, or call ${tel()}.`, chips: ["Book a consultation"] };
      const hit = PRICE_KEYS.find(([re]) => re.test(t)), p = hit && price(hit[1]);
      if (p) return { html: `<strong>${esc(p.item)}:</strong> ${esc(p.price)}. ${esc(p.note)}. You'll get a written estimate before treatment. ${more("/insurance/", "All prices")}`, chips: ["Insurance", "Payment options", "Book an appointment"] };
      // A treatment we don't list a price for ("how much is a root canal?"): say so, don't show unrelated prices.
      const named = t.match(/root canals?|bridges?|dentures?|extractions?|wisdom tooth|night guards?|sports guards?|deep clean\w*|gum treatment/), svc = SERVICES.find((s) => s.key.test(t));
      if (named || svc) return { html: `Our website doesn't list a price for ${esc(named ? named[0] : svc.name.toLowerCase())}. You'll get a written estimate at your consultation, before any treatment, or you can call ${tel()} to ask. ${more("/insurance/", "Guide prices")}`, chips: ["Book a consultation", "Insurance", "Payment options"] };
      return { html: `Guide prices:<ul>${(F.prices || []).map((x) => `<li>${esc(x.item)}: <strong>${esc(x.price)}</strong></li>`).join("")}</ul>${more("/insurance/", "Insurance & pricing")}`, chips: ["Insurance", "Payment options", "Membership plans"] };
    },
    insurance: (t) => {
      let html = esc(F.insuranceNote || "");
      if (/delta|aetna|cigna|metlife|guardian|united/.test(t)) html += ` I can't confirm a specific insurer here, so please call ${tel()} with your plan details.`;
      if (/whiten|veneer|bonding|cosmetic/.test(t)) html += " Purely cosmetic treatment is often not covered, but plans vary.";
      return { html: `${html} ${more("/insurance/", "Insurance & pricing")}`, chips: ["Membership plans", "Payment options", "Prices"] };
    },
    payment: () => {
      const fin = F.financing && F.financing.offered ? ` <strong>Financing:</strong> ${esc(F.financing.summary)}` : "";
      return { html: `We accept ${esc((F.paymentMethods || []).join(", "))}. ${esc(F.paymentPlans || "")}${fin} ${more("/insurance/#financing", "Payment & financing")}`, chips: ["Membership plans", "Prices"] };
    },
    membership: () => {
      const m = F.membership;
      if (!m || !m.offered) return R.unknown();
      return { html: `No insurance? Our membership plans:<ul>${m.plans.map((p) => `<li><strong>${esc(p.name)}</strong>, ${esc(p.price)}: ${esc(p.includes.join(", "))}</li>`).join("")}</ul>${more("/insurance/#membership", "Membership details")}`, chips: ["Book an appointment", "Payment options"] };
    },
    newpt: () => ({ html: `Welcome! New patients are welcome. Please bring photo ID, your insurance details if you have them, a list of medications and allergies, and your completed patient forms. Arrive a few minutes early to check in. ${more("/patients/new-patients/", "New patient guide")}`, chips: ["Patient forms", "Book an appointment"] }),
    forms: () => ({ html: `You can print our forms and bring them to your visit, or fill them in at reception:<ul>${S.patient.forms.map((f) => `<li>${link(f.url, f.name)}</li>`).join("")}</ul>Please don't email forms, as they contain health information.`, chips: ["Book an appointment"] }),
    anxiety: () => ({ html: `You're not alone, and we'll take things at a pace that suits you. Just tell us when you book. Dr. Daniel Okafor and Dr. Priya Raman are known for taking extra time with nervous patients. ${more("/patients/new-patients/", "What to expect")}`, chips: ["Book an appointment", "Our dentists"] }),
    kids: () => ({ html: `Yes, we see patients of all ages. ${link("/dentists/priya-raman/", "Dr. Priya Raman")} looks after families and children with a gentle approach. Our Child Care membership (under 14) is $25/month.`, chips: ["Book an appointment", "Membership plans"] }),
    dentists: (t) => {
      const lang = t.match(/spanish|french|hindi|tamil/);
      const one = DENTISTS.find((d) => d.key.test(t)) || (lang && DENTISTS.find((d) => d.line.toLowerCase().includes(lang[0])));
      if (one) {
        const when = /availab|schedule|which days?|what days?|\bwork(s|ing)? on\b|\bin on\b/.test(t) ? ` Each dentist's working days aren't listed on our website. When you request an appointment, mention ${esc(one.name)} and our team will check.` : "";
        return { html: `<strong>${esc(one.name)}</strong>, ${esc(one.role)}. ${esc(one.line)}${when} ${more(one.url, "Full profile")}`, chips: ["Book an appointment", "Our dentists"] };
      }
      if (/speak|language/.test(t)) return { html: `Our dentists speak English, Spanish, French, Hindi and Tamil. That's all the languages listed on our website, so for any other language please call ${tel()} to ask.`, chips: ["Our dentists", "Book an appointment"] };
      return { html: `Our dentists:<ul>${DENTISTS.map((d) => `<li>${link(d.url, d.name)}, ${esc(d.role)}</li>`).join("")}</ul>`, chips: ["Dr. Elena Marsh", "Dr. Daniel Okafor", "Dr. Priya Raman"] };
    },
    service: (t) => {
      // "Do you do whitening, and how much?": the price is the part they want.
      if (/\b(price|prices|cost|costs|how much|fees?)\b/.test(t)) return R.price(t);
      const one = SERVICES.find((s) => s.key.test(t));
      // Only say "Yes" when they asked whether we offer it.
      const offer = /\b(do|can|does) (you|the clinic|lumora)\b|\b(offer|provide)\b|\bis there\b/.test(t);
      if (one) return { html: `${offer ? "Yes. " : ""}<strong>${esc(one.name)}:</strong> ${esc(one.line)} ${more(one.url, "Learn more")}`, chips: ["Prices", "Book an appointment"] };
      // Asked about a specific treatment we don't list ("do you do botox?"): say so, don't guess.
      const asked = t.match(/do you (?:do|offer|have|provide)\s+(?:an?\s+)?([a-z][a-z -]{2,30}?)\??$/);
      if (asked && !/^(services?|treatments?|anything)$/.test(asked[1])) return { html: `Sorry, I couldn't find "${esc(asked[1])}" on our website. Please call ${tel()} to ask. Here's what we offer:<ul>${SERVICES.map((s) => `<li>${link(s.url, s.name)}</li>`).join("")}<li>${link("/services/emergency-dentistry/", "Emergency Care")}</li></ul>`, chips: ["Book an appointment", "Prices"] };
      return { html: `We offer:<ul>${SERVICES.map((s) => `<li>${link(s.url, s.name)}</li>`).join("")}<li>${link("/services/emergency-dentistry/", "Emergency Care")}</li></ul>`, chips: ["Prices", "Book an appointment"] };
    },
    aftercare: (t) => {
      const a = AFTERCARE.find(([re]) => re.test(t));
      return { html: `Our aftercare guide covers this: ${link("/resources/aftercare/" + (a ? "#" + a[1] : ""), a ? a[2] : "Aftercare instructions")}. I can't give personal medical advice here. If you have severe pain, swelling or bleeding that won't stop, please call ${tel()}, or <a href="tel:911">911</a> if you have trouble breathing or swallowing.`, chips: ["Dental emergency", "Contact details"] };
    },
    treatq: (t) => {
      const one = SERVICES.find((s) => s.key.test(t));
      return { html: `I can't give treatment advice in this chat. A dentist will explain what to expect, including comfort, timing and results, at your consultation.${one ? ` You can read more about ${link(one.url, one.name)}.` : ""} To ask before then, call ${tel()}.`, chips: ["Book a consultation", "Prices"] };
    },
    bot: () => ({ html: `I'm a demo assistant for ${esc(S.name)}. My answers come from this website only. For anything else, our team is on ${tel()}.`, chips: ["Book an appointment", "Our services"] }),
    greet: () => ({ html: "Hello! How can I help you today?", chips: ["Book an appointment", "Opening hours", "Prices"] }),
    thanks: () => ({ html: "You're welcome! Is there anything else I can help with?", chips: ["Book an appointment", "Opening hours"] }),
    bye: () => ({ html: `Thank you for contacting ${esc(S.name)}. Take care!`, chips: [], hangUp: true }),
  };
  const CHIP_TEXT = { "Our services": "services", "Dental emergency": "emergency", "Directions": "directions", "Parking": "parking", "Contact details": "contact", "Payment options": "payment options", "Membership plans": "membership", "Patient forms": "forms", "Book a consultation": "book an appointment" };

  /* ---------- Booking conversation (same rules as /book/) ---------- */
  let bk = null;
  const STEP_Q = {
    type: () => ({ html: "Happy to help you request an appointment. What would you like to book?", chips: BOOK_TYPES.map((x) => x[1]) }),
    patient: () => ({ html: "Have you visited us before?", chips: ["First visit", "I've visited before"] }),
    date: () => ({ html: `Which day would suit you? We're open Monday to Saturday${closedDays.includes(0) ? " (closed on Sundays)" : ""}. You can type a date, like "next Tuesday" or "Dec 18".`, chips: nextOpenDays(4).map(longDate) }),
    time: () => ({ html: "What time of day do you prefer?", chips: ["Morning", "Afternoon", "Any time"] }),
    name: () => ({ html: "What's your full name?", chips: [] }),
    phone: () => ({ html: "What's the best phone number to reach you?", chips: [] }),
    email: () => ({ html: "And your email address?", chips: [] }),
    confirm: () => {
      const d = bk.data;
      return { html: `Please check your request:<ul><li><strong>Appointment:</strong> ${esc(d.type)}</li><li><strong>Patient:</strong> ${esc(d.patient)}</li><li><strong>Preferred time:</strong> ${esc(longDate(d.date))}, ${esc(d.time)}</li><li><strong>Name:</strong> ${esc(d.name)}</li><li><strong>Contact:</strong> ${esc(d.phone)}, ${esc(d.email)}</li></ul>Shall I send it?`, chips: ["Send request", "Start again", "Cancel"] };
    },
  };
  const ORDER = ["type", "patient", "date", "time", "name", "phone", "email", "confirm"];
  function today0() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function nextOpenDays(n) { const out = [], d = today0(); while (out.length < n) { d.setDate(d.getDate() + 1); if (!closedDays.includes(d.getDay())) out.push(new Date(d)); } return out; }
  function parseDate(t) {
    const base = today0(), M = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    if (/\btoday\b/.test(t)) return base;
    if (/\byesterday\b/.test(t)) { base.setDate(base.getDate() - 1); return base; }
    if (/\btomorrow\b/.test(t)) { base.setDate(base.getDate() + 1); return base; }
    let m = t.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = t.match(/\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\b(?!.*\d)/);
    if (m) { const want = DAY[m[1]], d = new Date(base); do d.setDate(d.getDate() + 1); while (d.getDay() !== want); return d; }
    let mon = -1, day = 0;
    m = t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})/) || t.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/);
    if (m) { const a = isNaN(m[1]) ? [m[1], m[2]] : [m[2], m[1]]; mon = M.indexOf(a[0]); day = +a[1]; }
    else if ((m = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/))) { mon = +m[1] - 1; day = +m[2]; }
    if (mon < 0 || !day) return null;
    const y = t.match(/\b(20\d\d)\b/), d = new Date(y ? +y[1] : base.getFullYear(), mon, day);
    if (!y && d < base) d.setFullYear(d.getFullYear() + 1);
    return d.getMonth() === mon ? d : null;
  }
  // Returns an error message, or null when the answer is accepted.
  function takeStep(step, raw, t) {
    const d = bk.data;
    if (step === "type") {
      const hit = BOOK_TYPES.find((x) => x[1].toLowerCase() === t || x[2].test(t));
      if (!hit) return "Please choose one of the options below.";
      d.type = hit[1];
      if (hit[0] === "urgent") bk.note = `For urgent problems, it's best to <strong>call ${tel()}</strong> so we can advise you straight away. You can still send a request here.`;
      return null;
    }
    if (step === "patient") {
      if (/first|new|never|no\b/.test(t)) d.patient = "New patient";
      else if (/before|visited|returning|existing|yes|been/.test(t)) d.patient = "Returning patient";
      else return 'Please answer "First visit" or "I\'ve visited before".';
      return null;
    }
    if (step === "date") {
      const chip = nextOpenDays(4).find((x) => longDate(x).toLowerCase() === t);
      const date = chip || parseDate(t);
      if (!date || isNaN(date)) return 'Sorry, I didn\'t catch that date. Try "next Tuesday" or "Dec 18".';
      const max = today0(); max.setFullYear(max.getFullYear() + 1);
      if (date <= today0()) return "Please choose a date from tomorrow onwards.";
      if (date > max) return "Please choose a date within the next 12 months.";
      if (closedDays.includes(date.getDay())) return `We're closed on ${date.toLocaleDateString("en-US", { weekday: "long" })}s. Please choose another day.`;
      d.date = date;
      return null;
    }
    if (step === "time") {
      if (/any|flexib|whenever|either|doesn'?t matter/.test(t)) d.time = "Any time";
      else if (/morning|\bam\b|early/.test(t)) d.time = "Morning";
      else if (/afternoon|\bpm\b|after lunch|evening|late/.test(t)) d.time = "Afternoon";
      else return "Please choose Morning, Afternoon or Any time.";
      const s = schedule[d.date.getDay()];
      if (d.time === "Afternoon" && s && s[1] <= 14 * 60) bk.note = `Just so you know, we close at ${s[2].split(/[–-]/)[1].trim()} on that day.`;
      return null;
    }
    if (step === "name") {
      const n = raw.replace(/^(my name is|i am|i'm|this is|name)\s*:?\s*/i, "").trim();
      if (!/^[\p{L}][\p{L} .'-]{1,59}$/u.test(n) || !/\s/.test(n)) return "Please enter your first and last name.";
      d.name = n.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
      return null;
    }
    if (step === "phone") {
      const digits = raw.replace(/\D/g, "");
      if (!(digits.length === 10 || (digits.length === 11 && digits[0] === "1"))) return "Please enter a 10-digit phone number, like (212) 555-0100.";
      const x = digits.slice(-10);
      d.phone = `(${x.slice(0, 3)}) ${x.slice(3, 6)}-${x.slice(6)}`;
      return null;
    }
    if (step === "email") {
      const e = raw.trim().replace(/\s+at\s+/i, "@").replace(/\s+dot\s+/gi, ".").replace(/\s/g, "");
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(e)) return "Please enter an email address like name@example.com.";
      d.email = e;
      return null;
    }
    return null;
  }
  function bookingTurn(raw, t) {
    if (/^(cancel|stop|quit|exit|never ?mind|no thanks)\b/.test(t)) { bk = null; return { html: "No problem, I've cancelled that request. Anything else I can help with?", chips: ["Opening hours", "Prices"] }; }
    if (bk.step === "confirm") {
      if (/start again|restart/.test(t)) { bk = { step: "type", data: {} }; return STEP_Q.type(); }
      if (!/send|yes|confirm|ok|sure|correct/.test(t)) return { html: 'Say "Send request", "Start again" or "Cancel".', chips: ["Send request", "Start again", "Cancel"] };
      const name = bk.data.name.split(" ")[0];
      bk = null;
      const demo = S.demoMode !== false || ["localhost", "127.0.0.1"].includes(location.hostname);
      return { html: `Thank you, ${esc(name)}. Your request is received. It is <strong>not yet a confirmed appointment</strong>: our team will contact you ${esc(S.booking.responseTime || "soon")} to arrange a time.${demo ? '<br><em class="lm-demo">Demo website: this request was not sent to a real clinic.</em>' : ""}`, chips: ["Patient forms", "Directions"] };
    }
    // A question in the middle of booking: answer it, then ask the same step again.
    const q = detect(t);
    const isQuestion = q.score >= 3 && !["book", "greet", "thanks"].includes(q.id) && !(bk.step === "type" && q.id === "service")
      && (/\?|^(what|when|where|how|do|does|is|are|can|which|who)\b/.test(t) || q.id === "offtopic" || q.id === "severe");
    const err = isQuestion ? "question" : takeStep(bk.step, raw, t);
    if (err) {
      // Only step away from the booking for a real question, or for safety and off-topic
      // messages. Otherwise a wrong answer (like "notanemail") just gets the step's own hint.
      if (isQuestion || (q.score >= 3 && ["severe", "meds", "emergency", "offtopic"].includes(q.id))) {
        const a = (R[q.id] || R.unknown)(t), again = STEP_Q[bk.step]();
        return { html: `${a.html}<br><br>${again.html}`, chips: again.chips };
      }
      return { html: esc(err), chips: STEP_Q[bk.step]().chips };
    }
    bk.step = ORDER[ORDER.indexOf(bk.step) + 1];
    const next = STEP_Q[bk.step](), note = bk.note;
    bk.note = null;
    return note ? { html: `${note}<br><br>${next.html}`, chips: next.chips } : next;
  }
  function reply(raw) {
    const t = raw.toLowerCase().replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
    if (bk) return bookingTurn(raw, t);
    const q = detect(t);
    // "Book an appointment for my toothache" is a booking request (with the urgent note), not just a question.
    const wantsBook = q.id === "book" || (q.id === "emergency" && /\b(book|booking|appointment|schedule|reserve)\b/.test(t));
    if (wantsBook || /^book an appointment$/.test(t)) {
      bk = { step: "type", data: {} };
      const typed = BOOK_TYPES.find((x) => x[0] !== "other" && x[2].test(t));
      if (typed && !takeStep("type", raw, t)) {
        bk.step = "patient";
        const next = STEP_Q.patient(), note = bk.note;
        bk.note = null;
        return note ? { html: `${note}<br><br>${next.html}`, chips: next.chips } : next;
      }
      return STEP_Q.type();
    }
    if (!q.id) return R.unknown();
    return (R[q.id] || R.unknown)(t);
  }

  /* ---------- Interface ---------- */
  const ic = {
    chat: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" stroke-width="1.7"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6.6 3.5h2.6l1.5 4-2 1.3a11 11 0 0 0 6.5 6.5l1.3-2 4 1.5v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  };
  const root = document.createElement("div");
  root.className = "lm-assist";
  root.innerHTML = `
    <button class="lm-launch" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="lm-panel" aria-label="Ask our assistant">${ic.chat}<span aria-hidden="true">Ask us</span></button>
    <section class="lm-panel" id="lm-panel" role="dialog" aria-modal="false" aria-labelledby="lm-title" hidden>
      <header class="lm-head">
        <span class="lm-avatar" aria-hidden="true">L</span>
        <div class="lm-titles"><h2 id="lm-title">${esc(S.name)} assistant</h2><p>Demo · answers from this website</p></div>
        <button class="lm-icon lm-call" type="button" aria-pressed="false" title="Voice call demo">${ic.phone}<span class="visually-hidden">Start voice call demo</span></button>
        <button class="lm-icon lm-close" type="button">${ic.close}<span class="visually-hidden">Close assistant</span></button>
      </header>
      <div class="lm-callbar" hidden><span class="lm-dot" aria-hidden="true"></span><span class="lm-callstate">Voice call demo</span><button type="button" class="lm-end">End call</button></div>
      <div class="lm-log" role="log" aria-live="polite" aria-relevant="additions"></div>
      <div class="lm-chips" role="group" aria-label="Suggested replies"></div>
      <form class="lm-form" novalidate>
        <label class="visually-hidden" for="lm-input">Type your message</label>
        <input id="lm-input" class="lm-input" type="text" autocomplete="off" maxlength="300" placeholder="Type your question…">
        <button class="lm-icon lm-mic" type="button" hidden>${ic.mic}<span class="visually-hidden">Speak your message</span></button>
        <button class="lm-send" type="submit">${ic.send}<span class="visually-hidden">Send</span></button>
      </form>
      <p class="lm-foot">Demo assistant. Not medical advice. Messages are not sent or stored.</p>
    </section>`;
  document.body.appendChild(root);

  const $ = (s) => root.querySelector(s);
  const launch = $(".lm-launch"), panel = $(".lm-panel"), log = $(".lm-log"), chips = $(".lm-chips");
  const form = $(".lm-form"), input = $(".lm-input"), micBtn = $(".lm-mic"), callBtn = $(".lm-call"), callbar = $(".lm-callbar"), callState = $(".lm-callstate");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let started = false, busy = false, queued = null;

  function addMsg(who, html) {
    const el = document.createElement("div");
    el.className = "lm-msg lm-" + who;
    el.innerHTML = html;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }
  function setChips(list) {
    chips.innerHTML = (list || []).map((c) => `<button type="button" class="lm-chip">${esc(c)}</button>`).join("");
    chips.hidden = !list || !list.length;
  }
  function botSay(r) {
    busy = true;
    const typing = addMsg("bot lm-typing", '<span></span><span></span><span></span>');
    typing.setAttribute("aria-hidden", "true");
    setTimeout(() => {
      typing.remove();
      addMsg("bot", r.html);
      setChips(r.chips);
      busy = false;
      // Something said or typed while the assistant was answering: answer that next.
      if (queued) { const q = queued; queued = null; send(q); return; }
      speak(r.html, r.hangUp);
    }, reduce ? 0 : 450);
  }
  function send(text) {
    text = text.trim();
    if (!text) return;
    if (busy) { queued = text; return; }
    addMsg("user", esc(text));
    setChips([]);
    const r = reply(CHIP_TEXT[text] && !bk ? CHIP_TEXT[text] : text);
    botSay(r);
  }
  function open() {
    panel.hidden = false;
    launch.setAttribute("aria-expanded", "true");
    root.classList.add("is-open");
    if (!started) { started = true; botSay(R.welcome()); }
    setTimeout(() => input.focus(), 30);
  }
  function close() {
    endCall();
    panel.hidden = true;
    launch.setAttribute("aria-expanded", "false");
    root.classList.remove("is-open");
    launch.focus();
  }
  launch.addEventListener("click", () => (panel.hidden ? open() : close()));
  $(".lm-close").addEventListener("click", close);
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  chips.addEventListener("click", (e) => { const b = e.target.closest(".lm-chip"); if (b) { send(b.textContent); input.focus(); } });
  form.addEventListener("submit", (e) => { e.preventDefault(); const v = input.value; input.value = ""; send(v); });

  /* ---------- Voice demo: the browser's own speech features ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const synth = window.speechSynthesis;
  let inCall = false, rec = null, listening = false;
  if (SR) micBtn.hidden = false;
  // Text to read aloud: no "Learn more"-style links (more()), list items and lines as
  // separate sentences, "8:00 am – 6:00 pm" as "8:00 am to 6:00 pm", "$450" as "450 dollars".
  const plain = (html) => html
    .replace(/<a class="lm-more"[^>]*>[^<]*<\/a>/g, "")
    .replace(/<\/li>|<\/ul>|<br>/g, ". ").replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, " and ").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&[a-z]+;/g, " ")
    .replace(/\s*–\s*/g, " to ").replace(/\$(\d[\d,]*)/g, "$1 dollars").replace(/\/month\b/g, " a month")
    .replace(/:\s*\./g, ":").replace(/([.?!])(\s*\.)+/g, "$1").replace(/\s+([.,:])/g, "$1").replace(/\s{2,}/g, " ").trim();
  // Chrome can stop a long utterance part-way without ending it, so speak in short pieces.
  const pieces = (text) => text.split(/(?<=[.?!])\s+/).reduce((out, s) => {
    s = s.trim();
    if (s) { if (out.length && (out[out.length - 1] + " " + s).length <= 160) out[out.length - 1] += " " + s; else out.push(s); }
    return out;
  }, []);
  let speakId = 0;
  function speak(html, hangUp) {
    if (!inCall || !synth) return;
    stopListening(); // the mic must not hear the assistant
    synth.cancel();
    const id = ++speakId, parts = pieces(plain(html));
    const done = () => { if (!inCall || id !== speakId) return; if (hangUp) endCall(); else listen(); };
    if (!parts.length) { done(); return; }
    callState.textContent = "Assistant speaking…";
    parts.forEach((p, n) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = "en-US"; u.rate = 1.02;
      if (n === parts.length - 1) u.onend = done;
      synth.speak(u);
    });
  }
  function stopSpeaking() { speakId++; if (synth) synth.cancel(); }
  function stopListening() {
    if (!rec) return;
    const r = rec; rec = null; listening = false; micBtn.classList.remove("is-on");
    try { r.abort(); } catch (e) { /* already stopped */ }
  }
  function listen() {
    if (!SR || listening) return;
    const r = (rec = new SR());
    r.lang = "en-US"; r.interimResults = false; r.maxAlternatives = 1;
    r.onresult = (e) => { if (rec === r) send(e.results[0][0].transcript); };
    r.onerror = (e) => { if (rec === r && (e.error === "not-allowed" || e.error === "service-not-allowed")) { addMsg("bot", "Microphone access was blocked, so I can't hear you. You can type instead."); endCall(); } };
    r.onend = () => { if (rec !== r) return; rec = null; listening = false; micBtn.classList.remove("is-on"); if (inCall && !busy && !(synth && synth.speaking)) callState.textContent = "Tap the mic or type to reply"; };
    listening = true;
    micBtn.classList.add("is-on");
    callState.textContent = "Listening…";
    try { r.start(); } catch (err) { rec = null; listening = false; micBtn.classList.remove("is-on"); }
  }
  // Tapping the mic while the assistant is talking interrupts it and listens instead.
  micBtn.addEventListener("click", () => { if (listening && rec) rec.stop(); else { if (synth && synth.speaking) stopSpeaking(); listen(); } });
  function startCall() {
    if (!synth) { addMsg("bot", "Sorry, voice isn't supported in this browser. You can type your question instead."); return; }
    inCall = true;
    callBtn.setAttribute("aria-pressed", "true");
    callbar.hidden = false;
    if (!SR) addMsg("bot", "I'll speak my answers. To talk back by voice, please use Chrome or Edge; here you can type your replies.");
    botSay({ html: `Thank you for calling ${esc(S.name)}. This is a demo voice assistant. How can I help you today?`, chips: ["Book an appointment", "Opening hours", "Prices"] });
  }
  function endCall() {
    if (!inCall) return;
    inCall = false;
    stopSpeaking();
    stopListening();
    callBtn.setAttribute("aria-pressed", "false");
    callbar.hidden = true;
  }
  callBtn.addEventListener("click", () => (inCall ? endCall() : startCall()));
  $(".lm-end").addEventListener("click", endCall);
})();
