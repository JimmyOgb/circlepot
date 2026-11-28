"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { toast } from "sonner";
import { ONYX_CHAIN_ID, gnoscanTxUrl } from "@/lib/gno-config";
import { getAdena } from "@/lib/adena";
import {
  fetchAccountBalanceUgnot,
  fetchCreditScoreLive,
} from "@/lib/onyx-rpc";

interface WalletContextValue {
  address: string | null;
  chainId: string | null;
  balanceUgnot: number | null;
  creditScore: { score: number; tier: string } | null;
  hasAdena: boolean;
  isConnecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  refreshAccount: () => Promise<void>;
  runTxWithToast: (
    label: string,
    fn: () => Promise<string>,
    onConfirmed?: () => Promise<void> | void
  ) => Promise<boolean>;
}

const WalletContext = createContext<WalletContextValue | null>(null);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [hasAdena, setHasAdena] = useState(false);
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<string | null>(null);
  const [balanceUgnot, setBalanceUgnot] = useState<number | null>(null);
  const [creditScore, setCreditScore] = useState<{
    score: number;
    tier: string;
  } | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  const loadOnChainAccount = useCallback(async (addr: string) => {
    try {
      const [bal, cs] = await Promise.all([
        fetchAccountBalanceUgnot(addr),
        fetchCreditScoreLive(addr).catch(() => null),
      ]);
      setBalanceUgnot(bal);
      setCreditScore(cs);
    } catch {
      // Keep previous values if transient RPC error occurs
    }
  }, []);

  const refreshAccount = useCallback(async () => {
    const adena = getAdena();
    if (!adena || !address) return;
    try {
      const acct = await adena.GetAccount();
      if (acct.status === "success" && acct.data?.address) {
        setAddress(acct.data.address);
        setChainId(acct.data.chainId || null);
        await loadOnChainAccount(acct.data.address);
      }
    } catch {
      await loadOnChainAccount(address);
    }
  }, [address, loadOnChainAccount]);

  useEffect(() => {
    const detect = () => {
      const adena = getAdena();
      if (adena) {
        setHasAdena(true);
        adena.On?.("changedAccount", async (newAddr: string) => {
          if (newAddr) {
            setAddress(newAddr);
            await loadOnChainAccount(newAddr);
          } else {
            setAddress(null);
            setBalanceUgnot(null);
            setCreditScore(null);
          }
        });
        adena.On?.("changedNetwork", async (newChain: string) => {
          setChainId(newChain || null);
          if (address) {
            await loadOnChainAccount(address);
          }
        });
      }
    };
    detect();
    const timer = setTimeout(detect, 500);
    return () => clearTimeout(timer);
  }, [address, loadOnChainAccount]);

  const connect = useCallback(async () => {
    const adena = getAdena();
    if (!adena) {
      toast.error("Adena Wallet not detected", {
        description: "Install the Adena browser extension to sign transactions.",
      });
      return;
    }

    setIsConnecting(true);
    try {
      await adena.AddEstablish("CirclePot");
      const acct = await adena.GetAccount();
      if (acct.status !== "success" || !acct.data?.address) {
        throw new Error(acct.message || "Could not read Adena account");
      }

      if (acct.data.chainId && acct.data.chainId !== ONYX_CHAIN_ID) {
        if (adena.SwitchNetwork) {
          await adena.SwitchNetwork(ONYX_CHAIN_ID);
        } else {
          toast.warning(`Switch Adena network to ${ONYX_CHAIN_ID}`);
        }
      }

      setAddress(acct.data.address);
      setChainId(acct.data.chainId || ONYX_CHAIN_ID);
      await loadOnChainAccount(acct.data.address);
      toast.success("Wallet connected");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to connect Adena";
      toast.error("Connection failed", { description: msg });
    } finally {
      setIsConnecting(false);
    }
  }, [loadOnChainAccount]);

  const disconnect = useCallback(() => {
    setAddress(null);
    setChainId(null);
    setBalanceUgnot(null);
    setCreditScore(null);
  }, []);

  const runTxWithToast = useCallback(
    async (
      label: string,
      fn: () => Promise<string>,
      onConfirmed?: () => Promise<void> | void
    ): Promise<boolean> => {
      const toastId = toast.loading(`Waiting for signature: ${label}…`);
      try {
        const hash = await fn();
        toast.loading(`Confirming on ${ONYX_CHAIN_ID}…`, {
          id: toastId,
          description: `Tx ${hash.slice(0, 12)}…`,
        });

        // Wait ~2.5s for block inclusion before refreshing on-chain state
        await new Promise((resolve) => setTimeout(resolve, 2500));
        await Promise.all([refreshAccount(), onConfirmed?.()]);

        toast.success(`${label} confirmed`, {
          id: toastId,
          description: `Tx ${hash.slice(0, 14)}…`,
          action: {
            label: "View on Gnoscan",
            onClick: () => window.open(gnoscanTxUrl(hash), "_blank", "noopener"),
          },
        });
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Transaction failed";
        toast.error(`${label} failed`, {
          id: toastId,
          description: msg,
        });
        return false;
      }
    },
    [refreshAccount]
  );

  return (
    <WalletContext.Provider
      value={{
        address,
        chainId,
        balanceUgnot,
        creditScore,
        hasAdena,
        isConnecting,
        connect,
        disconnect,
        refreshAccount,
        runTxWithToast,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error("useWallet must be used inside WalletProvider");
  }
  return ctx;
}
