import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const filePath = path.join(process.cwd(), 'data', 'attendance.json');
  try {
    const buf = await fs.readFile(filePath, 'utf-8');
    const json = buf ? JSON.parse(buf) : {};
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({});
  }
}
