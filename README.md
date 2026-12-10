# CirclePot — Bond-Backed On-Chain Ajo & Rotating Savings on Gno.land

**Programmable `ugnot` escrow, automatic bond slashing, and portable on-chain credit scores for community rotating savings.**

CirclePot brings traditional *Ajo / Esusu / Tanda* rotating savings circles on-chain using Gno.land realms (`r/circlepot_v2`) so funds sit in deterministic realm escrow rather than a single organizer's pocket. Every on-time contribution, slash, and completed cycle updates a portable `[0, 1000]` reputation profile in `p/creditscore`—zero mocks, zero simulations, 100% live on `onyx-1`.

[![Watch CirclePot Demo](https://img.youtube.com/vi/5selBAqhac4/maxresdefault.jpg)](https://youtu.be/5selBAqhac4)

### Live Verification Table

| Surface | Verified Link / On-Chain Reference |
|---|---|
| **Live App (Vercel)** | [https://circlepot-wheat.vercel.app](https://circlepot-wheat.vercel.app) (`/` Landing · `/app` Workspace · `/circle/1` Live Circle) |
| **Live Realm (`gnoweb`)** | [https://onyx.testnets.gno.land/r/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/circlepot_v2](https://onyx.testnets.gno.land/r/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/circlepot_v2) (Block `#1478287`, TX [`XgfIYPqlMVPzY/fYLoJZnp1E9ky7BaKjynTnFPB/jik=`](https://gnoscan.io/transactions/details?txhash=XgfIYPqlMVPzY%2FfYLoJZnp1E9ky7BaKjynTnFPB%2Fjik%3D&chainId=onyx-1)) |
| **Reusable Package (`p/creditscore`)** | `gno.land/p/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/creditscore` (Block `#1477651`, TX [`3V8MQNZsW0726aEDAht4O29BbS0pgx8GTzz+SDsYcjs=`](https://gnoscan.io/transactions/details?txhash=3V8MQNZsW0726aEDAht4O29BbS0pgx8GTzz%2BSDsYcjs%3D&chainId=onyx-1)) |
| **Demo Video** | [https://youtu.be/5selBAqhac4](https://youtu.be/5selBAqhac4) |
| **Network** | Gno.land Onyx Testnet (`onyx-1`) · RPC `https://rpc.onyx.testnets.gno.land:443` |

---

## How Judges Can Test CirclePot (Zero-Friction & Full On-Chain)

Choose any of the three tracks below to verify CirclePot in under 2 minutes.

### Track A — Wallet-Free Live Verification (60 Seconds, No Setup Required)

1. Open [https://circlepot-wheat.vercel.app/](https://circlepot-wheat.vercel.app/) and inspect the **Live Realm Telemetry** card—confirm it pulls live `onyx-1` state via `vm/qrender` (Circle #1 `Ajo`, `10,000,000 ugnot` locked escrow, live block height).
2. Click **Verify on gnoweb ↗** ([`r/circlepot_v2`](https://onyx.testnets.gno.land/r/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/circlepot_v2)) and confirm the exact same live Circle #1 (`Ajo`, `OPEN`, Daily, Round `0/5`, `1/5` members, `10 GNOT` bond/contribution) renders natively on-chain.
3. Click **Launch App** (`/app`) to browse active circles, then open the shareable invite link [https://circlepot-wheat.vercel.app/circle/1?invite=1](https://circlepot-wheat.vercel.app/circle/1?invite=1) to inspect the **You're Invited** banner, payout rotation schedule, and countdown timer.
4. Test mobile responsiveness (`390x844` viewport) across `/`, `/app`, and `/circle/1`.

### Track B — Live On-Chain Transaction Test (With Adena Wallet on `onyx-1`)

1. Open [https://circlepot-wheat.vercel.app/app](https://circlepot-wheat.vercel.app/app) and connect [Adena Wallet](https://adena.app) switched to `onyx-1` (funded via the Onyx testnet faucet).
2. Click **Open a Circle**, choose **Daily / Weekly / Monthly** cadence, set contribution + security bond (`bondUgnot >= contributionUgnot`), review the live **Ajo Summary Preview**, and sign the `MsgCall` transaction.
3. Confirm the new circle appears immediately on `/app` and natively on [`gnoweb`](https://onyx.testnets.gno.land/r/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/circlepot_v2).
4. Copy the generated `?invite=1` link and join or contribute from a second account to observe live escrow and rotation updates.

### Track C — Local Contract & Unit Test Verification (30 Seconds)

```bash
git clone https://github.com/JimmyOgb/circlepot.git
cd circlepot
gno test -v ./gno/p/creditscore ./gno/r/circlepot_v2
```

**Expected output:** `10/10` tests passing — `gno/p/creditscore` (`6/6` passing) and `gno/r/circlepot_v2` (`4/4` passing).

---

## Rubric Alignment Snapshot (Why CirclePot Stands Out)

| Judging Criterion | How CirclePot Delivers |
|---|---|
| **Technical Quality** | Split composable architecture (`p/creditscore` + `r/circlepot_v2`), `10/10` passing `gno test` suites, `0` RED/YELLOW audit findings (EOA payment guards via `cur.Previous().IsUserCall()`, CEI settlement, `chain/markdown.EscapeInline` render sanitization), and zero-mock `vm/qrender` frontend. |
| **User Appeal** | Familiar real-world *Ajo / Esusu* mental model, one-click `?invite=1` onboarding, mobile-verified (`390x844`, `0` horizontal overflow), and live lump-sum payout preview before signing. |
| **Creativity & Composability** | Any Gno realm can import `p/creditscore` to read or update portable member reliability tiers (`New`, `Reliable`, `Trusted`, `Elder`) without rebuilding reputation logic. |
| **Docs & Demo** | Sub-2-minute narrated live demo, 3-track judge testing guide, and direct `gnoweb` state parity. |

---

## The Problem & Why Gno.land

Hundreds of millions of people rely on informal rotating savings circles (*Ajo / Esusu / Tanda / Susu*) to pool capital without banks, yet offline coordination breaks down when trust is tested.

| Dimension | Traditional Offline Ajo | CirclePot on Gno.land (`onyx-1`) |
|---|---|---|
| **Custody of Funds** | **Collector risk** — a single organizer holds cash and can abscond or mismanage the pot. | **Realm `ugnot` escrow** — funds live in `r/circlepot_v2` and transfer only via deterministic settlement logic. |
| **Record Keeping** | **Disputed paper ledgers** — WhatsApp messages and notebooks lead to payment disagreements. | **Native `gnoweb` transparency** — every circle, round status, and payout schedule renders directly from realm state via `Render()`. |
| **Early-Collector Default** | **Pot stalls** — once an early slot collects the lump sum, they can stop paying later rounds. | **Automatic bond slashing** — every member locks `bondUgnot >= contributionUgnot`; anyone can call `SlashAndSettle` after `RoundDeadlineUnix` to cover missed payments and pay the round recipient. |
| **Rotation & Timing** | **Ad-hoc scheduling** — manual reminders and unclear deadlines. | **Deterministic rotation** — Daily (`86400s`), Weekly (`604800s`), or Monthly (`2592000s`) cadence tracked via `time.Now().Unix()` in GnoVM. |
| **Member Reputation** | **Siloed trust** — years of reliable payments are invisible outside the local group. | **Portable `p/creditscore`** — deterministic `[0, 1000]` score and trust tiers (`New`, `Reliable`, `Trusted`, `Elder`) stored in an `avl.Tree` for any Gno realm to compose with. |

---

## Architecture & Composability (`p/creditscore` + `r/circlepot_v2`)

CirclePot separates its UI, stateful escrow realm, and pure reputation library into three clean layers:

```text
+----------------------------------+
|   Next.js Web App + Adena Wallet |
|   (web/ -> Vercel Production)    |
+----------------+-----------------+
                 |
                 |  Reads:  ABCI vm/qrender, vm/qeval, bank/balances (onyx-1)
                 |  Writes: MsgCall via window.adena.DoContract
                 v
+----------------------------------+
|   r/circlepot_v2 (Stateful Realm)|
|   - ugnot Escrow & Bond Locking  |
|   - Daily/Weekly/Monthly Rounds  |
|   - SlashAndSettle Anti-Stall    |
|   - Native Render() Markdown UI  |
+----------------+-----------------+
                 |
                 |  Imports & updates deterministic AVL profiles
                 v
+----------------------------------+
|   p/creditscore (Pure Package)   |
|   - Score [0..1000] & Streak     |
|   - Tiers: New/Reliable/         |
|            Trusted/Elder         |
|   - Reusable by any Gno realm    |
+----------------------------------+
```

### Composing with `p/creditscore` in Any Gno Realm

Because `creditscore` is deployed as a pure `/p/` package, **any other Gno realm** on `onyx-1` (such as an undercollateralized lending protocol, DAO governance module, or fee-discount router) can import it directly to track or gate member reliability tiers:

```go
package mylendingrealm

import "gno.land/p/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/creditscore"

// Keep tracker unexported so only your realm's crossing functions mutate state.
var tracker = creditscore.NewTracker()

func RepayOnTime(cur realm) {
	caller := cur.Previous().Address()
	tracker.RecordOnTime(caller)
}

func CheckReliability(addr address) (int64, string, bool) {
	score := tracker.Score(addr)
	tier := tracker.Tier(addr)
	eligible := tier == creditscore.TierTrusted || tier == creditscore.TierElder
	return score, tier, eligible
}
```

Other realms or off-chain clients can also query CirclePot's live on-chain credit score directly via `vm/qeval`:

```text
gno.land/r/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/circlepot_v2.GetCreditScore("<g1_address>")
```

---

## What's Next: Path to Sustainable Adoption

Rotational savings circles (*Ajo / Esusu / Tontine*) already have proven offline demand and willingness to pay: traditional collectors (*Alajo* or group admins) typically charge roughly 3% (often one day's contribution in a 30-day cycle) or a flat coordination fee. Moving CirclePot from hackathon testnet to everyday real-world use focuses on four concrete milestones:

1. **Sustainable Protocol Economics (No Token Required):**
   - **Per-Payout Coordination Fee (Consumer):** Introduce an optional, transparent protocol fee (e.g., 0.5%–1% deducted automatically on payout claim), undercutting traditional ~3% offline collector fees while funding ongoing infrastructure.
   - **Portable Reputation Bridge (B2B / Ecosystem):** Expand `p/creditscore` so verified multi-round repayment histories (e.g., 6–12 consecutive on-time rounds) can be queried by other Gno realms, micro-lenders, or undercollateralized DeFi credit protocols via an on-chain verification interface.

2. **Social-Trust Gating & Capital Efficiency:**
   - Requiring full 100% collateral defeats the purpose of a ROSCA for capital-constrained savers. Next iterations will pair invite-only social circles (friends, coworkers, diaspora groups) with tiered `p/creditscore` bond reductions—lowering required security bonds for members with proven on-chain repayment history.

3. **Stable-Value & Low-Friction Onboarding:**
   - Everyday savers plan around rent, school fees, and inventory in stable value rather than volatile native tokens. Next steps include supporting GRC-20 stablecoin pots alongside gas-abstracted or streamlined fiat-to-stablecoin on/off-ramps so members can join a circle with the same ease as a bank transfer.

4. **Mainnet Readiness & Realm Upgrades:**
   - Formalize multi-round dispute/grace-period tuning, automated round reminders, and Gno.land mainnet deployment once `onyx-1` transitions.

---

## Local Frontend Setup

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:3000` with [Adena Wallet](https://adena.app) connected to `onyx-1`. To verify the production build:

```bash
cd web
npm run build
```
