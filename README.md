# CirclePot — Bond-Backed On-Chain Ajo & Rotating Savings on Gno.land

CirclePot brings traditional community rotating savings (*Ajo / Esusu / Tanda / ROSCA*) on-chain with automated `ugnot` realm escrow, bond-backed default protection, and deterministic payout rotation schedules. Every payment, slash, and completed cycle builds portable on-chain reputation in `p/creditscore`—zero mocks, zero simulations, 100% live on `onyx-1`.

---

## Watch Demo Video

[![Watch CirclePot Demo](https://img.youtube.com/vi/5selBAqhac4/maxresdefault.jpg)](https://youtu.be/5selBAqhac4)

> **2-Minute Walkthrough:** Live creation, `?invite=1` sharing, Adena Wallet signing, `onyx-1` on-chain settlement, and native `gnoweb` verification — [Watch on YouTube](https://youtu.be/5selBAqhac4).

---

## Live Verification Links

Judges can verify every surface—live UI, realm state, transaction history, and reusable package—in under 30 seconds:

| Surface | Verification Link / Details |
|---|---|
| **Demo Video** | [https://youtu.be/5selBAqhac4](https://youtu.be/5selBAqhac4) |
| **Live Web App (Vercel)** | [https://circlepot-wheat.vercel.app](https://circlepot-wheat.vercel.app) |
| **Live Realm (`gnoweb`)** | [https://onyx.testnets.gno.land/r/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/circlepot_v2](https://onyx.testnets.gno.land/r/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/circlepot_v2) (Block `1478287`, TX [`XgfIYPqlMVPzY/fYLoJZnp1E9ky7BaKjynTnFPB/jik=`](https://gnoscan.io/transactions/details?txhash=XgfIYPqlMVPzY%2FfYLoJZnp1E9ky7BaKjynTnFPB%2Fjik%3D&chainId=onyx-1)) |
| **Reusable Package (`p/creditscore`)** | `gno.land/p/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/creditscore` (Block `1477651`, TX [`3V8MQNZsW0726aEDAht4O29BbS0pgx8GTzz+SDsYcjs=`](https://gnoscan.io/transactions/details?txhash=3V8MQNZsW0726aEDAht4O29BbS0pgx8GTzz%2BSDsYcjs%3D&chainId=onyx-1)) |
| **Network** | Gno.land Onyx Testnet (`onyx-1`) · RPC `https://rpc.onyx.testnets.gno.land:443` |

---

## The Real-World Problem & Why Gno.land

Hundreds of millions of people rely on informal rotating savings circles (*Ajo* / *Esusu* / *Tanda* / *Susu*) to pool capital without banks, yet offline coordination breaks down when trust is tested.

| Dimension | Traditional Offline Ajo | CirclePot on Gno.land (`onyx-1`) |
|---|---|---|
| **Custody of Funds** | **Collector risk** — a single organizer holds cash and can abscond or mismanage the pot. | **Realm `ugnot` escrow** — funds live in `r/circlepot_v2` and transfer only via deterministic settlement logic. |
| **Record Keeping** | **Disputed paper ledgers** — WhatsApp messages and notebooks lead to payment disagreements. | **Native `gnoweb` transparency** — every circle, round status, and payout schedule renders directly from realm state via `Render()`. |
| **Early-Collector Default** | **Pot stalls** — once an early slot collects the lump sum, they can stop paying later rounds. | **Automatic bond slashing** — every member locks `bondUgnot >= contributionUgnot`; anyone can call `SlashAndSettle` after `RoundDeadlineUnix` to cover missed payments and pay the round recipient. |
| **Rotation & Timing** | **Ad-hoc scheduling** — manual reminders and unclear deadlines. | **Deterministic rotation** — Daily (`86400s`), Weekly (`604800s`), or Monthly (`2592000s`) cadence tracked via `time.Now().Unix()` in GnoVM. |
| **Member Reputation** | **Siloed trust** — years of reliable payments are invisible outside the local group. | **Portable `p/creditscore`** — deterministic `[0, 1000]` score and trust tiers (`New`, `Reliable`, `Trusted`, `Elder`) stored in an `avl.Tree` for any Gno realm to compose with. |

---

## Architecture & Composability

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

## How It Works

1. **Connect Adena Wallet on `onyx-1`:** Open [https://circlepot-wheat.vercel.app](https://circlepot-wheat.vercel.app) and click **Connect Adena** in the header to switch to `onyx-1` and load your live `ugnot` balance and `p/creditscore` standing.
2. **Open a Circle:** Choose **Daily**, **Weekly**, or **Monthly** cadence, set the fixed round contribution (`GNOT`), security bond (`GNOT` >= contribution), and member count (`2–30`), and review the live **lump-sum payout preview** before signing `CreateCircle`.
3. **Share the One-Click `?invite=1` Link:** Copy the generated invite URL (`/circle/<id>?invite=1`) so invited members see the highlighted terms, remaining slots, and **Join Circle** CTA immediately. Once all slots fill, Round 1 starts automatically.
4. **Contribute, Track Rotation & Verify on `gnoweb`:** Contribute each round, follow the live **Payout Rotation Schedule** and **Round Countdown**, call **Slash & Settle** if a deadline passes with unpaid members, withdraw your unslashed bond on completion, and verify identical state natively on [`gnoweb`](https://onyx.testnets.gno.land/r/g1pqdalu3ajmldwcd7jt67g03uwwaku8xmz0t56e/circlepot_v2).

---

## Security, Testing & Verification

### Passing `gno test` Suites (`10/10` Passing)

- **`gno/p/creditscore` (`6/6` passing):**
  - `TestNewAddressDefaults`, `TestTierProgression`, `TestLateAndSlashResetStreakAndClamp`, `TestMaxScoreClampAndOverflowSafety`, `TestInvalidAddressPanicsOnWrite`, `TestIterateDeterministicOrder`
- **`gno/r/circlepot_v2` (`4/4` passing):**
  - `TestFrequencyCreationAndValidation`, `TestFullRotatingPayoutsToCompletion`, `TestSlashAndSettleAfterDailyDeadline`, `TestPaymentGuardRejectsNonEOA`

Run the full Gno test suite locally in seconds:

```bash
gno test -v ./gno/p/creditscore ./gno/r/circlepot_v2
```

### Security Audit (`0 RED` / `0 YELLOW` Findings)

- **EOA Payment Guards:** `CreateCircle`, `JoinCircle`, and `Contribute` enforce `cur.Previous().IsUserCall()` before reading `unsafe.OriginSend()` or mutating realm state.
- **Checks-Effects-Interactions (CEI):** `settleRound` and `WithdrawBond` finalize all state updates (`BondLocked`, `BondWithdrawn`, `HasReceived`, `Payouts`, `Status`) prior to `banker.SendCoins`.
- **Realm Encapsulation:** `settleRound` enforces `cur.IsCurrent()`, all `avl.Tree` / `Tracker` instances remain unexported, and `GetCircle` / `GetCreditProfile` return value/deep copies.
- **Render Sanitization:** Dynamic `path` and circle `Name` strings are escaped with `chain/markdown.EscapeInline` before rendering in `gnoweb`.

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

## Local Setup & Deployment Commands

### 1. Run Gno Package & Realm Tests

```bash
gno test -v ./gno/p/creditscore ./gno/r/circlepot_v2
```

### 2. Run the Next.js Frontend (`web/`)

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:3000` with [Adena Wallet](https://adena.app) connected to `onyx-1`.

### 3. Verify Production Frontend Build

```bash
cd web
npm run build
```
