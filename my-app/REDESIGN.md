# IgniteX Solution website redesign

## Release status

Local working tree only. No commit, push, database migration or release. The checkout started clean on main. Git metadata is read-only in this environment, so creating a separate branch failed. Create a branch with the local edits intact before staging them. Do not push main.

## How to review

Use Node 24 with npm. From the repository root, run the following in a shell with local server access.

```sh
cd my-app
npm ci
npm run dev
```

Open [the development site](http://localhost:3000). For a release candidate, stop the development process and run the following.

```sh
npm run lint
npm test
npm run build
npx tsc --noEmit --incremental false
npm start
```

Use a non-production database, calendar, storage and email environment for integration tests. Keep the existing environment settings private. Consult the project's environment example for variable names. Node 24 supports the local SQLite test setup.

For deployment after review, use the existing Vercel project with my-app as the Next.js root and the npm lockfile. Create an isolated preview from a review branch with preview-only credentials. Check Google Meet timezone and availability, consent, test leads in the CRM, reporting events and sender delivery. Review mobile and desktop layouts, redirects, robots, canonical URLs and the production-domain sitemap before promoting a reviewed deployment. Keep the previous deployment available for rollback.

## Design and content

The public layout uses locally hosted Manrope, a system italic serif, charcoal, warm neutrals and orange. The homepage uses real project screenshots from the repository inside a generated laptop scene. The architectural and still-life photographs are illustrative. The team photographs and project data come from the existing site. EduTrack is marked as an internal prototype. No project year, rating or ROI was inferred.

The creative reference was the two-column design study in the generated_images directory ending in 0b62.png. The implementation uses the existing split X, real project screenshots and logo files, the supplied starting rates and a five-step process. The brief takes precedence over sample copy, numbers and fictitious labels in that study.

- Edit the fee catalogue, billing periods, package scope, exclusions and service links in src/data/pricing.ts. All 33 packages are proposals. The homepage preview, individual service pages, pricing filters and enquiry options share the catalogue.
- Edit portfolio entries in src/data/portfolio-projects.ts, client feedback in src/data/reviews.ts and people in src/data/team.ts. Case study links keep their original IDs. The project gallery uses the available desktop captures. Separate mobile project captures were unavailable.
- The 155 MDX articles retain their original files and slugs. The homepage selects three articles. Search covers titles and tags.
- Public layouts are in src/components/studio and src/app/studio.css. The header remains compact when scrolling. Reduced motion, keyboard navigation and server-rendered content are supported in the implementation.
- The newsletter and enquiry form retain the enquiries endpoint. Package selection carries through to WhatsApp, CRM details and the discovery call. The existing booking integration is Google Meet. No Calendly URL was found. Chat is on Contact, and WhatsApp remains in the footer. Analytics events use the existing consent-controlled data layer.
- Removed inactive Lottie, icon, observer, GSAP React wrapper, PWA and SEO packages from the npm manifest and lock. The existing secondary yarn.lock was left alone. Only the import paths of the JWT library changed to avoid loading unrelated Edge-incompatible compression modules.
- The public spinner was moved to the dashboard so the marketing content can render without client-side replacement of a loading screen.

## URL migration

Permanent redirects are implemented in next.config.ts. The existing production apex-to-www redirect remains in middleware.

| From | To | Reason |
| --- | --- | --- |
| /team | /about | Team profiles are part of the agency story. |
| /our-story | /about | Preserve the old story alias as a permanent redirect. |
| /services/web-development | /website-development | One page for the same development service. |
| /services/website-development | /website-development | Resolve the legacy alias in one step. |
| /services/seo | /services/seo-services | Keep the existing SEO alias. |
| /home and /index | / | Keep the existing home aliases. |

The sitemap includes the canonical services, new pricing page, work, articles, legal pages and supporting routes. Public content uses canonical, Open Graph and Twitter metadata alongside organization, professional service, service, breadcrumb, article and visible FAQ structured data where applicable. Favicon, manifest, Google verification, tag manager and consent controls remain. No new Bing verification key was supplied. Indicative prices are deliberately excluded from firm Offer markup.

## Checks and limits

- Production build, TypeScript, ESLint, git whitespace checks and 23 Vitest tests passed. The website tests cover package IDs, fee formatting, canonical destinations, related article links and local assets.
- The generated sitemap and HTML were checked for titles, descriptions, canonical paths, headings, local image files, internal destinations and permanent redirect configuration. There were 198 unique sitemap paths, 198 titles and 198 descriptions with no missing local image paths or unresolved internal destinations in the checked markup.
- A temporary React DOM test exercised all 33 pricing options and prefilled messages, 12 service entries, menu, project and review navigation, form validation, error handling and success. It used simulated network responses, navigation and device APIs. No live messages, meetings or leads were created.
- The build reports 157 kB of first-load JavaScript on the homepage. Lighthouse, Core Web Vitals, native browser screenshots, layout, focus behaviour, hydration and console checks remain unverified. Local network binding and headless Chromium launch were denied, and the in-app browser could not load a local file. The standalone preview is static HTML generated from the build, with local images and typography embedded. It excludes runtime overlays, analytics, form submission and navigation.
- Review at 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 and 2560 px, including a real touch device, keyboard-only use and reduced motion. Capture desktop and mobile screenshots on the preview. Verify the laptop composite, headline wrap, navigation, pricing, enquiry and booking, images, internal pages, 404 and footer. Run Lighthouse on mobile and desktop. Targets are performance 90+, accessibility, best practices and SEO 95+, LCP below 2.5 s, INP below 200 ms and CLS below 0.1. These are goals, not measurements.

## Owner review before publication

Confirm the rates, taxes, recurring fees, features, social content volumes, time estimates and scope exclusions. No custom estimate arithmetic was added because combination pricing rules were not provided. Verify team titles, openings, current client sites, particularly the NIVAS launch status, and permissions for screenshots, logos and testimonials. Existing client data was reused without independent licensing or launch confirmation. Check Google and Bing verification and the live enquiry, calendar, chat, analytics and newsletter integrations before launch.

## Working tree inventory

Paths below are relative to my-app. The generated source PNGs are stored one level above my-app. The optimized web assets are under public/studio.

```text
 M next.config.ts
 M package-lock.json
 M package.json
 M src/app/about/page.tsx
 M src/app/blog/[slug]/page.tsx
 M src/app/blog/page.tsx
 M src/app/careers/CareersClient.tsx
 D src/app/client-page.tsx
 M src/app/contact/page.tsx
 D src/app/fonts.css
 M src/app/globals.css
 M src/app/industries/page.tsx
 M src/app/layout.tsx
 D src/app/loading.tsx
 M src/app/metadata.ts
 M src/app/not-found.tsx
 D src/app/our-story/page.tsx
 M src/app/page.tsx
 M src/app/privacy/page.tsx
 M src/app/robots.ts
 D src/app/services/ServicesHero.tsx
 M src/app/services/digital-marketing/page.tsx
 M src/app/services/page.tsx
 M src/app/services/seo-services/page.tsx
 M src/app/services/social-media-management/page.tsx
 D src/app/services/web-development/WebDevContent.tsx
 D src/app/services/web-development/page.tsx
 M src/app/sitemap.ts
 D src/app/team/page.tsx
 M src/app/terms/page.tsx
 M src/app/work/[slug]/page.tsx
 M src/app/work/page.tsx
 D src/components/AboutSection.tsx
 M src/components/BlogListClient.tsx
 M src/components/BlogShareAndProgress.tsx
 M src/components/ChatBot.tsx
 M src/components/ContactForm.tsx
 M src/components/CookieConsentBanner.tsx
 D src/components/CyclingHeadline.tsx
 D src/components/DeferredSection.tsx
 D src/components/DeferredWidgets.tsx
 D src/components/DeviceShowcase.tsx
 M src/components/Footer.tsx
 D src/components/HomeAgencySections.tsx
 D src/components/HomeMotion.tsx
 D src/components/InteractiveDemo.tsx
 M src/components/JsonLd.tsx
 D src/components/Loader.tsx
 M src/components/MeetingBooking.tsx
 M src/components/Navbar.tsx
 D src/components/PartnersSection.tsx
 M src/components/PublicShell.tsx
 D src/components/ServicesSection.tsx
 D src/components/SiteMotion.tsx
 D src/components/StatisticsSection.tsx
 D src/components/TeamSection.tsx
 D src/components/TestimonialsSection.tsx
 M src/components/WebsiteServiceLanding.tsx
 D src/components/WhatsAppWidget.tsx
 D src/components/WorkSection.tsx
 D src/components/useSectionMotion.ts
 M src/lib/auth/jwt.ts
?? REDESIGN.md
?? public/studio/camera.webp
?? public/studio/print.webp
?? public/studio/sketch.webp
?? public/studio/stairs.webp
?? public/studio/sun.webp
?? src/__tests__/studio.test.ts
?? src/app/dashboard/loading.tsx
?? src/app/fonts/Manrope-LICENSE.txt
?? src/app/fonts/manrope-latin-wght-normal.woff2
?? src/app/pricing/page.tsx
?? src/app/services/[service]/page.tsx
?? src/app/studio.css
?? src/components/studio/Editorial.tsx
?? src/components/studio/Effects.tsx
?? src/components/studio/Hero.tsx
?? src/components/studio/Interactive.tsx
?? src/components/studio/ServiceDetail.tsx
?? src/data/pricing.ts
?? src/data/team.ts
```
