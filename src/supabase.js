
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);

const TOKEN_STORAGE_BUCKET = "concept-images";

// ==========================================
// UPLOAD TOKEN LOGO + METADATA JSON
// ==========================================

export async function uploadTokenMetadata({
  applicationId,
  tokenName,
  tokenSymbol,
  description,
  logoFile,
  logoUrl,
}) {
  if (!applicationId) {
    throw new Error("Application ID is required.");
  }

  if (!tokenName || !tokenSymbol || !description) {
    throw new Error("Token name, symbol and description are required.");
  }

  if (tokenName.length > 32 || tokenSymbol.length > 10) {
    throw new Error("Token name must be 32 characters or fewer and symbol 10 or fewer.");
  }

  let imageUri = logoUrl || "";

  // Upload the logo if a new image file was supplied.
  if (logoFile) {
    const safeName = logoFile.name
      .replace(/[^a-zA-Z0-9._-]/g, "-");

    const imagePath =
      `${applicationId}/token-logos/${Date.now()}-${safeName}`;

    const { error: imageError } = await supabase.storage
      .from(TOKEN_STORAGE_BUCKET)
      .upload(imagePath, logoFile, {
        contentType: logoFile.type || "image/png",
        upsert: false,
      });

    if (imageError) {
      throw new Error(`Logo upload failed: ${imageError.message}`);
    }

    const { data: imageData } = supabase.storage
      .from(TOKEN_STORAGE_BUCKET)
      .getPublicUrl(imagePath);

    imageUri = imageData.publicUrl;
  }

  if (!imageUri || !/^https:\/\//i.test(imageUri)) {
    throw new Error("A valid public HTTPS token logo URL is required.");
  }

  // Standard token metadata document.
  const metadata = {
    name: tokenName.trim(),
    symbol: tokenSymbol.trim(),
    description: description.trim(),
    image: imageUri,
    properties: {
      category: "image",
      files: [
        {
          uri: imageUri,
          type: logoFile?.type || "image/png",
        },
      ],
    },
  };

  const metadataBlob = new Blob(
    [JSON.stringify(metadata, null, 2)],
    { type: "application/json" }
  );

  const metadataPath =
    `${applicationId}/token-metadata/${Date.now()}.json`;

  const { error: metadataError } = await supabase.storage
    .from(TOKEN_STORAGE_BUCKET)
    .upload(metadataPath, metadataBlob, {
      contentType: "application/json",
      cacheControl: "3600",
      upsert: false,
    });

  if (metadataError) {
    throw new Error(
      `Metadata JSON upload failed: ${metadataError.message}`
    );
  }

  const { data: metadataData } = supabase.storage
    .from(TOKEN_STORAGE_BUCKET)
    .getPublicUrl(metadataPath);

  return {
    imageUri,
    metadataUri: metadataData.publicUrl,
    metadata,
  };
}
