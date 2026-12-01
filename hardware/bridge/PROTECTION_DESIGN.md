# CircuitMind LiveLab — Smart Digital Probe Hardware & Protection Architecture

## 1. Target Microcontroller
- **Controller:** RP2040-class dual-core ARM Cortex-M0+ (3.3V native GPIO, 12-bit ADC).
- **Host Interface:** USB 2.0 Full-Speed CDC Serial (`115200` baud nominal) with USBLC6-2SC6 USB ESD protection.

## 2. Mandatory Input Protection Interface (Never Direct GPIO)
Standard college TTL trainer kits operate at **5.0V** (and occasional miswired rails up to 12V on multi-supply benches). Connecting trainer-kit pins directly to unprotected 3.3V RP2040 GPIO pins causes latch-up or permanent silicon damage.

Every probe measurement channel (`CH0..CH3`) must pass through the following protection & conditioning chain:

1. **Probe Tip ESD Suppression:** Bidirectional TVS diode (e.g., PESD5V0S1BA) to Probe GND.
2. **Series Current Limiting:** `10 kΩ` resistor in series with the probe tip to limit fault current under accidental over-voltage (`±15V`).
3. **Schottky Rail Clamping:** Dual Schottky diode (`BAT54S`) clamping input to `3.3V_PROBE` and `GND_PROBE`.
4. **5V-to-3.3V Precision Divider + Buffer:** `10 kΩ / 18 kΩ` resistive divider (or `74LVC125A` 5V-tolerant buffer) scaling 5.0V TTL signals safely into the `0–3.2V` ADC/GPIO window while preserving TTL threshold detection:
   - `LOW`: `<= 0.8 V` at tip
   - `FLOAT` (Indeterminate): `0.8 V < V_tip < 2.0 V`
   - `HIGH`: `2.0 V <= V_tip <= 5.5 V`
   - `INVALID / OVERVOLTAGE`: `V_tip < -0.3 V` or `V_tip > 5.5 V`
5. **Common Ground Verification:** Dedicated reference clip (`GND_REF`) with continuity sense before marking packets `is_valid = true`.
