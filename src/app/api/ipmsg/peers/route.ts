import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const PEERS_PATH = path.join(process.cwd(), 'public/data/ipmsg_peers.json');

export async function GET() {
  try {
    if (!fs.existsSync(PEERS_PATH)) {
      return NextResponse.json({ peers: [] });
    }
    const content = fs.readFileSync(PEERS_PATH, 'utf-8');
    const peers = JSON.parse(content);
    return NextResponse.json({ peers });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
