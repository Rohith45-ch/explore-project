# REV 3.0 – Chemical Tank Capacity & 10-Day Autonomy Validation

> **Target Storage Budget:** `16 L` total (`T1 = 6 L`, `T2 = 7 L`, `T3 = 2 L`, `T4 = 1 L` preliminary)  
> **Target Operating Interval:** `~10 days` without chemical refilling  
> **Dispensing Rule (Confirmed):** All four liquids are **pre-diluted to approved ready-to-use (RTU) working concentrations** prior to tank filling; **no onboard dilution stage**.

---

## 1. Per-Task Consumption Assumptions (Ready-to-Use Working Solution)

> **Verification Notice:** No manufacturer Technical Data Sheets (TDS), nozzle flow calibration logs, or target washroom fixture counts are currently in the workspace. All values below are **clearly labelled Engineering Estimates** for low-volume targeted spray/micro-scrub dispensing of RTU solutions. **Do not treat these numbers as manufacturer-approved doses.**

| Cleaning Task | Neutral Detergent (`T1`) | HOCl Disinfectant (`T2`) | Acid Descaler (`T3`) | Glass Cleaner (`T4`) | Rationale / Dispensing Scope (`ESTIMATE`) |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **One Washbasin (Sink + Tap)** | `25 mL` | `20 mL` | `0 mL` | `0 mL` | `T1` on basin/faucet grime; `T2` final sanitizing mist. Routine acid omitted to protect chrome/stone finishes. |
| **One Western Toilet** | `40 mL` | `30 mL` | `40 mL` | `0 mL` | `T1` on seat/lid/exterior; `T2` sanitizing mist on touch surfaces; `T3` strictly inside bowl/under-rim (**never** mixed with `T2`). |
| **One Urinal** | `20 mL` | `20 mL` | `30 mL` | `0 mL` | `T1` exterior/wall splash; `T2` touch/flush zone; `T3` interior bowl/drain urine scale. |
| **One Mirror (`~0.8–1.0 m²`)** | `0 mL` | `0 mL` | `0 mL` | `15 mL` | `T4` fine mist + squeegee/microfiber wipe. |
| **1 m² Floor (Option 1: Detergent Scrub)** | `25 mL` | `0 mL` | `0 mL` | `0 mL` | Low-moisture micro-scrubbing (`25 mL/m²` RTU) with active roller recovery. |
| **1 m² Floor (Option 2: Detergent + HOCl)** | `20 mL` | `15 mL` | `0 mL` | `0 mL` | Dual-pass wash + floor disinfection (`35 mL/m²` combined RTU). |

---

## 2. Workload Scenarios (Missing Site Data Substituted by Example Scenarios)

Because exact daily cleaning frequency, fixture count, and floor area are **not yet specified**, four representative public-washroom scenarios are evaluated:

| Scenario | Cycles / Day | Sinks / Cycle | Western Toilets / Cycle | Urinals / Cycle | Mirrors / Cycle | Floor Area / Cycle | Floor Chemical Mode |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **A: Small / Low-Traffic** | `1` | `3` | `2` | `1` | `2` | `15 m²` | `T1` Detergent only |
| **B1: Medium Public (Det Floor)** | `2` | `4` | `3` | `2` | `3` | `25 m²` | `T1` Detergent only |
| **B2: Medium Public (Det + HOCl Floor)** | `2` | `4` | `3` | `2` | `3` | `25 m²` | `T1` + `T2` HOCl |
| **C: High-Traffic Commercial** | `4` | `6` | `5` | `4` | `4` | `40 m²` | `T1` Detergent only |

---

## 3. Daily & 10-Day Consumption Calculations

Formulae:
$$\text{Daily (mL)} = \text{Cycles/day} \times \sum (\text{Count}_{\text{task}} \times \text{Dose}_{\text{task}})$$
$$\text{Required Tank (L)} = \frac{\text{Daily (mL)} \times 10}{1000} \times 1.15 \quad (\text{includes } 15\% \text{ dead-volume + safety reserve})$$

### Scenario A: Small / Low-Traffic (`1 cycle/day`, `15 m²`)
| Tank | Chemical | Daily (`mL/day`) | 10-Day Net (`L`) | Required w/ 15% Reserve (`L`) | Preliminary Tank (`L`) | Actual Autonomy (`Days`) | Verdict |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `T1` | Neutral Detergent | `550` | `5.50` | `6.33` | `6.00` | `10.9 days` | **Marginal** (`0` reserve margin at 10 d) |
| `T2` | HOCl Disinfectant | `140` | `1.40` | `1.61` | `7.00` | `50.0 days` | **Grossly oversized** (`5.39 L` excess) |
| `T3` | Acid Descaler | `110` | `1.10` | `1.27` | `2.00` | `18.2 days` | **Pass** (good reserve) |
| `T4` | Glass Cleaner | `30` | `0.30` | `0.35` | `1.00` | `33.3 days` | **Pass** (excess reserve) |
| **TOTAL** | — | **`830 mL/day`** | **`8.30 L`** | **`9.55 L`** | **`16.00 L`** | **Bottleneck: `10.9 d`** | Fits `16 L`, **only if** rebalanced slightly |

### Scenario B1: Medium Public (`2 cycles/day`, `25 m²`, Detergent Floor)
| Tank | Chemical | Daily (`mL/day`) | 10-Day Net (`L`) | Required w/ 15% Reserve (`L`) | Preliminary Tank (`L`) | Actual Autonomy (`Days`) | Verdict |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `T1` | Neutral Detergent | `1,770` | `17.70` | `20.36` | `6.00` | **`3.4 days`** | **FAILS** (`-11.7 L` short of 10-day net) |
| `T2` | HOCl Disinfectant | `420` | `4.20` | `4.83` | `7.00` | `16.7 days` | **Pass** (`2.17 L` surplus) |
| `T3` | Acid Descaler | `360` | `3.60` | `4.14` | `2.00` | **`5.6 days`** | **FAILS** (`-1.6 L` short) |
| `T4` | Glass Cleaner | `90` | `0.90` | `1.04` | `1.00` | `11.1 days` | **Marginal** |
| **TOTAL** | — | **`2,640 mL/day`** | **`26.40 L`** | **`30.36 L`** | **`16.00 L`** | **Bottleneck: `3.4 d`** | **`16 L` CANNOT meet 10 days** |

### Scenario B2: Medium Public (`2 cycles/day`, `25 m²`, Detergent + HOCl Floor)
| Tank | Chemical | Daily (`mL/day`) | 10-Day Net (`L`) | Required w/ 15% Reserve (`L`) | Preliminary Tank (`L`) | Actual Autonomy (`Days`) | Verdict |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `T1` | Neutral Detergent | `1,520` | `15.20` | `17.48` | `6.00` | **`3.9 days`** | **FAILS** |
| `T2` | HOCl Disinfectant | `1,170` | `11.70` | `13.46` | `7.00` | **`6.0 days`** | **FAILS** |
| `T3` | Acid Descaler | `360` | `3.60` | `4.14` | `2.00` | **`5.6 days`** | **FAILS** |
| `T4` | Glass Cleaner | `90` | `0.90` | `1.04` | `1.00` | `11.1 days` | **Marginal** |
| **TOTAL** | — | **`3,140 mL/day`** | **`31.40 L`** | **`36.11 L`** | **`16.00 L`** | **Bottleneck: `3.9 d`** | **`16 L` CANNOT meet 10 days** |

### Scenario C: High-Traffic Commercial (`4 cycles/day`, `40 m²`, Detergent Floor)
| Tank | Chemical | Daily (`mL/day`) | 10-Day Net (`L`) | Required w/ 15% Reserve (`L`) | Preliminary Tank (`L`) | Actual Autonomy (`Days`) | Verdict |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `T1` | Neutral Detergent | `5,720` | `57.20` | `65.78` | `6.00` | **`1.0 day`** | **FAILS** (daily refill needed) |
| `T2` | HOCl Disinfectant | `1,400` | `14.00` | `16.10` | `7.00` | **`5.0 days`** | **FAILS** |
| `T3` | Acid Descaler | `1,280` | `12.80` | `14.72` | `2.00` | **`1.6 days`** | **FAILS** |
| `T4` | Glass Cleaner | `240` | `2.40` | `2.76` | `1.00` | **`4.2 days`** | **FAILS** |
| **TOTAL** | — | **`8,640 mL/day`** | **`86.40 L`** | **`99.36 L`** | **`16.00 L`** | **Bottleneck: `1.0 d`** | **`16 L` lasts ~1 day** |

---

## 4. Key Engineering Findings

1. **Why the Preliminary `6 + 7 + 2 + 1 L` Allocation Breaks:**
   - Because **all solutions are pre-diluted RTU** (no separate clean water supply), **floor scrubbing dominates liquid consumption (`~70–85%` of total daily volume)**.
   - At `25 mL/m²`, just `50 m²/day` (`25 m² × 2 cycles`) uses **`12.5 L`** of neutral detergent in 10 days **for the floor alone**—before counting sinks, toilets, or urinals.
   - Meanwhile, **`T2` (`7 L` HOCl)** is heavily oversized if HOCl is used only for fixtures (`4.2 L` needed in Scenario B1), leaving `T1` starved at `3.4 days` while `T2` still has `~2.8 L` unused after 10 days!
2. **Conclusion:**
   - **Cannot guarantee 10-day no-refill operation within `16 L` RTU** for any standard multi-cycle public washroom (`≥ 25 m²` or `≥ 2 cycles/day`).
   - `16 L` RTU only reaches `10 days` in **small/low-traffic single-daily-clean washrooms** (`~15 m²`, `1 cycle/day`, `≤ 25 mL/m²`).

---

## 5. Realistic Engineering Alternatives & Recommended Re-Sizing

### Alternative A — Rebalance Within `16 L` (If Refill Interval Is Relaxed to `3–5 Days`, or Low-Traffic Site)
If `T2` (HOCl) is restricted to fixtures (`Scenario B1` ratio), reallocating `16 L` to match real consumption yields:
- **`T1` Neutral Detergent:** **`9.0 L`** (up from `6 L` → extends Scenario B1 to `5.1 days`, Scenario A to `16.4 days`)
- **`T2` HOCl Disinfectant:** **`3.5 L`** (down from `7 L` → `8.3 days` in B1, `25 days` in A)
- **`T3` Acid Descaler:** **`2.5 L`** (up from `2 L` → `6.9 days` in B1, `22.7 days` in A)
- **`T4` Glass Cleaner:** **`1.0 L`** (`11.1 days` in B1)
- *Consequence:* Still requires refilling every **`~5 days`** on Medium Public (`B1`), and requires verifying Left/Right mass balance (`T1 9 L` vs `T2+T3+T4 = 7 L` → requires stacking or central placement of `T1`).

### Alternative B — Hybrid Refill Cadence (Dock Auto-Refill for `T1` + 10-Day Specialty Tanks) *(Recommended if Keeping RTU Rule)*
- Keep **`16 L` RTU onboard** (no dilution pumps needed), connect `T1` (and optionally `T2`) to an **automated dock fill port** at the wall station, and size `T3` (`2.5–3 L`) + `T4` (`1 L`) for multi-day/10-day manual replenishment.
- *Consequence:* Zero dilution complexity on the robot, achieves unlimited multi-week operation on floors, requires plumbing/QD connection at the dock.

### Alternative C — Revisit "No Dilution" Rule (Concentrate Cartridges + Clean Water)
- Carry `12 L` plain water + compact RTU/concentrate dosing cartridges (`1 L` detergent concentrate at `1:50` = `50 L` working solution; `1 L` HOCl concentrate/stabilized stock; `1 L` acid concentrate; `1 L` RTU glass cleaner).
- *Consequence:* Achieves true `10-day` autonomy even in `Scenario B1`, **but** introduces `3` micro-dosing pumps, mixing chambers, and calibration complexity—and **strictly requires separate water feeds so Acid and HOCl concentrates can never backflow into the same manifold**.

### Required Missing Inputs to Finalize Tank Sizes
1. Exact target washroom fixture count (`toilets, urinals, sinks, mirrors`), floor area (`m²`), and daily cleaning cycles (`N/day`).
2. Approved chemical product TDS/SDS (dilution %, specific gravity `kg/L`, recommended spray coverage `mL/m²`, contact time).
3. Measured nozzle flow rates (`mL/s`) and floor scrubber laydown rate (`mL/m²`).
