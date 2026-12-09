# Electronics, PDU & Embedded Bus Architecture

**Status:** Phase 2 Draft — Bus & Power Interfaces Under Definition

## Scope

Defines the power distribution unit (PDU), real-time communication buses, actuator interfaces, and hardwired safety interlocks for **SH-WR1**.

- Machine-readable bus and node map: [`bus_topology.yaml`](bus_topology.yaml)
- Subsystem selection criteria: [`docs/phase-2/subsystem-bom-and-bus-architecture.md`](../docs/phase-2/subsystem-bom-and-bus-architecture.md)

## Key Architectural Rules

1. **Separated Safety Loop:** Physical E-Stop, bumper contact, and critical leak/tilt interlocks actuate a dual-channel hardware Safety Relay (STO) directly, independent of Linux/ROS 2 compute health.
2. **Moisture & Chemical Isolation:** All main compute, BMS, and motor drivers reside inside the sealed Electronics & Compute Core (`MOD-CMP`/`MOD-PDU`). Only IP-rated sealed buses and fluid conduits exit to the Z-lift, arm, and cleaning deck.
3. **Deterministic Motion Bus:** Joint servos (`J1–J5`), `Z-Lift`, and differential base drives sit on a deterministic fieldbus (`CAN-FD` or `EtherCAT`) separate from high-bandwidth camera/LiDAR Ethernet traffic.
