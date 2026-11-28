"use client";

import React, { useState } from "react";
import { PlusIcon } from "lucide-react";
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
import { parseGnotToUgnot } from "@/lib/gno-config";

export function CreateCircleDialog({
  onCreated,
}: {
  onCreated: () => Promise<void> | void;
}) {
  const { address, connect, runTxWithToast } = useWallet();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [contributionGnot, setContributionGnot] = useState("1");
  const [bondGnot, setBondGnot] = useState("2");
  const [maxMembers, setMaxMembers] = useState("4");
  const [cycleBlocks, setCycleBlocks] = useState("200");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
    if (!Number.isInteger(membersInt) || membersInt < 2 || membersInt > 20) {
      setErrorMsg("Max members must be between 2 and 20.");
      return;
    }

    const blocksInt = Number.parseInt(cycleBlocks, 10);
    if (!Number.isInteger(blocksInt) || blocksInt <= 0) {
      setErrorMsg("Cycle length must be a positive number of blocks.");
      return;
    }

    setSubmitting(true);
    const ok = await runTxWithToast(
      `Create "${trimmedName}"`,
      () =>
        callCreateCircle(address, {
          name: trimmedName,
          contributionUgnot,
          bondUgnot,
          maxMembers: membersInt,
          cycleBlocks: blocksInt,
        }),
      onCreated
    );
    setSubmitting(false);

    if (ok) {
      setOpen(false);
      setName("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusIcon data-icon="inline-start" />
          Open a Circle
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Open a Savings Circle</DialogTitle>
          <DialogDescription>
            Locks your security bond in slot 0 on Onyx. Others can join until all
            slots fill.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FieldGroup>
            <Field data-invalid={Boolean(errorMsg) || undefined}>
              <FieldLabel htmlFor="circle-name">Circle Name</FieldLabel>
              <Input
                id="circle-name"
                placeholder="Builders Mutual #1"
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
                <FieldLabel htmlFor="bond-gnot">Security Bond (GNOT)</FieldLabel>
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
                  max={20}
                  value={maxMembers}
                  onChange={(e) => setMaxMembers(e.target.value)}
                  required
                />
                <FieldDescription>2 to 20 participants</FieldDescription>
              </Field>

              <Field>
                <FieldLabel htmlFor="cycle-blocks">Cycle (Blocks)</FieldLabel>
                <Input
                  id="cycle-blocks"
                  type="number"
                  min={1}
                  value={cycleBlocks}
                  onChange={(e) => setCycleBlocks(e.target.value)}
                  required
                />
                <FieldDescription>Blocks per round</FieldDescription>
              </Field>
            </div>

            {errorMsg && <FieldError>{errorMsg}</FieldError>}
          </FieldGroup>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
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
      </DialogContent>
    </Dialog>
  );
}
