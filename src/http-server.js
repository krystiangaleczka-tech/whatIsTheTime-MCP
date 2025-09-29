const http = require('http');
const url = require('url');
const { DateTime } = require('luxon');
const moment = require('moment-timezone');

const PORT = 3090;

function formatTime(zone) {
  try {
    let tz = zone;
    if (!tz) tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!moment.tz.zone(tz)) return null;
    return DateTime.now().setZone(tz).toFormat('HH:mm');
  } catch {
    return null;
  }
}

function handle(req, res) {
  const parsed = url.parse(req.url, true);
  const { pathname, query } = parsed;

  if (req.method === 'GET' && pathname === '/time') {
    const out = formatTime(query.timezone);
    if (!out) {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Invalid timezone');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(out);
    return;
  }

  if (req.method === 'GET' && pathname === '/timezones') {
    const prefix = (query.prefix || '').toString().toLowerCase();
    let zones = moment.tz.names();
    if (prefix) zones = zones.filter(z => z.toLowerCase().startsWith(prefix));
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ count: zones.length, timezones: zones }));
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
}

http.createServer(handle).listen(PORT, () => {
  console.error(`HTTP time server listening on http://localhost:${PORT}`);
});

