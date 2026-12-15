export interface DiscoveredBusinessInput {
  businessName: string;
  industry?: string | null;
  website?: string | null;
  email?: string | null;
  phone?: string | null;
  contactPerson?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  address?: string | null;
  googleBusinessUrl?: string | null;
  linkedinUrl?: string | null;
  instagramUrl?: string | null;
  discoverySource: string;
  sourceRecordId?: string | null;
  discoveredAt?: string;
  notes?: string | null;
}

export interface DiscoveryQuery {
  cities: string[];
  state?: string;
  country?: string;
  industries: string[];
  limit: number;
  websiteRequired?: boolean;
  manualBusinesses?: DiscoveredBusinessInput[];
  csvText?: string;
}

export interface ProviderFetchResult {
  ok: boolean;
  sourceKey: string;
  businesses: DiscoveredBusinessInput[];
  requestsMade: number;
  error?: string;
}

export interface WebsiteAuditFinding {
  area: 'website_quality' | 'seo' | 'business_opportunity';
  finding: string;
  evidence: string;
  recommendedImprovement: string;
  relevantService: string;
  confidence: 'High' | 'Medium' | 'Low';
}

export interface WebsiteAuditResult {
  websiteUrl: string;
  isAccessible: boolean;
  httpStatus: number | null;
  usesHttps: boolean;
  responseTimeMs: number | null;
  mobileViewport: boolean;
  title: string | null;
  metaDescription: string | null;
  h1Count: number;
  robotsAllowed: boolean;
  hasSitemap: boolean;
  hasRobotsTxt: boolean;
  hasStructuredData: boolean;
  hasContactInfo: boolean;
  hasCta: boolean;
  detectedTech: string[];
  findings: WebsiteAuditFinding[];
  auditTimestamp: string;
  error?: string;
}

export interface AiQualificationOutput {
  businessSummary: string;
  customerProfile: string;
  identifiedNeeds: string[];
  websiteWeaknesses: string[];
  seoOpportunities: string[];
  marketingOpportunities: string[];
  recommendedServices: string[];
  suggestedApproach: string;
  confidenceLevel: 'High' | 'Medium' | 'Low';
  qualificationExplanation: string;
  uncertainFlags: string[];
  aiProvider: string;
  aiModel: string;
}

export interface ScoreEvidenceItem {
  criterion: string;
  awarded: number;
  max: number;
  evidence: string;
}

export interface ScoreBreakdown {
  totalScore: number;
  category: 'High opportunity' | 'Medium opportunity' | 'Low opportunity' | 'Not qualified';
  serviceRelevanceScore: number;
  websiteOpportunityScore: number;
  seoOpportunityScore: number;
  businessSuitabilityScore: number;
  contactabilityScore: number;
  locationSuitabilityScore: number;
  evidence: ScoreEvidenceItem[];
  uncertainReviewRequired: boolean;
}

export interface GeneratedOutreachDraft {
  channel: 'email' | 'whatsapp';
  draftType: 'business_intro' | 'website_redesign' | 'seo_audit' | 'digital_marketing' | 'ai_automation';
  subject: string | null;
  body: string;
  personalizedPoints: string[];
  recommendedService: string;
}
