import { config } from "../config.js";
import { HttpsProxyAgent } from "https-proxy-agent";
import fetch from "node-fetch";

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
