import { NextResponse } from 'next/server';
import dgram from 'dgram';
import fs from 'fs';
import path from 'path';

const PORT = 2425;
const VERSION = '1';
const IPMSG_SENDMSG = 32;
const IPMSG_FILEATTACHOPT = 0x00200000;
const LOG_PATH = 'C:\\Users\\Vishnu.Vishwakarma\\Documents\\ipmsg.log';

export async function POST(request: Request) {
  try {
    const { ip, message, fileName, fileSize, peerName, peerGroup } = await request.json();

    if (!ip || (!message && !fileName)) {
      return NextResponse.json({ error: 'Missing destination or content' }, { status: 400 });
    }

    const client = dgram.createSocket('udp4');
    const packetNo = Math.floor(Date.now() / 1000);
    const user = 'Vishnu.Vishwakarma';
    const host = 'VISHNUV-PC';
    
    let command = IPMSG_SENDMSG;
    let packetContent = message || "";

    // 1. CONSTRUCT NETWORK PACKET
    if (fileName) {
      command |= IPMSG_FILEATTACHOPT;
      const fileId = Math.floor(Math.random() * 1000).toString();
      const mtime = Math.floor(Date.now() / 1000).toString(16);
      const sizeHex = (fileSize || 0).toString(16);
      packetContent += `\u0000${fileId}:${fileName}:${sizeHex}:${mtime}:1:`;
    }

    const header = `${VERSION}:${packetNo}:${user}:${host}:${command}:`;
    const packet = Buffer.concat([
      Buffer.from(header, 'utf8'),
      Buffer.from(packetContent, 'utf8'),
      Buffer.from([0x00])
    ]);

    // 2. INJECT INTO LOCAL LOG FILE (Hardened with Retry)
    let logSuccess = false;
    let retries = 5;
    
    const timestamp = new Date().toLocaleString('en-US', { 
        weekday: 'short', month: 'short', day: '2-digit', 
        hour: '2-digit', minute: '2-digit', second: '2-digit', 
        year: 'numeric', hour12: false 
    }).replace(/,/g, '');
    
    let logEntry = `\n=====================================\n`;
    logEntry += ` To: ${peerName || ip} (${peerGroup || 'Office'}/${host}/${ip})\n`;
    logEntry += `  at ${timestamp}\n`;
    if (fileName) logEntry += `  (files) ${fileName}\n`;
    logEntry += `-------------------------------------\n`;
    if (message) logEntry += `${message}\n`;
    logEntry += `\n`;

    while (!logSuccess && retries > 0) {
        try {
            fs.appendFileSync(LOG_PATH, logEntry, 'binary');
            logSuccess = true;
        } catch (logErr) {
            retries--;
            if (retries === 0) console.error("Log Injection Failed permanently:", logErr);
            else await new Promise(r => setTimeout(r, 100)); // Wait 100ms
        }
    }

    // 3. SEND OVER UDP
    return new Promise<NextResponse>((resolve) => {
      client.send(packet, 0, packet.length, PORT, ip, (err) => {
        client.close();
        if (err) {
          resolve(NextResponse.json({ error: err.message }, { status: 500 }));
        } else {
          resolve(NextResponse.json({ success: true }));
        }
      });
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
