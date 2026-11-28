import {
  CIRCLEPOT_REALM_PATH,
  ONYX_RPC_URL,
} from "./gno-config";

export type CircleStatus = "OPEN" | "ACTIVE" | "COMPLETED";

export interface CircleSummary {
  id: number;
  name: string;
  status: CircleStatus;
  currentRound: number;
  maxMembers: number;
  contributionUgnot: number;
  bondUgnot: number;
  memberCount: number;
}

export interface CircleMemberRow {
  slot: number;
  address: string;
  bondLockedUgnot: number;
  paidThisRound: boolean;
  hasReceivedPot: boolean;
  score: number;
  tier: string;
}

export interface PayoutRow {
  round: number;
  recipient: string;
  amountUgnot: number;
  height: number;
  slashed: number;
}

export interface CircleDetail {
  id: number;
  name: string;
  status: CircleStatus;
  creator: string;
  contributionUgnot: number;
  bondUgnot: number;
  memberCount: number;
  maxMembers: number;
  currentRound: number;
  roundDeadline: number | null;
  blocksRemaining: number | null;
  members: CircleMemberRow[];
  payouts: PayoutRow[];
}

export interface CreditScoreEntry {
  address: string;
  score: number;
  tier: string;
  onTime: number;
  late: number;
  slashes: number;
  completed: number;
  streak: number;
}

export interface HomeChainState {
  circles: CircleSummary[];
  scoreboard: CreditScoreEntry[];
  blockHeight: number;
  chainId: string;
}

function encodeBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decodeBase64Utf8(b64: string): string {
  if (!b64) return "";
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export async function fetchChainStatus(): Promise<{
  chainId: string;
  blockHeight: number;
}> {
  const res = await fetch(`${ONYX_RPC_URL}/status`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Onyx RPC /status returned HTTP ${res.status}`);
  }
  const json = await res.json();
  const result = json?.result ?? json;
  const chainId: string = result?.node_info?.network ?? "";
  const heightStr: string = result?.sync_info?.latest_block_height ?? "0";
  return {
    chainId,
    blockHeight: Number.parseInt(heightStr, 10) || 0,
  };
}

export async function abciQuery(path: string, data: string): Promise<string> {
  const res = await fetch(ONYX_RPC_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method: "abci_query",
      params: {
        path,
        data: encodeBase64Utf8(data),
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Onyx RPC abci_query returned HTTP ${res.status}`);
  }

  const json = await res.json();
  if (json?.error) {
    throw new Error(json.error.message || "RPC error");
  }

  const resp = json?.result?.response;
  if (!resp) {
    throw new Error("Empty ABCI response from Onyx RPC");
  }
  if (resp.ResponseBase?.Error || resp.Error) {
    const errMsg =
      resp.ResponseBase?.Log ||
      resp.Log ||
      JSON.stringify(resp.ResponseBase?.Error || resp.Error);
    throw new Error(`ABCI query failed: ${errMsg}`);
  }

  const rawData: string | null | undefined =
    resp.ResponseBase?.Data ?? resp.Data;
  if (!rawData) {
    return "";
  }
  return decodeBase64Utf8(rawData);
}

export async function fetchAccountBalanceUgnot(address: string): Promise<number> {
  if (!/^g1[0-9a-z]{38}$/.test(address)) {
    return 0;
  }
  const raw = await abciQuery(`bank/balances/${address}`, "");
  if (!raw) return 0;
  // Format from gno bank/balances is typically "100000000ugnot" or JSON
  const trimmed = raw.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const ugnot = parsed.find((c) => c?.denom === "ugnot");
        return Number(ugnot?.amount ?? 0);
      }
      if (typeof parsed?.coins === "string") {
        const match = parsed.coins.match(/(\d+)ugnot/);
        return match ? Number(match[1]) : 0;
      }
    } catch {
      // fall through to regex
    }
  }
  const match = trimmed.match(/(\d+)ugnot/);
  return match ? Number(match[1]) : 0;
}

export async function fetchCreditScoreLive(
  address: string
): Promise<{ score: number; tier: string }> {
  if (!/^g1[0-9a-z]{38}$/.test(address)) {
    throw new Error("Invalid bech32 address");
  }
  const expr = `${CIRCLEPOT_REALM_PATH}.GetCreditScore("${address}")`;
  const raw = await abciQuery("vm/qeval", expr);
  // Output format: "(300 int64)\n(\"New\" string)"
  const scoreMatch = raw.match(/\((-?\d+)\s+int64\)/);
  const tierMatch = raw.match(/\("([^"]+)"\s+string\)/);
  return {
    score: scoreMatch ? Number.parseInt(scoreMatch[1], 10) : 300,
    tier: tierMatch ? tierMatch[1] : "New",
  };
}

function unescapeMarkdownInline(s: string): string {
  return s.replace(/\\([\\`*_{}[\]()#+\-.!|<>])/g, "$1").trim();
}

function splitMarkdownRow(line: string): string[] {
  // Split on unescaped pipes
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const cells: string[] = [];
  let current = "";
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed[i] === "\\" && i + 1 < trimmed.length && trimmed[i + 1] === "|") {
      current += "|";
      i++;
    } else if (trimmed[i] === "|") {
      cells.push(current.trim());
      current = "";
    } else {
      current += trimmed[i];
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseHomeMarkdown(md: string): {
  circles: CircleSummary[];
  scoreboard: CreditScoreEntry[];
} {
  const circles: CircleSummary[] = [];
  const scoreboard: CreditScoreEntry[] = [];

  const lines = md.split(/\r?\n/);
  let section: "none" | "circles" | "scoreboard" = "none";

  for (const line of lines) {
    if (line.startsWith("## Active & Open Circles")) {
      section = "circles";
      continue;
    }
    if (line.startsWith("## Credit Scoreboard")) {
      section = "scoreboard";
      continue;
    }
    if (!line.startsWith("|")) continue;
    if (line.includes("|---")) continue;

    const cells = splitMarkdownRow(line);
    if (section === "circles" && cells.length >= 7) {
      // Header row check
      if (cells[0] === "ID") continue;
      // [#1](/r/...:circle/1)
      const idMatch = cells[0].match(/#(\d+)/);
      if (!idMatch) continue;
      const [roundStr, maxStr] = cells[3].split("/");
      const [memCountStr] = cells[6].split("/");
      circles.push({
        id: Number.parseInt(idMatch[1], 10),
        name: unescapeMarkdownInline(cells[1]),
        status: cells[2] as CircleStatus,
        currentRound: Number.parseInt(roundStr, 10) || 0,
        maxMembers: Number.parseInt(maxStr, 10) || 0,
        contributionUgnot: Number.parseInt(cells[4], 10) || 0,
        bondUgnot: Number.parseInt(cells[5], 10) || 0,
        memberCount: Number.parseInt(memCountStr, 10) || 0,
      });
    } else if (section === "scoreboard" && cells.length >= 8) {
      if (cells[0] === "Address") continue;
      scoreboard.push({
        address: cells[0],
        score: Number.parseInt(cells[1], 10) || 0,
        tier: cells[2],
        onTime: Number.parseInt(cells[3], 10) || 0,
        late: Number.parseInt(cells[4], 10) || 0,
        slashes: Number.parseInt(cells[5], 10) || 0,
        completed: Number.parseInt(cells[6], 10) || 0,
        streak: Number.parseInt(cells[7], 10) || 0,
      });
    }
  }

  return { circles, scoreboard };
}

export function parseCircleMarkdown(id: number, md: string): CircleDetail | null {
  if (md.includes("> [!WARNING]")) {
    return null;
  }

  const lines = md.split(/\r?\n/);
  let name = `Circle #${id}`;
  let status: CircleStatus = "OPEN";
  let creator = "";
  let contributionUgnot = 0;
  let bondUgnot = 0;
  let memberCount = 0;
  let maxMembers = 0;
  let currentRound = 0;
  let roundDeadline: number | null = null;
  let blocksRemaining: number | null = null;
  const members: CircleMemberRow[] = [];
  const payouts: PayoutRow[] = [];

  let section: "meta" | "roster" | "payouts" = "meta";

  for (const line of lines) {
    const titleMatch = line.match(/^#\s+Circle\s+#\d+:\s+(.+)$/);
    if (titleMatch) {
      name = unescapeMarkdownInline(titleMatch[1]);
      continue;
    }
    if (line.startsWith("## Member Roster")) {
      section = "roster";
      continue;
    }
    if (line.startsWith("## Payout History")) {
      section = "payouts";
      continue;
    }

    if (section === "meta") {
      if (line.startsWith("- **Status:**")) {
        status = line.replace("- **Status:**", "").trim() as CircleStatus;
      } else if (line.startsWith("- **Creator:**")) {
        creator = line.replace("- **Creator:**", "").trim();
      } else if (line.startsWith("- **Contribution:**")) {
        const m = line.match(/(\d+)\s+ugnot/);
        if (m) contributionUgnot = Number.parseInt(m[1], 10);
      } else if (line.startsWith("- **Bond:**")) {
        const m = line.match(/(\d+)\s+ugnot/);
        if (m) bondUgnot = Number.parseInt(m[1], 10);
      } else if (line.startsWith("- **Members:**")) {
        const m = line.match(/(\d+)\/(\d+)/);
        if (m) {
          memberCount = Number.parseInt(m[1], 10);
          maxMembers = Number.parseInt(m[2], 10);
        }
      } else if (line.startsWith("- **Current Round:**")) {
        const m = line.match(/(\d+)\/(\d+)/);
        if (m) currentRound = Number.parseInt(m[1], 10);
      } else if (line.startsWith("- **Round Deadline:**")) {
        const m = line.match(/block\s+(\d+)\s+\((\d+)\s+blocks remaining\)/);
        if (m) {
          roundDeadline = Number.parseInt(m[1], 10);
          blocksRemaining = Number.parseInt(m[2], 10);
        }
      }
      continue;
    }

    if (!line.startsWith("|") || line.includes("|---")) continue;
    const cells = splitMarkdownRow(line);

    if (section === "roster" && cells.length >= 6) {
      if (cells[0] === "Slot") continue;
      const bondMatch = cells[2].match(/(\d+)/);
      const scoreTierMatch = cells[5].match(/(-?\d+)\s+\(([^)]+)\)/);
      members.push({
        slot: Number.parseInt(cells[0], 10) || 0,
        address: cells[1],
        bondLockedUgnot: bondMatch ? Number.parseInt(bondMatch[1], 10) : 0,
        paidThisRound: cells[3] === "Yes",
        hasReceivedPot: cells[4] === "Yes",
        score: scoreTierMatch ? Number.parseInt(scoreTierMatch[1], 10) : 300,
        tier: scoreTierMatch ? scoreTierMatch[2] : "New",
      });
    } else if (section === "payouts" && cells.length >= 5) {
      if (cells[0] === "Round") continue;
      payouts.push({
        round: Number.parseInt(cells[0], 10) || 0,
        recipient: cells[1],
        amountUgnot: Number.parseInt(cells[2], 10) || 0,
        height: Number.parseInt(cells[3], 10) || 0,
        slashed: Number.parseInt(cells[4], 10) || 0,
      });
    }
  }

  return {
    id,
    name,
    status,
    creator,
    contributionUgnot,
    bondUgnot,
    memberCount,
    maxMembers,
    currentRound,
    roundDeadline,
    blocksRemaining,
    members,
    payouts,
  };
}

export async function fetchHomeChainState(): Promise<HomeChainState> {
  const [status, md] = await Promise.all([
    fetchChainStatus(),
    abciQuery("vm/qrender", `${CIRCLEPOT_REALM_PATH}:`),
  ]);
  const parsed = parseHomeMarkdown(md);
  return {
    ...parsed,
    blockHeight: status.blockHeight,
    chainId: status.chainId,
  };
}

export async function fetchCircleDetailLive(id: number): Promise<{
  circle: CircleDetail | null;
  blockHeight: number;
}> {
  const [status, md] = await Promise.all([
    fetchChainStatus(),
    abciQuery("vm/qrender", `${CIRCLEPOT_REALM_PATH}:circle/${id}`),
  ]);
  return {
    circle: parseCircleMarkdown(id, md),
    blockHeight: status.blockHeight,
  };
}
