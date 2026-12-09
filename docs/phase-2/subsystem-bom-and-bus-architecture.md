# Phase 2: Subsystem Decomposition, 48-Item BOM & Bus Architecture (`SH-WR1M`)

**Phase Status:** Synchronized with `sh_wr1_interactive_cad (1).html` (`META.bom` — 48 line items, `₹6,90,779` Prototype MID ex-GST)  
**Critical Action Required:** Resolve the V1/V2 (`24V vs. 48V`, `305/220 mm vs. 900/600 mm`, `650×512 vs. 620×430`) conflicts tracked below before PO / hardware freeze.

---

## 1. Design Discrepancy & Open Blocker Tracker

| Severity | Conflict / Gap | Source A (CAD Visuals / Kinematics) | Source B (`META.bom` / Spec Notes) | Required Resolution |
| --- | --- | --- | --- | --- |
| **CRITICAL** | **Bus Voltage (`24V` vs. `48V`)** | Header badge `48V MONOLITH CAD`; instances `DRV-02_DUAL_48V`, `BAT-01_48V_LIFEPO4` | `BAT-01` `25.6V 30Ah`; `DRV-01` `24V`; `ARM-02` (`DM-J4340P`) **15–32V max, NOT 48V compatible**; `WAT-03/04/05` `24V` | Freeze either a pure `24V` bus or a `48V` main bus with isolated high-current `48V→24V` DC-DC rail + 48V-safe `J4` |
| **CRITICAL** | **Lift & Slide Strokes** | `LFT-01 = 0–305 mm`, `LFT-02 = 0–220 mm` (max tip height `~1.39 m`) | `LFT-01` `900 mm` vertical stage; `LFT-02` `0–600 mm` 3-stage telescopic slide (max tip `~1.99 m`) | Verify mirror height targets (`1.32 m` vs `≥1.55 m`) and update CAD/BOM strokes to match |
| **HIGH** | **Frame & Shell Dimensions** | GLB mesh bounds `620 mm (L) × 430 mm (W) × 980 mm (H)` | `FRM-01` (`650×500×840 mm`), `FRM-02` (`650×512×900 mm`) | Re-export V2 frame & enclosure BOM entries for `620×430×980 mm` Monolith |
| **HIGH** | **LiDAR Quantity** | Dual diagonal `FL` & `RR` LiDARs (`SEN-02_LIDAR_FL/RR`) | `SEN-02` BOM `qty = 1` (`RPLIDAR S2L`) | Confirm single vs. dual `S2L` budget (`+₹26,358` if 2×) |
| **MEDIUM** | **Unverified SKUs & Mass** | Instance masses sum to `96.11 kg` (chunked equally across sub-parts) | `~12` items marked `UNVERIFIED` (`BAT-01`, `DRV-01`, `FRM-*`, `LFT-*`, `WAT-05`, etc.); `.STEP` path on remote host | Obtain vendor CAD/datasheets, export real solid-body mass from `.STEP`, complete harness/seal CAD |

---

## 2. Complete 48-Item BOM (`META.bom` Snapshot)

| Part ID | Subsystem | Component Description | Qty | Dims (mm) | Unit Mass (kg) | Proto MID (₹) | Basis |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `CMP-01` | Compute | NVIDIA Jetson Orin Nano 8 GB (Super Dev Kit / SOM+Carrier) | 1 | `103×90.5×35` | 0.176 | 49,597 | LIST |
| `ARM-01` | Arm (`J1/J2/J3/J5`) | Damiao DM-J8009P-2EC QDD Actuator (+1 spare) | 4 | `98×98×61.7` | 0.930 | 104,500 | LIST |
| `ARM-02` | Arm (`J4` Roll) | Damiao DM-J4340P-2EC Actuator (**24V max 32V**) | 1 | `57×57×56.5` | 0.375 | 15,865 | LIST |
| `ARM-03` | Arm Counterbalance | Suspa C16 Gas Spring (`J2 ≥ 18 N·m`) | 1 | `320×22×22` | 0.400 | 3,040 | LIST |
| `ARM-04` | Arm Structure | SH-ARM1 CNC 6061/7075 Links, Bearings & Splash Boots | 1 | `650×140×120` | 3.200 | 38,000 | EST |
| `SEN-01` | Wrist F/T Sensor | Commercial Wrist Force/Torque Sensor (`DYMH-103` / `F3G` / `RFT40`) | 1 | `50×50×26` | 0.150 | 38,000 | EST |
| `CAM-01` | Head Camera | Orbbec Gemini 335 Head RGB-D Camera | 1 | `90×25×30` | 0.097 | 31,745 | LIST |
| `CAM-02` | Wrist Camera | Orbbec Gemini E Wrist RGB-D Camera | 1 | `89.8×25.1×25.1` | 0.088 | 20,763 | LIST |
| `SEN-02` | LiDAR | Slamtec RPLIDAR S2L 2D Scanning Lidar | 1 | `77×77×38.5` | 0.190 | 26,358 | LIST |
| `SEN-03` | Presence | Hi-Link HLK-LD2410B 24 GHz mmWave Human Sensor | 2 | `35×7×6` | 0.012 | 1,694 | LIST |
| `DRV-01` | Drive Base | 2× 60 W 24V Geared BLDC Drive Motors w/ Encoder & EM Brake | 2 | `57×57×140` | 1.500 | 21,000 | EST |
| `DRV-02` | Drive Base | ZLTECH ZLAC8015D Dual CANopen BLDC Servo Driver (`24–48V`) | 1 | `150×97×31` | 0.400 | 10,450 | LIST |
| `DRV-03` | Drive Base | Dia 150 mm Rubber Drive Wheels & Hubs | 2 | `150×45×150` | 1.200 | 1,600 | EST |
| `DRV-04` | Drive Base | Dia 150 mm SS304 PU Swivel Castors | 2 | `150×50×185` | 1.800 | 4,238 | EST |
| `DRV-05` | Drive Base | Drive Wheel Suspension Linkage, Shafts & Motor Mounts | 1 | `420×180×90` | 2.500 | 4,000 | EST |
| `FLR-01` | Floor Deck | 300 mm Rotary Floor Scrub Disc Brush + Hub | 1 | `300×300×60` | 1.000 | 1,000 | EST |
| `FLR-02` | Floor Deck | 150–200 W 24V Scrub Brush Geared DC Motor + Mount | 1 | `200×100×100` | 4.500 | 8,500 | EST |
| `FLR-03` | Floor Deck | 2× 180 mm Edge Sweeper Brushes + 2× 25 W 24V Motors | 2 | `180×180×75` | 0.950 | 3,600 | EST |
| `FLR-04` | Floor Deck | 450 mm Curved V-Squeegee Assembly & Lift Bracket | 1 | `450×80×70` | 1.600 | 3,500 | EST |
| `FLR-05` | Floor Deck | Ametek Lamb 116157-00 24V 2-Stage Vacuum Turbine + Plenum | 1 | `145×145×175` | 3.400 | 15,200 | EST |
| `FLR-06` | Floor Deck | Scrub Deck & Squeegee Lift Actuator Carriage | 1 | `220×120×80` | 1.500 | 4,200 | EST |
| `FRM-01` | Frame | V1 Welded Steel/Al Chassis Frame + 2020/3030 Tank Tower | 1 | `650×500×840` | 20.000 | 23,500 | EST |
| `FRM-02` | Enclosure | V1/V2 Outer Enclosure Panels, Bumper, Sealed Attic Lid & Shroud | 1 | `650×512×900` | 14.500 | 18,500 | EST |
| `LFT-01` | Lift Stage | 900 mm Vertical Lift Stage (`SFU1605` + Dual `HGR15` + NEMA 23) | 1 | `160×120×1050` | 3.400 | 21,500 | EST |
| `LFT-02` | Pocket Slide | 0–600 mm 3-Stage Nested Telescopic Front Slide Assembly | 1 | `230×110×70` | 1.800 | 15,500 | EST |
| `ELC-01` | Power/I/O | `PIB1` Custom 6-Layer ENIG PCBA (`200×150 mm`, 488 SMT parts) | 1 | `200×150×22` | 0.200 | 28,500 | EST |
| `PWR-01` | Power | Albright `SW80`/`ZJW100` 100A Contactor + Littelfuse 50A MIDI | 1 | `90×70×75` | 0.430 | 3,200 | LIST |
| `PWR-02` | Power | Cytron `MD30C` R2 30A Brush Driver + Vacuum MOSFET/SSR | 1 | `160×120×55` | 0.670 | 7,979 | EST |
| `BAT-01` | Battery | 25.6 V 30 Ah LiFePO4 8S Pack w/ Custom 50 A BMS | 1 | `220×160×145` | 6.000 | 19,500 | EST |
| `WAT-01` | Water | 10 L Clean HDPE Water Tank + Bulkhead Fittings | 1 | `220×185×320` | 0.550 | 850 | EST |
| `WAT-02` | Water | 12 L Recovery Dirty-Water HDPE Tank + Strainer Basket | 1 | `320×150×315` | 0.750 | 1,200 | EST |
| `WAT-03` | Water | 2× 24V Diaphragm Water Pumps (Spray/Feed & Recovery) | 2 | `160×100×60` | 0.650 | 4,800 | EST |
| `WAT-04` | Water | 4× 24V 1/4-inch NC Solenoid Valves + Manifold & Tubing | 4 | `65×35×55` | 0.350 | 2,600 | EST |
| `WAT-05` | Water | 24V Flow-Through Electrolysed Water (`EO/HOCl`) Cell Module | 1 | `140×80×70` | 0.850 | 14,250 | EST |
| `DCK-01` | Dock | Pro-Range / Sparkel 29.2V 10–15A 8S LiFePO4 Smart Charger | 1 | `165×95×55` | 0.000 | 6,780 | LIST |
| `DCK-02` | Dock | Wall Charging & Auto Water Refill/Drain Dock Station | 1 | `380×280×450` | 0.000 | 21,500 | EST |
| `TLS-01` | Tools | Quick-Change Tool Coupler, `0.8 N·m` Brush Motor, Heads & Wand | 1 | `350×120×110` | 1.800 | 18,500 | EST |
| `EXC-01` | Harness/Conn | ~38 Locking Connectors Set (`Weipu`, `GX16/20`, `XT60/90`, `JST-GH`) | 38 | `28×28×65` | 0.030 | 8,820 | EST |
| `EXC-02` | Water | 1.5 L Brine Tank + Micro Dosing Valve + PTFE H2 Vent | 1 | `150×110×160` | 0.600 | 6,500 | EST |
| `EXC-03` | Harness | Complete Robot Wire Harness & Cable Looms (`16.66 m`, 15-trunk) | 1 | `400×300×80` | 1.800 | 6,200 | EST |
| `EXC-04` | Hardware | SS304/316 Fasteners, 3030 T-Nuts, Rivnuts & IP68 Cable Glands | 1 | `200×150×100` | 1.500 | 3,500 | EST |
| `EXC-05` | Seals | IP65/IP67 Seals, Wrist Silicone Bellows, Lip Seals & EPDM Gaskets | 1 | `250×200×60` | 0.800 | 4,200 | EST |
| `EXC-06` | Spares | Additional Prototype Spares Kit (Beyond +1 `DM-J8009P`) | 0 | `350×250×150` | 2.500 | 9,500 | EST |
| `EXC-07` | Test/Bench | Test, Calibration & Bench Check Fixtures | 1 | `600×400×300` | 0.000 | 16,000 | EST |
| `EXC-08` | Privacy | USB Camera Power Switch & Privacy Camera-On LED (`DPDP`) | 2 | `30×20×10` | 0.025 | 1,000 | EST |
| `EXC-09` | Cabling | 3.0 m Active USB-C 3.2 Repeater/AOC + 2× High-Flex Drag Chains | 1 | `300×200×45` | 0.550 | 5,250 | EST |
| `EXC-10` | Brackets | 7 Structural Mounting / Retraction / Belt-Offset Bracket Kits | 1 | `420×320×120` | 3.200 | 12,500 | EST |
| `EXC-11` | Tubing | 7.6 m Fluid/Vacuum Tubing & 18× SS304 Hose Clamps Kit | 1 | `360×360×140` | 0.850 | 1,800 | EST |

---

## 3. Communication Bus & Power Topology

Detailed machine-readable port/bus mappings live in [`electronics/bus_topology.yaml`](../../electronics/bus_topology.yaml), aligning `Jetson Orin Nano 8 GB`, `PIB1` custom power/I/O PCBA, `ZLAC8015D` CANopen drive controller, `DM-J8009P`/`DM-J4340P` QDD joints, `Orbbec Gemini 335`/`335Le`, `RPLIDAR S2L`, `HLK-LD2410B` mmWave presence sensors, and `Albright SW80` + `G7SA` safety relay STO loop.
