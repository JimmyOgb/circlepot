"use client";

import { Badge } from "@/components/ui/badge";
import type { CircleStatus } from "@/lib/onyx-rpc";

export function CircleStatusBadge({ status }: { status: CircleStatus }) {
  if (status === "ACTIVE") {
    return <Badge variant="default">Active</Badge>;
  }
  if (status === "COMPLETED") {
    return <Badge variant="secondary">Completed</Badge>;
  }
  return <Badge variant="outline">Open</Badge>;
}

export function CreditTierBadge({
  tier,
  score,
}: {
  tier: string;
  score?: number;
}) {
  const variant =
    tier === "Elder" || tier === "Trusted"
      ? "default"
      : tier === "Reliable"
      ? "secondary"
      : "outline";

  return (
    <Badge variant={variant} className="font-mono tabular-nums">
      {score !== undefined ? `${score} · ${tier}` : tier}
    </Badge>
  );
}
