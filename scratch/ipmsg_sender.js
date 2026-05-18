const dgram = require('dgram');

const PORT = 2425;
const VERSION = '1';
const COMMAND_SEND = 32; // IPMSG_SENDMSG

function sendMessage(targetIp, content) {
  const client = dgram.createSocket('udp4');
  const packetNo = Math.floor(Date.now() / 1000);
  const user = 'Vishnu.Vishwakarma';
  const host = 'VISHNUV-PC';
  
  const packet = `${VERSION}:${packetNo}:${user}:${host}:${COMMAND_SEND}:${content}`;
  
  client.send(packet, PORT, targetIp, (err) => {
    if (err) {
      console.error(`[SENDER] Error: ${err.message}`);
    } else {
      console.log(`[SENDER] Message sent to ${targetIp}: "${content}"`);
    }
    client.close();
  });
}

// Usage: node ipmsg_sender.js <target_ip> <message>
const [,, target, ...msgParts] = process.argv;
if (target && msgParts.length > 0) {
  sendMessage(target, msgParts.join(' '));
} else {
  console.log('Usage: node scratch/ipmsg_sender.js <target_ip> <message>');
}
