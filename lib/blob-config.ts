export interface BlobConfig {
  token?: string;
  storeId?: string;
  access: "private" | "public";
  envSource: string;
}

export function getBlobConfig(): BlobConfig {
  const access: "private" | "public" =
    process.env.BLOB_ACCESS === "public" ? "public" : "private";

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return {
      token: process.env.BLOB_READ_WRITE_TOKEN,
      storeId: process.env.BLOB_STORE_ID,
      access,
      envSource: "BLOB_READ_WRITE_TOKEN",
    };
  }

  if (process.env.KYC_BLOB2_READ_WRITE_TOKEN) {
    return {
      token: process.env.KYC_BLOB2_READ_WRITE_TOKEN,
      storeId: process.env.KYC_BLOB2_STORE_ID,
      access,
      envSource: "KYC_BLOB2_READ_WRITE_TOKEN",
    };
  }

  // Fallback otomatis untuk custom prefix *_READ_WRITE_TOKEN lainnya
  for (const [key, val] of Object.entries(process.env)) {
    if (key.endsWith("_READ_WRITE_TOKEN") && val) {
      const prefix = key.replace(/_READ_WRITE_TOKEN$/, "");
      return {
        token: val,
        storeId: process.env[`${prefix}_STORE_ID`],
        access,
        envSource: key,
      };
    }
  }

  if (process.env.BLOB_STORE_ID || process.env.KYC_BLOB2_STORE_ID) {
    const isPrefixed = Boolean(process.env.KYC_BLOB2_STORE_ID);
    return {
      storeId: process.env.KYC_BLOB2_STORE_ID || process.env.BLOB_STORE_ID,
      access,
      envSource: isPrefixed ? "KYC_BLOB2_STORE_ID (OIDC)" : "BLOB_STORE_ID (OIDC)",
    };
  }

  return {
    access,
    envSource: "MISSING",
  };
}
