import { assertAllowed, looksLikeProtection } from "./public-http.js";

export async function fetchWithPlaywright(url) {
  await assertAllowed(url);
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
    const body = await page.content();
    if (looksLikeProtection(body)) {
      throw new Error("fonte pública exigiu proteção e a coleta parou");
    }
    return {
      url: page.url(),
      status: response?.status() ?? 0,
      body,
      contentType: "text/html",
    };
  } finally {
    await browser.close();
  }
}
