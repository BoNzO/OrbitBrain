import { config } from "../config.js";
import { HttpsProxyAgent } from "https-proxy-agent";
import fetch from "node-fetch";
import { execSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";

const CHROME_PATH =
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

export function isChromeAvailable(): boolean {
  return existsSync(CHROME_PATH);
}

/**
 * Usa Puppeteer per connettersi a Chrome e ottenere l'HTML renderizzato.
 * Prima tenta di connettersi a Chrome già in esecuzione su :9222 (remote debugging).
 * Se fallisce, avvia una nuova istanza Chrome headless con --remote-debugging-port.
 * Restituisce null se Chrome non è disponibile o la navigazione fallisce.
 */
export async function fetchViaChrome(url: string): Promise<string | null> {
  if (!isChromeAvailable()) return null;

  const { default: puppeteer } = await import("puppeteer-core");

  // Prova a connettersi a Chrome già in esecuzione con remote debugging
  try {
    const browser = await puppeteer.connect({
      browserURL: "http://127.0.0.1:9222",
      protocolTimeout: 8000,
    });
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "networkidle0", timeout: 20000 });
    const html = await page.evaluate(() => document.documentElement.outerHTML);
    await page.close();
    return html || null;
  } catch {
    // Chrome non in ascolto su :9222 — procedi
  }

  // Avvia Chrome con remote debugging, naviga, ottieni HTML, poi chiudi
  let chromeProcess: ReturnType<typeof spawn> | null = null;
  try {
    chromeProcess = spawn(
      CHROME_PATH,
      [
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu",
        `--remote-debugging-port=9222`,
        "--user-data-dir=/tmp/mirror-chrome-profile",
      ],
      {
        stdio: "ignore",
        detached: true,
      },
    );

    // Attendi che Chrome sia pronto
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("timeout")), 10000);
      const poll = setInterval(async () => {
        try {
          const res = await fetch("http://127.0.0.1:9222/json/version");
          if (res.ok) {
            clearTimeout(timeout);
            clearInterval(poll);
            resolve();
          }
        } catch {
          /* not ready yet */
        }
      }, 500);
    });

    const browser = await puppeteer.connect({
      browserURL: "http://127.0.0.1:9222",
      protocolTimeout: 15000,
    });
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "networkidle0", timeout: 20000 });
    const html = await page.evaluate(() => document.documentElement.outerHTML);
    await browser.close();
    return html || null;
  } catch {
    return null;
  } finally {
    // Pulisci il processo Chrome se avviato da noi
    if (chromeProcess) {
      try {
        process.kill(-chromeProcess.pid!);
      } catch {
        /* already dead */
      }
    }
  }
}

/**
 * Fetch con supporto proxy opzionale.
 * Se HTTP_PROXY o HTTPS_PROXY è configurato in .env, usa il proxy.
 * Se non configurato, usa fetch standard.
 */
export async function fetchWithProxy(
  url: string,
  options: Record<string, unknown> = {},
): Promise<{ text: string; ok: boolean; status: number }> {
  const proxyUrl = config.proxy;
  if (!proxyUrl) {
    const res = await fetch(url, options as any);
    return { text: await res.text(), ok: res.ok, status: res.status };
  }

  const agent = new HttpsProxyAgent(proxyUrl);

  const res = await fetch(url, {
    ...(options as any),
    agent,
  });

  return { text: await res.text(), ok: res.ok, status: res.status };
}
