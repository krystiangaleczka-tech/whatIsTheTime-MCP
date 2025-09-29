const { spawn } = require('child_process');

function frame(obj) {
  const data = JSON.stringify(obj);
  return `Content-Length: ${Buffer.byteLength(data)}\r\n\r\n${data}`;
}

function run() {
  return new Promise((resolve) => {
    const proc = spawn(process.execPath, ['src/index.js'], { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';

    proc.stdout.setEncoding('utf8');
    proc.stderr.setEncoding('utf8');

    proc.stdout.on('data', (c) => { stdout += c; });
    proc.stderr.on('data', (c) => { stderr += c; });

    // sequence: initialize -> time (local) -> time (Europe/Warsaw) -> list_timezones(prefix: "Europe/")
    setTimeout(() => proc.stdin.write(frame({ jsonrpc: '2.0', id: 1, method: 'initialize' })), 50);
    setTimeout(() => proc.stdin.write(frame({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'time', arguments: {} } })), 150);
    setTimeout(() => proc.stdin.write(frame({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'time', arguments: { timezone: 'Europe/Warsaw' } } })), 250);
    setTimeout(() => proc.stdin.write(frame({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'list_timezones', arguments: { prefix: 'Europe/' } } })), 350);

    setTimeout(() => {
      // Parse framed stdout and pretty print JSON per message
      const messages = [];
      let buf = stdout;
      while (true) {
        const headerEnd = buf.indexOf('\r\n\r\n');
        if (headerEnd === -1) break;
        const headerBlock = buf.slice(0, headerEnd);
        const headers = {};
        for (const line of headerBlock.split('\r\n')) {
          const i = line.indexOf(':');
          if (i > 0) headers[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
        }
        const len = parseInt(headers['content-length'] || '0', 10);
        const bodyStart = headerEnd + 4;
        if (buf.length < bodyStart + len) break;
        const body = buf.slice(bodyStart, bodyStart + len);
        buf = buf.slice(bodyStart + len);
        try { messages.push(JSON.parse(body)); } catch { /* ignore */ }
      }

      const byId = new Map();
      for (const m of messages) {
        if (!m || typeof m !== 'object') continue;
        // Deep-clone so we can safely modify for pretty output
        const clone = JSON.parse(JSON.stringify(m));
        // If result.content[*].text contains JSON, parse it
        try {
          const content = clone?.result?.content;
          if (Array.isArray(content)) {
            for (const item of content) {
              if (item && typeof item.text === 'string') {
                const t = item.text.trim();
                if ((t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']'))) {
                  try { item.text = JSON.parse(t); } catch { /* ignore parse errors */ }
                }
              }
            }
          }
        } catch { /* ignore */ }
        byId.set(clone.id, clone);
      }

      console.log('\n--- Parsed Responses ---');
      const ids = Array.from(byId.keys()).sort((a,b)=>a-b);
      for (const id of ids) {
        console.log(`id=${id}:`);
        console.log(JSON.stringify(byId.get(id), null, 2));
      }

      proc.kill('SIGTERM');
    }, 900);

    proc.on('exit', (code) => {
      console.log('--- STDERR (debug) ---');
      process.stdout.write(stderr);
      console.log('\n--- STDOUT (framed) ---');
      process.stdout.write(stdout);
      console.log(`\nExit code: ${code}`);
      resolve(code === 0);
    });
  });
}

run().then((ok) => process.exitCode = ok ? 0 : 1);
