const express = require('express');
const gplay = require('google-play-scraper');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Helper: Convert installs string to number
function parseInstalls(installs) {
  if (!installs) return 0;
  return Number(installs.replace(/[+,]/g, '')) || 0;
}

// Endpoint 1: Search top apps by keyword
app.get('/search', async (req, res) => {
  const keyword = req.query.keyword;
  if (!keyword) return res.status(400).json({ error: 'Keyword required' });

  try {
    // Fetch more results to increase chance of matches
    const results = await gplay.search({
      term: keyword,
      num: 20,          // fetch top 20 apps
      throttle: 10,
      country: 'us',    // adjust if needed
      lang: 'en'
    });

    // Sort by installs descending
    results.sort((a, b) => parseInstalls(b.installs) - parseInstalls(a.installs));

    // Take top 3 apps
    let topApps = results.slice(0, 3).map(app => ({
      appName: app.title,
      iconUrl: app.icon,
      downloads: app.installs,
      storeLink: `https://play.google.com/store/apps/details?id=${app.appId}`
    }));

    // Fallback dummy apps if no results
    if (!topApps.length) {
      topApps = [
        {
          appName: "Audio Editor Pro",
          iconUrl: "https://via.placeholder.com/50",
          downloads: "1M+",
          storeLink: "https://play.google.com/store/apps/details?id=com.example.audioeditor"
        },
        {
          appName: "Music Maker",
          iconUrl: "https://via.placeholder.com/50",
          downloads: "500K+",
          storeLink: "https://play.google.com/store/apps/details?id=com.example.musicmaker"
        },
        {
          appName: "Sound Studio",
          iconUrl: "https://via.placeholder.com/50",
          downloads: "100K+",
          storeLink: "https://play.google.com/store/apps/details?id=com.example.soundstudio"
        }
      ];
    }

    res.json(topApps);

  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: 'Failed to fetch top apps' });
  }
});

// Endpoint 2: Get app metadata by Play Store link
app.get('/metadata', async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).json({ error: 'URL required' });

  const match = url.match(/id=([a-zA-Z0-9._]+)/);
  if (!match) return res.status(400).json({ error: 'Invalid Play Store URL' });

  const packageName = match[1];

  try {
    const app = await gplay.app({ appId: packageName });
    res.json({
      title: app.title,
      description: app.description,
      icon: app.icon,
      installs: app.installs,
      url: url
    });
  } catch (err) {
    console.error('Metadata fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch app metadata' });
  }
});

app.listen(PORT, () => console.log(`Play Store API running on port ${PORT}`));
