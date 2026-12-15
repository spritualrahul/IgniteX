import { DEFAULT_SCORING_WEIGHTS, type ScoringWeights } from '@/lib/db/types';
import type { AiQualificationOutput, ScoreBreakdown, ScoreEvidenceItem, WebsiteAuditResult } from './types';

export interface ScoreProspectInput {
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
  qualification: AiQualificationOutput;
  targetCities?: string[];
  targetStates?: string[];
  targetIndustries?: string[];
  weights?: ScoringWeights;
}

export function scoreProspectOpportunity(input: ScoreProspectInput): ScoreBreakdown {
  const w = input.weights || DEFAULT_SCORING_WEIGHTS;
  const evidence: ScoreEvidenceItem[] = [];

  // 1. Relevance to IgniteX services (default 25)
  const recCount = input.qualification.recommendedServices.length;
  const needsCount = input.qualification.identifiedNeeds.length;
  let serviceRelevanceScore = 0;
  if (recCount >= 2 && needsCount >= 2) {
    serviceRelevanceScore = w.serviceRelevance;
  } else if (recCount >= 1 && needsCount >= 1) {
    serviceRelevanceScore = Math.round(w.serviceRelevance * 0.72);
  } else if (recCount >= 1) {
    serviceRelevanceScore = Math.round(w.serviceRelevance * 0.45);
  }
  evidence.push({
    criterion: 'Relevance to IgniteX services',
    awarded: serviceRelevanceScore,
    max: w.serviceRelevance,
    evidence:
      recCount > 0
        ? `Matched services: ${input.qualification.recommendedServices.join(', ')}`
        : 'Insufficient verified evidence of service fit',
  });

  // 2. Website improvement opportunity (default 25)
  // Missing info must NEVER inflate score: if no website, award moderate greenfield build score only if verified contact/profile exists; if website blocked/unverified, award low/zero & flag review.
  let websiteOpportunityScore = 0;
  let webEvidence = '';
  if (!input.website) {
    if (input.phone || input.email || input.googleBusinessUrl) {
      websiteOpportunityScore = Math.round(w.websiteOpportunity * 0.65);
      webEvidence = 'Verified business record with no website listed — potential new Website Development opportunity.';
    } else {
      websiteOpportunityScore = 0;
      webEvidence = 'No website and insufficient verification signals (missing data does not inflate score).';
    }
  } else if (!input.audit || !input.audit.isAccessible) {
    websiteOpportunityScore = Math.round(w.websiteOpportunity * 0.2);
    webEvidence = input.audit?.error || 'Website could not be reliably audited; flagged for manual review.';
  } else {
    const webFindings = input.audit.findings.filter((f) => f.area === 'website_quality' || f.area === 'business_opportunity').length;
    websiteOpportunityScore = Math.min(w.websiteOpportunity, Math.round((webFindings / 3) * w.websiteOpportunity) + (webFindings === 0 ? 5 : 0));
    webEvidence =
      webFindings > 0
        ? `${webFindings} evidenced website/CRO improvement finding(s) observed`
        : 'Accessible modern website; minor enhancement opportunity only';
  }
  evidence.push({
    criterion: 'Website improvement opportunity',
    awarded: websiteOpportunityScore,
    max: w.websiteOpportunity,
    evidence: webEvidence,
  });

  // 3. SEO opportunity (default 20)
  let seoOpportunityScore = 0;
  let seoEvidence = '';
  if (input.audit && input.audit.isAccessible) {
    const seoFindings = input.audit.findings.filter((f) => f.area === 'seo').length;
    seoOpportunityScore = Math.min(w.seoOpportunity, Math.round((seoFindings / 4) * w.seoOpportunity));
    seoEvidence = `${seoFindings} evidenced SEO gap(s) observed during audit`;
  } else if (!input.website && input.googleBusinessUrl) {
    seoOpportunityScore = Math.round(w.seoOpportunity * 0.4);
    seoEvidence = 'Google Business Profile present without website — Local SEO opportunity.';
  } else {
    seoOpportunityScore = 0;
    seoEvidence = 'No verified on-page SEO audit available.';
  }
  evidence.push({
    criterion: 'SEO opportunity',
    awarded: seoOpportunityScore,
    max: w.seoOpportunity,
    evidence: seoEvidence,
  });

  // 4. Business suitability (default 15)
  const indLower = (input.industry || '').toLowerCase();
  const targetInds = (input.targetIndustries || []).map((i) => i.toLowerCase());
  const indMatches =
    targetInds.length === 0 ||
    targetInds.some((t) => indLower.includes(t.split('&')[0].trim()) || t.includes(indLower));
  const businessSuitabilityScore = input.industry
    ? indMatches
      ? w.businessSuitability
      : Math.round(w.businessSuitability * 0.6)
    : 0;
  evidence.push({
    criterion: 'Business suitability',
    awarded: businessSuitabilityScore,
    max: w.businessSuitability,
    evidence: input.industry ? `Industry "${input.industry}" (${indMatches ? 'target segment match' : 'general segment'})` : 'Industry unknown (0 awarded)',
  });

  // 5. Verified business contactability (default 10)
  let contactabilityScore = 0;
  const contactParts: string[] = [];
  if (input.email) {
    contactabilityScore += Math.round(w.contactability * 0.5);
    contactParts.push('email');
  }
  if (input.phone) {
    contactabilityScore += Math.round(w.contactability * 0.5);
    contactParts.push('phone');
  }
  if (!input.email && !input.phone && input.website) {
    contactabilityScore += Math.round(w.contactability * 0.2);
    contactParts.push('website only');
  }
  contactabilityScore = Math.min(w.contactability, contactabilityScore);
  evidence.push({
    criterion: 'Verified business contactability',
    awarded: contactabilityScore,
    max: w.contactability,
    evidence: contactParts.length > 0 ? `Available channels: ${contactParts.join(', ')}` : 'No verified contact channel available',
  });

  // 6. Target location suitability (default 5)
  const cityLower = (input.city || '').toLowerCase();
  const stateLower = (input.state || '').toLowerCase();
  const targetCities = (input.targetCities || ['jamshedpur', 'ranchi', 'dhanbad', 'bokaro']).map((c) => c.toLowerCase());
  const targetStates = (input.targetStates || ['jharkhand']).map((s) => s.toLowerCase());
  let locationSuitabilityScore = 0;
  if (cityLower && targetCities.some((tc) => cityLower.includes(tc))) {
    locationSuitabilityScore = w.locationSuitability;
  } else if (stateLower && targetStates.some((ts) => stateLower.includes(ts))) {
    locationSuitabilityScore = Math.max(1, Math.round(w.locationSuitability * 0.8));
  } else if ((input.country || '').toLowerCase() === 'india') {
    locationSuitabilityScore = Math.max(1, Math.round(w.locationSuitability * 0.5));
  }
  evidence.push({
    criterion: 'Target location suitability',
    awarded: locationSuitabilityScore,
    max: w.locationSuitability,
    evidence: [input.city, input.state, input.country].filter(Boolean).join(', ') || 'Location unspecified',
  });

  const totalScore = Math.max(
    0,
    Math.min(
      100,
      serviceRelevanceScore +
        websiteOpportunityScore +
        seoOpportunityScore +
        businessSuitabilityScore +
        contactabilityScore +
        locationSuitabilityScore
    )
  );

  const category: ScoreBreakdown['category'] =
    totalScore >= 80
      ? 'High opportunity'
      : totalScore >= 60
      ? 'Medium opportunity'
      : totalScore >= 40
      ? 'Low opportunity'
      : 'Not qualified';

  const uncertainReviewRequired =
    input.qualification.confidenceLevel === 'Low' ||
    input.qualification.uncertainFlags.length > 0 ||
    Boolean(input.website && (!input.audit || !input.audit.isAccessible));

  return {
    totalScore,
    category,
    serviceRelevanceScore,
    websiteOpportunityScore,
    seoOpportunityScore,
    businessSuitabilityScore,
    contactabilityScore,
    locationSuitabilityScore,
    evidence,
    uncertainReviewRequired,
  };
}
