import express from 'express';
import fetch from 'node-fetch';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns/promises';
import net from 'net';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// Vulnerable endpoint: fetches arbitrary URL server-side without validation
app.get('/fetch', async (req, res) => {
  const url = req.query.url;
  if (!url) {
    return res.status(400).json({ error: 'Missing url parameter' });
  }
  try {
    const response = await fetch(url, { redirect: 'manual' });
    const contentType = response.headers.get('content-type') || 'text/plain';
    const text = await response.text();
    res.set('x-demo-endpoint', 'vulnerable');
    res.type(contentType).status(response.status).send(text);
  } catch (err) {
    res.status(500).json({ error: 'Request failed', details: String(err) });
  }
});

// Helper: determine if an IP is private or loopback/link-local
function isPrivateIp(ip) {
  if (!ip || !net.isIP(ip)) return false;
  const parts = ip.split('.').map(Number);
  // 127.0.0.0/8 loopback
  if (parts[0] === 127) return true;
  // 10.0.0.0/8
  if (parts[0] === 10) return true;
  // 172.16.0.0/12
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  // 192.168.0.0/16
  if (parts[0] === 192 && parts[1] === 168) return true;
  // 169.254.0.0/16 link-local
  if (parts[0] === 169 && parts[1] === 254) return true;
  // 0.0.0.0/8
  if (parts[0] === 0) return true;
  // IPv6 loopback ::1
  if (ip === '::1') return true;
  return false;
}

// Safer endpoint: validates URL scheme, host, and DNS resolution against an allowlist
app.get('/fetch-safe', async (req, res) => {
  const rawUrl = req.query.url;
  if (!rawUrl) return res.status(400).json({ error: 'Missing url parameter' });

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return res.status(400).json({ error: 'Invalid URL' });
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return res.status(400).json({ error: 'Only http/https allowed' });
  }

  // Strict allowlist of hostnames and ports for the demo
  const ALLOWLIST = new Set([
    'example.com:80',
    'example.com:443',
    'httpbin.org:80',
    'httpbin.org:443',
  ]);
  const effectivePort = parsed.port || (parsed.protocol === 'https:' ? '443' : '80');
  const hostPort = `${parsed.hostname}:${effectivePort}`;
  if (!ALLOWLIST.has(hostPort)) {
    return res.status(403).json({ error: 'Destination not allowed' });
  }

  try {
    const addresses = await dns.lookup(parsed.hostname, { all: true });
    if (addresses.some(a => isPrivateIp(a.address))) {
      return res.status(403).json({ error: 'Private IP blocked' });
    }
  } catch (e) {
    return res.status(400).json({ error: 'DNS resolution failed' });
  }

  try {
    const response = await fetch(parsed.toString(), { redirect: 'error' });
    const contentType = response.headers.get('content-type') || 'text/plain';
    const text = await response.text();
    res.set('x-demo-endpoint', 'safe');
    res.type(contentType).status(response.status).send(text);
  } catch (err) {
    res.status(502).json({ error: 'Upstream fetch failed', details: String(err) });
  }
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Demo server listening on http://localhost:${PORT}`);
});


