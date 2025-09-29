const { StdioRPC } = require('./server');

// Global error handling
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

/**
 * Main entry point for the timezone MCP server
 */
async function runServer() {
  try {
    console.error('DEBUG: Starting timezone MCP server');
    const rpc = new StdioRPC();
    console.error('DEBUG: RPC instance created, starting serve');
    await rpc.serve();
  } catch (error) {
    console.error('Error starting server:', error);
    process.exit(1);
  }
}

// If run directly, start the server
if (require.main === module) {
  runServer();
}

module.exports = { runServer };
