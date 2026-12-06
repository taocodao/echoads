import { readdirSync } from 'fs';
import { join } from 'path';
import { NextResponse } from 'next/server';

// Hidden from the public page (files stay in the folder)
const HIDDEN = new Set([
  '2026_DePIN_Token_Launch_Blueprint.jpg',
  'CMXS_Verified_Streaming_Platform_Overview.jpg',
  'Revolutionizing_Sports_Advertising_Blueprint.jpg',
  'Verified_Low_Latency_Streaming_Infographic.jpg',
]);

export async function GET() {
  const dir = join(process.cwd(), 'public', 'InfoGraphs');
  const files = readdirSync(dir)
    .filter(f => /\.(jpe?g|png|webp)$/i.test(f))
    .filter(f => !HIDDEN.has(f))
    .sort();
  return NextResponse.json(files);
}
