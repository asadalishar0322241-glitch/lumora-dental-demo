/* ==========================================================================
   SITE CONFIG — the ONE place to edit clinic business information.
   Any value still wrapped in [SQUARE BRACKETS] is treated as an unverified
   placeholder: it renders with a visible "placeholder" style and is never
   turned into a working phone/email/map link.
   ========================================================================== */
window.SITE = {
  name: "Lumora Dental Studio",
  tagline: "Thoughtful dentistry for a confident smile",
  phone: "(212) 555-0147",          // e.g. "(555) 123-4567"
  phoneCountryCode: "1",           // used to build call links: 1 = US/Canada
  email: "hello@lumoradentalstudio.com",
  address: {
    street: "350 Madison Avenue, Suite 1204",
    city: "New York",
    region: "NY",
    postcode: "10017",
  },
  mapUrl: "https://www.google.com/maps/search/?api=1&query=350%20Madison%20Avenue%2C%20New%20York%2C%20NY%2010017", // SAMPLE      // link that opens directions
  mapEmbedUrl: "https://www.google.com/maps?q=350%20Madison%20Avenue%2C%20New%20York%2C%20NY%2010017&z=16&output=embed", // SAMPLE // Google Maps → Share → Embed a map → src URL
  directions: {
    parking: "Paid parking garages are available on East 44th and East 45th Street.",
    transit: "A 5-minute walk from Grand Central (4, 5, 6, 7, S trains and Metro-North).",
    accessibility: "Step-free building entrance with elevator access to the 12th floor.",
    landmarks: "Between East 44th and East 45th Street, two blocks west of Grand Central Terminal.",
  },
  bookingUrl: "/book/",
  /* Booking request integration (see /book/).
     - endpoint: HTTPS URL that accepts a JSON POST (clinic backend, practice-management
       system API, or a form service). Leave as a placeholder until one is set up.
     - externalSchedulerUrl: if the clinic uses a hosted online scheduler, set it here and
       the booking page will send patients there instead.
     Requests are never stored in the browser. */
  booking: {
    endpoint: "[BOOKING ENDPOINT URL]",
    externalSchedulerUrl: "[BOOKING URL]",
    responseTime: "within one business day",
    closedDays: [0],             // days the clinic is closed: 0 = Sunday … 6 = Saturday (keep in step with hours below)
  },             // replace with [BOOKING URL] if an external scheduler is used
  hours: [
    ["Mon – Fri", "8:00 am – 6:00 pm"],
    ["Saturday", "9:00 am – 2:00 pm"],
    ["Sunday", "Closed"],
  ],
  /* Patient experience. Link only to the clinic's verified, secure systems.
     This website does not store patient records or provide a login of its own. */
  patient: {
    portalUrl: "[PATIENT PORTAL URL]",              // official portal of the practice-management system
    manageAppointmentUrl: "/contact/",                // SAMPLE: replace with a self-service link if the clinic has one // optional self-service reschedule/cancel link
    cancellationPolicy: "Please give at least 24 hours' notice if you need to cancel or reschedule.",
    forms: [
      // url: secure online form (https://…) or a PDF placed in /assets/forms/ (e.g. "/assets/forms/medical-history.pdf")
      { name: "New patient registration", desc: "Contact details and basic information.", url: "/patients/forms/registration/", action: "Open form" },
      { name: "Medical history", desc: "Your health, medications and allergies.", url: "/patients/forms/medical-history/", action: "Open form" },
      { name: "Consent & privacy acknowledgement", desc: "How we use and protect your information.", url: "/patients/forms/consent/", action: "Open form" },
    ],
  },
  /* Insurance, pricing & financing (/insurance/). Use ONLY details confirmed by the clinic.
     Empty lists render as clearly labelled placeholders. */
  finance: {
    // SAMPLE: plan types only. Replace with the insurer names the clinic is verified to work with.
    insurers: ["Most PPO dental plans", "Employer-sponsored dental plans", "Out-of-network PPO benefits", "Flexible & health savings accounts (FSA / HSA)"],
    insuranceNote: "We accept most PPO dental insurance plans and file claims on your behalf, so you only pay your share at your visit. If we are out of network with your plan, we will still submit your claim so you can be reimbursed for eligible treatment. We do not currently accept HMO/DHMO plans or Medicaid.", // SAMPLE
    paymentMethods: ["Visa, Mastercard & Amex", "Debit cards", "Apple Pay & Google Pay", "HSA & FSA cards", "Cash"], // SAMPLE
    prices: [ // SAMPLE guide prices — replace with the clinic's confirmed fees
      { item: "New patient examination", price: "From $150", note: "Includes check-up and treatment discussion" },
      { item: "Check-up & professional cleaning", price: "From $195", note: "Routine visit for existing patients" },
      { item: "Dental X-rays", price: "From $60", note: "Only taken when clinically needed" },
      { item: "Tooth-coloured filling", price: "From $225", note: "Depends on size and position" },
      { item: "Teeth whitening", price: "From $450", note: "Take-home kit; in-office from $650" },
      { item: "Crown", price: "From $1,400", note: "Porcelain or ceramic, per tooth" },
      { item: "Clear aligner treatment", price: "From $3,800", note: "Depends on case complexity" },
      { item: "Dental implant", price: "From $4,200", note: "Implant, abutment and crown" },
    ],
    priceCategories: ["New patient examination", "Check-up & professional cleaning", "Dental X-rays", "Tooth-coloured filling", "Teeth whitening", "Crown", "Clear aligner treatment", "Dental implant"],
    financing: {
      offered: true,              // true = show details · false = hide section · null = placeholder for review
      // SAMPLE: fictional provider name. Replace with the financing company the clinic actually uses,
      // and set url to that provider's https:// application page for this clinic.
      provider: "Evenstep Patient Finance",
      url: "/contact/",            // SAMPLE: replace with the provider's https:// application page
      summary: "Spread the cost of treatment over 6, 12, 18 or 24 months. 0% interest plans are available on 6- and 12-month terms for treatment over $500; longer terms carry interest. A quick application gives you a decision in minutes, with no impact on your credit score to check eligibility.",
    },
    // SAMPLE in-house plan — confirm with the clinic
    paymentPlans: "For treatment plans over $1,000, you can split the cost into up to 3 interest-free monthly payments, with the first payment at your first treatment visit. Ask our team to set this up.",
    membership: {
      offered: true,              // true = show plans · false = hide section · null = placeholder for review
      plans: [ // SAMPLE plans — confirm with the clinic
        { name: "Adult Care", price: "$35/month", includes: ["2 check-ups & cleanings a year", "All routine X-rays", "1 emergency exam a year", "15% off other treatment"] },
        { name: "Child Care (under 14)", price: "$25/month", includes: ["2 check-ups & cleanings a year", "Fluoride treatment", "Routine X-rays", "15% off other treatment"] },
        { name: "Gum Health", price: "$49/month", includes: ["4 deep cleanings a year", "Gum health check at every visit", "All routine X-rays", "15% off other treatment"] },
      ],
    },
  },
  /* Contact form (/contact/): HTTPS endpoint accepting a JSON POST (form service or clinic backend). */
  contact: {
    endpoint: "[CONTACT FORM ENDPOINT URL]",
  },
  /* Legal pages — review with the clinic's legal adviser before publishing. */
  legal: {
    entityName: "Lumora Dental Studio, PLLC", // SAMPLE — confirm legal entity
    privacyContact: "privacy@lumoradentalstudio.com", // SAMPLE
    lastUpdated: "December 3, 2026",
    jurisdiction: "the State of New York, United States",
  },
  social: [
    // { label: "Instagram", url: "https://instagram.com/..." },
  ],
  // Optional announcement bar. Set to null to hide.
  announcement: null,

  /* DEMO MODE (portfolio): forms show a success message without sending anything.
     Set to false once real booking/contact endpoints are added above. */
  demoMode: true,
  // e.g. { text: "Now welcoming new patients.", link: { label: "Book a visit", href: "/book/" } }

  /* Navigation — pages are built in later phases. */
  nav: [
    { label: "About", href: "/about/", children: [
      { label: "Our Clinic", href: "/about/", desc: "Philosophy, care and facilities" },
      { label: "Our Dentists", href: "/dentists/", desc: "Meet the clinical team" },
    ]},
    { label: "Services", href: "/services/", children: [
      { label: "General & Preventive", href: "/services/general-dentistry/", desc: "Exams, cleanings, check-ups" },
      { label: "Cosmetic Dentistry", href: "/services/cosmetic-dentistry/", desc: "Whitening, veneers, bonding" },
      { label: "Clear Aligners", href: "/services/clear-aligners/", desc: "Discreet orthodontic options" },
      { label: "Restorative & Implants", href: "/services/restorative-dentistry/", desc: "Crowns, bridges, implants" },
      { label: "Emergency Care", href: "/services/emergency-dentistry/", desc: "Urgent dental concerns" },
    ], allLabel: "View all services" },
    { label: "Locations", href: "/locations/" },
    { label: "Patients", href: "/patients/", allLabel: "Patient centre", children: [
      { label: "New Patients", href: "/patients/new-patients/", desc: "What to expect at your first visit" },
      { label: "Patient Forms", href: "/patients/forms/", desc: "Complete before your appointment" },
      { label: "Patient Portal", href: "/patients/#portal", desc: "Sign in or manage appointments" },
      { label: "Patient Resources", href: "/resources/", desc: "Care guides and aftercare" },
      { label: "FAQs", href: "/patients/faq/", desc: "Common questions answered" },
    ]},
    { label: "Insurance & Pricing", href: "/insurance/" },
  ],

  footerLinks: {
    Services: [
      ["General Dentistry", "/services/general-dentistry/"],
      ["Cosmetic Dentistry", "/services/cosmetic-dentistry/"],
      ["Clear Aligners", "/services/clear-aligners/"],
      ["Restorative & Implants", "/services/restorative-dentistry/"],
      ["Emergency Care", "/services/emergency-dentistry/"],
    ],
    Clinic: [
      ["About Us", "/about/"],
      ["Our Dentists", "/dentists/"],
      ["Locations", "/locations/"],
      ["Insurance & Pricing", "/insurance/"],
      ["New Patients", "/patients/new-patients/"],
      ["Contact", "/contact/"],
    ],
  },
  legalLinks: [
    ["Privacy Policy", "/privacy/"],
    ["Terms", "/terms/"],
    ["Accessibility", "/accessibility/"],
  ],
};
