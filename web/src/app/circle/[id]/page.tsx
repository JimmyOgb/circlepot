"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  ExternalLinkIcon,
  GavelIcon,
  HandCoinsIcon,
  RefreshCwIcon,
  UserPlusIcon,
  WalletIcon,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import {
  CircleStatusBadge,
  CreditTierBadge,
} from "@/components/status-badge";
import { useWallet } from "@/components/wallet-provider";
import {
  callContribute,
  callJoinCircle,
  callSlashAndSettle,
  callWithdrawBond,
} from "@/lib/adena";
import {
  formatUgnotToGnot,
  gnowebRealmUrl,
  truncateAddress,
} from "@/lib/gno-config";
import { fetchCircleDetailLive, type CircleDetail } from "@/lib/onyx-rpc";

function CircleDetailContent() {
  const params = useParams<{ id: string }>();
  const circleId = Number.parseInt(params.id, 10);

  const { address, connect, runTxWithToast } = useWallet();
  const [circle, setCircle] = useState<CircleDetail | null>(null);
  const [blockHeight, setBlockHeight] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  const loadCircle = useCallback(async () => {
    if (!Number.isInteger(circleId) || circleId <= 0) {
      setError("Invalid circle ID.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetchCircleDetailLive(circleId);
      if (!res.circle) {
        setError(`Circle #${circleId} not found on Onyx.`);
        setCircle(null);
      } else {
        setCircle(res.circle);
        setBlockHeight(res.blockHeight);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load circle from Onyx."
      );
    } finally {
      setLoading(false);
    }
  }, [circleId]);

  useEffect(() => {
    loadCircle();
  }, [loadCircle]);

  const myMember =
    address && circle
      ? circle.members.find((m) => m.address === address) ?? null
      : null;

  const isDeadlinePassed =
    circle?.status === "ACTIVE" &&
    circle.roundDeadline !== null &&
    blockHeight > circle.roundDeadline;

  const currentRecipient =
    circle?.status === "ACTIVE" && circle.currentRound > 0
      ? circle.members[circle.currentRound - 1]?.address ?? null
      : null;

  const canJoin =
    circle?.status === "OPEN" &&
    circle.memberCount < circle.maxMembers &&
    (!address || !myMember);

  const canContribute =
    circle?.status === "ACTIVE" &&
    Boolean(myMember) &&
    !myMember?.paidThisRound;

  const canSlash = Boolean(isDeadlinePassed);

  const canWithdraw =
    circle?.status === "COMPLETED" &&
    Boolean(myMember) &&
    (myMember?.bondLockedUgnot ?? 0) > 0;

  const handleAction = async (
    actionKey: string,
    label: string,
    txFn: (caller: string) => Promise<string>
  ) => {
    if (!address) {
      await connect();
      return;
    }
    setPendingAction(actionKey);
    await runTxWithToast(label, () => txFn(address), loadCircle);
    setPendingAction(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link href="/">
            <ArrowLeftIcon data-icon="inline-start" />
            All Circles
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadCircle}
            disabled={loading}
          >
            <RefreshCwIcon data-icon="inline-start" />
            Refresh
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a
              href={gnowebRealmUrl(`circle/${circleId}`)}
              target="_blank"
              rel="noreferrer"
            >
              View on gnoweb
              <ExternalLinkIcon data-icon="inline-end" />
            </a>
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading && !circle ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : (
        circle && (
          <>
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-3">
                  <h1 className="text-3xl font-semibold tracking-tight">
                    {circle.name}
                  </h1>
                  <CircleStatusBadge status={circle.status} />
                </div>
                <p className="font-mono text-xs text-muted-foreground">
                  Circle #{circle.id} · Creator {truncateAddress(circle.creator)} ·
                  Chain height #{blockHeight.toLocaleString("en-US")}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canJoin && (
                  <Button
                    disabled={pendingAction !== null}
                    onClick={() =>
                      handleAction("join", "Join Circle", (caller) =>
                        callJoinCircle(caller, circle.id, circle.bondUgnot)
                      )
                    }
                  >
                    <UserPlusIcon data-icon="inline-start" />
                    Join ({formatUgnotToGnot(circle.bondUgnot)} GNOT bond)
                  </Button>
                )}

                {canContribute && (
                  <Button
                    disabled={pendingAction !== null}
                    onClick={() =>
                      handleAction("contribute", "Contribute Round", (caller) =>
                        callContribute(
                          caller,
                          circle.id,
                          circle.contributionUgnot
                        )
                      )
                    }
                  >
                    <HandCoinsIcon data-icon="inline-start" />
                    Contribute ({formatUgnotToGnot(circle.contributionUgnot)} GNOT)
                  </Button>
                )}

                {circle.status === "ACTIVE" && (
                  <Button
                    variant={canSlash ? "destructive" : "outline"}
                    disabled={!canSlash || pendingAction !== null}
                    onClick={() =>
                      handleAction("slash", "Slash & Settle", (caller) =>
                        callSlashAndSettle(caller, circle.id)
                      )
                    }
                  >
                    <GavelIcon data-icon="inline-start" />
                    Slash &amp; Settle
                  </Button>
                )}

                {circle.status === "COMPLETED" && myMember && (
                  <Button
                    disabled={!canWithdraw || pendingAction !== null}
                    onClick={() =>
                      handleAction("withdraw", "Withdraw Bond", (caller) =>
                        callWithdrawBond(caller, circle.id)
                      )
                    }
                  >
                    <WalletIcon data-icon="inline-start" />
                    {myMember.bondLockedUgnot > 0
                      ? `Withdraw Bond (${formatUgnotToGnot(myMember.bondLockedUgnot)} GNOT)`
                      : "Bond Withdrawn"}
                  </Button>
                )}
              </div>
            </section>

            <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Contribution</CardDescription>
                  <CardTitle className="font-mono text-xl tabular-nums">
                    {formatUgnotToGnot(circle.contributionUgnot)} GNOT
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  Pot: {formatUgnotToGnot(circle.contributionUgnot * circle.maxMembers)} GNOT
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Security Bond</CardDescription>
                  <CardTitle className="font-mono text-xl tabular-nums">
                    {formatUgnotToGnot(circle.bondUgnot)} GNOT
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  Members: {circle.memberCount}/{circle.maxMembers}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Current Round</CardDescription>
                  <CardTitle className="font-mono text-xl tabular-nums">
                    {circle.status === "OPEN"
                      ? "Waiting for members"
                      : `${circle.currentRound} / ${circle.maxMembers}`}
                  </CardTitle>
                </CardHeader>
                <CardContent className="font-mono text-xs text-muted-foreground">
                  {currentRecipient
                    ? `Recipient: ${truncateAddress(currentRecipient, 7, 5)}`
                    : circle.status === "COMPLETED"
                    ? "All rounds settled"
                    : "Starts when full"}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Round Deadline</CardDescription>
                  <CardTitle className="font-mono text-xl tabular-nums">
                    {circle.status === "ACTIVE" && circle.roundDeadline !== null
                      ? isDeadlinePassed
                        ? "Deadline passed"
                        : `${circle.blocksRemaining ?? 0} blocks`
                      : "—"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="font-mono text-xs text-muted-foreground">
                  {circle.roundDeadline !== null
                    ? `Target block #${circle.roundDeadline.toLocaleString("en-US")}`
                    : "Not active"}
                </CardContent>
              </Card>
            </section>

            <Separator />

            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-semibold tracking-tight">
                Member Roster
              </h2>
              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Slot</TableHead>
                        <TableHead>Member</TableHead>
                        <TableHead>Credit Tier</TableHead>
                        <TableHead className="text-right">Bond Locked</TableHead>
                        <TableHead>Round Payment</TableHead>
                        <TableHead>Pot Received</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {circle.members.map((m) => (
                        <TableRow key={m.address}>
                          <TableCell className="font-mono">#{m.slot}</TableCell>
                          <TableCell className="font-mono text-xs">
                            <div className="flex items-center gap-2">
                              {truncateAddress(m.address, 10, 6)}
                              {address === m.address && (
                                <Badge variant="secondary">You</Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <CreditTierBadge tier={m.tier} score={m.score} />
                          </TableCell>
                          <TableCell className="text-right font-mono tabular-nums">
                            {formatUgnotToGnot(m.bondLockedUgnot)} GNOT
                          </TableCell>
                          <TableCell>
                            {m.paidThisRound ? (
                              <Badge variant="default">
                                <CheckCircle2Icon data-icon="inline-start" />
                                Paid
                              </Badge>
                            ) : (
                              <Badge variant="outline">Pending</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {m.hasReceivedPot ? (
                              <Badge variant="secondary">Received</Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                Queued
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-semibold tracking-tight">
                Payout History
              </h2>
              <Card>
                <CardContent className="p-0">
                  {circle.payouts.length === 0 ? (
                    <div className="p-6 text-center text-sm text-muted-foreground">
                      No rounds settled yet.
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Round</TableHead>
                          <TableHead>Recipient</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                          <TableHead className="text-right">Block</TableHead>
                          <TableHead className="text-right">Slashed</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {circle.payouts.map((p) => (
                          <TableRow key={p.round}>
                            <TableCell className="font-mono">
                              Round {p.round}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {truncateAddress(p.recipient, 10, 6)}
                            </TableCell>
                            <TableCell className="text-right font-mono tabular-nums">
                              {formatUgnotToGnot(p.amountUgnot)} GNOT
                            </TableCell>
                            <TableCell className="text-right font-mono tabular-nums">
                              #{p.height.toLocaleString("en-US")}
                            </TableCell>
                            <TableCell className="text-right font-mono tabular-nums">
                              {p.slashed}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </section>
          </>
        )
      )}
    </div>
  );
}

export default function CircleDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-32 w-full" />
        </div>
      }
    >
      <CircleDetailContent />
    </Suspense>
  );
}
