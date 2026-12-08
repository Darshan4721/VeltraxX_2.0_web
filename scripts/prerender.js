/**
 * VELTRAXX 2.0 · Post-Build Static Prerendering Pipeline
 *
 * Executes immediately following `vite build` in package.json.
 * 1. Reads `dist/index.html` as the compiled production HTML template.
 * 2. Injects route-specific <title>, <meta>, <link rel="canonical">, OpenGraph, Twitter Cards,
 *    and valid Schema.org JSON-LD structured data for public & private routes.
 * 3. Injects real, visible semantic static HTML directly inside `<div id="root">` for public routes
 *    so search engine Wave-1 crawlers receive full headings, internal links, tracks, dates, FAQ,
 *    and event metadata before React hydrates/mounts via `createRoot`.
 * 4. Synchronizes `public/robots.txt` and `public/sitemap.xml` to `dist/`.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { SEO_CONFIG, PRIVATE_PORTAL_SEO, HOME_FAQ_SCHEMA } from '../src/data/seoData.js';
import { eventConfig } from '../src/config/eventConfig.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const distDir = path.join(projectRoot, 'dist');
const templatePath = path.join(distDir, 'index.html');

function escapeAttr(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildStaticNavAndFooter() {
  const nav = `<header style="max-width:960px;margin:0 auto;padding:1.25rem 1.5rem;border-bottom:2px solid #111116;display:flex;gap:1.25rem;flex-wrap:wrap;align-items:center;font-family:sans-serif;">
  <a href="/" style="font-weight:900;color:#111116;text-decoration:none;">VELTRAXX 2.0</a>
  <nav aria-label="Primary Navigation" style="display:flex;gap:1rem;flex-wrap:wrap;">
    <a href="/">Home</a>
    <a href="/about">About</a>
    <a href="/register">Register Squad</a>
    <a href="/privacy-policy">Privacy Policy</a>
  </nav>
</header>`;

  const footer = `<footer style="max-width:960px;margin:2rem auto 0;padding:1.5rem;border-top:2px solid #111116;font-family:sans-serif;font-size:0.9rem;color:#333;">
  <p><strong>${escapeHtml(eventConfig.event.institution.name)} (${escapeHtml(eventConfig.event.institution.shortName)})</strong> - ${escapeHtml(eventConfig.event.institution.department)}</p>
  <p>${escapeHtml(eventConfig.event.institution.campus)} | Contact: <a href="mailto:${escapeAttr(eventConfig.contacts.confirmationSenderEmail)}">${escapeHtml(eventConfig.contacts.confirmationSenderEmail)}</a></p>
  <p>Official Department Channels: <a href="${escapeAttr(eventConfig.contacts.socials.instagram)}" target="_blank" rel="noopener noreferrer">Instagram (${escapeHtml(eventConfig.contacts.socials.instagramHandle)})</a> | <a href="${escapeAttr(eventConfig.contacts.socials.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn (${escapeHtml(eventConfig.contacts.socials.linkedinLabel)})</a></p>
</footer>`;

  return { nav, footer };
}

function buildPublicBodyHtml(route, data) {
  const { nav, footer } = buildStaticNavAndFooter();
  const tracksHtml = (eventConfig.tracks || [])
    .map((t) => {
      const probs = (t.problems || [])
        .map((p) => `<li><strong>${escapeHtml(p.code)}:</strong> ${escapeHtml(p.title)}</li>`)
        .join('');
      return `<section><h3>${escapeHtml(t.code)} - ${escapeHtml(t.name)}</h3><p>${escapeHtml(t.description)} (Target branches: ${escapeHtml(t.targetBranches)})</p><ul>${probs}</ul></section>`;
    })
    .join('\n');

  const faqHtml = (HOME_FAQ_SCHEMA?.mainEntity || [])
    .map((item) => `<div><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.acceptedAnswer?.text || '')}</p></div>`)
    .join('\n');

  if (route === '/') {
    return `${nav}
<main style="max-width:960px;margin:0 auto;padding:2rem 1.5rem;font-family:sans-serif;line-height:1.6;">
  <h1>VELTRAXX 2.0 - National 24-Hour Onsite VLSI &amp; Hardware Hackathon</h1>
  <p>${escapeHtml(eventConfig.event.thesis)}</p>
  <section>
    <h2>Event Highlights &amp; Registration Rules</h2>
    <ul>
      <li><strong>Dates &amp; Venue:</strong> December 15-16, 2026 (24 Hours Continuous Onsite) at SIET Coimbatore, Tamil Nadu.</li>
      <li><strong>Format:</strong> Direct single-round 24-hour onsite hackathon with zero preliminary screening competitions.</li>
      <li><strong>Structure:</strong> 5 Technical Tracks comprising 20 Predefined Challenges (Tracks 01-04) and 5 Open Innovation Themes (Track 05). Teams selecting Track 05 submit a two-page write-up by December 14, 2026 (details sent via confirmation email) and receive their final challenge on December 15, 2026.</li>
      <li><strong>Team Size &amp; Fee:</strong> Strictly 3 members per team, INR 500 per member (INR 1,500 total per team), capped at 60 teams (180 participants).</li>
      <li><strong>Registration Deadline:</strong> December 12, 2026 (11:59 PM IST).</li>
      <li><strong>Pre-Event Preparation:</strong> Teams may study their challenge, plan architecture, install tools, and bring commercial dev boards and components; actual competition solutions are developed onsite.</li>
      <li><strong>Fair Division Evaluation:</strong> Tier A (1st and 2nd Year Junior UG) and Tier B (Senior UG, PG and Research Scholars) evaluated separately.</li>
      <li><strong>Hospitality &amp; Rewards:</strong> 3 meals and 2 refreshments included; First Winner Cash Prize of INR 5,000 (winning team only, winner takes all), Reputed Company VLSI Internship Opportunity, and Official Certificates to all participants.</li>
    </ul>
    <p><a href="/register">Register Your 3-Member Squad for VELTRAXX 2.0</a> | <a href="/about">Explore SIET EE-VDT Department Legacy</a></p>
  </section>
  <section>
    <h2>5 Technical Tracks · 20 Predefined Challenges · 5 Open Innovation Themes</h2>
    ${tracksHtml}
  </section>
  <section>
    <h2>Frequently Asked Questions</h2>
    ${faqHtml}
  </section>
</main>
${footer}`;
  }

  if (route === '/register') {
    return `${nav}
<main style="max-width:960px;margin:0 auto;padding:2rem 1.5rem;font-family:sans-serif;line-height:1.6;">
  <h1>Register Your Squad for VELTRAXX 2.0</h1>
  <p>${escapeHtml(data.description)}</p>
  <section>
    <h2>Unified Single-Round Registration Requirements</h2>
    <ul>
      <li>Strictly 3 members per team (1 Team Leader + 2 Team Members) across any engineering or academic discipline.</li>
      <li>Fee: INR 1,500 per team (INR 500 per participant), including 3 meals and 2 refreshments during the Dec 15-16, 2026 hackathon.</li>
      <li>Maximum arena capacity: 60 teams. Registration closes December 12, 2026 at 11:59 PM IST.</li>
      <li>Select 1 of 20 predefined challenges (Tracks 01-04) or 5 open innovation themes (Track 05). Track 05 teams submit a two-page write-up by Dec 14 and receive their final challenge on Dec 15.</li>
      <li>Complete registration inside the checkout popup by submitting your 12-digit UPI transaction reference (UTR) and payment screenshot.</li>
    </ul>
    <p><a href="/">Back to VELTRAXX 2.0 Event Overview</a> | <a href="/privacy-policy">Read Privacy Policy</a></p>
  </section>
</main>
${footer}`;
  }

  if (route === '/about') {
    return `${nav}
<main style="max-width:960px;margin:0 auto;padding:2rem 1.5rem;font-family:sans-serif;line-height:1.6;">
  <h1>Our Journey &amp; Silicon Legacy - Department of EE (VDT), SIET Coimbatore</h1>
  <p>${escapeHtml(data.description)}</p>
  <section>
    <h2>About Sri Shakthi Institute of Engineering and Technology (EE - VDT)</h2>
    <p>Hosted by the Department of Electronics Engineering (VLSI Design and Technology) at Sri Shakthi Institute of Engineering and Technology, Coimbatore, VELTRAXX 2.0 brings together hardware, RTL, FPGA, and embedded engineers for a 24-hour onsite sprint on December 15-16, 2026.</p>
    <p><a href="/register">Register Team for VELTRAXX 2.0</a> | <a href="/">Return to Homepage</a></p>
  </section>
</main>
${footer}`;
  }

  return `${nav}
<main style="max-width:960px;margin:0 auto;padding:2rem 1.5rem;font-family:sans-serif;line-height:1.6;">
  <h1>${escapeHtml(data.title)}</h1>
  <p>${escapeHtml(data.description)}</p>
  <p><a href="/">VELTRAXX 2.0 Home</a> | <a href="/register">Register Squad</a></p>
</main>
${footer}`;
}

function prerenderRoute(templateHtml, route, data, isPublic = true) {
  let html = templateHtml;

  // 1. Replace or inject <title>
  const titleRegex = /<title>[\s\S]*?<\/title>/i;
  const newTitle = `<title>${escapeHtml(data.title)}</title>`;
  if (titleRegex.test(html)) {
    html = html.replace(titleRegex, newTitle);
  } else {
    html = html.replace('</head>', `  ${newTitle}\n</head>`);
  }

  // 2. Helper to replace or inject meta tags by name or property
  const replaceOrInjectMeta = (attr, key, content) => {
    const regex = new RegExp(`<meta\\s+[^>]*?${attr}=["']${key}["'][^>]*?>`, 'gi');
    const newTag = `<meta ${attr}="${key}" content="${escapeAttr(content)}" />`;
    if (regex.test(html)) {
      html = html.replace(regex, newTag);
    } else {
      html = html.replace('</head>', `  ${newTag}\n</head>`);
    }
  };

  // Helper to replace or inject <link rel="...">
  const replaceOrInjectLink = (rel, href) => {
    const regex = new RegExp(`<link\\s+[^>]*?rel=["']${rel}["'][^>]*?>`, 'gi');
    const newTag = `<link rel="${rel}" href="${escapeAttr(href)}" />`;
    if (regex.test(html)) {
      html = html.replace(regex, newTag);
    } else {
      html = html.replace('</head>', `  ${newTag}\n</head>`);
    }
  };

  // 3. Inject standard SEO meta tags
  replaceOrInjectMeta('name', 'description', data.description);
  if (data.keywords) {
    replaceOrInjectMeta('name', 'keywords', data.keywords);
  }
  if (data.robots) {
    replaceOrInjectMeta('name', 'robots', data.robots);
  }
  replaceOrInjectLink('canonical', data.canonical);

  // 4. Inject Open Graph meta tags
  replaceOrInjectMeta('property', 'og:type', data.ogType || 'website');
  replaceOrInjectMeta('property', 'og:site_name', data.siteName || 'VELTRAXX 2.0');
  replaceOrInjectMeta('property', 'og:locale', 'en_IN');
  replaceOrInjectMeta('property', 'og:url', data.canonical);
  replaceOrInjectMeta('property', 'og:title', data.title);
  replaceOrInjectMeta('property', 'og:description', data.description);
  replaceOrInjectMeta('property', 'og:image', data.ogImage || SEO_CONFIG.defaultOgImage);
  replaceOrInjectMeta('property', 'og:image:width', '1200');
  replaceOrInjectMeta('property', 'og:image:height', '630');
  replaceOrInjectMeta('property', 'og:image:alt', data.ogImageAlt || 'VELTRAXX 2.0 National VLSI & Hardware Hackathon Banner');
  replaceOrInjectMeta('property', 'og:image:type', 'image/jpeg');

  // 5. Inject Twitter Card meta tags
  replaceOrInjectMeta('name', 'twitter:card', data.twitterCard || 'summary_large_image');
  replaceOrInjectMeta('name', 'twitter:title', data.title);
  replaceOrInjectMeta('name', 'twitter:description', data.description);
  replaceOrInjectMeta('name', 'twitter:image', data.ogImage || SEO_CONFIG.defaultOgImage);

  // 6. Remove existing <script type="application/ld+json"> blocks from the template head
  html = html.replace(/<script\s+type=["']application\/ld\+json["'][\s\S]*?<\/script>/gi, '');

  // 7. Inject individual Schema.org JSON-LD scripts for each schema definition
  const schemaScripts = data.schemas.map((schema) => {
    return `<script type="application/ld+json">\n${JSON.stringify(schema, null, 2)}\n</script>`;
  }).join('\n    ');

  html = html.replace('</head>', `    <!-- Structured Data: JSON-LD Schemas -->\n    ${schemaScripts}\n  </head>`);

  // 8. Inject real semantic HTML inside <div id="root"> for public routes (Wave-1 Googlebot indexability); React replaces cleanly on mount.
  const rootInner = isPublic
    ? buildPublicBodyHtml(route, data)
    : `<noscript><div style="padding: 2rem; font-family: sans-serif;"><h1>${escapeHtml(data.title)}</h1><p>${escapeHtml(data.description)}</p></div></noscript>`;
  html = html.replace('<div id="root"></div>', `<div id="root">${rootInner}</div>`);

  return html;
}

async function runPrerender() {
  console.log('[PRERENDER] Starting post-build static HTML route generation...');

  if (!fs.existsSync(templatePath)) {
    console.error(`[PRERENDER ERROR] Build template not found at: ${templatePath}`);
    console.error('Ensure `vite build` has executed successfully before running prerender.');
    process.exit(1);
  }

  const templateHtml = fs.readFileSync(templatePath, 'utf-8');
  const publicEntries = Object.entries(SEO_CONFIG.routes).map(([r, d]) => [r, d, true]);
  const privateEntries = Object.entries(PRIVATE_PORTAL_SEO || {}).map(([r, d]) => [r, d, false]);
  const allRouteEntries = [...publicEntries, ...privateEntries];
  let generatedCount = 0;

  for (const [route, routeData, isPublic] of allRouteEntries) {
    const prerenderedHtml = prerenderRoute(templateHtml, route, routeData, isPublic);

    let targetDir = distDir;
    let targetFile = path.join(distDir, 'index.html');

    if (route !== '/') {
      const folderName = route.replace(/^\//, '');
      targetDir = path.join(distDir, folderName);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
      targetFile = path.join(targetDir, 'index.html');
    }

    fs.writeFileSync(targetFile, prerenderedHtml, 'utf-8');
    generatedCount++;
    console.log(`[PRERENDER] Generated static file for route "${route}" -> ${path.relative(projectRoot, targetFile)}`);
  }

  // Synchronize robots.txt and sitemap.xml to dist if present in public
  const publicDir = path.join(projectRoot, 'public');
  const syncFiles = ['robots.txt', 'sitemap.xml'];

  for (const file of syncFiles) {
    const src = path.join(publicDir, file);
    const dest = path.join(distDir, file);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
      console.log(`[PRERENDER] Synchronized ${file} to dist/${file}`);
    } else {
      console.warn(`[PRERENDER WARN] Source file not found: ${src}`);
    }
  }

  console.log(`[PRERENDER SUCCESS] Generated ${generatedCount} static routes with complete meta tags, semantic HTML bodies, and Schema.org graphs.`);
}

runPrerender().catch((err) => {
  console.error('[PRERENDER FATAL]', err);
  process.exit(1);
});
