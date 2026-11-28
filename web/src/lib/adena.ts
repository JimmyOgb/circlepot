import { CIRCLEPOT_REALM_PATH, ONYX_CHAIN_ID } from "./gno-config";

export interface AdenaAccountData {
  accountNumber: string;
  address: string;
  coins: string;
  chainId: string;
  publicKey: {
    "@type": string;
    value: string;
  };
  sequence: string;
  status: string;
}

export interface AdenaResponse<T = unknown> {
  code: number;
  status: "success" | "failure";
  type: string;
  message: string;
  data: T;
}

export interface AdenaTxResult {
  hash?: string;
  height?: string;
  deliver_tx?: {
    ResponseBase?: {
      Error?: unknown;
      Log?: string;
    };
  };
}

export interface AdenaContractMessage {
  type: "/vm.m_call";
  value: {
    caller: string;
    send: string;
    pkg_path: string;
    func: string;
    args: string[];
  };
}

export interface AdenaProvider {
  AddEstablish: (name: string) => Promise<AdenaResponse>;
  GetAccount: () => Promise<AdenaResponse<AdenaAccountData>>;
  SwitchNetwork?: (chainId: string) => Promise<AdenaResponse>;
  DoContract: (params: {
    messages: AdenaContractMessage[];
    gasFee?: number;
    gasWanted?: number;
    memo?: string;
  }) => Promise<AdenaResponse<AdenaTxResult>>;
  On?: (event: string, callback: (data: string) => void) => void;
}

declare global {
  interface Window {
    adena?: AdenaProvider;
  }
}

export function getAdena(): AdenaProvider | null {
  if (typeof window === "undefined") return null;
  return window.adena ?? null;
}

async function executeMsgCall(params: {
  caller: string;
  func: string;
  args: string[];
  sendUgnot?: number;
  memo?: string;
}): Promise<string> {
  const adena = getAdena();
  if (!adena) {
    throw new Error("Adena Wallet extension is not installed.");
  }

  const send =
    params.sendUgnot && params.sendUgnot > 0 ? `${params.sendUgnot}ugnot` : "";

  const resp = await adena.DoContract({
    messages: [
      {
        type: "/vm.m_call",
        value: {
          caller: params.caller,
          send,
          pkg_path: CIRCLEPOT_REALM_PATH,
          func: params.func,
          args: params.args,
        },
      },
    ],
    gasFee: 10000,
    gasWanted: 5000000,
    memo: params.memo ?? `CirclePot ${params.func} on ${ONYX_CHAIN_ID}`,
  });

  if (resp.status !== "success" && resp.code !== 0) {
    throw new Error(resp.message || `Transaction failed (${resp.type})`);
  }

  const hash = resp.data?.hash;
  if (!hash) {
    throw new Error("Transaction broadcast did not return a transaction hash.");
  }
  return hash;
}

export async function callCreateCircle(
  caller: string,
  input: {
    name: string;
    contributionUgnot: number;
    bondUgnot: number;
    maxMembers: number;
    frequency: "daily" | "weekly" | "monthly";
  }
): Promise<string> {
  return executeMsgCall({
    caller,
    func: "CreateCircle",
    args: [
      input.name,
      String(input.contributionUgnot),
      String(input.bondUgnot),
      String(input.maxMembers),
      input.frequency,
    ],
    sendUgnot: input.bondUgnot,
  });
}

export async function callJoinCircle(
  caller: string,
  circleId: number,
  bondUgnot: number
): Promise<string> {
  return executeMsgCall({
    caller,
    func: "JoinCircle",
    args: [String(circleId)],
    sendUgnot: bondUgnot,
  });
}

export async function callContribute(
  caller: string,
  circleId: number,
  contributionUgnot: number
): Promise<string> {
  return executeMsgCall({
    caller,
    func: "Contribute",
    args: [String(circleId)],
    sendUgnot: contributionUgnot,
  });
}

export async function callSlashAndSettle(
  caller: string,
  circleId: number
): Promise<string> {
  return executeMsgCall({
    caller,
    func: "SlashAndSettle",
    args: [String(circleId)],
  });
}

export async function callWithdrawBond(
  caller: string,
  circleId: number
): Promise<string> {
  return executeMsgCall({
    caller,
    func: "WithdrawBond",
    args: [String(circleId)],
  });
}
