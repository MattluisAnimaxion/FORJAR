
import { Buffer } from "buffer";

import {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
  clusterApiUrl,
} from "@solana/web3.js";

import {
  getMint,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";

import {
  createCreateMetadataAccountV3Instruction,
} from "@metaplex-foundation/mpl-token-metadata";

// ============================================
// FORJAR TOKEN METADATA — DEVNET
// ============================================

const NETWORK = "Devnet";

const connection = new Connection(
  clusterApiUrl("devnet"),
  "confirmed"
);

const TOKEN_METADATA_PROGRAM_ID = new PublicKey(
  "metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s"
);

// Existing DMN token.
// This module will NOT create another mint.

export const EXISTING_DAMN_MINT =
  "5R7Kk9it8E9SDqmyWt3mueBVrPdmku4rSKFaKsu3HPFG";

// ============================================
// PHANTOM
// ============================================

function getPhantom() {
  if (typeof window === "undefined") {
    throw new Error("Wallet access is only available in the browser.");
  }

  const provider =
    window.phantom?.solana || window.solana;

  if (!provider || !provider.isPhantom) {
    throw new Error("Phantom wallet was not found.");
  }

  return provider;
}

// ============================================
// METADATA PDA
// ============================================

export function getTokenMetadataAddress(tokenMint) {
  const mint = new PublicKey(tokenMint);

  const [metadataAddress] = PublicKey.findProgramAddressSync(
    [
      Buffer.from("metadata"),
      TOKEN_METADATA_PROGRAM_ID.toBuffer(),
      mint.toBuffer(),
    ],
    TOKEN_METADATA_PROGRAM_ID
  );

  return metadataAddress;
}

// ============================================
// READ-ONLY METADATA INSPECTION
// ============================================

export async function inspectTokenMetadataOnDevnet(tokenMint) {
  try {
    const mint = new PublicKey(tokenMint);

    const metadataAddress =
      getTokenMetadataAddress(mint.toBase58());

    const accountInfo =
      await connection.getAccountInfo(metadataAddress);

    return {
      inspected: true,
      readOnly: true,
      network: NETWORK,
      tokenMint: mint.toBase58(),
      metadataAddress: metadataAddress.toBase58(),
      exists: Boolean(accountInfo),
      ownerProgram: accountInfo
        ? accountInfo.owner.toBase58()
        : null,
      dataSize: accountInfo
        ? accountInfo.data.length
        : 0,
    };
  } catch (error) {
    throw new Error(
      `Metadata inspection failed: ${error.message}`
    );
  }
}

// ============================================
// CREATE METADATA FOR AN EXISTING TOKEN
// ============================================

export async function createTokenMetadataOnDevnet({
  expectedOwner,
  tokenMint,
  name,
  symbol,
  metadataUri,
}) {
  if (!tokenMint || !name || !symbol || !metadataUri) {
    throw new Error(
      "Token mint, name, symbol and metadata URI are required."
    );
  }

  const cleanName = name.trim();
  const cleanSymbol = symbol.trim();
  const cleanUri = metadataUri.trim();

  if (cleanName.length > 32) {
    throw new Error("Token name must be 32 characters or fewer.");
  }

  if (cleanSymbol.length > 10) {
    throw new Error("Token symbol must be 10 characters or fewer.");
  }

  if (cleanUri.length > 200) {
    throw new Error("Metadata URI must be 200 characters or fewer.");
  }

  if (!cleanUri.startsWith("https://")) {
    throw new Error("Metadata URI must use HTTPS.");
  }

  const provider = getPhantom();

  // Connect to Phantom.
  const walletResponse = await provider.connect();

  const walletAddress = new PublicKey(
    walletResponse.publicKey.toString()
  );

  // Check the expected developer wallet.
  if (
    expectedOwner &&
    walletAddress.toBase58() !==
      new PublicKey(expectedOwner).toBase58()
  ) {
    throw new Error(
      "Connected Phantom wallet does not match the expected developer wallet."
    );
  }

  const mint = new PublicKey(tokenMint);

  // Read the existing token mint.
  const mintInfo = await getMint(
    connection,
    mint,
    "confirmed",
    TOKEN_PROGRAM_ID
  );

  // Check that the connected wallet is the current mint authority.
  if (
    !mintInfo.mintAuthority ||
    !mintInfo.mintAuthority.equals(walletAddress)
  ) {
    throw new Error(
      "Connected wallet is not the current mint authority for this token."
    );
  }

  // Derive the metadata account.
  const metadataAddress =
    getTokenMetadataAddress(mint.toBase58());

  // Prevent duplicate metadata creation.
  const existingMetadata =
    await connection.getAccountInfo(metadataAddress);

  if (existingMetadata) {
    return {
      success: true,
      alreadyExists: true,
      network: NETWORK,
      tokenMint: mint.toBase58(),
      metadataAddress: metadataAddress.toBase58(),
      message: "Metadata account already exists. No transaction was sent.",
    };
  }

  // Build the Metaplex metadata instruction.
  const instruction =
    createCreateMetadataAccountV3Instruction(
      {
        metadata: metadataAddress,
        mint,
        mintAuthority: walletAddress,
        payer: walletAddress,
        updateAuthority: walletAddress,
        systemProgram: SystemProgram.programId,
      },
      {
        createMetadataAccountArgsV3: {
          data: {
            name: cleanName,
            symbol: cleanSymbol,
            uri: cleanUri,
            sellerFeeBasisPoints: 0,
            creators: null,
            collection: null,
            uses: null,
          },
          isMutable: true,
          collectionDetails: null,
        },
      }
    );

  const transaction = new Transaction().add(instruction);

  const latestBlockhash =
    await connection.getLatestBlockhash("confirmed");

  transaction.feePayer = walletAddress;
  transaction.recentBlockhash = latestBlockhash.blockhash;

  // Phantom will request approval when this function is called.
  const signedTransaction =
    await provider.signTransaction(transaction);

  const signature = await connection.sendRawTransaction(
    signedTransaction.serialize(),
    {
      skipPreflight: false,
      preflightCommitment: "confirmed",
    }
  );

  const confirmation =
    await connection.confirmTransaction(
      {
        signature,
        blockhash: latestBlockhash.blockhash,
        lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
      },
      "confirmed"
    );

  if (confirmation.value.err) {
    throw new Error(
      `Metadata transaction failed: ${JSON.stringify(
        confirmation.value.err
      )}`
    );
  }

  // Verify that the metadata account now exists.
  const verifiedAccount =
    await connection.getAccountInfo(metadataAddress);

  if (!verifiedAccount) {
    throw new Error(
      "Transaction confirmed, but metadata account could not be verified."
    );
  }

  return {
    success: true,
    alreadyExists: false,
    network: NETWORK,
    tokenMint: mint.toBase58(),
    metadataAddress: metadataAddress.toBase58(),
    transactionSignature: signature,
    explorerUrl:
      `https://explorer.solana.com/tx/${signature}?cluster=devnet`,
    verified: true,
  };
}
