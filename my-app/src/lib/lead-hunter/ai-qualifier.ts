import { dbExecute, newId, nowIso } from '@/lib/db';
import { getAiClient } from '@/lib/ai/gateway';
import { LEAD_HUNTER_SERVICES, type ScoringWeights } from '@/lib/db/types';
import { scoreProspectOpportunity } from './scoring';
import type { AiQualificationOutput, ScoreBreakdown, WebsiteAuditResult } from './types';

function extractJsonObject(text: string): Record<string, unknown> | null {
  const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function toStringArray(val: unknown, fallback: string[] = []): string[] {
  if (!Array.isArray(val)) return fallback;
  return val.map((v) => String(v).trim()).filter(Boolean).slice(0, 8);
}

export function buildEvidenceFallbackQualification(params: {
  businessName: string;
  industry?: string | null;
  city?: string | null;
  state?: string | null;
  website?: string | null;
  audit?: WebsiteAuditResult | null;
  reason?: string;
}): AiQualificationOutput {
  const findings = params.audit?.findings || [];
  const websiteWeaknesses = findings.filter((f) => f.area === 'website_quality').map((f) => `${f.finding} (${f.evidence})`);
  const seoOpps = findings.filter((f) => f.area === 'seo').map((f) => `${f.finding} (${f.evidence})`);
  const mktOpps = findings.filter((f) => f.area === 'business_opportunity').map((f) => `${f.finding} (${f.evidence})`);

  const recommendedSet = new Set<string>(findings.map((f) => f.relevantService));
  if (!params.website) recommendedSet.add('Website Development');
  if (recommendedSet.size === 0 && params.industry) recommendedSet.add('Digital Marketing');

  const uncertainFlags: string[] = [];
  if (!params.website) uncertainFlags.push('No website available to inspect directly.');
  if (params.audit && !params.audit.isAccessible) {
    uncertainFlags.push(params.audit.error || 'Website could not be accessed during automated check.');
  }
  if (params.reason) uncertainFlags.push(params.reason);

  return {
    businessSummary: `${params.businessName} is a${params.industry ? ` ${params.industry}` : ''} business located in ${[params.city, params.state].filter(Boolean).join(', ') || 'India'}.`,
    customerProfile: params.industry ? `Local customers seeking ${params.industry.toLowerCase()} services` : 'Regional commercial customers',
    identifiedNeeds: findings.slice(0, 4).map((f) => f.recommendedImprovement),
    websiteWeaknesses,
    seoOpportunities: seoOpps,
    marketingOpportunities: mktOpps,
    recommendedServices: Array.from(recommendedSet).slice(0, 4),
    suggestedApproach:
      findings.length > 0
        ? `Lead with concise observation on "${findings[0].finding}" and offer a quick consultation.`
        : 'Verify business online presence manually before pitching.',
    confidenceLevel: findings.length >= 2 ? 'Medium' : 'Low',
    qualificationExplanation:
      findings.length > 0
        ? `Based strictly on ${findings.length} observed audit finding(s) from ${params.audit?.websiteUrl || 'profile data'}.`
        : 'Limited verified digital audit signals available; flagged for human review.',
    uncertainFlags,
    aiProvider: 'rule-evidence',
    aiModel: 'deterministic-fallback',
  };
}

export async function qualifyAndScoreProspect(params: {
  prospectId: string;
  jobId?: string | null;
  businessName: string;
  industry?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  website?: string | null;
  email?: string | null;
  phone?: string | null;
  googleBusinessUrl?: string | null;
  audit?: WebsiteAuditResult | null;
  targetCities?: string[];
  targetStates?: string[];
  targetIndustries?: string[];
  weights?: ScoringWeights;
  minScore?: number;
}): Promise<{ qualification: AiQualificationOutput; score: ScoreBreakdown }> {
  let qualification: AiQualificationOutput | null = null;
  const ai = getAiClient();

  if (ai) {
    try {
      const auditSummary = params.audit
        ? {
            websiteUrl: params.audit.websiteUrl,
            isAccessible: params.audit.isAccessible,
            httpStatus: params.audit.httpStatus,
            usesHttps: params.audit.usesHttps,
            responseTimeMs: params.audit.responseTimeMs,
            mobileViewport: params.audit.mobileViewport,
            title: params.audit.title,
            metaDescription: params.audit.metaDescription,
            h1Count: params.audit.h1Count,
            hasSitemap: params.audit.hasSitemap,
            hasStructuredData: params.audit.hasStructuredData,
            hasContactInfo: params.audit.hasContactInfo,
            hasCta: params.audit.hasCta,
            detectedTech: params.audit.detectedTech,
            evidencedFindings: params.audit.findings,
            error: params.audit.error,
          }
        : 'No website audit performed';

      const prompt = `Analyze this Indian business prospect for IgniteX Solutions (services: ${LEAD_HUNTER_SERVICES.join(', ')}).
STRICT RULES:
- Use ONLY facts present in Business Profile and Website Audit below.
- NEVER invent website problems, traffic figures, or contact details not shown in the evidence.
- If information is missing or website wasn't accessible, set confidenceLevel to "Low" and list what is uncertain in uncertainFlags.

Business Profile:
${JSON.stringify({
  businessName: params.businessName,
  industry: params.industry || 'Unknown',
  city: params.city || 'Unknown',
  state: params.state || 'Unknown',
  country: params.country || 'India',
  website: params.website || null,
  hasEmail: Boolean(params.email),
  hasPhone: Boolean(params.phone),
  hasGoogleBusinessUrl: Boolean(params.googleBusinessUrl),
})}

Website Audit Evidence:
${JSON.stringify(auditSummary)}

Return ONLY valid JSON with keys:
{
  "businessSummary": string,
  "customerProfile": string,
  "identifiedNeeds": string[],
  "websiteWeaknesses": string[],
  "seoOpportunities": string[],
  "marketingOpportunities": string[],
  "recommendedServices": string[],
  "suggestedApproach": string,
  "confidenceLevel": "High" | "Medium" | "Low",
  "qualificationExplanation": string,
  "uncertainFlags": string[]
}`;

      const completion = await ai.client.chat.completions.create({
        model: ai.defaultModel,
        messages: [
          {
            role: 'system',
            content: 'You are an objective B2B digital agency analyst. Respond strictly with valid JSON grounded only in provided evidence.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.2,
        max_tokens: 700,
      });

      const content = completion.choices[0]?.message?.content || '';
      const parsed = extractJsonObject(content);
      if (parsed) {
        const conf = parsed.confidenceLevel === 'High' || parsed.confidenceLevel === 'Medium' ? parsed.confidenceLevel : 'Low';
        qualification = {
          businessSummary: String(parsed.businessSummary || `${params.businessName} business profile`),
          customerProfile: String(parsed.customerProfile || 'Local/regional B2C or B2B buyers'),
          identifiedNeeds: toStringArray(parsed.identifiedNeeds),
          websiteWeaknesses: toStringArray(parsed.websiteWeaknesses),
          seoOpportunities: toStringArray(parsed.seoOpportunities),
          marketingOpportunities: toStringArray(parsed.marketingOpportunities),
          recommendedServices: toStringArray(parsed.recommendedServices, ['Website Development']),
          suggestedApproach: String(parsed.suggestedApproach || 'Share concise observation-based value proposition.'),
          confidenceLevel: conf,
          qualificationExplanation: String(parsed.qualificationExplanation || 'Evaluated from available profile and audit evidence.'),
          uncertainFlags: toStringArray(parsed.uncertainFlags),
          aiProvider: ai.provider,
          aiModel: ai.defaultModel,
        };
      }
    } catch (err) {
      qualification = buildEvidenceFallbackQualification({
        ...params,
        reason: `AI qualification fallback used: ${err instanceof Error ? err.message : 'provider error'}`,
      });
    }
  }

  if (!qualification) {
    qualification = buildEvidenceFallbackQualification({
      ...params,
      reason: ai ? undefined : 'No AI provider key configured on server.',
    });
  }

  const score = scoreProspectOpportunity({
    businessName: params.businessName,
    industry: params.industry,
    city: params.city,
    state: params.state,
    country: params.country,
    website: params.website,
    email: params.email,
    phone: params.phone,
    googleBusinessUrl: params.googleBusinessUrl,
    audit: params.audit,
    qualification,
    targetCities: params.targetCities,
    targetStates: params.targetStates,
    targetIndustries: params.targetIndustries,
    weights: params.weights,
  });

  const now = nowIso();

  await dbExecute(
    `INSERT INTO prospect_research (
      id, prospect_id, job_id, business_summary, customer_profile, identified_needs_json,
      website_weaknesses_json, seo_opportunities_json, marketing_opportunities_json,
      recommended_services_json, suggested_approach, confidence_level, qualification_explanation,
      uncertain_flags_json, ai_provider, ai_model, created_at, updated_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$17)`,
    [
      newId(),
      params.prospectId,
      params.jobId ?? null,
      qualification.businessSummary,
      qualification.customerProfile,
      JSON.stringify(qualification.identifiedNeeds),
      JSON.stringify(qualification.websiteWeaknesses),
      JSON.stringify(qualification.seoOpportunities),
      JSON.stringify(qualification.marketingOpportunities),
      JSON.stringify(qualification.recommendedServices),
      qualification.suggestedApproach,
      qualification.confidenceLevel,
      qualification.qualificationExplanation,
      JSON.stringify(qualification.uncertainFlags),
      qualification.aiProvider,
      qualification.aiModel,
      now,
    ]
  );

  await dbExecute(
    `INSERT INTO prospect_scores (
      id, prospect_id, total_score, category, service_relevance_score, website_opportunity_score,
      seo_opportunity_score, business_suitability_score, contactability_score, location_suitability_score,
      evidence_json, uncertain_review_required, scored_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      newId(),
      params.prospectId,
      score.totalScore,
      score.category,
      score.serviceRelevanceScore,
      score.websiteOpportunityScore,
      score.seoOpportunityScore,
      score.businessSuitabilityScore,
      score.contactabilityScore,
      score.locationSuitabilityScore,
      JSON.stringify(score.evidence),
      score.uncertainReviewRequired,
      now,
    ]
  );

  const minQualify = params.minScore ?? 60;
  const nextStatus =
    score.uncertainReviewRequired && score.totalScore >= minQualify
      ? 'Needs Review'
      : score.totalScore >= minQualify
      ? 'Qualified'
      : 'Needs Review';

  const recService = qualification.recommendedServices[0] || 'Website Development';

  await dbExecute(
    `UPDATE prospects SET
      ai_score = $1,
      ai_qualification = $2,
      recommended_service = $3,
      potential_services = COALESCE(potential_services, $4),
      opportunity_explanation = $5,
      research_confidence = $6,
      seo_opportunity = $7,
      marketing_opportunity = $8,
      status = CASE WHEN status IN ('Converted to Lead', 'Do Not Contact', 'Contacted', 'Responded', 'Interested') THEN status ELSE $9 END,
      last_researched_at = $10,
      updated_at = $10
     WHERE id = $11`,
    [
      score.totalScore,
      score.category,
      recService.slice(0, 160),
      recService,
      qualification.qualificationExplanation,
      qualification.confidenceLevel,
      qualification.seoOpportunities.join('; ') || null,
      qualification.marketingOpportunities.join('; ') || null,
      nextStatus,
      now,
      params.prospectId,
    ]
  );

  return { qualification, score };
}
