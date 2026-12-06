"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  LayersIcon,
  RefreshCwIcon,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateCircleDialog } from "@/components/create-circle-dialog";
import {
  CircleStatusBadge,
  CreditTierBadge,
} from "@/components/status-badge";
import { useWallet } from "@/components/wallet-provider";
import { formatUgnotToGnot, truncateAddress } from "@/lib/gno-config";
import { fetchHomeChainState, type HomeChainState } from "@/lib/onyx-rpc";

export default function DashboardPage() {
  const { address, creditScore } = useWallet();
  const [state, setState] = useState<HomeChainState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchHomeChainState();
      setState(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to query live Onyx RPC state."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeOrOpenCount = state
    ? state.circles.filter((c) => c.status !== "COMPLETED").length
    : 0;

  const totalLockedBondUgnot = state
    ? state.circles
        .filter((c) => c.status !== "COMPLETED")
        .reduce((acc, c) => acc + c.bondUgnot * c.memberCount, 0)
    : 0;

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Community Savings Ledger
          </h1>
          <p className="max-w-xl text-sm text-muted-foreground">
            Bond-backed rotating savings circles settled directly on Onyx. Every
            payout, slash, and credit tier is read live from chain state.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCwIcon data-icon="inline-start" />
            Refresh
          </Button>
          <CreateCircleDialog onCreated={loadData} />
        </div>
      </section>

      {error && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Unable to reach Onyx RPC</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active &amp; Open Circles</CardDescription>
            <CardTitle className="font-mono text-2xl tabular-nums">
              {loading && !state ? <Skeleton className="h-8 w-16" /> : activeOrOpenCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {state
              ? `Block #${state.blockHeight.toLocaleString("en-US")}`
              : "Querying onyx-1…"}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Locked Bond</CardDescription>
            <CardTitle className="font-mono text-2xl tabular-nums">
              {loading && !state ? (
                <Skeleton className="h-8 w-28" />
              ) : (
                `${formatUgnotToGnot(totalLockedBondUgnot)} GNOT`
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Collateral backing active rounds
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Your Credit Standing</CardDescription>
            <CardTitle className="text-2xl">
              {address && creditScore ? (
                <CreditTierBadge
                  tier={creditScore.tier}
                  score={creditScore.score}
                />
              ) : (
                <span className="text-base font-normal text-muted-foreground">
                  {address ? "Loading score…" : "Connect Adena"}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {address
              ? truncateAddress(address, 9, 6)
              : "Deterministic score from p/creditscore"}
          </CardContent>
        </Card>
      </section>

      <Separator />

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-tight">
            Savings Circles
          </h2>
          {state && (
            <span className="font-mono text-xs text-muted-foreground">
              {state.circles.length} total
            </span>
          )}
        </div>

        {loading && !state ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <Card key={n}>
                <CardHeader>
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-24" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-16 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : state && state.circles.length === 0 ? (
          <Empty className="border bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <LayersIcon />
              </EmptyMedia>
              <EmptyTitle>No circles on-chain yet</EmptyTitle>
              <EmptyDescription>
                Open the first savings circle on Onyx to begin building
                on-chain credit history.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <CreateCircleDialog onCreated={loadData} />
            </EmptyContent>
          </Empty>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {state?.circles.map((circle) => (
              <Card key={circle.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg leading-snug">
                      {circle.name}
                    </CardTitle>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline">{circle.frequency}</Badge>
                      <CircleStatusBadge status={circle.status} />
                    </div>
                  </div>
                  <CardDescription className="font-mono text-xs">
                    Circle #{circle.id} · Round {circle.currentRound}/
                    {circle.maxMembers}
                  </CardDescription>
                </CardHeader>

                <CardContent className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <div className="text-xs text-muted-foreground">
                      Contribution
                    </div>
                    <div className="font-mono font-medium tabular-nums">
                      {formatUgnotToGnot(circle.contributionUgnot)} GNOT
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">
                      Security Bond
                    </div>
                    <div className="font-mono font-medium tabular-nums">
                      {formatUgnotToGnot(circle.bondUgnot)} GNOT
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Members</div>
                    <div className="font-mono font-medium tabular-nums">
                      {circle.memberCount}/{circle.maxMembers}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Escrow</div>
                    <div className="font-mono font-medium tabular-nums">
                      {formatUgnotToGnot(circle.escrowUgnot)} GNOT
                    </div>
                  </div>
                </CardContent>

                <CardFooter>
                  <Button variant="outline" className="w-full" asChild>
                    <Link href={`/circle/${circle.id}`}>
                      Inspect Ledger
                      <ArrowRightIcon data-icon="inline-end" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>

      {state && state.scoreboard.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold tracking-tight">
            Credit Scoreboard
          </h2>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Address</TableHead>
                    <TableHead>Standing</TableHead>
                    <TableHead className="text-right">On-Time</TableHead>
                    <TableHead className="text-right">Late</TableHead>
                    <TableHead className="text-right">Slashes</TableHead>
                    <TableHead className="text-right">Completed</TableHead>
                    <TableHead className="text-right">Streak</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.scoreboard.map((row) => (
                    <TableRow key={row.address}>
                      <TableCell className="font-mono text-xs">
                        {truncateAddress(row.address, 10, 6)}
                      </TableCell>
                      <TableCell>
                        <CreditTierBadge tier={row.tier} score={row.score} />
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {row.onTime}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {row.late}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {row.slashes}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {row.completed}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {row.streak}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </section>
      )}
    </div>
  );
}
