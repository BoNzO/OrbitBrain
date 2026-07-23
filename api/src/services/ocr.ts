import { log } from "./logger.js";

let _ready = false;

async function getTesseract(): Promise<typeof import("tesseract.js")> {
  const mod = await import("tesseract.js");
  return mod;
}

export async function initOcr(): Promise<void> {
  if (_ready) return;
  log.info("OCR: Caricamento Tesseract.js e download lingua...");
  try {
    const Tesseract = await getTesseract();
    // Forza il download del traineddata con un riconoscimento fittizio
    await Tesseract.recognize(
      Buffer.from("test image data for initialization", "utf-8"),
      "ita+eng",
      { logger: () => {} },
    );
    _ready = true;
    log.info("OCR: Pronto");
  } catch (err) {
    log.error("OCR: Inizializzazione fallita", err);
  }
}

export async function ocrExtractText(base64Data: string): Promise<string | null> {
  try {
    const Tesseract = await getTesseract();
    const imageBuffer = Buffer.from(base64Data, "base64");
    if (imageBuffer.length === 0) {
      log.warn("OCR: Buffer immagine vuoto");
      return null;
    }

    log.info(`OCR: Riconoscimento in corso (${Math.round(imageBuffer.length / 1024)} KB)...`);
    const { data } = await Tesseract.recognize(imageBuffer, "ita+eng", {
      logger: (m: { status: string; progress: number }) => {
        if (m.progress > 0 && m.progress < 1) {
          log.info(`OCR: ${m.status} ${Math.round(m.progress * 100)}%`);
        }
      },
    });
    const text = data.text.trim();
    log.info(`OCR: Estratti ${text.length} caratteri`);
    return text.length > 5 ? text : null;
  } catch (err) {
    log.error("OCR: Riconoscimento fallito", err);
    return null;
  }
}
