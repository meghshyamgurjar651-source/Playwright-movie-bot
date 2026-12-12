const express = require('express');
const { chromium } = require('playwright');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('Server is running');
});

app.post('/search', async (req, res) => {
  const { movieName } = req.body || {};

  if (!movieName || typeof movieName !== 'string' || !movieName.trim()) {
    return res.status(400).json({
      success: false,
      message: 'movieName is required'
    });
  }

  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const context = await browser.newContext();
    const page = await context.newPage();

    const searchUrl = `https://vegamoviez.cv/?s=${encodeURIComponent(movieName.trim())}`;
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });

    const resultLink = page.locator('article a, main a, a[href]').first();
    const count = await resultLink.count();

    if (count === 0) {
      return res.json({
        success: false,
        message: 'Link not found'
      });
    }

    const href = await resultLink.getAttribute('href');
    if (!href) {
      return res.json({
        success: false,
        message: 'Link not found'
      });
    }

    const fullUrl = new URL(href, searchUrl).toString();

    return res.json({
      success: true,
      url: fullUrl
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Search failed'
    });
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
})
