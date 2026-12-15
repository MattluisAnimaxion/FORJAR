import { Connection, clusterApiUrl } from "@solana/web3.js";

export const SOLANA_NETWORK = "devnet";

export const solanaConnection = new Connection(
  clusterApiUrl(SOLANA_NETWORK),
  "confirmed"
);