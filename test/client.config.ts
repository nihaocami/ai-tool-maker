import type { CreateClientConfig } from "./output/ai-sdk/client.gen";

export const createClientConfig: CreateClientConfig = (config) => ({
  ...config,
  baseUrl: "https://api.coingecko.com/api/v3",
});
