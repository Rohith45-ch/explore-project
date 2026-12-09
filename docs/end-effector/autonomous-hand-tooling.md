# End-Effector ("Autonomous Hand") & Hygienic Tooling Architecture

**Interface Location:** `J5` Wrist Pitch Output Hub  
**Design Philosophy:** Replace fragile multi-finger anthropomorphic hands with an IP-rated, chemically resistant, quick-change modular hub paired with segregated fixture-specific attachments and a high-stiffness utility gripper.

---

## 1. Sealed `J5` Quick-Change Modular Interface

Every tool exchange occurs at the `J5` wrist coupling, which integrates three concentric or co-located subsystems inside an IP-sealed housing:

1. **Mechanical Lock:** Positive-engagement bayonet / kinematic clamp with mechanical engagement feedback sensor (binary lock confirmation before arm lift or tool spin-up).
2. **Fluid Pass-Through Manifold:** Self-sealing quick-disconnect ports routing chassis fluid lines through the wrist hub:
   - High-pressure clean water feed
   - Chemical disinfectant spray feed
   - Wet vacuum suction pickup channel
3. **Digital Telemetry & Power Pins:** Contact pins (sealed/recessed) carrying tool ID resistor/EEPROM or CAN/UART telemetry (RPM feedback, motor temp, stall current, tool presence).

---

## 2. Segregated Tooling (Cross-Contamination Control)

To enforce strict hygiene separation between toilet interiors, urinals/porcelain, and vanity/mirror zones, active tools dock into dedicated onboard **Tool Docking Interface** sockets:

| Tool ID | Attachment Name | Target Surfaces & Fixtures | Actuation / Media Channels | Cross-Contamination Zone |
| --- | --- | --- | --- | --- |
| `TOOL_ROTARY_SCRUBBER` | High-RPM Rotary Scrubber | Mineral scale, vertical porcelain walls, urinal basins, stubborn floor spots | Brushless drive spin + water/disinfectant spray | Porcelain / Sanitary Zone |
| `TOOL_TOILET_BRUSH` | Nylon/Silicone Profiled Brush | Deep toilet bowl interior, under-rim contours | Rotary oscillation/spin + high-pressure rinse/disinfectant | **Toilet Bowl Only (Isolated Socket)** |
| `TOOL_SQUEEGEE_WIPER` | Combination Squeegee & Microfiber Wiper | Mirrors, glass partitions, horizontal vanity counters | Linear/wipe contact + mist spray + vacuum strip recovery | **Clean Glass & Counter Zone Only** |

---

## 3. Integrated Auxiliary Utility Manipulator

- **Rigid Utility Hook / Parallel Clamp:** Auxiliary high-stiffness 2-finger utility gripper mounted at or integrated with the wrist utility frame.
- **Assigned Tasks:**
  - Clearing physical floor/counter debris prior to scrubbing
  - Opening unlatched stall doors
  - Lifting and lowering toilet seats and covers
- **Design Constraint:** Actuation mechanism and force/limit sensors remain sealed inside the rigid jaw body so no delicate optical/tactile skins are exposed to harsh cleaning agents or impact loads.
