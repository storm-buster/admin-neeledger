const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Simple geocode proxy to OpenStreetMap Nominatim
app.get('/api/geocode', async (req, res) => {
  const q = req.query.q;
  if (!q) return res.status(400).json({ error: 'Missing query parameter q' });

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=10`;
    const r = await fetch(url, {
      headers: { 'User-Agent': 'NeeLedger/0.1 (you@domain.example)' }
    });
    const data = await r.json();
    res.json(data);
  } catch (err) {
    console.error('Geocode error', err);
    res.status(500).json({ error: 'Failed to fetch geocode results' });
  }
});

app.get('/', (req, res) => res.send('NeeLedger server running'));

// Mock XAI endpoint: accepts JSON { codePhrase, fileName } and returns simulated
// liveness verification and tree/carbon metrics. This is deterministic-ish using
// a small hash of the inputs to bias random values for reproducible demo outputs.
app.post('/api/xai', (req, res) => {
  const { codePhrase = '', fileName = '' } = req.body || {};

  // Simple hash -> seed
  const seedStr = (codePhrase + '|' + fileName).toString();
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }

  const rnd = () => {
    // xorshift-ish deterministic pseudorandom from h
    h += 0x6D2B79F5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967295;
  };

  // Simulate liveness sub-scores (movement, lip-sync) and combined liveness score
  const movementScore = Math.max(0, Math.min(1, 0.4 + rnd() * 0.6));
  const lipSyncScore = Math.max(0, Math.min(1, 0.3 + rnd() * 0.7));
  const livenessScore = +(0.5 * movementScore + 0.5 * lipSyncScore).toFixed(3);

  // Authenticity Pass/Fail based on combined metric (threshold 0.7)
  const authenticity = livenessScore >= 0.7 ? 'Pass' : 'Fail';

  // Mock tree & carbon metrics
  const treeCount = Math.round(50 + rnd() * 950); // 50 - 1000
  const canopyCover = +((20 + rnd() * 60).toFixed(1)); // 20% - 80%
  const co2Tonnes = +((treeCount * (0.8 + rnd() * 1.5)).toFixed(2));
  const uncertainty = +(0.05 + rnd() * 0.3).toFixed(3); // 0.05 - 0.35

  // Decision mapping based on livenessScore (confidence)
  let decisionCategory = 'Field Audit';
  if (livenessScore >= 0.95) decisionCategory = 'Auto Pre-approve';
  else if (livenessScore >= 0.7) decisionCategory = 'ACVA Manual Review';

  const payload = {
    treeCount,
    canopyCover,
    co2Tonnes,
    uncertainty,
    liveness: {
      movementScore,
      lipSyncScore,
      livenessScore,
      authenticity
    },
    decisionCategory
  };

  return res.json(payload);
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`NeeLedger server listening on ${port}`));
