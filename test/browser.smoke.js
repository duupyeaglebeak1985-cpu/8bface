const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));

  await page.goto("file://" + path.resolve(__dirname, "..", "index.html"));
  await page.waitForFunction(
    () => window.CascadeMask && document.querySelectorAll("#emotion option").length > 1
  );

  const optionCount = await page.locator("#emotion option").count();
  assert.strictEqual(optionCount, 9, "emotion menu has auto + 8 presets");

  await page.waitForTimeout(400);
  const nonBlank = await page.evaluate(() => {
    const c = document.getElementById("face");
    const data = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > 12 || data[i + 1] > 12 || data[i + 2] > 12) count++;
    }
    return count;
  });
  assert.ok(nonBlank > 1000, "canvas has rendered pixels, got " + nonBlank);

  const api = await page.evaluate(() => {
    const result = {};
    window.CascadeMask.setEmotion("sad");
    result.sadStatus = document.getElementById("status").textContent;
    window.CascadeMask.speak("I am afraid of the storm", "__proto__");
    result.bogusStatus = document.getElementById("status").textContent;
    window.CascadeMask.speak("hello", "angry");
    result.angryStatus = document.getElementById("status").textContent;
    window.CascadeMask.stop();
    result.stopStatus = document.getElementById("status").textContent;
    result.audioDefaultOff = document.getElementById("audio").checked === false;
    return result;
  });
  assert.ok(api.sadStatus.includes("sad"), "setEmotion updates the mood");
  assert.ok(api.bogusStatus.includes("neutral"), "bogus hint falls back to neutral");
  assert.ok(api.angryStatus.includes("angry"), "valid hint is applied");
  assert.ok(api.stopStatus.includes("idle"), "stop returns to idle");
  assert.ok(api.audioDefaultOff, "voice audio is off by default");

  await page.evaluate(() => window.CascadeMask.setEmotion("wonder"));
  await page.waitForTimeout(600);
  const shot = path.resolve(__dirname, "..", "docs", "cascade-mask.png");
  fs.mkdirSync(path.dirname(shot), { recursive: true });
  await page.locator("#face").screenshot({ path: shot });

  assert.deepStrictEqual(errors, [], "no page errors: " + errors.join("; "));
  await browser.close();
  console.log(
    "browser smoke passed: options=" +
      optionCount +
      " nonBlankPixels=" +
      nonBlank +
      " screenshot=" +
      shot
  );
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
