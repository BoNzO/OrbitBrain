import { log } from "./logger.js";

let _tesseract: any = null;

async function importTesseract() {
  const mod = await import("tesseract.js");
  return mod.default;
}

export async function initOcr(): Promise<void> {
  if (_tesseract) return;
  log.info("OCR: Caricamento Tesseract.js...");
  try {
    _tesseract = await importTesseract();
    log.info("OCR: Modulo caricato, dati lingua scaricati al primo utilizzo");
  } catch (err) {
    log.error("OCR: Import fallito", err);
  }
}

export async function ocrExtractText(
  base64Data: string,
): Promise<string | null> {
  if (!_tesseract) {
    log.info("OCR: Import modulo...");
    _tesseract = await importTesseract();
  }

  try {
    const imageBuffer = Buffer.from(base64Data, "base64");
    if (imageBuffer.length < 50) {
      log.warn("OCR: Immagine troppo piccola");
      return null;
    }

    log.info(
      `OCR: Riconoscimento (${Math.round(imageBuffer.length / 1024)} KB)...`,
    );
    const { data } = await _tesseract.recognize(imageBuffer, "ita+eng", {
      logger: (m: { status: string; progress: number }) => {
        if (m.progress > 0 && m.progress < 1) {
          log.info(`OCR: ${m.status} ${Math.round(m.progress * 100)}%`);
        }
      },
    });
    const text = data.text.trim();
    log.info(`OCR: ${text.length} caratteri estratti`);
    return text.length > 5 ? text : null;
  } catch (err) {
    log.error("OCR: Riconoscimento fallito", err);
    return null;
  }
}
