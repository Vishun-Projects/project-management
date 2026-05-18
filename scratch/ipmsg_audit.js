const dgram = require('dgram');
const server = dgram.createSocket('udp4');

const PORT = 2425;

console.log('--- IPMsg Security Audit Simulator ---');
console.log(`Listening for IPMsg traffic on UDP port ${PORT}...`);
console.log('Send a test message from your IPMsg client to see what is captured.');
console.log('----------------------------------------');

server.on('error', (err) => {
  console.log(`Server error:\n${err.stack}`);
  if (err.code === 'EADDRINUSE') {
    console.log('ERROR: Port 2425 is already in use by your IPMsg client.');
    console.log('Close IPMsg temporarily to run this sniffer, or run it on a different machine.');
  }
  server.close();
});

server.on('message', (msg, rinfo) => {
  const data = msg.toString();
  const parts = data.split(':');
  
  // IPMsg Packet Format: ver:packet_no:user:host:command:extra
  const version = parts[0];
  const packetNo = parts[1];
  const user = parts[2];
  const host = parts[3];
  const command = parts[4];
  const payload = parts.slice(5).join(':');

  console.log(`\n[!] CAPTURED PACKET from ${rinfo.address}:${rinfo.port}`);
  console.log(`    Identity: ${user} @ ${host}`);
  console.log(`    Command Code: ${command}`);
  
  if (payload) {
    console.log(`    PAYLOAD (Plaintext): "${payload.replace(/\0/g, '')}"`);
  } else {
    console.log('    PAYLOAD: (Empty or Discovery Broadcast)');
  }
  
  // Security Analysis
  const cmdInt = parseInt(command);
  if (cmdInt & 0x00000100) { // IPMSG_ENCRYPTOPT
    console.log('    [SEC] Encryption Flag Detected (RSA). Content might be scrambled if keys were exchanged.');
  } else {
    console.log('    [SEC] WARNING: No encryption flag. This message is 100% readable by anyone on the wire.');
  }
});

server.on('listening', () => {
  const address = server.address();
  console.log(`Simulator active on ${address.address}:${address.port}`);
});

server.bind(PORT);
