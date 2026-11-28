"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  PlusIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useWallet } from "@/components/wallet-provider";
import { callCreateCircle } from "@/lib/adena";
import {
  FREQUENCY_META,
  type CircleFrequency,
  circleInviteUrl,
  parseGnotToUgnot,
} from "@/lib/gno-config";
import { fetchHomeChainState } from "@/lib/onyx-rpc";

export function CreateCircleDialog({
  onCreated,
}: {
  onCreated: () => Promise<void> | void;
}) {
  const { address, connect, runTxWithToast } = useWallet();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdCircleId, setCreatedCircleId] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const [name, setName] = useState("");
  const [contributionGnot, setContributionGnot] = useState("10");
  const [bondGnot, setBondGnot] = useState("10");
  const [maxMembers, setMaxMembers] = useState("5");
  const [frequency, setFrequency] = useState<CircleFrequency>("monthly");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const summaryText = useMemo(() => {
    const members = Number.parseInt(maxMembers, 10);
    const contrib = Number.parseFloat(contributionGnot);
    const meta = FREQUENCY_META[frequency];
    if (
      !Number.isFinite(members) ||
      members < 2 ||
      !Number.isFinite(contrib) ||
      contrib <= 0
    ) {
      return "Enter valid member count and contribution to preview the payout cycle.";
    }
    const pot = contrib * members;
    const potStr = Number.isInteger(pot)
      ? pot.toLocaleString("en-US")
      : pot.toLocaleString("en-US", { maximumFractionDigits: 6 });
    const contribStr = Number.isInteger(contrib)
      ? contrib.toLocaleString("en-US")
      : contrib.toLocaleString("en-US", { maximumFractionDigits: 6 });

    return `${members} members × ${contribStr} GNOT ${meta.label} = ${potStr} GNOT lump sum paid out every ${meta.unitSingular} over ${members} ${meta.unitPlural}, 0% interest.`;
  }, [maxMembers, contributionGnot, frequency]);

  const resetForm = () => {
    setCreatedCircleId(null);
    setCopied(false);
    setErrorMsg(null);
    setName("");
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      resetForm();
    }
  };

  const handleCopyInvite = async (url: string) => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Invite link copied");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!address) {
      await connect();
      return;
    }

    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length > 64) {
      setErrorMsg("Circle name must be between 1 and 64 characters.");
      return;
    }

    let contributionUgnot: number;
    let bondUgnot: number;
    try {
      contributionUgnot = parseGnotToUgnot(contributionGnot);
      bondUgnot = parseGnotToUgnot(bondGnot);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Invalid GNOT amount.");
      return;
    }

    if (bondUgnot < contributionUgnot) {
      setErrorMsg("Security bond must be at least the round contribution.");
      return;
    }

    const membersInt = Number.parseInt(maxMembers, 10);
    if (!Number.isInteger(membersInt) || membersInt < 2 || membersInt > 30) {
      setErrorMsg("Max members must be between 2 and 30.");
      return;
    }

    setSubmitting(true);
    let newId: number | null = null;
    const ok = await runTxWithToast(
      `Create "${trimmedName}"`,
      () =>
        callCreateCircle(address, {
          name: trimmedName,
          contributionUgnot,
          bondUgnot,
          maxMembers: membersInt,
          frequency,
        }),
      async () => {
        await onCreated();
        try {
          const home = await fetchHomeChainState();
          const matching = home.circles.filter((c) => c.name === trimmedName);
          const latest =
            matching.length > 0
              ? matching[matching.length - 1]
              : home.circles[home.circles.length - 1];
          if (latest) {
            newId = latest.id;
          }
        } catch {
          // Leave newId null if RPC read fails transiently
        }
      }
    );
    setSubmitting(false);

    if (ok) {
      if (newId !== null) {
        setCreatedCircleId(newId);
      } else {
        setOpen(false);
        resetForm();
      }
    }
  };

  const inviteLink =
    createdCircleId !== null ? circleInviteUrl(createdCircleId) : "";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusIcon data-icon="inline-start" />
          Open a Circle
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        {createdCircleId !== null ? (
          <>
            <DialogHeader>
              <DialogTitle>Circle Created — Share Invite Link</DialogTitle>
              <DialogDescription>
                Your security bond is locked in Slot #1 on Onyx. Share this link
                so members can review the terms and join.
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Input value={inviteLink} readOnly className="font-mono text-xs" />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => handleCopyInvite(inviteLink)}
                  title="Copy invite link"
                >
                  {copied ? <CheckIcon /> : <CopyIcon />}
                </Button>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
              >
                Done
              </Button>
              <Button asChild onClick={() => setOpen(false)}>
                <Link href={`/circle/${createdCircleId}`}>
                  View Circle
                  <ExternalLinkIcon data-icon="inline-end" />
                </Link>
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Open a Savings Circle</DialogTitle>
              <DialogDescription>
                Locks your security bond in Slot #1 on Onyx. Once all slots fill,
                rotating payouts begin automatically.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <FieldGroup>
                <Field data-invalid={Boolean(errorMsg) || undefined}>
                  <FieldLabel htmlFor="circle-name">Circle Name</FieldLabel>
                  <Input
                    id="circle-name"
                    placeholder="Lagos Builders Ajo"
                    maxLength={64}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field>
                    <FieldLabel htmlFor="contribution-gnot">
                      Contribution (GNOT)
                    </FieldLabel>
                    <Input
                      id="contribution-gnot"
                      type="number"
                      step="0.000001"
                      min="0.000001"
                      value={contributionGnot}
                      onChange={(e) => setContributionGnot(e.target.value)}
                      required
                    />
                    <FieldDescription>Per-round deposit</FieldDescription>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="bond-gnot">
                      Security Bond (GNOT)
                    </FieldLabel>
                    <Input
                      id="bond-gnot"
                      type="number"
                      step="0.000001"
                      min="0.000001"
                      value={bondGnot}
                      onChange={(e) => setBondGnot(e.target.value)}
                      required
                    />
                    <FieldDescription>Locked until completion</FieldDescription>
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field>
                    <FieldLabel htmlFor="max-members">Max Members</FieldLabel>
                    <Input
                      id="max-members"
                      type="number"
                      min={2}
                      max={30}
                      value={maxMembers}
                      onChange={(e) => setMaxMembers(e.target.value)}
                      required
                    />
                    <FieldDescription>2 to 30 participants</FieldDescription>
                  </Field>

                  <Field>
                    <FieldLabel>Schedule Frequency</FieldLabel>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(["daily", "weekly", "monthly"] as CircleFrequency[]).map(
                        (opt) => (
                          <Button
                            key={opt}
                            type="button"
                            size="sm"
                            variant={frequency === opt ? "default" : "outline"}
                            onClick={() => setFrequency(opt)}
                          >
                            {FREQUENCY_META[opt].label}
                          </Button>
                        )
                      )}
                    </div>
                    <FieldDescription>Payout cadence</FieldDescription>
                  </Field>
                </div>

                <Alert>
                  <AlertTitle>Ajo Summary Preview</AlertTitle>
                  <AlertDescription>{summaryText}</AlertDescription>
                </Alert>

                {errorMsg && <FieldError>{errorMsg}</FieldError>}
              </FieldGroup>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleOpenChange(false)}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting
                    ? "Broadcasting…"
                    : address
                    ? `Lock ${bondGnot || "0"} GNOT & Create`
                    : "Connect Adena to Create"}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
