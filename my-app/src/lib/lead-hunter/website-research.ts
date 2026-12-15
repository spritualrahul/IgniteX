import { dbExecute, newId } from '@/lib/db';
import type { WebsiteAuditFinding, WebsiteAuditResult } from './types';

const USER_AGENT = 'IgniteX-GrowthOS-Auditor/1.0 (+https://www.ignitexsolution.com)';
const MAX_HTML_BYTES = 512 * 1024;

function isPrivateHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '::1' ||
    h.endsWith('.local') ||
    /^10\./.test(h) ||
    /^192\.168\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(h)
  );
}

export function checkRobotsAllowsRoot(robotsTxt: string): boolean {
  const lines = robotsTxt.split(/\r?\n/).map((l) => l.split('#')[0].trim());
  let currentAgentMatches = false;
  let rootDisallowed = false;
  let rootAllowed = false;

  for (const line of lines) {
    if (!line) continue;
    const lower = line.toLowerCase();
    if (lower.startsWith('user-agent:')) {
      const agent = line.slice('user-agent:'.length).trim().toLowerCase();
      currentAgentMatches = agent === '*' || agent.includes('ignitex');
    } else if (currentAgentMatches && lower.startsWith('disallow:')) {
      const rule = line.slice('disallow:'.length).trim();
      if (rule === '/') rootDisallowed = true;
    } else if (currentAgentMatches && lower.startsWith('allow:')) {
      const rule = line.slice('allow:'.length).trim();
      if (rule === '/') rootAllowed = true;
    }
  }

  return rootAllowed || !rootDisallowed;
}

export function analyzeHtmlSnapshot(params: {
  websiteUrl: string;
  html: string;
  httpStatus: number;
  usesHttps: boolean;
  responseTimeMs: number | null;
  robotsAllowed: boolean;
  hasRobotsTxt: boolean;
  hasSitemap: boolean;
  industry?: string | null;
  auditTimestamp: string;
}): WebsiteAuditResult {
  const { websiteUrl, html, httpStatus, usesHttps, responseTimeMs, robotsAllowed, hasRobotsTxt, hasSitemap, industry, auditTimestamp } = params;

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim().slice(0, 200) : null;

  const metaDescMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["'][^>]*>/i) ||
    html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["'][^>]*>/i);
  const metaDescription = metaDescMatch ? metaDescMatch[1].replace(/\s+/g, ' ').trim().slice(0, 320) : null;

  const mobileViewport = /<meta[^>]+name=["']viewport["'][^>]*>/i.test(html);
  const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi);
  const h1Count = h1Matches ? h1Matches.length : 0;
  const hasStructuredData = /<script[^>]+type=["']application\/ld\+json["'][^>]*>/i.test(html);
  const hasContactInfo = /mailto:|tel:|<form\b|contact\s*us|whatsapp/i.test(html);
  const hasCta = /book\s+now|get\s+(a\s+)?quote|contact\s+us|schedule|enquire|inquire|call\s+now|order\s+online|buy\s+now/i.test(html);

  const detectedTech: string[] = [];
  if (/wp-content|wp-includes/i.test(html)) detectedTech.push('WordPress');
  if (/cdn\.shopify\.com|Shopify\.theme/i.test(html)) detectedTech.push('Shopify');
  if (/wixstatic\.com/i.test(html)) detectedTech.push('Wix');
  if (/_next\/static/i.test(html)) detectedTech.push('Next.js');
  if (/bootstrap/i.test(html)) detectedTech.push('Bootstrap');
  if (/tailwindcss|tailwind/i.test(html)) detectedTech.push('Tailwind CSS');

  const findings: WebsiteAuditFinding[] = [];

  if (!usesHttps) {
    findings.push({
      area: 'website_quality',
      finding: 'Website does not enforce HTTPS encryption',
      evidence: `Loaded over insecure protocol: ${websiteUrl}`,
      recommendedImprovement: 'Enable SSL/TLS certificate and redirect HTTP traffic to HTTPS.',
      relevantService: 'Website Redesign',
      confidence: 'High',
    });
  }

  if (!mobileViewport) {
    findings.push({
      area: 'website_quality',
      finding: 'Missing mobile viewport meta tag',
      evidence: 'No <meta name="viewport"> declaration detected in homepage HTML.',
      recommendedImprovement: 'Rebuild responsive mobile-first layouts with proper viewport configuration.',
      relevantService: 'Website Redesign',
      confidence: 'High',
    });
  }

  if (responseTimeMs !== null && responseTimeMs > 2500) {
    findings.push({
      area: 'website_quality',
      finding: 'Slow initial HTML response time',
      evidence: `Server responded in ${responseTimeMs}ms (over 2500ms threshold).`,
      recommendedImprovement: 'Optimise server caching, asset compression, and Core Web Vitals.',
      relevantService: 'Website Development',
      confidence: 'High',
    });
  }

  if (!title || title.length < 15) {
    findings.push({
      area: 'seo',
      finding: 'Weak or missing homepage title tag',
      evidence: title ? `<title> is only ${title.length} characters ("${title}").` : 'No <title> tag found.',
      recommendedImprovement: 'Add keyword-targeted, location-aware page title (50-60 characters).',
      relevantService: 'SEO',
      confidence: 'High',
    });
  }

  if (!metaDescription) {
    findings.push({
      area: 'seo',
      finding: 'Missing meta description tag',
      evidence: 'No <meta name="description"> tag present in document head.',
      recommendedImprovement: 'Add compelling meta descriptions with city/service keywords to improve CTR.',
      relevantService: 'SEO',
      confidence: 'High',
    });
  }

  if (h1Count === 0) {
    findings.push({
      area: 'seo',
      finding: 'No primary H1 heading detected',
      evidence: 'Homepage HTML contains 0 <h1> headings.',
      recommendedImprovement: 'Structure semantic heading hierarchy starting with a clear H1.',
      relevantService: 'SEO',
      confidence: 'High',
    });
  }

  if (!hasSitemap) {
    findings.push({
      area: 'seo',
      finding: 'XML sitemap not accessible at /sitemap.xml',
      evidence: 'GET /sitemap.xml did not return HTTP 200.',
      recommendedImprovement: 'Publish and submit an XML sitemap to Google Search Console.',
      relevantService: 'Local SEO',
      confidence: 'Medium',
    });
  }

  if (!hasStructuredData) {
    findings.push({
      area: 'seo',
      finding: 'No JSON-LD structured data found',
      evidence: 'No <script type="application/ld+json"> schema markup detected on homepage.',
      recommendedImprovement: 'Add LocalBusiness / Organization schema markup for rich Google visibility.',
      relevantService: 'Local SEO',
      confidence: 'High',
    });
  }

  if (!hasContactInfo || !hasCta) {
    findings.push({
      area: 'business_opportunity',
      finding: 'Weak lead capture / call-to-action flow',
      evidence: `Detected contact info/form: ${hasContactInfo ? 'Yes' : 'No'}; prominent CTA phrasing: ${hasCta ? 'Yes' : 'No'}.`,
      recommendedImprovement: 'Add clear enquiry forms, click-to-call/WhatsApp actions, and conversion landing sections.',
      relevantService: 'Landing Pages',
      confidence: 'Medium',
    });
  }

  const indLower = (industry || '').toLowerCase();
  if (/restaurant|hotel|clinic|health|coaching|school|salon/.test(indLower) && !/book|appointment|reserve|admission/.test(html.toLowerCase())) {
    findings.push({
      area: 'business_opportunity',
      finding: 'No online booking or appointment workflow detected',
      evidence: `Business category (${industry}) commonly benefits from online booking; booking CTA keywords were absent on homepage.`,
      recommendedImprovement: 'Integrate automated appointment/enquiry scheduling with WhatsApp or calendar notifications.',
      relevantService: 'Business Process Automation',
      confidence: 'Medium',
    });
  }

  return {
    websiteUrl,
    isAccessible: httpStatus >= 200 && httpStatus < 400,
    httpStatus,
    usesHttps,
    responseTimeMs,
    mobileViewport,
    title,
    metaDescription,
    h1Count,
    robotsAllowed,
    hasSitemap,
    hasRobotsTxt,
    hasStructuredData,
    hasContactInfo,
    hasCta,
    detectedTech,
    findings,
    auditTimestamp,
  };
}

export async function runRespectfulWebsiteAudit(params: {
  prospectId: string;
  websiteUrl: string;
  industry?: string | null;
}): Promise<WebsiteAuditResult> {
  const auditTimestamp = new Date().toISOString();
  let parsed: URL;
  try {
    parsed = new URL(/^https?:\/\//i.test(params.websiteUrl) ? params.websiteUrl : `https://${params.websiteUrl}`);
  } catch {
    const invalidRes: WebsiteAuditResult = {
      websiteUrl: params.websiteUrl,
      isAccessible: false,
      httpStatus: null,
      usesHttps: false,
      responseTimeMs: null,
      mobileViewport: false,
      title: null,
      metaDescription: null,
      h1Count: 0,
      robotsAllowed: true,
      hasSitemap: false,
      hasRobotsTxt: false,
      hasStructuredData: false,
      hasContactInfo: false,
      hasCta: false,
      detectedTech: [],
      findings: [
        {
          area: 'website_quality',
          finding: 'Malformed website URL',
          evidence: `Could not parse URL "${params.websiteUrl}".`,
          recommendedImprovement: 'Verify official business domain or build a dedicated business website.',
          relevantService: 'Website Development',
          confidence: 'High',
        },
      ],
      auditTimestamp,
      error: 'Invalid URL format',
    };
    await saveWebsiteAudit(params.prospectId, invalidRes);
    return invalidRes;
  }

  if (isPrivateHostname(parsed.hostname)) {
    throw new Error('Private/internal hostnames cannot be audited.');
  }

  const origin = `${parsed.protocol}//${parsed.host}`;
  let hasRobotsTxt = false;
  let robotsAllowed = true;

  try {
    const robotsRes = await fetch(`${origin}/robots.txt`, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(4000),
    });
    if (robotsRes.ok) {
      hasRobotsTxt = true;
      const txt = await robotsRes.text();
      robotsAllowed = checkRobotsAllowsRoot(txt);
    }
  } catch {
    // Missing or unreachable robots.txt is allowed
  }

  if (!robotsAllowed) {
    const blockedRes: WebsiteAuditResult = {
      websiteUrl: parsed.toString(),
      isAccessible: false,
      httpStatus: null,
      usesHttps: parsed.protocol === 'https:',
      responseTimeMs: null,
      mobileViewport: false,
      title: null,
      metaDescription: null,
      h1Count: 0,
      robotsAllowed: false,
      hasSitemap: false,
      hasRobotsTxt: true,
      hasStructuredData: false,
      hasContactInfo: false,
      hasCta: false,
      detectedTech: [],
      findings: [],
      auditTimestamp,
      error: 'Skipped homepage fetch in compliance with robots.txt Disallow: / directive.',
    };
    await saveWebsiteAudit(params.prospectId, blockedRes);
    return blockedRes;
  }

  let hasSitemap = false;
  try {
    const smRes = await fetch(`${origin}/sitemap.xml`, {
      method: 'HEAD',
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(4000),
    });
    hasSitemap = smRes.ok;
  } catch {
    hasSitemap = false;
  }

  const startedAt = Date.now();
  try {
    const res = await fetch(parsed.toString(), {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
    });
    const elapsed = Date.now() - startedAt;

    if (res.status === 403 || res.status === 429) {
      const restrictedRes: WebsiteAuditResult = {
        websiteUrl: parsed.toString(),
        isAccessible: false,
        httpStatus: res.status,
        usesHttps: res.url.startsWith('https://'),
        responseTimeMs: elapsed,
        mobileViewport: false,
        title: null,
        metaDescription: null,
        h1Count: 0,
        robotsAllowed: true,
        hasSitemap,
        hasRobotsTxt,
        hasStructuredData: false,
        hasContactInfo: false,
        hasCta: false,
        detectedTech: [],
        findings: [],
        auditTimestamp,
        error: `Respectful stop: target returned HTTP ${res.status} access restriction.`,
      };
      await saveWebsiteAudit(params.prospectId, restrictedRes);
      return restrictedRes;
    }

    const rawText = await res.text();
    const html = rawText.slice(0, MAX_HTML_BYTES);

    // Check for anti-bot / CAPTCHA gate without bypassing
    if (/cf-turnstile|recaptcha|hcaptcha|verify you are human/i.test(html) && html.length < 30000) {
      const gatedRes: WebsiteAuditResult = {
        websiteUrl: parsed.toString(),
        isAccessible: false,
        httpStatus: res.status,
        usesHttps: res.url.startsWith('https://'),
        responseTimeMs: elapsed,
        mobileViewport: false,
        title: null,
        metaDescription: null,
        h1Count: 0,
        robotsAllowed: true,
        hasSitemap,
        hasRobotsTxt,
        hasStructuredData: false,
        hasContactInfo: false,
        hasCta: false,
        detectedTech: [],
        findings: [],
        auditTimestamp,
        error: 'Respectful stop: anti-bot or CAPTCHA verification challenge detected.',
      };
      await saveWebsiteAudit(params.prospectId, gatedRes);
      return gatedRes;
    }

    const analyzed = analyzeHtmlSnapshot({
      websiteUrl: res.url || parsed.toString(),
      html,
      httpStatus: res.status,
      usesHttps: (res.url || parsed.toString()).startsWith('https://'),
      responseTimeMs: elapsed,
      robotsAllowed: true,
      hasRobotsTxt,
      hasSitemap,
      industry: params.industry,
      auditTimestamp,
    });

    await saveWebsiteAudit(params.prospectId, analyzed);
    return analyzed;
  } catch (err) {
    const failedRes: WebsiteAuditResult = {
      websiteUrl: parsed.toString(),
      isAccessible: false,
      httpStatus: null,
      usesHttps: parsed.protocol === 'https:',
      responseTimeMs: null,
      mobileViewport: false,
      title: null,
      metaDescription: null,
      h1Count: 0,
      robotsAllowed: true,
      hasSitemap,
      hasRobotsTxt,
      hasStructuredData: false,
      hasContactInfo: false,
      hasCta: false,
      detectedTech: [],
      findings: [
        {
          area: 'website_quality',
          finding: 'Website unreachable during audit check',
          evidence: err instanceof Error ? err.message : 'Network timeout or DNS error',
          recommendedImprovement: 'Verify domain hosting stability or migrate to reliable cloud hosting.',
          relevantService: 'Website Development',
          confidence: 'Medium',
        },
      ],
      auditTimestamp,
      error: err instanceof Error ? err.message : 'Connection failed',
    };
    await saveWebsiteAudit(params.prospectId, failedRes);
    return failedRes;
  }
}

async function saveWebsiteAudit(prospectId: string, audit: WebsiteAuditResult): Promise<void> {
  await dbExecute(
    `INSERT INTO website_audits (
      id, prospect_id, website_url, is_accessible, http_status, uses_https, response_time_ms,
      mobile_viewport, title, meta_description, h1_count, robots_allowed, has_sitemap,
      has_robots_txt, has_structured_data, has_contact_info, has_cta, detected_tech_json, findings_json, audit_timestamp
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)`,
    [
      newId(),
      prospectId,
      audit.websiteUrl,
      audit.isAccessible,
      audit.httpStatus,
      audit.usesHttps,
      audit.responseTimeMs,
      audit.mobileViewport,
      audit.title,
      audit.metaDescription,
      audit.h1Count,
      audit.robotsAllowed,
      audit.hasSitemap,
      audit.hasRobotsTxt,
      audit.hasStructuredData,
      audit.hasContactInfo,
      audit.hasCta,
      JSON.stringify(audit.detectedTech),
      JSON.stringify(audit.findings),
      audit.auditTimestamp,
    ]
  );

  const webStatus = !audit.isAccessible
    ? audit.robotsAllowed
      ? 'Unreachable / Restricted'
      : 'Robots Restricted'
    : audit.usesHttps
    ? 'Live (HTTPS)'
    : 'Live (No HTTPS)';

  const webQuality = !audit.isAccessible
    ? 'Unverified'
    : audit.findings.filter((f) => f.area === 'website_quality').length >= 2
    ? 'Needs Redesign'
    : audit.findings.length >= 2
    ? 'Needs SEO & CRO'
    : 'Fair / Good';

  await dbExecute(
    `UPDATE prospects SET
      website_status = $1,
      website_quality = $2,
      website_audit_json = $3,
      last_researched_at = $4,
      updated_at = $4
     WHERE id = $5`,
    [webStatus, webQuality, JSON.stringify(audit), audit.auditTimestamp, prospectId]
  );
}
