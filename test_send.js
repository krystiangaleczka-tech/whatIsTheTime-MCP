const { spawn } = require('child_process');

const child = spawn('node', ['src/index.js'], {
  stdio: ['pipe', 'pipe', 'pipe']
});

let stderrOutput = '';
child.stderr.on('data', (data) => {
  const text = data.toString();
  stderrOutput += text;
  console.error('Server stderr:', text);
});

child.stdout.on('data', (data) => {
  console.log('Server response:', data.toString());
});

child.on('close', (code) => {
  console.log('Server exited with code:', code);
  console.log('Full stderr output:', stderrOutput);
});

// Wait a bit for the server to start
setTimeout(() => {
  // Send the message properly
  const message = 'Content-Length: 46\r\n\r\n{"jsonrpc":"2.0","id":1,"method":"initialize"}';
  console.log('Sending message:', JSON.stringify(message));
  
  child.stdin.write(message);
  
  // Wait for response
  setTimeout(() => {
    console.log('Test completed');
    child.kill();
  }, 2000);
}, 100);