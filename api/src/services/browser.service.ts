import { execSync } from "node:child_process";
import { existsSync } from "node:fs";

const LIGHTPANDA_BIN = "lightpanda";

export function isBrowserAvailable(): boolean {
  try {
    execSync(`which ${LIGHTPANDA_BIN} 2>/dev/null`, {
      encoding: "utf-8",
      timeout: 2000,
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Usa lightpanda-browser per ottenere l'HTML renderizzato di una pagina JS-heavy.
 * lightpanda è un headless browser leggero (Zig) che esegue JavaScript.
 * Installazione: brew install lightpanda
 *                o: curl -fsSL https://lightpanda.io/install | sh
 *
 * Se non installato, restituisce null (fallback silenzioso).
 */
export function fetchRenderedHtml(url: string): string | null {
  if (!existsSync(LIGHTPANDA_BIN)) {
    try {
      execSync(`which ${LIGHTPANDA_BIN} 2>/dev/null`, {
        encoding: "utf-8",
        timeout: 2000,
      });
    } catch {
      return null;
    }
  }

  try {
    const result = execSync(
      `${LIGHTPANDA_BIN} --eval "document.documentElement.outerHTML" "${url}" 2>/dev/null`,
      { encoding: "utf-8", timeout: 20000, maxBuffer: 5 * 1024 * 1024 },
    );
    return result || null;
  } catch {
    return null;
  }
}
