const { StdioRPC } = require('./src/server');

// Test the server directly
const rpc = new StdioRPC();

// Simulate receiving a message
rpc.handleJsonMessage('{"jsonrpc":"2.0","id":1,"method":"initialize"}');

// Keep the process alive
setTimeout(() => {
  console.log('Test completed');
  process.exit(0);
}, 1000);