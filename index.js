const express = require('express');
const { chromium } = require('playwright');

const app = express();
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Server is running');
});

app.post('/search', async (req, res) => {
  const movieName = req.body.movieName;
  if (!movieName) {
    return res.status(400).json({ error: 'Movie name is required' });
  }

  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.goto('https://example.com/?s=' + encodeURIComponent(movieName), {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    });

    const firstLink = await page.locator('a').first().getAttribute('href').catch(() => null);

    await browser.close();

    if (firstLink) {
      res.json({ success: true, url: firstLink });
    } else {
      res.json({ success: false, message: 'Link not found' });
    }
  } catch (err) {
    if (browser) {
      await browser.close().catch(() => {});
    }
    res.status(500).json({ success: false, error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('Server running on port ' + PORT);
})
