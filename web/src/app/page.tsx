import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  ExternalLinkIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CIRCLEPOT_REALM_PATH,
  CREDITSCORE_PKG_PATH,
  formatUgnotToGnot,
  gnowebRealmUrl,
} from "@/lib/gno-config";
import { fetchHomeChainState, type HomeChainState } from "@/lib/onyx-rpc";

const REALM_DEPLOY_BLOCK = 1478287;
const CREDITSCORE_DEPLOY_BLOCK = 1477651;

const WALKTHROUGH_STEPS = [
  {
    step: "01",
    title: "Open a Circle",
    description: (
      <>
        Daily, Weekly, or Monthly cadence with fixed{" "}
        <code className="rounded bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-xs text-[#1C1917]">
          ugnot
        </code>{" "}
        contribution, security bond, and live lump-sum preview (
        <span className="font-mono font-medium text-[#0F5132]">0% interest</span>
        ).
      </>
    ),
  },
  {
    step: "02",
    title: "Share One-Click Invite",
    description: (
      <>
        Generate a{" "}
        <code className="rounded bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-xs text-[#1C1917]">
          ?invite=1
        </code>{" "}
        link so friends join directly and lock their refundable bond into{" "}
        <code className="rounded bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-xs text-[#1C1917]">
          r/circlepot_v2
        </code>{" "}
        escrow.
      </>
    ),
  },
  {
    step: "03",
    title: "Automated Rotation & Bond Slashing",
    description:
      "Each round pays the pooled pot to the next member; if anyone misses a deadline, their locked bond covers the pot automatically.",
  },
  {
    step: "04",
    title: "Native gnoweb & p/creditscore",
    description: (
      <>
        Every state change renders natively on{" "}
        <code className="rounded bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-xs text-[#1C1917]">
          gnoweb
        </code>{" "}
        (<span className="font-mono">Block #{REALM_DEPLOY_BLOCK}</span>) and
        updates portable member reliability tiers in{" "}
        <code className="rounded bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-xs text-[#1C1917]">
          p/creditscore
        </code>{" "}
        (<span className="font-mono">Block #{CREDITSCORE_DEPLOY_BLOCK}</span>).
      </>
    ),
  },
];

async function LiveRealmTelemetry() {
  await connection();

  let chainState: HomeChainState | null = null;
  let rpcUnavailable = false;

  try {
    chainState = await fetchHomeChainState();
  } catch {
    rpcUnavailable = true;
  }

  const circleCount = chainState ? chainState.circles.length : null;
  const activeOrOpenCount = chainState
    ? chainState.circles.filter((c) => c.status !== "COMPLETED").length
    : null;
  const totalEscrowUgnot = chainState
    ? chainState.circles.reduce((sum, c) => sum + c.escrowUgnot, 0)
    : null;

  return (
    <aside className="min-w-0 rounded-xl border border-[#E2DACB] bg-white p-5 shadow-xs lg:col-span-5">
      <div className="flex items-center justify-between gap-2 border-b border-[#EFEAE0] pb-3.5">
        <div className="flex items-center gap-2">
          <span
            className={`size-2 rounded-full ${
              rpcUnavailable ? "bg-[#C8553D]" : "bg-[#0F5132]"
            }`}
          />
          <span className="font-mono text-xs font-medium uppercase tracking-wider text-[#1C1917]/80">
            Live Realm Telemetry
          </span>
        </div>
        <span className="rounded bg-[#FAF7F2] px-2 py-0.5 font-mono text-[11px] text-[#0F5132] ring-1 ring-[#0F5132]/20">
          vm/qrender
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 py-4">
        <div className="min-w-0 rounded-lg bg-[#FAF7F2] p-3.5">
          <div className="text-xs text-[#1C1917]/65">Live Circles</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1C1917]">
            {circleCount !== null ? circleCount : "—"}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-[#1C1917]/60">
            {activeOrOpenCount !== null
              ? `${activeOrOpenCount} open / active`
              : "RPC unavailable"}
          </div>
        </div>

        <div className="min-w-0 rounded-lg bg-[#FAF7F2] p-3.5">
          <div className="text-xs text-[#1C1917]/65">Escrow Locked</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0F5132]">
            {totalEscrowUgnot !== null
              ? `${formatUgnotToGnot(totalEscrowUgnot)}`
              : "—"}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-[#1C1917]/60">
            {totalEscrowUgnot !== null
              ? `${totalEscrowUgnot.toLocaleString("en-US")} ugnot`
              : "Onyx-1"}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-[#EFEAE0] pt-3.5 font-mono text-xs">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <span className="shrink-0 text-[#1C1917]/60">Realm</span>
          <span className="min-w-0 break-all text-right text-[#1C1917]">
            {CIRCLEPOT_REALM_PATH}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[#1C1917]/60">r/circlepot_v2</span>
          <span className="rounded bg-[#0F5132]/10 px-2 py-0.5 text-[#0F5132]">
            Block #{REALM_DEPLOY_BLOCK}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[#1C1917]/60">p/creditscore</span>
          <span className="rounded bg-[#0F5132]/10 px-2 py-0.5 text-[#0F5132]">
            Block #{CREDITSCORE_DEPLOY_BLOCK}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[#1C1917]/60">Onyx-1 Head</span>
          <span className="tabular-nums text-[#1C1917]">
            {chainState?.blockHeight
              ? `#${chainState.blockHeight.toLocaleString("en-US")}`
              : "Unavailable"}
          </span>
        </div>
      </div>

      <div className="mt-4 flex min-w-0 items-center justify-between gap-2 border-t border-[#EFEAE0] pt-3 text-xs">
        <span className="min-w-0 break-all font-mono text-[11px] text-[#1C1917]/55">
          {CREDITSCORE_PKG_PATH}
        </span>
        <a
          href={gnowebRealmUrl()}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1 font-medium text-[#0F5132] hover:underline"
        >
          Inspect
          <ExternalLinkIcon className="size-3" />
        </a>
      </div>
    </aside>
  );
}

function LiveRealmTelemetrySkeleton() {
  return (
    <aside className="min-w-0 rounded-xl border border-[#E2DACB] bg-white p-5 shadow-xs lg:col-span-5">
      <div className="flex items-center justify-between gap-2 border-b border-[#EFEAE0] pb-3.5">
        <div className="flex items-center gap-2">
          <span className="size-2 animate-pulse rounded-full bg-[#0F5132]/50" />
          <span className="font-mono text-xs font-medium uppercase tracking-wider text-[#1C1917]/80">
            Live Realm Telemetry
          </span>
        </div>
        <span className="rounded bg-[#FAF7F2] px-2 py-0.5 font-mono text-[11px] text-[#0F5132] ring-1 ring-[#0F5132]/20">
          vm/qrender
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 py-4">
        <div className="min-w-0 rounded-lg bg-[#FAF7F2] p-3.5">
          <div className="text-xs text-[#1C1917]/65">Live Circles</div>
          <div className="mt-2 h-7 w-12 animate-pulse rounded bg-[#EFEAE0]" />
          <div className="mt-2 h-3 w-20 animate-pulse rounded bg-[#EFEAE0]" />
        </div>
        <div className="min-w-0 rounded-lg bg-[#FAF7F2] p-3.5">
          <div className="text-xs text-[#1C1917]/65">Escrow Locked</div>
          <div className="mt-2 h-7 w-16 animate-pulse rounded bg-[#EFEAE0]" />
          <div className="mt-2 h-3 w-20 animate-pulse rounded bg-[#EFEAE0]" />
        </div>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-[#EFEAE0] pt-3.5 font-mono text-xs">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <span className="shrink-0 text-[#1C1917]/60">Realm</span>
          <span className="min-w-0 break-all text-right text-[#1C1917]">
            {CIRCLEPOT_REALM_PATH}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#1C1917]/60">r/circlepot_v2</span>
          <span className="rounded bg-[#0F5132]/10 px-2 py-0.5 text-[#0F5132]">
            Block #{REALM_DEPLOY_BLOCK}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#1C1917]/60">p/creditscore</span>
          <span className="rounded bg-[#0F5132]/10 px-2 py-0.5 text-[#0F5132]">
            Block #{CREDITSCORE_DEPLOY_BLOCK}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#1C1917]/60">Onyx-1 Head</span>
          <span className="h-4 w-20 animate-pulse rounded bg-[#EFEAE0]" />
        </div>
      </div>
    </aside>
  );
}

export default function LandingPage() {
  return (
    <div className="flex flex-col gap-12 overflow-x-hidden pb-8 text-[#1C1917]">
      {/* Above-the-Fold Hero */}
      <section className="grid items-start gap-8 pt-2 lg:grid-cols-12 lg:gap-10">
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
          <div className="inline-flex w-fit max-w-full flex-wrap items-center gap-2 rounded-full border border-[#0F5132]/20 bg-[#0F5132]/8 px-3.5 py-1 font-mono text-[11px] font-medium tracking-wide text-[#0F5132]">
            <span className="size-1.5 rounded-full bg-[#0F5132]" />
            LIVE ON GNO.LAND ONYX-1 · REALM ESCROW + P/CREDITSCORE
          </div>

          <h1 className="font-heading text-4xl leading-[1.1] font-semibold tracking-tight text-[#1C1917] sm:text-5xl">
            Bond-Backed Community Savings Circles Built On-Chain
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-[#1C1917]/75 sm:text-lg">
            Bring traditional Ajo and Esusu rotating savings onto
            Gno.land—members pool fixed{" "}
            <code className="rounded bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-sm text-[#1C1917]">
              ugnot
            </code>{" "}
            contributions into realm escrow, rotate zero-interest lump-sum
            payouts automatically, and back every seat with a slashable security
            bond.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              asChild
              size="lg"
              className="bg-[#0F5132] text-[#FAF7F2] hover:bg-[#0F5132]/90"
            >
              <Link href="/app">
                Launch App
                <ArrowRightIcon className="size-4" />
              </Link>
            </Button>

            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-[#1C1917]/20 bg-[#FAF7F2] text-[#1C1917] hover:bg-[#EFEAE0]"
            >
              <a href={gnowebRealmUrl()} target="_blank" rel="noreferrer">
                Verify on gnoweb ↗
              </a>
            </Button>
          </div>
        </div>

        {/* Live Hero Widget */}
        <Suspense fallback={<LiveRealmTelemetrySkeleton />}>
          <LiveRealmTelemetry />
        </Suspense>
      </section>

      {/* Compact Comparison Strip */}
      <section
        aria-label="Traditional Offline Ajo vs CirclePot on Gno.land"
        className="grid gap-4 md:grid-cols-2"
      >
        <div className="min-w-0 rounded-xl border border-[#C8553D]/25 bg-[#FAF7F2] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#C8553D]">
            <ShieldAlertIcon className="size-4 shrink-0" />
            <span>Traditional Offline Ajo</span>
          </div>
          <p className="mt-2 font-mono text-xs leading-relaxed text-[#1C1917]/75 sm:text-sm">
            Single Collector Risk · Disputed Paper Ledgers · One Default Stalls
            the Pot
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-[#0F5132]/25 bg-white p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0F5132]">
            <ShieldCheckIcon className="size-4 shrink-0" />
            <span>CirclePot on Gno.land</span>
          </div>
          <p className="mt-2 font-mono text-xs leading-relaxed text-[#1C1917]/85 sm:text-sm">
            Realm{" "}
            <code className="rounded bg-[#EFEAE0] px-1 py-0.5 text-xs">
              ugnot
            </code>{" "}
            Escrow · Automatic Bond Slashing · Portable{" "}
            <code className="rounded bg-[#EFEAE0] px-1 py-0.5 text-xs">
              p/creditscore
            </code>
          </p>
        </div>
      </section>

      {/* Annotated 01 -> 04 Mechanism Walkthrough */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#0F5132]">
              How It Works · 01 → 04
            </p>
            <h2 className="mt-1 font-heading text-2xl font-semibold tracking-tight text-[#1C1917] sm:text-3xl">
              Deterministic Rotating Savings on Onyx-1
            </h2>
          </div>
          <Link
            href="/app"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F5132] hover:underline"
          >
            Open live circles
            <ArrowRightIcon className="size-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WALKTHROUGH_STEPS.map((item) => (
            <div
              key={item.step}
              className="flex min-w-0 flex-col gap-3 rounded-xl border border-[#E2DACB] bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center rounded-md bg-[#FAF7F2] px-2.5 py-1 font-mono text-xs font-semibold text-[#0F5132] ring-1 ring-[#0F5132]/20">
                  {item.step}
                </span>
                <CheckCircle2Icon className="size-4 text-[#0F5132]/40" />
              </div>
              <h3 className="font-heading text-lg font-semibold text-[#1C1917]">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#1C1917]/75">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
