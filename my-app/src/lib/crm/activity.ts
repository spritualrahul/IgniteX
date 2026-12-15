import { dbExecute, dbQuery, newId, type DbExecutor } from '@/lib/db';

export async function logActivity(
  params: {
    entityType: 'lead' | 'prospect' | 'client' | 'deal' | 'proposal' | 'project';
    entityId: string;
    activityType: 'status_change' | 'note' | 'call' | 'email' | 'whatsapp' | 'meeting' | 'proposal' | 'system';
    title: string;
    description?: string | null;
    metadata?: Record<string, unknown>;
    createdBy?: string | null;
  },
  tx?: DbExecutor
): Promise<void> {
  const sql = `INSERT INTO activities (id, entity_type, entity_id, activity_type, title, description, metadata_json, created_by)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`;
  const args = [
    newId(),
    params.entityType,
    params.entityId,
    params.activityType,
    params.title,
    params.description ?? null,
    JSON.stringify(params.metadata ?? {}),
    params.createdBy ?? null,
  ];
  if (tx) {
    await tx.execute(sql, args);
  } else {
    await dbExecute(sql, args);
  }
}

export async function createNotification(
  params: {
    userId?: string | null;
    type: string;
    title: string;
    message: string;
    linkUrl?: string | null;
  },
  tx?: DbExecutor
): Promise<void> {
  const sql = `INSERT INTO notifications (id, user_id, type, title, message, link_url)
               VALUES ($1, $2, $3, $4, $5, $6)`;
  const args = [
    newId(),
    params.userId ?? null,
    params.type,
    params.title,
    params.message,
    params.linkUrl ?? null,
  ];
  if (tx) {
    await tx.execute(sql, args);
  } else {
    await dbExecute(sql, args);
  }
}

export async function notifyAdminsAndOwners(
  params: {
    ownerId?: string | null;
    type: string;
    title: string;
    message: string;
    linkUrl?: string | null;
  },
  tx?: DbExecutor
): Promise<void> {
  const queryFn = tx
    ? <T>(s: string) => tx.query<T>(s)
    : <T>(s: string) => dbQuery<T>(s);

  const admins = await queryFn<{ id: string }>(
    `SELECT id FROM users WHERE role_key IN ('SUPER_ADMIN', 'ADMIN') AND is_active = true`
  );

  const recipients = new Set(admins.map((a) => a.id));
  if (params.ownerId) recipients.add(params.ownerId);

  for (const uid of recipients) {
    await createNotification(
      {
        userId: uid,
        type: params.type,
        title: params.title,
        message: params.message,
        linkUrl: params.linkUrl,
      },
      tx
    );
  }
}
