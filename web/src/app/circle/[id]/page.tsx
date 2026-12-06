"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  GavelIcon,
  HandCoinsIcon,
  RefreshCwIcon,
  Share2Icon,
  UserPlusIcon,
  WalletIcon,
} from "lucide-react";
import { toast } from "sonner";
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
  circleInviteUrl,
  formatCountdown,
  formatUgnotToGnot,
  gnowebRealmUrl,
  truncateAddress,
} from "@/lib/gno-config";
import { fetchCircleDetailLive, type CircleDetail } from "@/lib/onyx-rpc";

function CircleDetailContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const isInvite = searchParams.get("invite") === "1";
  const circleId = Number.parseInt(params.id, 10);

  const { address, connect, runTxWithToast } = useWallet();
  const [circle, setCircle] = useState<CircleDetail | null>(null);
  const [blockHeight, setBlockHeight] = useState<number>(0);
  const [nowUnix, setNowUnix] = useState<number>(() =>
    Math.floor(Date.now() / 1000)
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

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

  useEffect(() => {
    const interval = setInterval(() => {
      setNowUnix(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const myMember =
    address && circle
      ? circle.members.find((m) => m.address === address) ?? null
      : null;

  const liveSecondsRemaining =
    circle?.status === "ACTIVE" && circle.roundDeadlineUnix !== null
      ? Math.max(0, circle.roundDeadlineUnix - nowUnix)
      : null;

  const isDeadlinePassed =
    circle?.status === "ACTIVE" &&
    circle.roundDeadlineUnix !== null &&
    nowUnix > circle.roundDeadlineUnix;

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

  const inviteUrl = circle ? circleInviteUrl(circle.id) : "";

  const handleCopyInvite = async () => {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setCopiedInvite(true);
    toast.success("Invite link copied");
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  const handleShareInvite = async () => {
    if (!circle || !inviteUrl) return;
    const shareText = `Join "${circle.name}" on CirclePot (${formatUgnotToGnot(
      circle.contributionUgnot
    )} GNOT ${circle.frequency}, ${circle.maxMembers} members).`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `CirclePot: ${circle.name}`,
          text: shareText,
          url: inviteUrl,
        });
        return;
      } catch {
        // Fallback to WhatsApp if user cancelled or share unsupported
      }
    }
    const waUrl = `https://wa.me/?text=${encodeURIComponent(
      `${shareText} ${inviteUrl}`
    )}`;
    window.open(waUrl, "_blank", "noopener");
  };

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
          <Link href="/app">
            <ArrowLeftIcon data-icon="inline-start" />
            All Circles
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {circle?.status === "OPEN" && (
            <>
              <Button variant="outline" size="sm" onClick={handleCopyInvite}>
                {copiedInvite ? (
                  <CheckIcon data-icon="inline-start" />
                ) : (
                  <CopyIcon data-icon="inline-start" />
                )}
                {copiedInvite ? "Copied" : "Copy Invite Link"}
              </Button>
              <Button variant="outline" size="sm" onClick={handleShareInvite}>
                <Share2Icon data-icon="inline-start" />
                Share
              </Button>
            </>
          )}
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
            {isInvite && circle.status === "OPEN" && (
              <Card className="border-primary/40 bg-secondary/40">
                <CardHeader>
                  <CardTitle className="text-xl">
                    You&apos;re Invited to Join This Circle
                  </CardTitle>
                  <CardDescription>
                    {circle.maxMembers - circle.memberCount} of{" "}
                    {circle.maxMembers} spots remaining ·{" "}
                    {formatUgnotToGnot(circle.contributionUgnot)} GNOT{" "}
                    {circle.frequency} contribution ·{" "}
                    {formatUgnotToGnot(circle.bondUgnot)} GNOT refundable bond.
                  </CardDescription>
                </CardHeader>
                {canJoin && (
                  <CardContent>
                    <Button
                      size="lg"
                      disabled={pendingAction !== null}
                      onClick={() =>
                        handleAction("join", "Join Circle", (caller) =>
                          callJoinCircle(caller, circle.id, circle.bondUgnot)
                        )
                      }
                    >
                      <UserPlusIcon data-icon="inline-start" />
                      Join Circle ({formatUgnotToGnot(circle.bondUgnot)} GNOT
                      bond)
                    </Button>
                  </CardContent>
                )}
              </Card>
            )}

            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-3xl font-semibold tracking-tight">
                    {circle.name}
                  </h1>
                  <Badge variant="outline">{circle.frequency}</Badge>
                  <CircleStatusBadge status={circle.status} />
                </div>
                <p className="font-mono text-xs text-muted-foreground">
                  Circle #{circle.id} · Creator {truncateAddress(circle.creator)}{" "}
                  · Chain height #{blockHeight.toLocaleString("en-US")}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canJoin && !isInvite && (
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
                    Contribute ({formatUgnotToGnot(circle.contributionUgnot)}{" "}
                    GNOT)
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
                      ? `Withdraw Bond (${formatUgnotToGnot(
                          myMember.bondLockedUgnot
                        )} GNOT)`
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
                  Pot:{" "}
                  {formatUgnotToGnot(
                    circle.contributionUgnot * circle.maxMembers
                  )}{" "}
                  GNOT ({circle.frequency})
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Escrow Balance</CardDescription>
                  <CardTitle className="font-mono text-xl tabular-nums">
                    {formatUgnotToGnot(circle.escrowUgnot)} GNOT
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  Bond: {formatUgnotToGnot(circle.bondUgnot)} GNOT ·{" "}
                  {circle.memberCount}/{circle.maxMembers} members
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
                  {circle.currentRecipient
                    ? `Recipient: ${truncateAddress(
                        circle.currentRecipient,
                        7,
                        5
                      )}`
                    : circle.status === "COMPLETED"
                    ? "All rounds settled"
                    : "Starts when full"}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Round Countdown</CardDescription>
                  <CardTitle className="font-mono text-xl tabular-nums">
                    {liveSecondsRemaining !== null
                      ? formatCountdown(liveSecondsRemaining)
                      : "—"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="font-mono text-xs text-muted-foreground">
                  {circle.roundDeadlineUnix !== null
                    ? `Due ${new Date(
                        circle.roundDeadlineUnix * 1000
                      ).toLocaleString()}`
                    : "Not active"}
                </CardContent>
              </Card>
            </section>

            <Separator />

            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-semibold tracking-tight">
                Payout Rotation Schedule
              </h2>
              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Round</TableHead>
                        <TableHead>Slot</TableHead>
                        <TableHead>Recipient Address</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {circle.schedule.map((row) => (
                        <TableRow key={row.round}>
                          <TableCell className="font-mono">
                            Round {row.round}
                          </TableCell>
                          <TableCell className="font-mono">#{row.slot}</TableCell>
                          <TableCell className="font-mono text-xs">
                            {row.member === "Open Slot" ? (
                              <span className="text-muted-foreground">
                                Open Slot
                              </span>
                            ) : (
                              <div className="flex items-center gap-2">
                                {truncateAddress(row.member, 10, 6)}
                                {address === row.member && (
                                  <Badge variant="secondary">You</Badge>
                                )}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            {row.status === "Paid Out" ? (
                              <Badge variant="secondary">Paid Out</Badge>
                            ) : row.status === "Up Next" ? (
                              <Badge variant="default">Up Next</Badge>
                            ) : (
                              <Badge variant="outline">{row.status}</Badge>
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
