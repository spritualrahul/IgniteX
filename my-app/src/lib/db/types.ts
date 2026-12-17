export type RoleKey = 'SUPER_ADMIN' | 'ADMIN' | 'SALES_EXECUTIVE';

export type Permission =
  | 'leads:read_all'
  | 'leads:read_assigned'
  | 'leads:create'
  | 'leads:update'
  | 'leads:delete'
  | 'leads:assign'
  | 'leads:export'
  | 'leads:import'
  | 'prospects:read_all'
  | 'prospects:read_assigned'
  | 'prospects:manage'
  | 'prospects:convert'
  | 'deals:read_all'
  | 'deals:read_assigned'
  | 'deals:manage'
  | 'proposals:manage'
  | 'clients:read'
  | 'clients:manage'
  | 'projects:read'
  | 'projects:manage'
  | 'followups:manage'
  | 'tasks:manage'
  | 'analytics:view'
  | 'analytics:export'
  | 'users:manage'
  | 'integrations:manage'
  | 'settings:manage'
  | 'audit:view'
  | 'lead_hunter:view'
  | 'lead_hunter:run'
  | 'lead_hunter:approve_outreach'
  | 'lead_hunter:manage_sources';

export const ROLE_PERMISSIONS: Record<RoleKey, Permission[]> = {
  SUPER_ADMIN: [
    'leads:read_all', 'leads:read_assigned', 'leads:create', 'leads:update', 'leads:delete', 'leads:assign', 'leads:export', 'leads:import',
    'prospects:read_all', 'prospects:read_assigned', 'prospects:manage', 'prospects:convert',
    'deals:read_all', 'deals:read_assigned', 'deals:manage',
    'proposals:manage',
    'clients:read', 'clients:manage',
    'projects:read', 'projects:manage',
    'followups:manage', 'tasks:manage',
    'analytics:view', 'analytics:export',
    'users:manage', 'integrations:manage', 'settings:manage', 'audit:view',
    'lead_hunter:view', 'lead_hunter:run', 'lead_hunter:approve_outreach', 'lead_hunter:manage_sources',
  ],
  ADMIN: [
    'leads:read_all', 'leads:read_assigned', 'leads:create', 'leads:update', 'leads:assign', 'leads:export', 'leads:import',
    'prospects:read_all', 'prospects:read_assigned', 'prospects:manage', 'prospects:convert',
    'deals:read_all', 'deals:read_assigned', 'deals:manage',
    'proposals:manage',
    'clients:read', 'clients:manage',
    'projects:read', 'projects:manage',
    'followups:manage', 'tasks:manage',
    'analytics:view', 'analytics:export',
    'lead_hunter:view', 'lead_hunter:run', 'lead_hunter:approve_outreach',
  ],
  SALES_EXECUTIVE: [
    'leads:read_assigned', 'leads:create', 'leads:update',
    'prospects:read_assigned', 'prospects:manage', 'prospects:convert',
    'deals:read_assigned', 'deals:manage',
    'proposals:manage',
    'clients:read',
    'projects:read',
    'followups:manage', 'tasks:manage',
    'lead_hunter:view',
  ],
};

export const LEAD_STATUSES = [
  'New',
  'Uncontacted',
  'Contacted',
  'Interested',
  'Qualified',
  'Meeting Scheduled',
  'Proposal Sent',
  'Negotiation',
  'Won',
  'Lost',
  'Not Interested',
  'Unresponsive',
  'On Hold',
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'] as const;
export type LeadPriority = (typeof LEAD_PRIORITIES)[number];

export const LEAD_SOURCES_SEED = [
  { key: 'website_enquiry', name: 'Website enquiry', category: 'website' },
  { key: 'website_consultation', name: 'Website consultation form', category: 'website' },
  { key: 'whatsapp', name: 'WhatsApp', category: 'social' },
  { key: 'instagram', name: 'Instagram', category: 'social' },
  { key: 'facebook', name: 'Facebook', category: 'social' },
  { key: 'linkedin', name: 'LinkedIn', category: 'social' },
  { key: 'google_business_profile', name: 'Google Business Profile', category: 'search' },
  { key: 'google_search', name: 'Google Search', category: 'search' },
  { key: 'google_ads', name: 'Google Ads', category: 'paid' },
  { key: 'referral', name: 'Referral', category: 'referral' },
  { key: 'direct_outreach', name: 'Direct outreach', category: 'outreach' },
  { key: 'google_maps_prospecting', name: 'Google Maps prospecting', category: 'outreach' },
  { key: 'email', name: 'Email', category: 'direct' },
  { key: 'offline_networking', name: 'Offline networking', category: 'referral' },
  { key: 'manual_entry', name: 'Manual entry', category: 'direct' },
  { key: 'other', name: 'Other', category: 'direct' },
] as const;

export const PROSPECT_STATUSES = [
  'Discovered',
  'Not Contacted',
  'Researching',
  'Qualified',
  'Needs Review',
  'Ready for Outreach',
  'Outreach Drafted',
  'Contacted',
  'Responded',
  'Interested',
  'Converted to Lead',
  'Not Interested',
  'Do Not Contact',
] as const;
export type ProspectStatus = (typeof PROSPECT_STATUSES)[number];

export const LEAD_HUNTER_DEFAULT_CITIES = [
  'Jamshedpur',
  'Ranchi',
  'Dhanbad',
  'Bokaro',
  'Hazaribagh',
  'Deoghar',
] as const;

export const LEAD_HUNTER_DEFAULT_INDUSTRIES = [
  'Restaurants & Cafes',
  'Hotels & Hospitality',
  'Coaching Institutes',
  'Schools & Educational Institutions',
  'Clinics & Healthcare',
  'Real Estate Companies',
  'Manufacturers',
  'Retail Businesses',
  'Professional Services',
  'Local Businesses',
] as const;

export const LEAD_HUNTER_SERVICES = [
  'Website Development',
  'E-commerce Development',
  'Website Redesign',
  'SEO',
  'Local SEO',
  'Google Business Profile Optimisation',
  'Digital Marketing',
  'Landing Pages',
  'AI Integration',
  'Business Process Automation',
  'Custom Web Applications',
] as const;

export interface ScoringWeights {
  serviceRelevance: number;
  websiteOpportunity: number;
  seoOpportunity: number;
  businessSuitability: number;
  contactability: number;
  locationSuitability: number;
}

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  serviceRelevance: 25,
  websiteOpportunity: 25,
  seoOpportunity: 20,
  businessSuitability: 15,
  contactability: 10,
  locationSuitability: 5,
};

export const DEAL_STAGES = [
  'New Enquiry',
  'Initial Contact',
  'Qualified',
  'Discovery Meeting',
  'Proposal Preparation',
  'Proposal Sent',
  'Negotiation',
  'Won',
  'Lost',
] as const;
export type DealStage = (typeof DEAL_STAGES)[number];

export const STAGE_DEFAULT_PROBABILITY: Record<DealStage, number> = {
  'New Enquiry': 10,
  'Initial Contact': 20,
  'Qualified': 35,
  'Discovery Meeting': 50,
  'Proposal Preparation': 60,
  'Proposal Sent': 70,
  'Negotiation': 85,
  'Won': 100,
  'Lost': 0,
};

export const PROPOSAL_STATUSES = [
  'Draft',
  'Sent',
  'Viewed',
  'Accepted',
  'Rejected',
  'Expired',
  'Revised',
] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

export const FOLLOW_UP_TYPES = [
  'Phone Call',
  'WhatsApp',
  'Email',
  'Meeting',
  'Proposal Discussion',
  'General Follow-up',
] as const;
export type FollowUpType = (typeof FOLLOW_UP_TYPES)[number];

export const PROJECT_STATUSES = [
  'Not Started',
  'Planning',
  'In Progress',
  'Review',
  'Completed',
  'On Hold',
  'Cancelled',
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const SERVICE_OPTIONS = [
  'Web Development',
  'Salesforce & CRM Solutions',
  'SEO Services',
  'Digital Marketing',
  'AI & Automation',
  'Social Media Management',
  'UI/UX Design',
  'E-commerce Solutions',
  'Performance Marketing',
  'Brand Strategy',
  'General Consultation',
] as const;

export const WEBSITE_TYPES = [
  'Business website',
  'E-commerce',
  'Portfolio',
  'Landing page',
  'Web application',
  'SaaS platform',
  'Custom website',
] as const;

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  roleKey: RoleKey;
  title?: string | null;
  phone?: string | null;
  isActive: boolean;
  permissions: Permission[];
}
