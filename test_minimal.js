console.log('Starting minimal server test...');

// Test if the server starts at all
const { spawn } = require('child_process');

const child = spawn('node', ['-e', 'console.log("Server started"); setTimeout(() => {}, 5000);'], {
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

setTimeout(() => {
  console.log('Killing server after 2 seconds');
  child.kill();
}, 2000);