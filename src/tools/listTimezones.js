const moment = require('moment-timezone');
const http = require('http');

function httpGet(path) {
  const url = `http://localhost:3090${path}`;
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) return resolve(data);
        reject(new Error(`HTTP ${res.statusCode}: ${data}`));
      });
    });
    req.on('error', reject);
    req.setTimeout(2000, () => {
      req.destroy(new Error('HTTP timeout'));
    });
  });
}

/**
 * List available IANA timezones, optionally filtered by prefix
 * @param {string} prefix - Optional case-insensitive prefix to filter zones
 * @returns {Object} MCP response with timezone list
 */
async function listTimezones(prefix) {
  try {
    const q = prefix ? `?prefix=${encodeURIComponent(prefix)}` : '';
    const raw = await httpGet(`/timezones${q}`);
    return {
      content: [
        {
          type: 'text',
          text: raw
        }
      ]
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            error: 'Failed to list timezones',
            message: error.message,
            hint: 'Ensure HTTP server is running: npm run http'
          })
        }
      ]
    };
  }
}

module.exports = { listTimezones };
