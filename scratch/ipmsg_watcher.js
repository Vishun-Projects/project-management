const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const OUTPUT_FILE = path.join(__dirname, '../public/data/ipmsg_peers.json');
const LOG_PATH = 'C:\\Users\\Vishnu.Vishwakarma\\Documents\\ipmsg.log';

function getSystemState() {
    const metaMap = new Map();
    const activeIps = new Set();
    try {
        // GHOST MODE: 100% Passive Registry Analysis
        const fullOutput = execSync('reg query "HKCU\\Software\\HSTools\\IPMsgEng" /s').toString();
        
        // Find every REG_BINARY line in the entire registry dump
        const lines = fullOutput.split('\n');
        lines.forEach(line => {
            if (line.includes('REG_BINARY')) {
                const hex = line.split('REG_BINARY')[1]?.trim();
                if (hex && hex.length > 20) {
                    try {
                        const decoded = Buffer.from(hex, 'hex').toString('utf8');
                        
                        // Extract IP Address (Look for AD:c:10.x.x.x)
                        const ipMatch = decoded.match(/AD:c:(.*?):/);
                        const ip = ipMatch ? ipMatch[1] : decoded.match(/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/)?.[0];
                        
                        // Extract NickName (Look for NK:d:Name)
                        const nickName = decoded.match(/NK:d:(.*?):/)?.[1];
                        
                        // Extract GroupName (Look for GP:d:Group)
                        const groupName = decoded.match(/GP:d:(.*?):/)?.[1];

                        if (ip) {
                            activeIps.add(ip);
                            metaMap.set(ip, {
                                name: (nickName || ip).trim(),
                                group: (groupName || "Office").trim(),
                                status: 'online'
                            });
                        }
                    } catch (e) {}
                }
            }
        });
    } catch (e) {}
    return { activeIps, metaMap };
}

function parseLogsForMetadata() {
    if (!fs.existsSync(LOG_PATH)) return new Map();
    const content = fs.readFileSync(LOG_PATH, 'binary');
    const metaMap = new Map();
    const regex = /(To|From): (.*?) \((.*?)\/(.*?)\/(.*?)\//g;
    let match;
    while ((match = regex.exec(content)) !== null) {
        const [_, dir, name, group, pc, ip] = match;
        metaMap.set(ip, { name: name.trim(), group: group.trim() });
    }
    return metaMap;
}

function syncPeers() {
    const { activeIps, metaMap: liveMeta } = getSystemState();
    const logMeta = parseLogsForMetadata();
    
    // Combine all seen IPs
    const allKnownIps = new Set([...activeIps, ...logMeta.keys()]);
    
    const peers = Array.from(allKnownIps).map(ip => {
        const l = logMeta.get(ip);
        const d = liveMeta.get(ip);
        
        return {
            ip,
            name: d?.name || l?.name || ip,
            group: d?.group || l?.group || "Network Peer",
            hasHistory: !!l,
            status: d ? 'online' : 'offline',
            type: 'peer'
        };
    });

    peers.sort((a, b) => {
        if (a.status === 'online' && b.status !== 'online') return -1;
        if (a.status !== 'online' && b.status === 'online') return 1;
        return a.name.localeCompare(b.name);
    });

    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(peers, null, 2));
    console.log(`[WATCHER] Active: ${activeIps.size} (Matches IPMsg), Archived: ${logMeta.size}`);
}

setInterval(syncPeers, 5000);
syncPeers();
