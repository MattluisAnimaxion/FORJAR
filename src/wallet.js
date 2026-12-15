
import { Connection, clusterApiUrl } from "@solana/web3.js";

export const SOLANA_NETWORK = "devnet";

export const solanaConnection = new Connection(
  clusterApiUrl(SOLANA_NETWORK),
  "confirmed"
);

function getPhantomProvider() {
  const provider = window.phantom?.solana || window.solana;

  if (!provider || !provider.isPhantom) {
    throw new Error(
      "Phantom wallet not found. Please install Phantom first."
    );
  }

  return provider;
}

export async function connectWallet() {
  const provider = getPhantomProvider();

  const response = await provider.connect();

  const publicKey = response.publicKey.toString();

  const balanceLamports = await solanaConnection.getBalance(
    response.publicKey
  );

  // Convert BigInt to Number before dividing.
  const balance = Number(balanceLamports) / 1_000_000_000;

  return {
    publicKey,
    balance,
    network: "Devnet",
  };
}

export async function disconnectWallet() {
  const provider = getPhantomProvider();
  await provider.disconnect();
}
