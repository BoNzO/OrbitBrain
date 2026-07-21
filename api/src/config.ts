import "dotenv/config";

export const config = {
  port: parseInt(process.env.PORT ?? "3001"),
  nodeEnv: process.env.NODE_ENV ?? "development",
  opencode: {
    apiKey: process.env.OPENCODE_API_KEY ?? "",
    baseUrl: process.env.OPENCODE_BASE_URL ?? "https://api.opencode.ai/v1",
    model: process.env.OPENCODE_MODEL ?? "deepseek-v4-pro",
  },
  db: { path: process.env.DATABASE_PATH ?? "./mirror.db" },
  clerk: { secretKey: process.env.CLERK_SECRET_KEY ?? "" },
} as const;
