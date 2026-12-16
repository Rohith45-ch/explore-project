# SH-WR1 Global Arm & Brush Placement Visual Atlas (25+ Platforms)

> **Compiled Visual PDF:** Open [SH-WR1-Global-Arm-Brush-Placement-Visual-Atlas.pdf](SH-WR1-Global-Arm-Brush-Placement-Visual-Atlas.pdf) (also copied to `/home/rohith/Downloads/SH-WR1-Global-Arm-Brush-Placement-Visual-Atlas.pdf`).  
> **Preview in VS Code:** Press **`Ctrl+Shift+V`** to inspect all annotated visual plates and real prototype photos inline.

---

## 1. Executive Summary & Simulation-Locked Verdict

| Parameter | Locked Truth (`SH-WR1M`) | Why Earlier Contradictions Happened |
| --- | --- | --- |
| **Shell Footprint** | **`620 mm (L) × 430 mm (W) × 980 mm (H)`** | `430 mm` lateral width passes `600 mm` doors (`+85 mm/side`); earlier text swapped `620` as width. |
| **Arm Placement** | **Starboard Recessed Pocket (`Y = -142 mm`)** | `18_visual_4_brush_storage_concepts.jpg` rendered a top arm; actual CAD/URDF uses the starboard pocket. |
| **Rear Cassette (`-X`)** | **FAIL — Physically Unreachable** | `J1` stops at `±120°`, `LFT-02` only slides `+X`, and rear tanks/attic block reach (`226–321 mm` err, `-25 mm` collision). |
| **Brush / Tool Placement** | **All 3 Segregated Tools Inside Starboard Pocket** | `Slot 1 [250,-142,340]`, `Slot 2 [150,-150,350]`, `Slot 3 [295,-142,520]` solve in **`0.2–0.9 mm`** (`+10.4..+40.0 mm` clr). |
| **Floor Brushes (`ADR-001`)** | **`Ø100 × 320 mm` Cylindrical Roller + Hair Hopper** | Moves `80–150 N` floor scrub load off the 7-DOF arm onto the under-belly deck. |

---

## 2. All 8 Mechanical Ways to Place a Robotic Arm (`A1–A8`)

![All 8 Arm Placement Topologies](images/20_8_arm_placement_topologies_visual.png)

---

## 3. All 11 Mechanical Ways to Place Brushes & Tools (`1–11`)

![All 11 Tool and Brush Placement Possibilities](images/21_11_tool_brush_placements_visual.png)

---

## 4. Visual Teardown: Atomix Robotics POMODO™ (`pomodo.co`)

![POMODO Visual Hardware Teardown](images/22_pomodo_visual_teardown.png)

---

## 5. `SH-WR1M` Kinematic Proof: Rear Cassette Fail vs. Starboard Pocket Pass

![SH-WR1M Kinematic Proof Rear vs Pocket](images/23_shwr1m_kinematic_proof_rear_vs_pocket.png)

---

## 6. Locked `SH-WR1M` Packaging Blueprint & Cylindrical Belly Deck

![SH-WR1M Locked Packaging Blueprint](images/24_shwr1m_locked_blueprint_cutaway.png)

---

## 7. Real Internet Prototype & Quick-Changer Photo Index
- **Commercial Restroom Arm Robots:** [Primech HYTRON](images/ref_prototypes/primech_hytron_1.jpg), [Somatic BCR-X](images/ref_prototypes_ext/somatic_bcr.png), [HiveBotics Abluo Mk2](images/ref_prototypes/hivebotics_abluo_mk2.jpg), [Loki Robotics](images/ref_prototypes/loki_robotics_2.jpg), [Cleaning Robotics TCR](images/ref_prototypes/cleaning_robotics_tcr.jpg), [Star Species Star X2](images/ref_prototypes_ext/star_species_x2.jpg), [ZeeqClean ZC-01](images/ref_prototypes_ext/zeeqclean_zc01.jpg), [LionsBot T1](images/ref_prototypes/lionsbot_t1.jpg), [Atomix POMODO](images/pomodo_ref/Pomodo-img-01.jpeg).
- **Academic, Indian & Fixture-Mounted:** [Fraunhofer IPA DeKonBot 2](images/ref_prototypes_ext/fraunhofer_dekonbot2.jpg), [Amrita HuT Labs Sudha (India)](images/ref_prototypes_ext/amrita_sudha.jpg), [Fonda Global ALAC 2.0](images/ref_prototypes_ext/fonda_alac.jpg), [Altan Giddel](images/ref_prototypes/altan_giddel.jpg).
- **Semi-Humanoids, Consumer Arms & Floor Decks:** [Mira ugo](images/ref_prototypes/mira_ugo.jpg), [PUDU FlashBot Arm](images/ref_prototypes_ext/pudu_flashbot_arm.jpg), [PUDU D7](images/ref_prototypes_ext/pudu_d7.jpg), [Roborock Saros Z70](images/ref_prototypes_ext/roborock_saros_z70_arm.jpg), [SwitchBot K20+ Pro](images/ref_prototypes_ext/switchbot_k20_pro.png), [Kärcher KIRA B 50](images/ref_prototypes/kaercher_kira_b50.jpg).
- **Industrial Washdown Quick-Changers:** [Zimmer WMR2000 Pharma](images/ref_prototypes_ext/zimmer_wmr2000.png), [SCHUNK Aseptic](images/ref_prototypes_ext/schunk_aseptic.png), [SCHUNK CPS](images/ref_prototypes_ext/schunk_cps.png), [OnRobot IP67 Quick Changer](images/ref_prototypes_ext/onrobot_quick_changer.jpg).
