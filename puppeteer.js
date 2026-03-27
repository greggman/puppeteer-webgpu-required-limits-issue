#!/usr/bin/env node

import process from  'node:process';
import puppeteer from  'puppeteer';
import path from  'node:path';
import fs from 'node:fs';
import express from 'express';
import url from 'node:url';
const app = express();
const port = 3000;
const __dirname = path.dirname(url.fileURLToPath(import.meta.url));  // eslint-disable-line

app.use(express.static(__dirname));
const server = app.listen(port, (err) => {
  if (err) {
    console.error('Error starting server:', err);
    // eslint-disable-next-line no-process-exit
    process.exit(1);
  }
  console.log(`Example app listening on port ${port} in ${__dirname}`);
  test(port);
});

function makePromiseInfo() {
  const info = {};
  const promise = new Promise((resolve, reject) => {
    Object.assign(info, {resolve, reject});
  });
  info.promise = promise;
  return info;
}

const exampleInjectJS = fs.readFileSync('example-inject.js', {encoding: 'utf-8'});

async function test(port) {
  let totalFailures = 0;
  const browser = await puppeteer.launch();
  const page = await browser.newPage();

  page.on('console', async e => {
    const args = await Promise.all(e.args().map(a => a.jsonValue()));
    console.log(...args);
  });

  page.on('pageerror', (err) => {
    console.error('Page error:', err);
    ++totalFailures;
  });

  page.on('requestfailed', (request) => {
    console.error(`Request failed: ${request.url()} - ${request.failure().errorText}`);
    ++totalFailures;
  });

  page.on('error', (err) => {
    console.error('The target browser process crashed:', err);
    ++totalFailures;
  });

  let waitingPromiseInfo;

  page.on('domcontentloaded', async () => {
    const failures = await page.evaluate(() => {
      return window.testsPromiseInfo.promise;
    });

    totalFailures += failures;

    waitingPromiseInfo.resolve();
  });

  const testPages = [
    {
      url: `http://localhost:${port}/wireframe.html`,
      js: exampleInjectJS,
    }
  ];

  for (const {url, js} of testPages) {
    waitingPromiseInfo = makePromiseInfo();
    console.log(`===== [ ${url} ] =====`);
    const id = js
      ? await page.evaluateOnNewDocument(js)
      : undefined;
    const res = await page.goto(url);
    if (!res || !res.ok()) {
      console.error(`Failed to load ${url}: ${res ? res.status() : 'no response'}`);
      totalFailures++;
      continue;
    }
    await page.waitForNetworkIdle();
    if (js) {
      await page.evaluate(() => {
        setTimeout(() => {
          window.testsPromiseInfo.resolve(0);
        }, 10);
      });
    }
    await waitingPromiseInfo.promise;
    if (js) {
      await page.removeScriptToEvaluateOnNewDocument(id.identifier);
    }
  }

  await browser.close();
  server.close();

  process.exit(totalFailures ? 1 : 0);  // eslint-disable-line
}
