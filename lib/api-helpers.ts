import { BlobError } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { blobErrorStatus, describeBlobError } from '@/lib/managed-store';

export function apiError(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'An unexpected error occurred.';
}

/** Returns real HTTP status and diagnostic detail for Blob failures, 400 for validation errors. */
export function handleManageApiError(error: unknown): NextResponse {
  const message = errorMessage(error);
  const isStorageError =
    error instanceof BlobError ||
    /Persistent storage|Vercel Blob|Blob store/i.test(message);
  if (isStorageError) {
    const detail = describeBlobError(error);
    console.error('Managed store API failure:', detail);
    return apiError(detail, blobErrorStatus(error));
  }
  return apiError(describeBlobError(error), 400);
}

/** Artwork create/update requests carry JSON in a `data` field and an optional `image` file. */
export async function readArtworkRequest(request: Request): Promise<{
  payload: Record<string, unknown>;
  file: File | null;
}> {
  const contentType = request.headers.get('content-type') || '';
  if (!contentType.includes('multipart/form-data')) {
    const payload = (await request.json()) as Record<string, unknown>;
    return { payload, file: null };
  }
  const form = await request.formData();
  const rawData = form.get('data');
  if (typeof rawData !== 'string') {
    throw new Error('Missing artwork details in form data.');
  }
  const payload = JSON.parse(rawData) as Record<string, unknown>;
  const fileValue = form.get('image');
  const file = fileValue instanceof File && fileValue.size > 0 ? fileValue : null;
  return { payload, file };
}
