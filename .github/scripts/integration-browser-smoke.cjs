const { chromium } = require("playwright");
const fs = require("node:fs");

const siteUrl = process.env.PMS_TEST_SITE_URL;
const appUrl = process.env.GAS_TEST_WEB_APP_URL;
const reportPath = process.env.REPORT_PATH || "integration-browser-report.json";

if (!siteUrl || !appUrl) {
  throw new Error("Both integration site and Apps Script web app URLs are required.");
}
if (!/^https:\/\/script\.google\.com\/macros\/s\//.test(appUrl)) {
  throw new Error("GAS_TEST_WEB_APP_URL must be an HTTPS Apps Script deployment URL.");
}

function safeUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.origin + parsed.pathname;
  } catch {
    return "unavailable";
  }
}

async function inspectPage(browser, label, targetUrl) {
  const page = await browser.newPage();
  const pageErrors = [];
  let responseStatus = null;

  page.on("pageerror", error => pageErrors.push(String(error.message || error).slice(0, 240)));

  try {
    const response = await page.goto(targetUrl, {
      waitUntil: "domcontentloaded",
      timeout: 60000
    });
    responseStatus = response ? response.status() : null;
    await page.waitForTimeout(2500);

    const result = await page.evaluate(() => ({
      title: document.title || "",
      bodyLength: (document.body?.innerText || "").trim().length,
      bodyText: (document.body?.innerText || "").slice(0, 5000)
    }));

    const finalUrl = safeUrl(page.url());
    const authRequired =
      /accounts\.google\.com/i.test(page.url()) ||
      /sign in to continue|choose an account|you need access|request access/i.test(result.bodyText);

    const record = {
      label,
      requestedUrl: safeUrl(targetUrl),
      finalUrl,
      responseStatus,
      title: result.title.slice(0, 200),
      visibleTextLength: result.bodyLength,
      authenticationGateDetected: authRequired,
      uncaughtPageErrorCount: pageErrors.length,
      pageErrors
    };

    if (!responseStatus || responseStatus < 200 || responseStatus >= 400) {
      throw new Error(`${label}: unexpected HTTP status ${responseStatus}`);
    }
    if (authRequired) {
      throw new Error(`${label}: Google authentication or access gate detected; authorized browser access is still required.`);
    }
    if (result.bodyLength < 20) {
      throw new Error(`${label}: page loaded but rendered almost no visible text.`);
    }
    if (pageErrors.length) {
      throw new Error(`${label}: ${pageErrors.length} uncaught browser page error(s) detected.`);
    }

    return record;
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const records = [];
  let failure = null;

  try {
    for (const [label, url] of [
      ["Published Google Site", siteUrl],
      ["Apps Script integration web app", appUrl]
    ]) {
      try {
        records.push(await inspectPage(browser, label, url));
      } catch (error) {
        records.push({ label, failed: true, error: String(error.message || error).slice(0, 500) });
        failure ||= error;
      }
    }
  } finally {
    await browser.close();
  }

  const report = {
    generatedAt: new Date().toISOString(),
    scope: "Integration environment only; read-only navigation smoke test",
    records
  };
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), { mode: 0o600 });
  console.log(JSON.stringify(report, null, 2));

  if (failure) process.exitCode = 1;
})().catch(error => {
  console.error("Browser smoke runner failed:", String(error.message || error));
  process.exitCode = 1;
});
