const express = require('express');
const https = require('https');
const http = require('http');
const path = require('path');
const { URL } = require('url');
const CryptoJS = require('crypto-js');

const KEY = CryptoJS.enc.Utf8.parse('7annaba3l_loves_crypto_safe_key!');

function httpsGetJson(host, path, method, headers, body) {
  return new Promise((resolve, reject) => {
    const opts = { hostname: host, path, method, headers: { ...headers } };
    if (body) {
      opts.headers['Content-Type'] = 'application/json';
      opts.headers['Content-Length'] = Buffer.byteLength(body);
    }
    const req = https.request(opts, res => {
      let chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const data = Buffer.concat(chunks).toString();
        if (res.statusCode !== 200) reject(new Error(`${method} ${path} → ${res.statusCode}: ${data.slice(0, 100)}`));
        else resolve(JSON.parse(data));
      });
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

function fetchRaw(url) {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith('https') ? https : http;
    mod.get(url, res => {
      let chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, data: Buffer.concat(chunks) }));
    }).on('error', reject);
  });
}

function decrypt(ivHex, dataHex) {
  return CryptoJS.enc.Utf8.stringify(CryptoJS.AES.decrypt(
    { ciphertext: CryptoJS.enc.Hex.parse(dataHex) },
    KEY,
    { iv: CryptoJS.enc.Hex.parse(ivHex), mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 }
  ));
}

async function getEpisodeLink(episodeId) {
  const body = JSON.stringify({ episodeId, userId: null });
  const json = await httpsGetJson('carateen.tv', '/api/sp/episode/link', 'POST',
    { 'X-Carateen-Client': 'web', 'Origin': 'https://carateen.tv' }, body);
  return JSON.parse(decrypt(json.iv, json.encryptedData));
}

async function getEpisodes(showId) {
  const json = await httpsGetJson('carateen.tv', '/api/sp/episodes?id=' + showId, 'GET',
    { 'X-Carateen-Client': 'web', 'Origin': 'https://carateen.tv' });
  return JSON.parse(decrypt(json.iv, json.encryptedData));
}

const app = express();

app.get('/api/episodes', async (req, res) => {
  try {
    const list = await getEpisodes(req.query.showId || 1257);
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/episode/:id', async (req, res) => {
  try {
    const data = await getEpisodeLink(req.params.id);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/playlist/:id', async (req, res) => {
  try {
    const data = await getEpisodeLink(req.params.id);
    const raw = await fetchRaw(data.link);
    const base = data.link.substring(0, data.link.lastIndexOf('/') + 1);
    // Rewrite URLs in the playlist to go through proxy
    let text = raw.data.toString();
    text = text.replace(/^([^#\n][^\n]*)$/gm, m => {
      if (m.startsWith('http')) return '/hls-proxy?url=' + encodeURIComponent(m);
      return '/hls-proxy?url=' + encodeURIComponent(base + m);
    });
    res.type('application/vnd.apple.mpegurl').send(text);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/hls-proxy', async (req, res) => {
  try {
    const url = decodeURIComponent(req.query.url);
    if (!url.startsWith('http')) return res.status(400).send('Invalid URL');

    const raw = await fetchRaw(url);
    const isM3u8 = url.endsWith('.m3u8') || raw.data.toString().startsWith('#EXTM3U');

    if (isM3u8 && raw.status === 200) {
      const base = url.substring(0, url.lastIndexOf('/') + 1);
      let text = raw.data.toString();
      text = text.replace(/^([^#\n][^\n]*)$/gm, m => {
        if (m.startsWith('http')) return '/hls-proxy?url=' + encodeURIComponent(m);
        return '/hls-proxy?url=' + encodeURIComponent(base + m);
      });
      res.type('application/vnd.apple.mpegurl').send(text);
    } else {
      const headers = { ...raw.headers, 'access-control-allow-origin': '*', 'content-type': 'video/MP2T' };
      res.writeHead(raw.status, headers);
      res.end(raw.data);
    }
  } catch (e) {
    res.status(500).send(e.message);
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n  DTW Player running at http://localhost:${PORT}`);
  console.log(`  Open in your browser to play episodes.\n`);
});
