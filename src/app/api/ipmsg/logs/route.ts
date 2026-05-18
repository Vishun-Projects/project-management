import { NextResponse } from 'next/server';
import fs from 'fs';

const LOG_PATH = 'C:\\Users\\Vishnu.Vishwakarma\\Documents\\ipmsg.log';

export async function GET() {
  try {
    if (!fs.existsSync(LOG_PATH)) {
      return NextResponse.json({ error: 'Log file not found' }, { status: 404 });
    }

    const content = fs.readFileSync(LOG_PATH, 'utf-8');
    const entries = content.split('=====================================');
    
    const parsedLogs: any[] = [];

    entries.forEach(entry => {
      const trimmed = entry.trim();
      if (!trimmed) return;

      const lines = trimmed.split('\n');
      if (lines.length < 2) return;

      const headerMatch = lines[0].match(/(To|From): (.*?) \((.*?)\/(.*?)\/(.*?)\/(.*?)\)/);
      const dateMatch = lines[1].match(/at (.*?) \(/);

      if (headerMatch && dateMatch) {
        // Parse content: search for (files) lines or everything after the first separator
        const fileLines = lines.filter(l => l.trim().startsWith('(files)'));
        
        const separatorIndex = trimmed.indexOf('-------------------------------------');
        let textContent = "";
        if (separatorIndex !== -1) {
            textContent = trimmed.substring(separatorIndex + 37).trim();
        }

        // Merge text and files
        const fullContent = [...fileLines.map(f => f.trim()), textContent].filter(Boolean).join('\n');

        parsedLogs.push({
          direction: headerMatch[1],
          senderName: headerMatch[2].trim(),
          group: headerMatch[3],
          pcName: headerMatch[4],
          ip: headerMatch[5],
          account: headerMatch[6],
          date: dateMatch[1],
          content: fullContent,
          timestamp: new Date(dateMatch[1]).getTime() || Date.now()
        });
      }
    });

    parsedLogs.sort((a, b) => b.timestamp - a.timestamp);
    return NextResponse.json({ logs: parsedLogs });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
