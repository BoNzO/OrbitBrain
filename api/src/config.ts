import "dotenv/config";

export const config = {
  port: parseInt(process.env.PORT ?? "3721"),
  nodeEnv: process.env.NODE_ENV ?? "development",
  opencode: {
    apiKey: process.env.OPENCODE_API_KEY ?? "",
    baseUrl: process.env.OPENCODE_BASE_URL ?? "https://opencode.ai/zen/go/v1",
    model: process.env.OPENCODE_MODEL ?? "deepseek-v4-pro",
  },
  db: { path: process.env.DATABASE_PATH ?? "./mirror.db" },
  clerk: { secretKey: process.env.CLERK_SECRET_KEY ?? "" },
  replicate: {
    apiKey: process.env.REPLICATE_API_KEY ?? "",
    modelVersion: process.env.REPLICATE_MODEL_VERSION ?? "",
  },
  r2: {
    accountId: process.env.R2_ACCOUNT_ID ?? "",
    accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
    bucketName: process.env.R2_BUCKET_NAME ?? "mirror-planets",
    publicUrl: process.env.R2_PUBLIC_URL ?? "",
  },
  redis: { url: process.env.REDIS_URL ?? "redis://localhost:6379" },
  proxy: process.env.HTTP_PROXY || process.env.HTTPS_PROXY || "",
  multimodal: {
    model: process.env.OPENCODE_MULTIMODAL_MODEL ?? "minimax-m3",
  },
  embedding: {
    model: process.env.OPENCODE_EMBEDDING_MODEL ?? "all-MiniLM-L6-v2",
  },
} as const;
