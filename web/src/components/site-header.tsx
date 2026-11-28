"use client";

import Link from "next/link";
import {
  ExternalLinkIcon,
  LogOutIcon,
  RefreshCwIcon,
  WalletIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useWallet } from "@/components/wallet-provider";
import {
  ONYX_CHAIN_ID,
  formatUgnotToGnot,
  gnowebRealmUrl,
  truncateAddress,
} from "@/lib/gno-config";

export function SiteHeader() {
  const {
    address,
    balanceUgnot,
    hasAdena,
    adenaChecked,
    isConnecting,
    connect,
    disconnect,
    refreshAccount,
  } = useWallet();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-foreground hover:opacity-90"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary font-heading text-base font-semibold text-primary-foreground">
              C
            </span>
            <span className="font-heading text-xl font-semibold tracking-tight">
              CirclePot
            </span>
          </Link>
          <Badge variant="secondary" className="font-mono text-xs">
            {ONYX_CHAIN_ID}
          </Badge>
          <a
            href={gnowebRealmUrl()}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1 text-xs text-muted-foreground hover:text-foreground sm:inline-flex"
          >
            gnoweb
            <ExternalLinkIcon className="size-3" />
          </a>
        </div>

        <div className="flex items-center gap-2.5">
          {address ? (
            <>
              <div className="hidden items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-sm sm:flex">
                <span className="font-mono font-medium tabular-nums">
                  {balanceUgnot !== null
                    ? `${formatUgnotToGnot(balanceUgnot)} GNOT`
                    : "—"}
                </span>
                <Separator orientation="vertical" className="h-4" />
                <span className="font-mono text-xs text-muted-foreground">
                  {truncateAddress(address, 7, 5)}
                </span>
              </div>
              <Button
                variant="outline"
                size="icon-sm"
                onClick={refreshAccount}
                title="Refresh balance"
              >
                <RefreshCwIcon />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={disconnect}
              >
                <LogOutIcon data-icon="inline-start" />
                Disconnect
              </Button>
            </>
          ) : !adenaChecked || hasAdena ? (
            <Button onClick={connect} disabled={isConnecting} size="sm">
              <WalletIcon data-icon="inline-start" />
              {isConnecting ? "Connecting…" : "Connect Wallet"}
            </Button>
          ) : (
            <Button variant="outline" size="sm" asChild>
              <a
                href="https://adena.app"
                target="_blank"
                rel="noreferrer"
              >
                <WalletIcon data-icon="inline-start" />
                Install Adena Wallet
              </a>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
