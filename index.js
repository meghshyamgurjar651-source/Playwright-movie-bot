import express from "express";
import { chromium } from "playwright";

const app = express();
app.use(express.json());

async function clickUntilUrlMatches(page, selector, matcherFn, maxAttempts = 8) {
  for (let i = 1; i <= maxAttempts; i++) {
    await page.locator(selector).first().click({ force: true }).catch(() => {});
    await page.waitForTimeout(1500);

    const currentUrl = page.url();
    if (matcherFn(currentUrl)) {
      return currentUrl;
    }

    await page.goBack({ waitUntil: "domcontentloaded" }).catch(() => {});
    await page.waitForTimeout(1200);
  }
  throw new Error("Expected URL nahi mila");
}

async function fastWatchOnlineLoop(page, selector, maxAttempts = 12) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    await page.locator(selector).first().click({ force: true, noWaitAfter: true }).catch(() => {});

    if (attempt === 1) {
      await page.goBack({ waitUntil: "commit" }).catch(() => {});
      continue;
    }

    await page.waitForTimeout(1000);
    const currentUrl = page.url();
    if (currentUrl.includes("https://playdrive.vip/e/")) {
      return currentUrl;
    }

    await page.goBack({ waitUntil: "commit" }).catch(() => {});
  }
  throw new Error("https://playdrive.vip/e/ URL nahi mila");
}

app.post("/search-movie", async (req, res) => {
  const rawInput = (req.body.movieName || req.body.query || req.body.movie || "").trim();
  let browser;

  try {
    const lower = rawInput.toLowerCase();
    let mode = "";
    let movieName = rawInput;

    if (lower.startsWith("boll ")) {
      mode = "boll";
      movieName = rawInput.slice(5).trim();
    } else if (lower.startsWith("holl ")) {
      mode = "holl";
      movieName = rawInput.slice(5).trim();
    } else {
      throw new Error("Prefix 'boll ' ya 'holl ' missing hai");
    }

    const searchUrl =
      mode === "boll"
        ? `https://rogamovies.beauty/search.html?q=${encodeURIComponent(movieName)}`
        : `https://vegamoviez.cv/search.html?q=${encodeURIComponent(movieName)}`;

    const downloadPrefix =
      mode === "boll"
        ? "https://rogamovies.beauty/download"
        : "https://vegamoviez.cv/download";

    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    await page.goto(searchUrl, { waitUntil: "domcontentloaded", timeout: 30000 });

    const firstResultSelector =
      "article a, .post a, .movie-card a, a[href*='movie'], a[href*='download']";
    await clickUntilUrlMatches(
      page,
      firstResultSelector,
      (url) => url.startsWith(downloadPrefix),
      8
    );

    const watchOnlineSelector =
      "a:text-is('WATCH ONLINE'), button:text-is('WATCH ONLINE'), a:has-text(/watch online/i), button:has-text(/watch online/i), a[href*='playdrive']";
    const watchUrl = await fastWatchOnlineLoop(page, watchOnlineSelector, 12);

    res.json({ success: true, watchUrl });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
});

app.listen(process.env.PORT || 3000, () => {
  console.log("Server running");
});
