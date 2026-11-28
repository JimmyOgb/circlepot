# CirclePot

**Bond-backed rotating savings and credit circles (ROSCA / Ajo / Tanda / Esusu) with human-readable payout schedules and deterministic on-chain reputation on gno.land.**

---

## Overview & Problem Solved

Hundreds of millions of people worldwide rely on informal rotating savings and credit associations (**ROSCAs** — known as *Ajo* / *Esusu* in Nigeria, *Tanda* in Latin America, *Susu* in West Africa/Caribbean, and *Chit Funds* in South Asia) to pool savings and access lump-sum capital without banks.

Traditional informal ROSCAs suffer from two fatal failure modes:
1. **Default & Stall Risk:** Once an early-round recipient collects the pot, they can stop contributing, stalling the circle for remaining members.
2. **Non-Portable Trust:** Years of reliable on-time contributions inside a community circle remain invisible to other financial protocols.

**CirclePot** solves both on-chain on **gno.land (`onyx-1`)**:
- **Human-Readable Ajo Schedules:** Creators choose **Daily** (`86400s`), **Weekly** (`604800s`), or **Monthly** (`2592000s`) payout cycles for groups of `2–30` members, tracked deterministically via `time.Now().Unix()` in GnoVM.
- **Collateralized Escrow & Rotating Payouts:** Every member locks `bondUgnot >= contributionUgnot` in realm escrow. When all slots fill, Round 1 starts and each settled round transfers the pooled pot (`contributionUgnot * maxMembers`) to the next slot recipient.
- **Permissionless Anti-Stall Settlement:** Once `time.Now().Unix() > RoundDeadlineUnix`, anyone can call `SlashAndSettle` to deduct missed contributions from defaulters' locked bonds and pay out the round recipient so a circle never stalls.
- **Shareable Invite Links:** After creating a circle, creators get a one-click invite link (`https://circlepot-wheat.vercel.app/circle/<id>?invite=1`) that highlights the terms, remaining spots, and Join CTA for invited members.
- **Composable On-Chain Credit Scoring (`p/creditscore`):** Every on-time payment, late payment, slash, and completed circle updates a deterministic `[0, 1000]` score and trust tier (`New`, `Reliable`, `Trusted`, `Elder`) in an `avl.Tree` that any other Gno realm can import and compose with.

---

## Live Links (`onyx-1` & Production Frontend)

| Surface | Details / Link |
|---|---|
| **Live Frontend (Vercel)** | [https://circlepot-wheat.vercel.app](https://circlepot-wheat.vercel.app) |
| **Live Realm (`gnoweb` on `onyx-1`)** | [https://onyx.testnets.gno.land/r/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/circlepot_v2](https://onyx.testnets.gno.land/r/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/circlepot_v2) |
| **`r/circlepot_v2` Realm (Primary)** | `gno.land/r/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/circlepot_v2` · Block `1478287` · TX [`XgfIYPqlMVPzY/fYLoJZnp1E9ky7BaKjynTnFPB/jik=`](https://gnoscan.io/transactions/details?txhash=XgfIYPqlMVPzY%2FfYLoJZnp1E9ky7BaKjynTnFPB%2Fjik%3D&chainId=onyx-1) |
| **`p/creditscore` Package** | `gno.land/p/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/creditscore` · Block `1477651` · TX [`3V8MQNZsW0726aEDAht4O29BbS0pgx8GTzz+SDsYcjs=`](https://gnoscan.io/transactions/details?txhash=3V8MQNZsW0726aEDAht4O29BbS0pgx8GTzz%2BSDsYcjs%3D&chainId=onyx-1) |
| **`r/circlepot` Realm (v1 Archive)** | `gno.land/r/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/circlepot` · Block `1477683` · TX [`He3RbUhcFXbO97zywq2bGd2ZP7vXYrOUzx8+6A1xoJU=`](https://gnoscan.io/transactions/details?txhash=He3RbUhcFXbO97zywq2bGd2ZP7vXYrOUzx8%2B6A1xoJU%3D&chainId=onyx-1) |
| **Deployer Address** | `g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e` |
| **Onyx RPC Endpoint** | `https://rpc.onyx.testnets.gno.land:443` (`onyx-1`) |

---

## Architecture

```mermaid
flowchart LR
    U["Participant / Adena Wallet"] -->|"MsgCall (ugnot + args)"| R["r/circlepot_v2 Realm"]
    U -->|"ABCI vm/qrender & vm/qeval"| RPC["Onyx RPC (onyx-1)"]
    W["Next.js Web App (web/)"] -->|"Reads: vm/qrender, vm/qeval, bank/balances"| RPC
    W -->|"Writes: window.adena.DoContract"| U
    R -->|"Imports & updates"| P["p/creditscore Pure Package"]
    P -->|"AVL Tree + Deterministic Score [0..1000]"| R
```

1. **`gno/p/creditscore`** — Pure, reusable reputation library storing per-address `Profile` structs in a deterministic `avl.Tree`, with overflow-safe scoring in `[0, 1000]` and 4 trust tiers (`New`, `Reliable`, `Trusted`, `Elder`).
2. **`gno/r/circlepot_v2`** — Stateful Ajo / ROSCA realm managing circle lifecycle (`OPEN` → `ACTIVE` → `COMPLETED`), Daily/Weekly/Monthly schedules (`CycleSeconds`, `RoundDeadlineUnix`), auto-settlement, permissionless `SlashAndSettle`, bond withdrawals, and native `gnoweb` Markdown `Render(path)` with payout rotation schedules.
3. **`web/`** — Zero-mock Next.js (App Router, TypeScript) + Tailwind CSS + `shadcn/ui` frontend querying `onyx-1` directly via ABCI (`vm/qrender`, `vm/qeval`, `bank/balances`) and signing real `MsgCall` transactions via Adena Wallet.

---

## Step-by-Step User Guide

1. **Connect Adena Wallet on `onyx-1`:** Open [https://circlepot-wheat.vercel.app](https://circlepot-wheat.vercel.app) and click **Connect Adena** in the header (switches to `onyx-1` and loads your live `ugnot` balance and `p/creditscore` standing).
2. **Create & Share a Circle:**
   - Click **Open a Circle**, set Circle Name, Round Contribution (`GNOT`), Security Bond (`GNOT` ≥ Contribution), Max Members (`2–30`), and Schedule Frequency (**Daily** / **Weekly** / **Monthly**).
   - Review the live **Ajo Summary Preview**, sign `CreateCircle` (locks your bond in Slot #1), and copy the generated shareable invite link (`https://circlepot-wheat.vercel.app/circle/<id>?invite=1`).
3. **Join via Invite Link:** Invited members open `?invite=1`, see the highlighted **You're Invited to Join This Circle** banner with exact terms and remaining spots, and click **Join Circle** to lock `bondUgnot`. Once `MaxMembers` is reached, the circle activates and Round 1 begins.
4. **Contribute Each Round:** Inside `/circle/[id]`, track the **Payout Rotation Schedule** and live **Round Countdown**, and click **Contribute** to send `contributionUgnot`. On-time payments increase your `p/creditscore` streak (`+25` base + `+10` streak bonus per round).
5. **Auto-Payout or Slash & Settle:**
   - When all members contribute, `settleRound` automatically transfers the pooled pot to the round's slot recipient.
   - If `time.Now().Unix() > RoundDeadlineUnix` with unpaid members, anyone can click **Slash & Settle** (`SlashAndSettle`) to deduct the shortfall from defaulters' bonds, record a slash (`-120`), and pay the recipient.
6. **Withdraw Bond:** Once all rounds finish (`COMPLETED`), each member clicks **Withdraw Bond** (`WithdrawBond`) to reclaim their remaining unslashed `BondLocked`, and earns a `+50` completed-circle credit bonus.

---

## Developer Composability: Importing `p/creditscore`

Other Gno realms on `onyx-1` can import `gno.land/p/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/creditscore` directly to track reputation or gate undercollateralized lending, DAO voting weights, or fee discounts:

```go
package mylendingrealm

import "gno.land/p/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/creditscore"

// Keep tracker unexported so only your realm's crossing functions mutate it.
var tracker = creditscore.NewTracker()

func RepayOnTime(cur realm) {
	caller := cur.Previous().Address()
	tracker.RecordOnTime(caller)
}

func BorrowerTier(addr address) (int64, string) {
	return tracker.Score(addr), tracker.Tier(addr)
}
```

Or query CirclePot's live on-chain credit scores directly from another realm or client via `vm/qeval`:
```
gno.land/r/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/circlepot_v2.GetCreditScore("<g1_address>")
```

---

## Security & Audit Summary

- **Unit Tests:** **10/10 passing** (`6/6` in `gno/p/creditscore` + `4/4` in `gno/r/circlepot_v2`).
- **Gno Security Audit (`gno-audit`):** **0 RED**, **0 YELLOW** findings:
  - **EOA Payment Guards:** `CreateCircle`, `JoinCircle`, and `Contribute` enforce `cur.Previous().IsUserCall()` before reading `unsafe.OriginSend()` or mutating state.
  - **Checks-Effects-Interactions (CEI):** `settleRound` and `WithdrawBond` finalize all state updates (`BondLocked`, `BondWithdrawn`, `HasReceived`, `Payouts`, `Status`) before `banker.SendCoins`.
  - **Secondary Realm & Encapsulation:** `settleRound` checks `cur.IsCurrent()`, all `avl.Tree` / `Tracker` instances are unexported, and `GetCircle` / `GetCreditProfile` return deep/value copies.
  - **Render Sanitization:** Untrusted `path` and `c.Name` inputs are escaped via `chain/markdown.EscapeInline`.

---

## Local Development & Testing

### Gno Packages & Realm Tests
```powershell
gno test -v ./gno/p/creditscore ./gno/r/circlepot_v2
```

### Frontend (`web/`)
```powershell
cd web
npm install
npm run dev
```
Open `http://localhost:3000` with [Adena Wallet](https://adena.app) connected to `onyx-1`.

To verify the production build:
```powershell
cd web
npm run build
```

---

## Demo Video

- **Demo Video Link:** _[Pending recording — paste YouTube / Loom / MP4 link here before DoraHacks submission]_
