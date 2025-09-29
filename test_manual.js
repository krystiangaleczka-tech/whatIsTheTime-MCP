const { spawn } = require('child_process');

// Test the MCP server manually
const child = spawn('node', ['src/index.js'], {
  stdio: ['pipe', 'pipe', 'pipe']
});

child.stderr.on('data', (data) => {
  console.error('Server stderr:', data.toString());
});

child.stdout.on('data', (data) => {
  console.log('Server stdout:', data.toString());
});

child.on('close', (code) => {
  console.log('Server exited with code:', code);
});

// Send a test message
const testMessage = 'Content-Length: 46\r\n\r\n{"jsonrpc":"2.0","id":1,"method":"initialize"}';
console.log('Sending:', testMessage);
child.stdin.write(testMessage);

// Close stdin after sending
child.stdin.end();