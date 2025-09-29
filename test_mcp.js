const { spawn } = require('child_process');

function send(messageObj) {
  const payload = JSON.stringify(messageObj);
  const framed = `Content-Length: ${Buffer.byteLength(payload)}\r\n\r\n${payload}`;
  proc.stdin.write(framed);
}

const proc = spawn(process.execPath, ['src/index.js'], {
  stdio: ['pipe', 'pipe', 'pipe']
});

let stdoutBuf = '';
let stderrBuf = '';

proc.stdout.setEncoding('utf8');
proc.stderr.setEncoding('utf8');

proc.stdout.on('data', (chunk) => {
  stdoutBuf += chunk;
  process.stdout.write(chunk);
});

proc.stderr.on('data', (chunk) => {
  stderrBuf += chunk;
  process.stderr.write(chunk);
});

proc.on('exit', (code) => {
  console.log(`\nServer exited with code: ${code}`);
  if (code !== 0) {
    process.exitCode = 1;
  }
});

// Send initialize, then ping, then exit gracefully
setTimeout(() => {
  send({ jsonrpc: '2.0', id: 1, method: 'initialize' });
}, 50);

setTimeout(() => {
  send({ jsonrpc: '2.0', id: 2, method: 'ping' });
}, 150);

setTimeout(() => {
  // Give a moment to process then kill
  proc.kill('SIGTERM');
}, 600);

