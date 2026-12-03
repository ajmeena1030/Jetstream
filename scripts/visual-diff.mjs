import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { resolve } from "node:path";

const route = process.env.DIFF_ROUTE || "/";
const baseUrl = process.env.DIFF_BASE_URL || "http://127.0.0.1:4321";
const viewports = [375, 768, 1280, 1440];
const browser = await chromium.launch({ headless: true });
await mkdir("artifacts/diff", { recursive: true });
let failed = false;

for (const width of viewports) {
  const page = await browser.newPage({ viewport: { width, height: 1000 }, deviceScaleFactor: 1 });
  await page.goto(new URL(route, baseUrl).toString(), { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}" });
  await page.evaluate(async () => {
    await document.fonts.ready;
    document.querySelectorAll("video").forEach((el) => el.pause());
    document.querySelectorAll("[data-carousel]").forEach((el) => el.setAttribute("data-active-index", "0"));
  });
  const actualPath = resolve(`artifacts/diff/${width}.png`);
  await page.screenshot({ path: actualPath, fullPage: true });
  const boardPath = resolve(`design${route === "/" ? "/home" : route}/${width}.png`);
  try {
    const actual = PNG.sync.read(await readFile(actualPath));
    const expected = PNG.sync.read(await readFile(boardPath));
    const output = new PNG({ width: expected.width, height: expected.height });
    const diff = pixelmatch(expected.data, actual.data, output.data, expected.width, expected.height, { threshold: 0.1 });
    const ratio = diff / (expected.width * expected.height);
    await writeFile(resolve(`artifacts/diff/${width}-diff.png`), PNG.sync.write(output));
    console.log(`${width}px: ${(ratio * 100).toFixed(2)}% differing pixels`);
    if (ratio > Number(process.env.DIFF_THRESHOLD || 0.02)) failed = true;
  } catch (error) {
    console.warn(`No readable board export at ${boardPath}: ${error.message}`);
    failed = true;
  }
  await page.close();
}
await browser.close();
if (failed) process.exit(1);
