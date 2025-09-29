const { getTime } = require('./tools/time');
const { listTimezones } = require('./tools/listTimezones');

/**
 * JSON-RPC 2.0 over stdio for MCP communication
 */
class StdioRPC {
  constructor() {
    this.buffer = '';
    this.isRunning = true;
    console.error('DEBUG: StdioRPC constructor called');
    this.setupEventHandlers();
  }

  setupEventHandlers() {
    console.error('DEBUG: Setting up event handlers');
    
    // Use raw mode for binary data
    process.stdin.setEncoding('utf8');
    
    // Resume stdin if it's paused
    process.stdin.resume();
    
    process.stdin.on('data', (chunk) => {
      console.error('DEBUG: Received chunk:', JSON.stringify(chunk));
      if (!this.isRunning) return;
      this.buffer += chunk;
      console.error('DEBUG: Buffer now:', JSON.stringify(this.buffer));
      this.processBuffer();
    });

    process.stdin.on('end', () => {
      console.error('DEBUG: stdin ended');
      // Don't exit immediately, wait for potential reconnection
    });

    process.on('SIGINT', () => {
      console.error('DEBUG: SIGINT received, shutting down');
      this.isRunning = false;
      process.exit(0);
    });
    
    process.on('SIGTERM', () => {
      console.error('DEBUG: SIGTERM received, shutting down');
      this.isRunning = false;
      process.exit(0);
    });
    
    // Keep the process alive
    this.keepAlive();
    
    console.error('DEBUG: Event handlers set up successfully');
    // Signal readiness for orchestrators (stderr only)
    console.error('READY');
  }

  keepAlive() {
    // Prevent the process from exiting by keeping the event loop active
    const keepAliveInterval = setInterval(() => {
      if (!this.isRunning) {
        clearInterval(keepAliveInterval);
      }
    }, 1000);
  }

  processBuffer() {
    while (true) {
      // Look for complete message pattern: headers + empty line + body
      const headerEnd = this.buffer.indexOf('\r\n\r\n');
      if (headerEnd === -1) break;

      const headerBlock = this.buffer.substring(0, headerEnd);
      const headers = this.parseHeaders(headerBlock);
      
      if (!headers['content-length']) {
        this.buffer = this.buffer.substring(headerEnd + 4);
        continue;
      }

      const contentLength = parseInt(headers['content-length'], 10);
      const bodyStart = headerEnd + 4;
      
      if (this.buffer.length < bodyStart + contentLength) {
        // Wait for more data
        break;
      }

      const body = this.buffer.substring(bodyStart, bodyStart + contentLength);
      this.buffer = this.buffer.substring(bodyStart + contentLength);
      
      console.error('DEBUG: Processing complete message, body:', body);
      this.handleJsonMessage(body);
    }
  }

  parseHeaders(headerBlock) {
    const headers = {};
    const lines = headerBlock.split('\r\n');
    
    for (const line of lines) {
      const colonIndex = line.indexOf(':');
      if (colonIndex > 0) {
        const key = line.substring(0, colonIndex).trim().toLowerCase();
        const value = line.substring(colonIndex + 1).trim();
        headers[key] = value;
      }
    }
    
    return headers;
  }

  handleJsonMessage(jsonString) {
    try {
      const message = JSON.parse(jsonString);
      console.error('DEBUG: Received message:', message);
      this.handleRequest(message);
    } catch (error) {
      console.error('Error parsing JSON:', error);
    }
  }

  handleRequest(message) {
    const { method, id, params = {} } = message;

    try {
      if (method === 'initialize') {
        this.sendResponse(id, this.getInitializeResponse());
      } else if (method === 'tools/call') {
        this.handleToolCall(id, params);
      } else if (method === 'ping') {
        this.sendResponse(id, { ok: true });
      } else {
        this.sendError(id, -32601, `Method not found: ${method}`);
      }
    } catch (error) {
      this.sendError(id, -32603, `Internal error: ${error.message}`);
    }
  }

  handleToolCall(id, params) {
    const { name, arguments: args = {} } = params;

    if (name === 'time') {
      const result = getTime(args.timezone);
      this.sendResponse(id, result);
    } else if (name === 'list_timezones') {
      const result = listTimezones(args.prefix);
      this.sendResponse(id, result);
    } else {
      this.sendError(id, -32601, `Unknown tool: ${name}`);
    }
  }

  getInitializeResponse() {
    return {
      protocolVersion: '2024-11-05',
      capabilities: {
        tools: {
          time: {
            name: 'time',
            description: 'Get current time for local or specified IANA timezone',
            inputSchema: {
              type: 'object',
              properties: {
                timezone: {
                  type: 'string',
                  description: 'IANA timezone, e.g., Europe/Warsaw. Optional for local.'
                }
              }
            }
          },
          list_timezones: {
            name: 'list_timezones',
            description: 'List available IANA timezones (optionally filtered by prefix)',
            inputSchema: {
              type: 'object',
              properties: {
                prefix: {
                  type: 'string',
                  description: 'Optional case-insensitive prefix to filter zones'
                }
              }
            }
          }
        }
      }
    };
  }

  sendResponse(id, result) {
    const response = {
      jsonrpc: '2.0',
      id,
      result
    };
    this.writeMessage(response);
  }

  sendError(id, code, message) {
    const response = {
      jsonrpc: '2.0',
      id,
      error: {
        code,
        message
      }
    };
    this.writeMessage(response);
  }

  writeMessage(payload) {
    const data = JSON.stringify(payload);
    const message = `Content-Length: ${data.length}\r\n\r\n${data}`;
    console.error('DEBUG: Sending message:', message);
    process.stdout.write(message);
  }

  async serve() {
    console.error('DEBUG: Serve method called, server is running');
    return new Promise((resolve) => {
      // This promise never resolves, keeping the server running
      // The server will be stopped by SIGINT/SIGTERM
      console.error('DEBUG: Server is now running and waiting for messages');
    });
  }
}

module.exports = { StdioRPC };
