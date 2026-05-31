export const STORAGE_KEY = "nexa-vault:public-routes:v1";
export const BACKUP_VERSION = 1;

export const NETWORKS = [
  {
    id: "evm",
    name: "Ethereum & EVM",
    shortName: "EVM",
    symbol: "ETH",
    icon: "E",
    color: "#7776ff",
    hint: "Ethereum, Base, Polygon, Arbitrum, Optimism, BNB Chain et tokens compatibles",
    placeholder: "0x..."
  },
  {
    id: "bitcoin",
    name: "Bitcoin",
    shortName: "BTC",
    symbol: "BTC",
    icon: "B",
    color: "#f89b36",
    hint: "Bitcoin natif",
    placeholder: "bc1... ou 1... ou 3..."
  },
  {
    id: "solana",
    name: "Solana",
    shortName: "SOL",
    symbol: "SOL",
    icon: "S",
    color: "#7ce7c7",
    hint: "SOL et tokens SPL",
    placeholder: "Adresse publique Solana"
  },
  {
    id: "tron",
    name: "Tron",
    shortName: "TRX",
    symbol: "TRX",
    icon: "T",
    color: "#f05a68",
    hint: "TRX et tokens TRC-20",
    placeholder: "T..."
  },
  {
    id: "xrp",
    name: "XRP Ledger",
    shortName: "XRP",
    symbol: "XRP",
    icon: "X",
    color: "#78b8ff",
    hint: "XRP et actifs XRP Ledger. Le destination tag peut etre obligatoire.",
    placeholder: "r...",
    memoLabel: "Destination tag"
  },
  {
    id: "stellar",
    name: "Stellar",
    shortName: "XLM",
    symbol: "XLM",
    icon: "L",
    color: "#d7d8f4",
    hint: "XLM et actifs Stellar. Un memo peut etre obligatoire.",
    placeholder: "G...",
    memoLabel: "Memo"
  },
  {
    id: "litecoin",
    name: "Litecoin",
    shortName: "LTC",
    symbol: "LTC",
    icon: "L",
    color: "#90a6ce",
    hint: "Litecoin natif",
    placeholder: "ltc1... ou L... ou M..."
  },
  {
    id: "dogecoin",
    name: "Dogecoin",
    shortName: "DOGE",
    symbol: "DOGE",
    icon: "D",
    color: "#ddc06b",
    hint: "Dogecoin natif",
    placeholder: "D..."
  },
  {
    id: "cardano",
    name: "Cardano",
    shortName: "ADA",
    symbol: "ADA",
    icon: "A",
    color: "#6fa6ff",
    hint: "ADA et tokens natifs Cardano",
    placeholder: "addr1..."
  },
  {
    id: "custom",
    name: "Autre reseau",
    shortName: "Custom",
    symbol: "",
    icon: "+",
    color: "#ae93ff",
    hint: "Ajoute n'importe quel reseau avec son adresse publique",
    placeholder: "Adresse publique"
  }
];

export function getNetwork(networkId) {
  return NETWORKS.find((network) => network.id === networkId) ?? NETWORKS.at(-1);
}

export function createId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `route-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function looksLikeSecret(value) {
  const trimmed = value.trim();
  const words = trimmed.split(/\s+/);

  return (
    /\b(seed phrase|recovery phrase|mnemonic|private key|secret key|xprv)\b/i.test(trimmed) ||
    /^(0x)?[a-fA-F0-9]{64}$/.test(trimmed) ||
    /^(5[HJK][1-9A-HJ-NP-Za-km-z]{49}|[KL][1-9A-HJ-NP-Za-km-z]{51})$/.test(trimmed) ||
    (words.length >= 12 && words.length <= 25 && words.every((word) => /^[a-zA-Z]+$/.test(word)))
  );
}

export function validateAddress(networkId, rawAddress) {
  const address = rawAddress.trim();

  if (!address) {
    return "Ajoute une adresse publique.";
  }

  if (looksLikeSecret(address)) {
    return "Cette valeur ressemble a une cle privee ou une seed. Ne la colle jamais ici.";
  }

  const validators = {
    evm: /^0x[a-fA-F0-9]{40}$/,
    bitcoin: /^(bc1[ac-hj-np-z02-9]{11,87}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/i,
    solana: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
    tron: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
    xrp: /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/,
    stellar: /^G[A-Z2-7]{55}$/,
    litecoin: /^(ltc1[ac-hj-np-z02-9]{11,87}|[LM3][a-km-zA-HJ-NP-Z1-9]{25,34})$/i,
    dogecoin: /^D[5-9A-HJ-NP-U][1-9A-HJ-NP-Za-km-z]{32}$/,
    cardano: /^(addr(_test)?1[0-9a-z]{20,}|Ae2tdPwUPE[A-Za-z0-9]{20,}|DdzFF[A-Za-z0-9]{20,})$/
  };

  const validator = validators[networkId];
  if (validator && !validator.test(address)) {
    return `Le format ne ressemble pas a une adresse ${getNetwork(networkId).name} valide.`;
  }

  if (!validator && (address.length < 6 || address.length > 180 || /\s/.test(address))) {
    return "Verifie l'adresse publique : elle semble incomplete ou contient des espaces.";
  }

  return "";
}

export function createRoute({
  networkId,
  customNetworkName,
  assetSymbol,
  assetName,
  address,
  memo,
  note
}) {
  const network = getNetwork(networkId);

  return {
    id: createId(),
    networkId,
    customNetworkName: networkId === "custom" ? customNetworkName.trim() : "",
    assetSymbol: (assetSymbol.trim() || network.symbol || "TOKEN").toUpperCase(),
    assetName: assetName.trim(),
    address: address.trim(),
    memo: memo.trim(),
    note: note.trim(),
    createdAt: new Date().toISOString()
  };
}

export function getNetworkLabel(route) {
  return route.networkId === "custom"
    ? route.customNetworkName || "Autre reseau"
    : getNetwork(route.networkId).name;
}

export function getQrPayload(route) {
  const schemes = {
    evm: "ethereum",
    bitcoin: "bitcoin",
    solana: "solana",
    tron: "tron",
    xrp: "ripple",
    stellar: "web+stellar",
    litecoin: "litecoin",
    dogecoin: "dogecoin",
    cardano: "web+cardano"
  };
  const scheme = schemes[route.networkId];
  const base = scheme ? `${scheme}:${route.address}` : route.address;

  if (!route.memo) {
    return base;
  }

  const key = route.networkId === "xrp" ? "dt" : "memo";
  return `${base}?${key}=${encodeURIComponent(route.memo)}`;
}

export function shortenAddress(address) {
  if (address.length <= 20) {
    return address;
  }

  return `${address.slice(0, 10)}...${address.slice(-8)}`;
}

export function buildPaymentProfile(routes, walletName = "Nexa Vault") {
  return {
    schemaVersion: 1,
    kind: "public-payment-profile",
    walletName,
    generatedAt: new Date().toISOString(),
    notice: "Public receive-only destinations. Never add a private key or seed phrase.",
    routes: routes.map((route) => ({
      id: route.id,
      network: getNetworkLabel(route),
      networkId: route.networkId,
      assetSymbol: route.assetSymbol,
      assetName: route.assetName,
      address: route.address,
      memo: route.memo
    }))
  };
}

export function serializePublicRoutes(routes) {
  return JSON.stringify(routes);
}

export function parsePublicRoutes(raw) {
  if (!raw) {
    return [];
  }

  try {
    const routes = JSON.parse(raw);
    return Array.isArray(routes)
      ? routes.filter((route) => route?.id && route?.networkId && route?.address)
      : [];
  } catch {
    return [];
  }
}

function bytesToBase64(bytes) {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function base64ToBytes(value) {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}

async function deriveBackupKey(password, salt) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: 310_000,
      hash: "SHA-256"
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptBackup(routes, password) {
  if (password.length < 10) {
    throw new Error("Choisis un mot de passe d'au moins 10 caracteres.");
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveBackupKey(password, salt);
  const data = new TextEncoder().encode(JSON.stringify({ routes }));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data);

  return {
    kind: "nexa-vault-encrypted-backup",
    version: BACKUP_VERSION,
    algorithm: "AES-GCM",
    keyDerivation: "PBKDF2-SHA-256",
    iterations: 310_000,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encrypted))
  };
}

export async function decryptBackup(backup, password) {
  if (
    backup?.kind !== "nexa-vault-encrypted-backup" ||
    backup?.version !== BACKUP_VERSION ||
    !backup?.salt ||
    !backup?.iv ||
    !backup?.ciphertext
  ) {
    throw new Error("Ce fichier n'est pas une sauvegarde Nexa Vault reconnue.");
  }

  try {
    const salt = base64ToBytes(backup.salt);
    const iv = base64ToBytes(backup.iv);
    const key = await deriveBackupKey(password, salt);
    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      base64ToBytes(backup.ciphertext)
    );
    const parsed = JSON.parse(new TextDecoder().decode(decrypted));

    return Array.isArray(parsed.routes) ? parsed.routes : [];
  } catch {
    throw new Error("Mot de passe incorrect ou sauvegarde endommagee.");
  }
}
