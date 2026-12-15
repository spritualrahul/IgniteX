import { dbExecute, dbQueryOne, newId, nowIso } from '@/lib/db';
import { normalizeEmail, normalizePhone } from '@/lib/crm/codes';
import type { DiscoveredBusinessInput } from './types';

export function normalizeDomain(website?: string | null): string | null {
  if (!website) return null;
  const trimmed = website.trim();
  if (!trimmed) return null;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const u = new URL(withProto);
    const host = u.hostname.toLowerCase().replace(/^www\./, '').trim();
    return host || null;
  } catch {
    const cleaned = trimmed
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0]
      .split('?')[0]
      .trim();
    return cleaned || null;
  }
}

export function normalizeBusinessUrl(website?: string | null): string | null {
  if (!website) return null;
  const trimmed = website.trim();
  if (!trimmed) return null;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withProto);
    if (!['http:', 'https:'].includes(u.protocol)) return null;
    return u.toString();
  } catch {
    return null;
  }
}

export function normaliseDiscoveredBusiness(input: DiscoveredBusinessInput): DiscoveredBusinessInput {
  return {
    ...input,
    businessName: input.businessName.trim(),
    industry: input.industry?.trim() || null,
    website: normalizeBusinessUrl(input.website),
    email: normalizeEmail(input.email),
    phone: normalizePhone(input.phone),
    contactPerson: input.contactPerson?.trim() || null,
    city: input.city?.trim() || null,
    state: input.state?.trim() || null,
    country: input.country?.trim() || 'India',
    address: input.address?.trim() || null,
    googleBusinessUrl: input.googleBusinessUrl?.trim() || null,
    linkedinUrl: input.linkedinUrl?.trim() || null,
    instagramUrl: input.instagramUrl?.trim() || null,
    sourceRecordId: input.sourceRecordId?.trim() || null,
    discoveredAt: input.discoveredAt || nowIso(),
    notes: input.notes?.trim() || null,
  };
}

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  isExcludedDnc: boolean;
  isExcludedClient: boolean;
  matchReason?: string;
  existingProspectId?: string;
  existingProspectCode?: string;
  existingClientId?: string;
  existingClientCode?: string;
}

export async function checkBusinessDuplicates(
  business: DiscoveredBusinessInput,
  options: {
    excludeExistingProspects?: boolean;
    excludeExistingClients?: boolean;
    excludeDnc?: boolean;
  } = {}
): Promise<DuplicateCheckResult> {
  const domain = normalizeDomain(business.website);
  const email = normalizeEmail(business.email);
  const phone = normalizePhone(business.phone);

  // 1. Check Do Not Contact / existing prospects
  if (business.sourceRecordId && business.discoverySource) {
    const bySource = await dbQueryOne<{ id: string; prospect_code: string; do_not_contact: boolean | number }>(
      `SELECT id, prospect_code, do_not_contact FROM prospects
       WHERE deleted_at IS NULL AND discovery_source = $1 AND source_record_id = $2`,
      [business.discoverySource, business.sourceRecordId]
    );
    if (bySource) {
      if (Boolean(bySource.do_not_contact) && options.excludeDnc !== false) {
        return {
          isDuplicate: true,
          isExcludedDnc: true,
          isExcludedClient: false,
          matchReason: 'Matched Do Not Contact record by provider record ID',
          existingProspectId: bySource.id,
          existingProspectCode: bySource.prospect_code,
        };
      }
      if (options.excludeExistingProspects !== false) {
        return {
          isDuplicate: true,
          isExcludedDnc: Boolean(bySource.do_not_contact),
          isExcludedClient: false,
          matchReason: 'Provider record ID already exists',
          existingProspectId: bySource.id,
          existingProspectCode: bySource.prospect_code,
        };
      }
    }
  }

  if (domain) {
    const byDomain = await dbQueryOne<{ id: string; prospect_code: string; do_not_contact: boolean | number }>(
      `SELECT id, prospect_code, do_not_contact FROM prospects
       WHERE deleted_at IS NULL AND LOWER(COALESCE(normalized_domain,'')) = $1`,
      [domain]
    );
    if (byDomain) {
      return {
        isDuplicate: options.excludeExistingProspects !== false || Boolean(byDomain.do_not_contact),
        isExcludedDnc: Boolean(byDomain.do_not_contact),
        isExcludedClient: false,
        matchReason: `Matched domain (${domain})`,
        existingProspectId: byDomain.id,
        existingProspectCode: byDomain.prospect_code,
      };
    }
  }

  const byContactOrName = await dbQueryOne<{ id: string; prospect_code: string; do_not_contact: boolean | number }>(
    `SELECT id, prospect_code, do_not_contact FROM prospects
     WHERE deleted_at IS NULL AND (
       LOWER(business_name) = LOWER($1)
       OR ($2 <> '' AND LOWER(COALESCE(email,'')) = $2)
       OR ($3 <> '' AND COALESCE(phone,'') = $3)
     )
     LIMIT 1`,
    [business.businessName, email || '', phone || '']
  );

  if (byContactOrName) {
    return {
      isDuplicate: options.excludeExistingProspects !== false || Boolean(byContactOrName.do_not_contact),
      isExcludedDnc: Boolean(byContactOrName.do_not_contact),
      isExcludedClient: false,
      matchReason: 'Matched existing prospect by name, email, or phone',
      existingProspectId: byContactOrName.id,
      existingProspectCode: byContactOrName.prospect_code,
    };
  }

  // 2. Exclude existing clients when configured
  if (options.excludeExistingClients !== false) {
    const existingClient = await dbQueryOne<{ id: string; client_code: string }>(
      `SELECT id, client_code FROM clients
       WHERE deleted_at IS NULL AND (
         LOWER(company_name) = LOWER($1)
         OR ($2 <> '' AND LOWER(COALESCE(email,'')) = $2)
         OR ($3 <> '' AND COALESCE(phone,'') = $3)
         OR ($4 <> '' AND LOWER(COALESCE(website_url,'')) LIKE $5)
       )
       LIMIT 1`,
      [business.businessName, email || '', phone || '', domain || '', domain ? `%${domain}%` : '']
    );
    if (existingClient) {
      return {
        isDuplicate: true,
        isExcludedDnc: false,
        isExcludedClient: true,
        matchReason: `Already an active/existing IgniteX client (${existingClient.client_code})`,
        existingClientId: existingClient.id,
        existingClientCode: existingClient.client_code,
      };
    }
  }

  return {
    isDuplicate: false,
    isExcludedDnc: false,
    isExcludedClient: false,
  };
}

export async function recordDuplicateCandidate(
  incoming: DiscoveredBusinessInput,
  check: DuplicateCheckResult
): Promise<string> {
  const id = newId();
  await dbExecute(
    `INSERT INTO prospect_duplicate_candidates (
      id, incoming_name, incoming_domain, incoming_email, incoming_phone,
      source_key, source_record_id, existing_prospect_id, existing_client_id,
      match_reason, payload_json, resolution_status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [
      id,
      incoming.businessName,
      normalizeDomain(incoming.website),
      normalizeEmail(incoming.email),
      normalizePhone(incoming.phone),
      incoming.discoverySource,
      incoming.sourceRecordId ?? null,
      check.existingProspectId ?? null,
      check.existingClientId ?? null,
      check.matchReason || 'Duplicate identifier detected',
      JSON.stringify(incoming),
      'Pending',
    ]
  );
  return id;
}
