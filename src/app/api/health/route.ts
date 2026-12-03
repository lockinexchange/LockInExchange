import { NextResponse } from 'next/server';
import { BRAND } from '@/lib/brand/config';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: BRAND.name,
    domain: BRAND.domain,
    cashlessMode: 'enforced',
    timestamp: new Date().toISOString(),
  });
}
