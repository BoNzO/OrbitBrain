import { log } from "./logger.js";

let _ready = false;
let _ocr: typeof import("tesseract.js") | null = null;

export async function initOcr(): Promise<void> {
  if (_ready) return;
  log.info("OCR: Caricamento Tesseract.js...");
  try {
    _ocr = await import("tesseract.js");
    // Forza il download dei dati lingua
    log.info("OCR: Download lingua italiana...");
    await _ocr.recognize(Buffer.from("test", "utf-8"), "ita+eng", {
      logger: () => {},
    });
    _ready = true;
    log.info("OCR: Pronto");
  } catch (err) {
    log.error("OCR: Inizializzazione fallita", err);
  }
}

export async function ocrExtractText(
  base64Data: string,
): Promise<string | null> {
  if (!_ready || !_ocr) {
    log.warn("OCR: Non disponibile, avvio inizializzazione...");
    try {
      if (!_ocr) _ocr = await import("tesseract.js");
      _ready = true;
    } catch (err) {
      log.error("OCR: Import fallito", err);
      return null;
    }
  }

  try {
    const imageBuffer = Buffer.from(base64Data, "base64");
    if (imageBuffer.length === 0) {
      log.warn("OCR: Buffer immagine vuoto");
      return null;
    }

    log.info(
      `OCR: Riconoscimento in corso (${Math.round(imageBuffer.length / 1024)} KB)...`,
    );
    const { data } = await _ocr.recognize(imageBuffer, "ita+eng", {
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
