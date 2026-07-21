import OpenAI from "openai";
import { config } from "../config.js";

let _client: OpenAI | null = null;

export function getClient(): OpenAI {
  if (!_client) {
    _client = new OpenAI({
      apiKey: config.opencode.apiKey,
      baseURL: config.opencode.baseUrl,
    });
  }
  return _client;
}
