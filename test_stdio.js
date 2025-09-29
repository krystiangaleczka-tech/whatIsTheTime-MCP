// Test stdio directly
console.log('Starting server test...');

const { StdioRPC } = require('./src/server');
const rpc = new StdioRPC();

// Simulate the exact data that should be received
const testData = 'Content-Length: 46\r\n\r\n{"jsonrpc":"2.0","id":1,"method":"initialize"}';
console.log('Simulating data:', testData);

// Manually call the data handler
rpc.buffer = testData;
rpc.processBuffer();

// Keep the process alive
setTimeout(() => {
  console.log('Test completed successfully');
  process.exit(0);
}, 2000);