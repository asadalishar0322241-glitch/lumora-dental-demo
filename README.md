# Lumora Dental Studio — website

A static, multi-page dental clinic website. It needs no build step, no framework and no server-side code: plain HTML, CSS and JavaScript.

> **Status: portfolio demo.** Lumora Dental Studio is a fictional clinic. The people, address, prices, insurance details and credentials in this site are **sample content**. While `demoMode` is on, the footer says so on every page, the forms show a labelled demo result without sending anything, and every page is kept out of search engines. Read [Launching for a real clinic](#launching-for-a-real-clinic) before using it for an actual practice.

---

## Run it locally

No Node or Python needed. From this folder:

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1 -Port 5173
```

Then open http://localhost:5173. Pages use folder URLs (`/services/`), so open them through the server rather than by double-clicking the HTML files.

## Where things live

| What | Where |
|---|---|
| Clinic details: name, phone, address, hours, booking, forms, prices, insurance, legal, navigation | `assets/js/site-config.js` (the single place to edit business info) |
| Shared header, menu, footer, mobile Call/Book bar, structured data | `assets/js/components.js` |
| Booking request form | `book/` + `assets/js/booking.js` |
| Contact form | `contact/` + `assets/js/contact.js` |
| Insurance & pricing (rendered from config) | `insurance/` + `assets/js/finance.js` |
| Demo chat and voice assistant (rule-based, no AI service, nothing sent) | `assets/js/assistant.js` (turn off with `assistant: false` in config) |
| Colours, fonts, spacing | `assets/css/tokens.css` |
| All other styles | `assets/css/main.css` |
| Photos | `assets/img/` |
| Security and cache headers | `_headers` (Netlify / Cloudflare Pages format) |
| Search engine files | `sitemap.xml`, `robots.txt` |
| Design reference (not linked, noindex) | `styleguide.html` |

**Placeholders.** Any config value written in square brackets, such as `[BOOKING ENDPOINT URL]`, counts as "not set". It shows as a highlighted placeholder, and buttons that depend on it are hidden. Search the code for `SAMPLE`, `CONFIRM WITH CLINIC`, `CLINICAL REVIEW` and `DRAFT TEMPLATE` to find everything that needs a decision.

**Adding pages.** Copy an existing folder: `resources/brushing-and-flossing/` is the article template, and `dentists/profile-template/` is the dentist profile template. Update the title, description, canonical and social tags in `<head>`, and add the page to `sitemap.xml`.

## Deploying

The site runs on any static host. Netlify and Cloudflare Pages read the `_headers` file as it is.

1. Build a clean upload folder. This leaves out git, tools, the local server, this README and the case study, and swaps the sample domain for yours in the copy only:

   ```powershell
   powershell -ExecutionPolicy Bypass -File tools\build-deploy.ps1 -Url https://your-site.netlify.app
   ```

2. Upload `deploy\site`: drag it onto Netlify Drop, or create a Cloudflare Pages project with direct upload.
3. Check the live site:
   - pages open on a phone and desktop;
   - the response headers include `Content-Security-Policy` (browser dev tools → Network → the page → Headers);
   - a shared link shows the preview image (paste it into a messaging app).

On Vercel, `vercel.json` already holds the same headers (and `.vercelignore` keeps the tools and case study off the site). On Apache or Nginx, copy the headers from `_headers` into that host's configuration. Keep `_headers` and `vercel.json` in step.

`tools/set-site-url.ps1` does the same domain swap directly on a folder. It is useful if the source itself should carry the live domain.

## Launching for a real clinic

Work through this list with the practice before the site goes live under its name. Everything here is a launch blocker unless marked optional.

**Business facts (all in `site-config.js` unless noted)**
- [ ] Replace every `SAMPLE` value with details the clinic has confirmed: name, legal entity, phone, email, address, map links, hours, directions.
- [ ] Insurance: list only plans the clinic is verified to accept. Remove the sample "most PPO plans" wording if it is not true.
- [ ] Prices, payment methods, financing (provider, terms, interest) and membership plans: confirm each one, or set the section to `offered: false` to hide it.
- [ ] Dentist profiles (`dentists/…`): real names, photos and bios, and qualifications and licence details the clinic has verified. Never publish unverified credentials.
- [ ] Service pages: remove any treatment the clinic does not offer (marked `CONFIRM WITH CLINIC`).

**Content review**
- [ ] A dentist at the practice approves the clinical pages: aftercare, articles, emergency guidance and FAQ (`CLINICAL REVIEW`).
- [ ] A legal adviser completes the privacy policy and terms. Then remove their `noindex` line and the draft notice, and add both pages to `sitemap.xml`.
- [ ] Photos: confirm the clinic has the rights to use every image in `assets/img/`. There is no record in this project of where the current photos came from, so replace them or document their licence.
- [ ] Supply a 1200×630 sharing image at `assets/img/og-image.jpg` if the current one is not the clinic's.

**Turn the demo off**
- [ ] Set `demoMode: false`. This removes the footer demo notice and the forms' demo success.
- [ ] Connect the booking and contact forms: set `booking.endpoint` and `contact.endpoint` to an HTTPS form service the clinic controls (for example Netlify Forms, Formspree or the practice-management system). With no endpoint, a live site shows an honest "couldn't send, please call" message. It never fakes a confirmation.
- [ ] Where the clinic has them, set the patient portal, external scheduler and form links. Leave them in brackets otherwise, and the site hides those buttons.
- [ ] Decide whether to keep the demo assistant. It answers only from site content, but it is a rule-based demo, not a receptionist (`assistant: false` removes it).

**Let search engines in**
- [ ] Remove the `noindex` robots meta tag from every page that should appear in search. Keep it on `styleguide.html`, `404.html` and the profile template.
- [ ] Remove `X-Robots-Tag: noindex` from `_headers` (and `vercel.json` on Vercel).
- [ ] Check `sitemap.xml` lists exactly the public pages, then submit it in Google Search Console.

**Security and privacy**
- [ ] The site must be served over HTTPS before `Strict-Transport-Security` in `_headers` takes effect. Most static hosts do this automatically.
- [ ] If you add analytics, chat, booking widgets or embeds, add their hosts to the `Content-Security-Policy` in `_headers`, or they will be blocked. Also update the privacy policy.
- [ ] Fonts load from Google Fonts, which shares visitor IP addresses with Google. For stricter privacy (for example under GDPR), self-host the two font families and drop the Google hosts from the CSP.
- [ ] Do not put patient information, API keys or form-service secrets in this code. Everything here is public. Forms send to the configured endpoint and store nothing in the browser.

**Optional**
- [ ] Run Lighthouse (Chrome dev tools) on the live URL for performance and accessibility scores.
- [ ] Test with a screen reader (VoiceOver or NVDA) and keyboard only.
- [ ] Ask the clinic before claiming accessibility or privacy-law compliance. Nothing in this project has been formally audited or certified.

## What has been checked

These were last checked on 2026-12-04, on the local server.

- No broken internal links or assets (25 pages, 59 URLs).
- All pages render under the `_headers` Content Security Policy.
- No horizontal scrolling from 320px to desktop.
- Colour contrast meets WCAG AA for text.
- Menus, drawer and forms work by keyboard, with visible focus and Escape to close.
- Reduced-motion preference is respected.
- The assistant answers site questions, declines off-topic ones and logs no console errors.
