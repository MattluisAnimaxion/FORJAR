
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  LAMPORTS_PER_SOL,
  clusterApiUrl,
} from "@solana/web3.js";

import {
  TOKEN_PROGRAM_ID,
  MINT_SIZE,
  getMinimumBalanceForRentExemptMint,
  createInitializeMintInstruction,
  createAssociatedTokenAccountInstruction,
  createMintToInstruction,
  getAssociatedTokenAddress,
} from "@solana/spl-token";

// ==========================================
// PLATFORM CONFIGURATION
// ==========================================

export const PLATFORM_FEE_RECIPIENT =
  "3CUUs2fLb4vyKTGV4fHPrWJXLEPwL8K8AX3arWdUpAjC";

export const PLATFORM_FEE_SOL = 0.01;

const NETWORK = "Devnet";

const connection = new Connection(
  clusterApiUrl("devnet"),
  "confirmed"
);

const MAX_SPL_TOKEN_AMOUNT = 18446744073709551615n;

// ==========================================
// PHANTOM WALLET
// ==========================================

function getPhantom() {
  const provider = window.phantom?.solana;

  if (!provider?.isPhantom) {
    throw new Error("Phantom Wallet was not found.");
  }

  return provider;
}

export async function connectWallet() {
  const provider = getPhantom();

  const response = await provider.connect();
  const publicKey = response.publicKey.toString();

  const balance = await connection.getBalance(
    new PublicKey(publicKey)
  );

  return {
    publicKey,
    balance: balance / LAMPORTS_PER_SOL,
    network: NETWORK,
  };
}

export async function disconnectWallet() {
  const provider = getPhantom();
  await provider.disconnect();
}

// ==========================================
// PLATFORM FEE PAYMENT
// ==========================================

export async function sendPlatformFee(expectedSender) {
  const provider = getPhantom();

  if (!provider.publicKey) {
    await provider.connect();
  }

  const sender = new PublicKey(
    provider.publicKey.toString()
  );

  if (
    expectedSender &&
    sender.toString() !== expectedSender
  ) {
    throw new Error(
      "Connected wallet does not match the expected developer wallet."
    );
  }

  const recipient = new PublicKey(
    PLATFORM_FEE_RECIPIENT
  );

  const balance = await connection.getBalance(sender);

  const amountLamports = Math.round(
    PLATFORM_FEE_SOL * LAMPORTS_PER_SOL
  );

  if (balance < amountLamports + 5000) {
    throw new Error(
      "Insufficient Devnet SOL for the platform fee and transaction fee."
    );
  }

  const transaction = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: sender,
      toPubkey: recipient,
      lamports: amountLamports,
    })
  );

  transaction.feePayer = sender;

  const latestBlockhash =
    await connection.getLatestBlockhash("confirmed");

  transaction.recentBlockhash =
    latestBlockhash.blockhash;

  const signedTransaction =
    await provider.signTransaction(transaction);

  const signature = await connection.sendRawTransaction(
    signedTransaction.serialize()
  );

  const confirmation = await connection.confirmTransaction(
    {
      signature,
      blockhash: latestBlockhash.blockhash,
      lastValidBlockHeight:
        latestBlockhash.lastValidBlockHeight,
    },
    "confirmed"
  );

  if (confirmation.value.err) {
    throw new Error("Platform fee transaction failed.");
  }

  return {
    signature,
    sender: sender.toString(),
    recipient: recipient.toString(),
    amountSol: PLATFORM_FEE_SOL,
    network: NETWORK,
  };
}

// ==========================================
// VERIFY PLATFORM FEE
// ==========================================

export async function verifyPlatformFeeTransaction({
  signature,
  expectedSender,
  expectedRecipient,
  expectedAmountSol,
}) {
  if (!signature) {
    throw new Error("Payment transaction signature is missing.");
  }

  const transaction = await connection.getParsedTransaction(
    signature,
    {
      commitment: "confirmed",
      maxSupportedTransactionVersion: 0,
    }
  );

  if (!transaction) {
    throw new Error(
      "Transaction was not found on Solana Devnet."
    );
  }

  if (transaction.meta?.err) {
    throw new Error("The payment transaction failed.");
  }

  const expectedLamports = Math.round(
    Number(expectedAmountSol) * LAMPORTS_PER_SOL
  );

  const instructions =
    transaction.transaction.message.instructions;

  const validTransfer = instructions.some((instruction) => {
    if (instruction.program !== "system") {
      return false;
    }

    const parsed = instruction.parsed;

    if (parsed?.type !== "transfer") {
      return false;
    }

    const info = parsed.info;

    return (
      info.source === expectedSender &&
      info.destination === expectedRecipient &&
      Number(info.lamports) === expectedLamports
    );
  });

  if (!validTransfer) {
    throw new Error(
      "Payment details do not match the expected sender, recipient and amount."
    );
  }

  return {
    verified: true,
    signature,
    sender: expectedSender,
    recipient: expectedRecipient,
    amountSol: Number(expectedAmountSol),
    network: NETWORK,
  };
}

// ==========================================
// CREATE SPL TOKEN ON DEVNET
// ==========================================

export async function createDevnetToken({
  expectedOwner,
  supply,
  decimals,
}) {
  const provider = getPhantom();

  if (!provider.publicKey) {
    await provider.connect();
  }

  const owner = new PublicKey(
    provider.publicKey.toString()
  );

  if (
    expectedOwner &&
    owner.toString() !== expectedOwner
  ) {
    throw new Error(
      "Connected Phantom wallet does not match the developer wallet."
    );
  }

  const tokenSupply = Number(supply);
  const tokenDecimals = Number(decimals);

  if (
    !Number.isInteger(tokenDecimals) ||
    tokenDecimals < 0 ||
    tokenDecimals > 9
  ) {
    throw new Error("Decimals must be between 0 and 9.");
  }

  if (
    !Number.isSafeInteger(tokenSupply) ||
    tokenSupply <= 0
  ) {
    throw new Error(
      "Token supply must be a positive whole number."
    );
  }

  const baseUnits =
    BigInt(tokenSupply) *
    (10n ** BigInt(tokenDecimals));

  // SPL Token amounts use an unsigned 64-bit integer.
  if (baseUnits > MAX_SPL_TOKEN_AMOUNT) {
    throw new Error(
      "Token supply exceeds the maximum SPL token amount."
    );
  }

  const mintKeypair = Keypair.generate();
  const mintAddress = mintKeypair.publicKey;

  const tokenAccount = await getAssociatedTokenAddress(
    mintAddress,
    owner
  );

  const rentExemption =
    await getMinimumBalanceForRentExemptMint(connection);

  const transaction = new Transaction();

  transaction.add(
    SystemProgram.createAccount({
      fromPubkey: owner,
      newAccountPubkey: mintAddress,
      space: MINT_SIZE,
      lamports: rentExemption,
      programId: TOKEN_PROGRAM_ID,
    }),

    createInitializeMintInstruction(
      mintAddress,
      tokenDecimals,
      owner,
      owner,
      TOKEN_PROGRAM_ID
    ),

    createAssociatedTokenAccountInstruction(
      owner,
      tokenAccount,
      owner,
      mintAddress,
      TOKEN_PROGRAM_ID
    ),

    createMintToInstruction(
      mintAddress,
      tokenAccount,
      owner,
      baseUnits,
      [],
      TOKEN_PROGRAM_ID
    )
  );

  transaction.feePayer = owner;

  const latestBlockhash =
    await connection.getLatestBlockhash("confirmed");

  transaction.recentBlockhash =
    latestBlockhash.blockhash;

  transaction.partialSign(mintKeypair);

  const signedTransaction =
    await provider.signTransaction(transaction);

  const signature = await connection.sendRawTransaction(
    signedTransaction.serialize()
  );

  const confirmation = await connection.confirmTransaction(
    {
      signature,
      blockhash: latestBlockhash.blockhash,
      lastValidBlockHeight:
        latestBlockhash.lastValidBlockHeight,
    },
    "confirmed"
  );

  if (confirmation.value.err) {
    throw new Error("Devnet token creation failed.");
  }

  return {
    mintAddress: mintAddress.toString(),
    tokenAccountAddress: tokenAccount.toString(),
    developerWalletAddress: owner.toString(),
    signature,
    totalSupply: tokenSupply,
    decimals: tokenDecimals,
    network: NETWORK,
  };
}
