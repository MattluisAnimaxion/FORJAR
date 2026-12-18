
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
  AuthorityType,
  getMinimumBalanceForRentExemptMint,
  createInitializeMintInstruction,
  createMintToInstruction,
  createAssociatedTokenAccountInstruction,
  createSetAuthorityInstruction,
  getAssociatedTokenAddress,
  getAccount,
  getMint,
  NATIVE_MINT,
} from "@solana/spl-token";

import BN from "bn.js";

import {
  CpAmm,
  getBaseFeeParams,
  MIN_SQRT_PRICE,
  MAX_SQRT_PRICE,
} from "@meteora-ag/cp-amm-sdk";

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

export const EXISTING_DAMN_MINT =
  "5R7Kk9it8E9SDqmyWt3mueBVrPdmku4rSKFaKsu3HPFG";

export const EXISTING_DAMN_POOL =
  "A8y7nYjtgMbVLrBAu6Lumkprr3nLqsoKKHtK1xCLC3Zg";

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
// SHARED TRANSACTION SUBMISSION
// ==========================================

async function signAndSendTransaction(
  transaction,
  provider,
  owner
) {
  transaction.feePayer = owner;

  const latestBlockhash =
    await connection.getLatestBlockhash("confirmed");

  transaction.recentBlockhash =
    latestBlockhash.blockhash;

  const signedTransaction =
    await provider.signTransaction(transaction);

  const signature = await connection.sendRawTransaction(
    signedTransaction.serialize(),
    {
      skipPreflight: false,
      maxRetries: 3,
    }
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
    throw new Error(
      `Transaction failed. Signature: ${signature}`
    );
  }

  return signature;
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

  const signature = await signAndSendTransaction(
    transaction,
    provider,
    sender
  );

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

  transaction.partialSign(mintKeypair);

  const signature = await signAndSendTransaction(
    transaction,
    provider,
    owner
  );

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

// ==========================================
// TOKEN UNIT CONVERSION
// ==========================================

function parseUnits(value, decimals, label) {
  const text = String(value ?? "").trim();

  if (!/^\d+(\.\d+)?$/.test(text)) {
    throw new Error(`${label} must be a valid positive number.`);
  }

  const [whole, fraction = ""] = text.split(".");

  if (fraction.length > decimals) {
    throw new Error(
      `${label} supports a maximum of ${decimals} decimal places.`
    );
  }

  const baseUnits =
    BigInt(whole) * (10n ** BigInt(decimals)) +
    BigInt(
      (fraction + "0".repeat(decimals)).slice(0, decimals) || "0"
    );

  if (baseUnits <= 0n) {
    throw new Error(`${label} must be greater than zero.`);
  }

  return baseUnits;
}

// ==========================================
// FORMAT TOKEN AMOUNTS
// ==========================================

function formatUnits(amount, decimals) {
  const value = BigInt(amount.toString());
  const divisor = 10n ** BigInt(decimals);

  const whole = value / divisor;

  const fraction = (value % divisor)
    .toString()
    .padStart(decimals, "0")
    .replace(/0+$/, "");

  return fraction
    ? `${whole}.${fraction}`
    : whole.toString();
}

// ==========================================
// AUTHORITY AUDIT
// READ ONLY
// ==========================================

export async function inspectTokenAuthorities({
  tokenMint = EXISTING_DAMN_MINT,
}) {
  const mintAddress = new PublicKey(tokenMint);

  const mintInfo = await getMint(
    connection,
    mintAddress,
    "confirmed",
    TOKEN_PROGRAM_ID
  );

  return {
    network: NETWORK,
    tokenMint: mintAddress.toBase58(),

    mintAuthority: mintInfo.mintAuthority
      ? mintInfo.mintAuthority.toBase58()
      : null,

    mintAuthorityRevoked:
      mintInfo.mintAuthority === null,

    freezeAuthority: mintInfo.freezeAuthority
      ? mintInfo.freezeAuthority.toBase58()
      : null,

    freezeAuthorityRevoked:
      mintInfo.freezeAuthority === null,

    bothAuthoritiesRevoked:
      mintInfo.mintAuthority === null &&
      mintInfo.freezeAuthority === null,
  };
}

// ==========================================
// REVOKE MINT AUTHORITY
// IRREVERSIBLE
// DEVNET ONLY
// ==========================================

export async function revokeMintAuthority({
  expectedOwner,
  tokenMint = EXISTING_DAMN_MINT,
  confirmation,
}) {
  if (confirmation !== "REVOKE MINT AUTHORITY") {
    throw new Error(
      'Confirmation required: "REVOKE MINT AUTHORITY".'
    );
  }

  const provider = getPhantom();

  if (!provider.publicKey) {
    await provider.connect();
  }

  const owner = new PublicKey(
    provider.publicKey.toString()
  );

  if (
    expectedOwner &&
    owner.toBase58() !== expectedOwner
  ) {
    throw new Error(
      "Connected wallet does not match the expected developer wallet."
    );
  }

  const mintAddress = new PublicKey(tokenMint);

  const mintInfo = await getMint(
    connection,
    mintAddress,
    "confirmed",
    TOKEN_PROGRAM_ID
  );

  if (!mintInfo.mintAuthority) {
    return {
      success: true,
      alreadyRevoked: true,
      mintAuthorityRevoked: true,
      network: NETWORK,
    };
  }

  if (!mintInfo.mintAuthority.equals(owner)) {
    throw new Error(
      "Connected wallet is not the current mint authority."
    );
  }

  const transaction = new Transaction().add(
    createSetAuthorityInstruction(
      mintAddress,
      owner,
      AuthorityType.MintTokens,
      null,
      [],
      TOKEN_PROGRAM_ID
    )
  );

  const signature = await signAndSendTransaction(
    transaction,
    provider,
    owner
  );

  const updatedMint = await getMint(
    connection,
    mintAddress,
    "confirmed",
    TOKEN_PROGRAM_ID
  );

  if (updatedMint.mintAuthority !== null) {
    throw new Error(
      `Transaction confirmed but mint authority is still active. Signature: ${signature}`
    );
  }

  return {
    success: true,
    mintAuthorityRevoked: true,
    signature,
    tokenMint: mintAddress.toBase58(),
    network: NETWORK,
  };
}

// ==========================================
// REVOKE FREEZE AUTHORITY
// IRREVERSIBLE
// DEVNET ONLY
// ==========================================

export async function revokeFreezeAuthority({
  expectedOwner,
  tokenMint = EXISTING_DAMN_MINT,
  confirmation,
}) {
  if (confirmation !== "REVOKE FREEZE AUTHORITY") {
    throw new Error(
      'Confirmation required: "REVOKE FREEZE AUTHORITY".'
    );
  }

  const provider = getPhantom();

  if (!provider.publicKey) {
    await provider.connect();
  }

  const owner = new PublicKey(
    provider.publicKey.toString()
  );

  if (
    expectedOwner &&
    owner.toBase58() !== expectedOwner
  ) {
    throw new Error(
      "Connected wallet does not match the expected developer wallet."
    );
  }

  const mintAddress = new PublicKey(tokenMint);

  const mintInfo = await getMint(
    connection,
    mintAddress,
    "confirmed",
    TOKEN_PROGRAM_ID
  );

  if (!mintInfo.freezeAuthority) {
    return {
      success: true,
      alreadyRevoked: true,
      freezeAuthorityRevoked: true,
      network: NETWORK,
    };
  }

  if (!mintInfo.freezeAuthority.equals(owner)) {
    throw new Error(
      "Connected wallet is not the current freeze authority."
    );
  }

  const transaction = new Transaction().add(
    createSetAuthorityInstruction(
      mintAddress,
      owner,
      AuthorityType.FreezeAccount,
      null,
      [],
      TOKEN_PROGRAM_ID
    )
  );

  const signature = await signAndSendTransaction(
    transaction,
    provider,
    owner
  );

  const updatedMint = await getMint(
    connection,
    mintAddress,
    "confirmed",
    TOKEN_PROGRAM_ID
  );

  if (updatedMint.freezeAuthority !== null) {
    throw new Error(
      `Transaction confirmed but freeze authority is still active. Signature: ${signature}`
    );
  }

  return {
    success: true,
    freezeAuthorityRevoked: true,
    signature,
    tokenMint: mintAddress.toBase58(),
    network: NETWORK,
  };
}

// ==========================================
// INSPECT EXISTING METEORA DAMM V2 POOL
// READ ONLY — NO TRANSACTIONS
// ==========================================

export async function inspectExistingMeteoraDevnetPool({
  expectedOwner,
  tokenMint = EXISTING_DAMN_MINT,
  poolAddress = EXISTING_DAMN_POOL,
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
      "Connected wallet does not match the expected developer wallet."
    );
  }

  const mintAddress = new PublicKey(tokenMint);
  const pool = new PublicKey(poolAddress);

  const mintInfo = await getMint(
    connection,
    mintAddress,
    "confirmed",
    TOKEN_PROGRAM_ID
  );

  const tokenAta = await getAssociatedTokenAddress(
    mintAddress,
    owner,
    false,
    TOKEN_PROGRAM_ID
  );

  const tokenAccountInfo = await connection.getAccountInfo(
    tokenAta,
    "confirmed"
  );

  let walletTokenBalance = 0n;

  if (tokenAccountInfo) {
    const tokenAccount = await getAccount(
      connection,
      tokenAta,
      "confirmed",
      TOKEN_PROGRAM_ID
    );

    walletTokenBalance = tokenAccount.amount;
  }

  const cpAmm = new CpAmm(connection);

  const poolState = await cpAmm.fetchPoolState(pool);

  if (!poolState) {
    throw new Error(
      "The existing Meteora pool account could not be read."
    );
  }

  const tokenAMint = poolState.tokenAMint;
  const tokenBMint = poolState.tokenBMint;

  const tokenAIsDamn = tokenAMint.equals(mintAddress);
  const tokenBIsDamn = tokenBMint.equals(mintAddress);

  if (!tokenAIsDamn && !tokenBIsDamn) {
    throw new Error(
      "The existing pool does not contain the expected DMN mint."
    );
  }

  const tokenAIsSol = tokenAMint.equals(NATIVE_MINT);
  const tokenBIsSol = tokenBMint.equals(NATIVE_MINT);

  if (!tokenAIsSol && !tokenBIsSol) {
    throw new Error(
      "The other pool token is not the expected wrapped SOL mint."
    );
  }

  const [vaultA, vaultB] = await Promise.all([
    getAccount(
      connection,
      poolState.tokenAVault,
      "confirmed",
      TOKEN_PROGRAM_ID
    ),

    getAccount(
      connection,
      poolState.tokenBVault,
      "confirmed",
      TOKEN_PROGRAM_ID
    ),
  ]);

  const [mintAInfo, mintBInfo] = await Promise.all([
    getMint(
      connection,
      tokenAMint,
      "confirmed",
      TOKEN_PROGRAM_ID
    ),

    getMint(
      connection,
      tokenBMint,
      "confirmed",
      TOKEN_PROGRAM_ID
    ),
  ]);

  const damnVault = tokenAIsDamn ? vaultA : vaultB;
  const solVault = tokenAIsSol ? vaultA : vaultB;

  const damnMintInfo = tokenAIsDamn ? mintAInfo : mintBInfo;
  const solMintInfo = tokenAIsSol ? mintAInfo : mintBInfo;

  const positions = await cpAmm.getUserPositionByPool(
    pool,
    owner
  );

  const walletBalanceLamports = await connection.getBalance(
    owner,
    "confirmed"
  );

  return {
    inspected: true,
    readOnly: true,
    network: NETWORK,

    poolAddress: pool.toBase58(),
    poolReadable: true,

    tokenMint: mintAddress.toBase58(),
    tokenDecimals: mintInfo.decimals,
    totalSupplyBaseUnits: mintInfo.supply.toString(),
    totalSupply: formatUnits(
      mintInfo.supply,
      mintInfo.decimals
    ),

    mintAuthority: mintInfo.mintAuthority
      ? mintInfo.mintAuthority.toBase58()
      : null,

    mintAuthorityRevoked:
      mintInfo.mintAuthority === null,

    freezeAuthority: mintInfo.freezeAuthority
      ? mintInfo.freezeAuthority.toBase58()
      : null,

    freezeAuthorityRevoked:
      mintInfo.freezeAuthority === null,

    authorityStatus:
      mintInfo.mintAuthority === null &&
      mintInfo.freezeAuthority === null
        ? "Both authorities revoked"
        : "One or more authorities remain active",

    poolTokens: {
      damn: {
        mint: mintAddress.toBase58(),
        decimals: damnMintInfo.decimals,
        vault: tokenAIsDamn
          ? poolState.tokenAVault.toBase58()
          : poolState.tokenBVault.toBase58(),
        balanceBaseUnits: damnVault.amount.toString(),
        balance: formatUnits(
          damnVault.amount,
          damnMintInfo.decimals
        ),
      },

      wrappedSol: {
        mint: NATIVE_MINT.toBase58(),
        decimals: solMintInfo.decimals,
        vault: tokenAIsSol
          ? poolState.tokenAVault.toBase58()
          : poolState.tokenBVault.toBase58(),
        balanceBaseUnits: solVault.amount.toString(),
        balance: formatUnits(
          solVault.amount,
          solMintInfo.decimals
        ),
      },
    },

    developerWalletAddress: owner.toBase58(),
    walletTokenAccount: tokenAta.toBase58(),

    walletTokenBalanceBaseUnits:
      walletTokenBalance.toString(),

    walletTokenBalance: formatUnits(
      walletTokenBalance,
      mintInfo.decimals
    ),

    walletSolBalance:
      walletBalanceLamports / LAMPORTS_PER_SOL,

    positionCount: positions.length,

    positions: positions.map((item) => ({
      positionAddress: item.position.toBase58(),
      positionNftAccount:
        item.positionNftAccount.toBase58(),
    })),
  };
}

// ==========================================
// CREATE METEORA DAMM V2 POOL ON DEVNET
// ==========================================

export async function createMeteoraDevnetPool({
  expectedOwner,
  tokenMint,
  tokenAmount,
  solAmount,
  expectedDecimals,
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
      "Connected Phantom wallet does not match the developer wallet that created this mint."
    );
  }

  const mintAddress = new PublicKey(tokenMint);

  const solLamports = parseUnits(
    solAmount,
    9,
    "Devnet SOL"
  );

  const tokenAmountBaseUnits = parseUnits(
    tokenAmount,
    Number(expectedDecimals),
    "Token amount"
  );

  if (solLamports < BigInt(LAMPORTS_PER_SOL)) {
    throw new Error(
      "FORJAR requires at least 1 Devnet SOL for the initial pool."
    );
  }

  const balance = await connection.getBalance(
    owner,
    "confirmed"
  );

  const reserveForNetworkAndRent = Math.round(
    0.05 * LAMPORTS_PER_SOL
  );

  if (
    BigInt(balance) <
    solLamports + BigInt(reserveForNetworkAndRent)
  ) {
    throw new Error(
      "Insufficient Devnet SOL. Keep at least 0.05 SOL extra for account rent and network fees."
    );
  }

  const mintInfo = await getMint(
    connection,
    mintAddress,
    "confirmed",
    TOKEN_PROGRAM_ID
  );

  if (mintInfo.decimals !== Number(expectedDecimals)) {
    throw new Error(
      "The saved token decimals do not match the on-chain mint. Stop and recover the mint record before continuing."
    );
  }

  const tokenAta = await getAssociatedTokenAddress(
    mintAddress,
    owner,
    false,
    TOKEN_PROGRAM_ID
  );

  const tokenAccount = await getAccount(
    connection,
    tokenAta,
    "confirmed",
    TOKEN_PROGRAM_ID
  );

  if (
    BigInt(tokenAccount.amount.toString()) <
    tokenAmountBaseUnits
  ) {
    throw new Error(
      "The connected wallet does not hold enough of this token to fund the pool."
    );
  }

  const cpAmm = new CpAmm(connection);

  const collectFeeMode = 0;
  const activationType = 1;

  const positionNft = Keypair.generate();

  const tokenAAmount = new BN(
    tokenAmountBaseUnits.toString()
  );

  const tokenBAmount = new BN(
    solLamports.toString()
  );

  const {
    initSqrtPrice,
    liquidityDelta,
  } = cpAmm.preparePoolCreationParams({
    tokenAAmount,
    tokenBAmount,
    minSqrtPrice: MIN_SQRT_PRICE,
    maxSqrtPrice: MAX_SQRT_PRICE,
    collectFeeMode,
  });

  const baseFee = getBaseFeeParams(
    {
      baseFeeMode: 0,
      feeTimeSchedulerParam: {
        startingFeeBps: 100,
        endingFeeBps: 25,
        numberOfPeriod: 10,
        totalDuration: 300,
      },
    },
    9,
    activationType
  );

  const {
    tx,
    pool,
    position,
  } = await cpAmm.createCustomPool({
    payer: owner,
    creator: owner,
    positionNft: positionNft.publicKey,

    tokenAMint: mintAddress,
    tokenBMint: NATIVE_MINT,

    tokenAAmount,
    tokenBAmount,

    sqrtMinPrice: MIN_SQRT_PRICE,
    sqrtMaxPrice: MAX_SQRT_PRICE,

    initSqrtPrice,
    liquidityDelta,

    poolFees: {
      baseFee,
      compoundingFeeBps: 0,
      padding: 0,
      dynamicFee: null,
    },

    hasAlphaVault: false,
    collectFeeMode,

    activationPoint: null,
    activationType,

    tokenAProgram: TOKEN_PROGRAM_ID,
    tokenBProgram: TOKEN_PROGRAM_ID,

    isLockLiquidity: false,
  });

  tx.feePayer = owner;

  const latestBlockhash =
    await connection.getLatestBlockhash("confirmed");

  tx.recentBlockhash = latestBlockhash.blockhash;

  tx.partialSign(positionNft);

  const signedTransaction =
    await provider.signTransaction(tx);

  const signature = await connection.sendRawTransaction(
    signedTransaction.serialize(),
    {
      skipPreflight: false,
      maxRetries: 3,
    }
  );

  let confirmation;

  try {
    confirmation = await connection.confirmTransaction(
      {
        signature,
        blockhash: latestBlockhash.blockhash,
        lastValidBlockHeight:
          latestBlockhash.lastValidBlockHeight,
      },
      "confirmed"
    );
  } catch (error) {
    throw new Error(
      `The pool transaction was submitted, but confirmation could not be completed. Do not submit another pool yet. Check this Devnet signature first: ${signature}. ${error?.message || ""}`
    );
  }

  if (confirmation.value.err) {
    throw new Error(
      `Meteora pool creation failed on Devnet. Transaction signature: ${signature}`
    );
  }

  const poolState = await cpAmm.fetchPoolState(pool);

  if (!poolState) {
    throw new Error(
      `The transaction was confirmed, but the pool account could not be read. Do not submit another pool transaction. Signature: ${signature}`
    );
  }

  return {
    dexName: "Meteora DAMM v2",
    poolAddress: pool.toBase58(),
    positionAddress: position.toBase58(),
    signature,

    solAmount: String(solAmount),
    tokenAmount: String(tokenAmount),

    tokenMint: mintAddress.toBase58(),
    developerWalletAddress: owner.toBase58(),

    network: NETWORK,
  };
}
