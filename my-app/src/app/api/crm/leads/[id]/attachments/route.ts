import { NextRequest, NextResponse } from 'next/server';
import { dbExecute, dbQueryOne, newId } from '@/lib/db';
import { hasPermission, requireApiAuth } from '@/lib/auth/session';
import { logActivity } from '@/lib/crm/activity';
import {
  DEFAULT_NEON_BUCKET,
  downloadObjectFromNeonStorage,
  getPresignedNeonStorageUrl,
  isNeonStorageConfigured,
  uploadObjectToNeonStorage,
} from '@/lib/storage/s3';

const ALLOWED_MIME = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'text/csv',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth('leads:update');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;
  const { id } = await params;

  const lead = await dbQueryOne<{ id: string; assigned_to: string | null }>(
    `SELECT id, assigned_to FROM leads WHERE id = $1 AND deleted_at IS NULL`,
    [id]
  );
  if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
  if (!hasPermission(user, 'leads:read_all') && lead.assigned_to !== user.id) {
    return NextResponse.json({ error: 'Access denied' }, { status: 403 });
  }

  const formData = await req.formData();
  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'File upload is required' }, { status: 400 });
  }
  if (!ALLOWED_MIME.has(file.type)) {
    return NextResponse.json(
      { error: 'Unsupported file type. Allowed: PDF, PNG, JPG, WEBP, TXT, CSV, DOCX.' },
      { status: 400 }
    );
  }
  if (file.size > MAX_SIZE_BYTES) {
    return NextResponse.json({ error: 'File size exceeds 5MB limit.' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const attId = newId();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');

  let storageKey: string | null = null;
  let contentBase64: string | null = null;

  if (isNeonStorageConfigured()) {
    storageKey = `leads/${id}/${attId}-${safeName}`;
    await uploadObjectToNeonStorage({
      key: storageKey,
      body: buffer,
      contentType: file.type,
      bucket: DEFAULT_NEON_BUCKET,
    });
  } else {
    contentBase64 = buffer.toString('base64');
  }

  await dbExecute(
    `INSERT INTO attachments (id, entity_type, entity_id, file_name, mime_type, file_size, storage_url, content_base64, uploaded_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [attId, 'lead', id, file.name, file.type, file.size, storageKey, contentBase64, user.id]
  );

  await logActivity({
    entityType: 'lead',
    entityId: id,
    activityType: 'system',
    title: `Document attached: ${file.name}`,
    description: storageKey ? `Stored in Neon Object Storage (${DEFAULT_NEON_BUCKET})` : undefined,
    createdBy: user.id,
  });

  return NextResponse.json(
    {
      id: attId,
      file_name: file.name,
      file_size: file.size,
      storage_key: storageKey,
      backend: storageKey ? 'neon_object_storage' : 'database',
    },
    { status: 201 }
  );
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;
  const { id } = await params;

  const { searchParams } = new URL(req.url);
  const attId = searchParams.get('attachmentId');
  const presign = searchParams.get('presign') === 'true';
  if (!attId) return NextResponse.json({ error: 'attachmentId required' }, { status: 400 });

  const row = await dbQueryOne<{
    file_name: string;
    mime_type: string;
    storage_url: string | null;
    content_base64: string | null;
  }>(
    `SELECT file_name, mime_type, storage_url, content_base64 FROM attachments WHERE id = $1 AND entity_type = 'lead' AND entity_id = $2`,
    [attId, id]
  );
  if (!row) {
    return NextResponse.json({ error: 'Attachment not found' }, { status: 404 });
  }

  if (row.storage_url && isNeonStorageConfigured()) {
    if (presign) {
      const url = await getPresignedNeonStorageUrl({ key: row.storage_url });
      return NextResponse.json({ url, file_name: row.file_name });
    }
    const { bytes, contentType } = await downloadObjectFromNeonStorage({ key: row.storage_url });
    return new NextResponse(Buffer.from(bytes), {
      headers: {
        'Content-Type': contentType || row.mime_type,
        'Content-Disposition': `attachment; filename="${row.file_name.replaceAll('"', '')}"`,
      },
    });
  }

  if (!row.content_base64) {
    return NextResponse.json({ error: 'Attachment content not found' }, { status: 404 });
  }

  const buf = Buffer.from(row.content_base64, 'base64');
  return new NextResponse(buf, {
    headers: {
      'Content-Type': row.mime_type,
      'Content-Disposition': `attachment; filename="${row.file_name.replaceAll('"', '')}"`,
    },
  });
}
