import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  // Parse and validate input to avoid accidental or malicious overwrites.
  const body = await req.json().catch(() => null);
  const filePath = path.join(process.cwd(), 'data', 'attendance.json');
  // Basic schema: object mapping ISO date strings (YYYY-MM-DD) to allowed statuses.
  const allowed = new Set(['In Office', 'Leave', 'WFH', 'Approved WFH', '']);
  function isIsoDate(s: any) {
    return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ status: 'error', error: 'invalid_payload' }, { status: 400 });
  }

  const entries = Object.entries(body);
  // Prevent extremely large writes
  if (entries.length > 10000) {
    return NextResponse.json({ status: 'error', error: 'payload_too_large' }, { status: 413 });
  }

  for (const [k, v] of entries) {
    if (!isIsoDate(k) || typeof v !== 'string' || !allowed.has(v)) {
      return NextResponse.json({ status: 'error', error: 'invalid_entry' }, { status: 400 });
    }
  }

  // Write atomically: write to temp file then rename.
  const tmpPath = filePath + '.tmp';
  try {
    await fs.writeFile(tmpPath, JSON.stringify(body, null, 2), 'utf-8');
    await fs.rename(tmpPath, filePath);
    return NextResponse.json({ status: 'ok' });
  } catch (e) {
    // Best effort cleanup
    try { await fs.rm(tmpPath); } catch { /* ignore */ }
    // Don't leak internal error details to clients
    console.error('Failed to save attendance.json:', e);
    return NextResponse.json({ status: 'error' }, { status: 500 });
  }
}
