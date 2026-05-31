import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPaymentProfile,
  createRoute,
  decryptBackup,
  encryptBackup,
  getQrPayload,
  looksLikeSecret,
  validateAddress
} from "../src/wallet.js";

const evmAddress = "0x52908400098527886E0F7030069857D2E4169EE7";

test("validates representative public addresses", () => {
  assert.equal(validateAddress("evm", evmAddress), "");
  assert.equal(validateAddress("bitcoin", "bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kygt080"), "");
  assert.equal(validateAddress("solana", "7Ec6PryuVR2ZdSoV1DuJQbfsWSgJPLUq3ZdDiV17qKKF"), "");
  assert.equal(validateAddress("tron", "TJRabPrwbZy45sbavfcjinPJC18kjpRTv8"), "");
});

test("rejects malformed addresses and secret-like values", () => {
  assert.match(validateAddress("evm", "0x1234"), /format/i);
  assert.match(
    validateAddress("custom", "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu"),
    /cle privee ou une seed/i
  );
  assert.equal(looksLikeSecret("0x" + "a".repeat(64)), true);
});

test("builds a receive-only payment profile and URI", () => {
  const route = createRoute({
    networkId: "evm",
    customNetworkName: "",
    assetSymbol: "usdc",
    assetName: "USD Coin",
    address: evmAddress,
    memo: "",
    note: "main"
  });
  const profile = buildPaymentProfile([route], "Demo");

  assert.equal(profile.kind, "public-payment-profile");
  assert.equal(profile.routes[0].assetSymbol, "USDC");
  assert.equal(profile.routes[0].note, undefined);
  assert.equal(getQrPayload(route), `ethereum:${evmAddress}`);
});

test("encrypts and restores a local backup", async () => {
  const routes = [
    {
      id: "route-1",
      networkId: "evm",
      customNetworkName: "",
      assetSymbol: "ETH",
      assetName: "Ether",
      address: evmAddress,
      memo: "",
      note: "main",
      createdAt: "2026-05-31T00:00:00.000Z"
    }
  ];

  const backup = await encryptBackup(routes, "a-long-password");
  assert.notEqual(backup.ciphertext, JSON.stringify({ routes }));
  assert.deepEqual(await decryptBackup(backup, "a-long-password"), routes);
  await assert.rejects(() => decryptBackup(backup, "wrong-password"), /incorrect/i);
});
