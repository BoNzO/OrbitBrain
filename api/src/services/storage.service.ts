import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { config } from "../config.js";
import { randomUUID } from "crypto";

const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${config.r2.accountId}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: config.r2.accessKeyId,
    secretAccessKey: config.r2.secretAccessKey,
  },
});

export function buildPublicUrl(key: string): string {
  return `${config.r2.publicUrl}/${key}`;
}

export async function uploadSprite(
  buffer: Buffer,
  key: string,
): Promise<string> {
  await s3.send(
    new PutObjectCommand({
      Bucket: config.r2.bucketName,
      Key: key,
      Body: buffer,
      ContentType: "image/png",
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return buildPublicUrl(key);
}

function mimeToExt(mime: string): string {
  const map: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/avif": "avif",
    "image/heic": "heic",
  };
  return map[mime] ?? "png";
}

export async function uploadCaptureImage(
  base64: string,
  mimeType: string,
): Promise<string> {
  const ext = mimeToExt(mimeType);
  const key = `captures/${randomUUID()}.${ext}`;
  const buffer = Buffer.from(base64, "base64");
  await s3.send(
    new PutObjectCommand({
      Bucket: config.r2.bucketName,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
    }),
  );
  return buildPublicUrl(key);
}
