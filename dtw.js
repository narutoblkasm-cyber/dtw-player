const https = require('https');
const http = require('http');
const { execSync } = require('child_process');
const CryptoJS = require('crypto-js');

const KEY = CryptoJS.enc.Utf8.parse('7annaba3l_loves_crypto_safe_key!');
const API_HOST = 'carateen.tv';
const BRAND = 'Carateen';

function httpsPost(host, path, headers, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = https.request({ host, path, method: 'POST', headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(data),
      ...headers,
    }}, res => {
      let chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, data: Buffer.concat(chunks).toString() }));
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function httpsGet(url) {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith('https') ? https : http;
    mod.get(url, res => {
      let chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, data: Buffer.concat(chunks).toString() }));
    }).on('error', reject);
  });
}

function decryptResponse(ivHex, dataHex) {
  const decrypted = CryptoJS.AES.decrypt(
    { ciphertext: CryptoJS.enc.Hex.parse(dataHex) },
    KEY,
    { iv: CryptoJS.enc.Hex.parse(ivHex), mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 }
  );
  return JSON.parse(CryptoJS.enc.Utf8.stringify(decrypted));
}

async function getEpisodeLink(episodeId) {
  const res = await httpsPost(API_HOST, '/api/sp/episode/link',
    { [`X-${BRAND}-Client`]: 'web', 'Origin': `https://${API_HOST}` },
    { episodeId, userId: null }
  );
  if (res.status !== 200) throw new Error(`API ${res.status}: ${res.data}`);
  return decryptResponse(...Object.values(JSON.parse(res.data)));
}

async function fetchPlaylists(playlistUrl) {
  const res = await httpsGet(playlistUrl);
  if (res.status !== 200) throw new Error(`Playlist ${res.status}`);
  const lines = res.data.split('\n').map(l => l.trim()).filter(Boolean);
  const base = playlistUrl.substring(0, playlistUrl.lastIndexOf('/') + 1);
  const qualities = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith('#EXT-X-STREAM-INF:')) {
      qualities.push({
        name: lines[i].match(/NAME="([^"]+)"/)?.[1],
        bandwidth: parseInt(lines[i].match(/BANDWIDTH=(\d+)/)?.[1]),
        resolution: lines[i].match(/RESOLUTION=([\dx]+)/)?.[1],
        url: lines[++i].startsWith('http') ? lines[i] : base + lines[i],
      });
    }
  }
  return qualities.sort((a, b) => b.bandwidth - a.bandwidth);
}

function openPlayer(url) {
  const players = [
    { cmd: 'vlc', args: ['--play-and-exit', url] },
    { cmd: 'mpv', args: [url] },
    { cmd: 'ffplay', args: ['-i', url, '-nodisp', '-autoexit'] },
  ];
  for (const p of players) {
    try {
      execSync(`where ${p.cmd} 2>nul || which ${p.cmd} 2>/dev/null`, { stdio: 'ignore' });
      console.log(`\nOpening with ${p.cmd}...`);
      execSync(`"${p.cmd}" ${p.args.map(a => `"${a}"`).join(' ')}`, { stdio: 'inherit' });
      return;
    } catch (_) {}
  }
  console.log('\nNo player found (VLC/MPV/ffplay). Install one or use the URL above.');
}

async function main() {
  const episodeId = process.argv[2];
  if (!episodeId) {
    console.log('Usage: node dtw.js <episodeId> [quality]');
    console.log('  quality: 1080p, 720p, 480p, 270p, or "play" for highest quality');
    process.exit(1);
  }

  console.log(`\n  ◉ Fetching episode ${episodeId}...`);
  const linkData = await getEpisodeLink(episodeId);
  console.log(`  ✓ Link: ${linkData.link}`);
  console.log(`  ✓ Source: ${linkData.source} | Cached: ${linkData.cached}\n`);

  const qualities = await fetchPlaylists(linkData.link);
  const qualityArg = process.argv[3] || 'play';
  const selected = qualityArg === 'play'
    ? qualities[0]
    : qualities.find(q => q.name === qualityArg);

  qualities.forEach(q => {
    const marker = selected && q.name === selected.name ? '▶' : ' ';
    console.log(` ${marker} [${q.name}] ${q.resolution || 'N/A'} @ ${(q.bandwidth / 1e6).toFixed(1)} Mbps`);
  });
  console.log();

  if (selected) {
    console.log(`Selected: ${selected.name}`);
    console.log(`URL: ${selected.url}\n`);
    openPlayer(selected.url);
  }
}

main().catch(e => { console.error('Error:', e.message); process.exit(1); });
