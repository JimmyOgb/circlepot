export const ONYX_RPC_URL = "https://rpc.onyx.testnets.gno.land:443";
export const ONYX_CHAIN_ID = "onyx-1";
export const GNOWEB_BASE_URL = "https://onyx.testnets.gno.land";
export const GNOSCAN_BASE_URL = "https://gnoscan.io";

export const DEPLOYER_ADDRESS = "g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e";
export const CIRCLEPOT_REALM_PATH = `gno.land/r/${DEPLOYER_ADDRESS}/circlepot`;
export const CREDITSCORE_PKG_PATH = `gno.land/p/${DEPLOYER_ADDRESS}/creditscore`;

export const UGNOT_PER_GNOT = 1_000_000;

export function gnowebRealmUrl(subpath = ""): string {
  const clean = subpath.replace(/^\/+/, "");
  return clean
    ? `${GNOWEB_BASE_URL}/r/${DEPLOYER_ADDRESS}/circlepot:${clean}`
    : `${GNOWEB_BASE_URL}/r/${DEPLOYER_ADDRESS}/circlepot`;
}

export function gnoscanTxUrl(hash: string): string {
  return `${GNOSCAN_BASE_URL}/transactions/details?txhash=${encodeURIComponent(hash)}&chainId=${ONYX_CHAIN_ID}`;
}

export function formatUgnotToGnot(ugnot: number | bigint): string {
  const value = typeof ugnot === "bigint" ? Number(ugnot) : ugnot;
  const gnot = value / UGNOT_PER_GNOT;
  if (Number.isInteger(gnot)) {
    return gnot.toLocaleString("en-US");
  }
  return gnot.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  });
}

export function parseGnotToUgnot(input: string): number {
  const trimmed = input.trim();
  if (!/^\d+(\.\d{1,6})?$/.test(trimmed)) {
    throw new Error("Enter a valid GNOT amount (up to 6 decimal places).");
  }
  const [whole, frac = ""] = trimmed.split(".");
  const paddedFrac = frac.padEnd(6, "0");
  const result = Number(whole) * UGNOT_PER_GNOT + Number(paddedFrac);
  if (!Number.isSafeInteger(result) || result <= 0) {
    throw new Error("Amount must be a positive integer in ugnot.");
  }
  return result;
}

export function truncateAddress(addr: string, head = 8, tail = 6): string {
  if (addr.length <= head + tail + 3) return addr;
  return `${addr.slice(0, head)}…${addr.slice(-tail)}`;
}
