const express = require('express');
const gplay = require('google-play-scraper');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Endpoint 1: Search top apps by keyword
app.get('/search', async (req, res) => {
  const keyword = req.query.keyword;
  if (!keyword) return res.status(400).json({ error: 'Keyword required' });

  try {
    const results = await gplay.search({ term: keyword, num: 5, throttle: 10 });
    results.sort((a, b) => b.installs.replace(/[+,]/g,'') - a.installs.replace(/[+,]/g,''));
    const topApps = results.slice(0, 3).map(app => ({
      appName: app.title,
      iconUrl: app.icon,
      downloads: app.installs,
      storeLink: `https://play.google.com/store/apps/details?id=${app.appId}`
    }));
    res.json(topApps);
  } catch (err) {
    console.error(err);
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
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch app metadata' });
  }
});

app.listen(PORT, () => console.log(`Play Store API running on port ${PORT}`));