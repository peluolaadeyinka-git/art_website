import { NextResponse } from 'next/server';

export function apiError(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'An unexpected error occurred.';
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
