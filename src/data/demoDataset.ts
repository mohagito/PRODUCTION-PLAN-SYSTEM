import type {
  CustomerProgram,
  DayKey,
  IncomingMaterialDelivery,
  KnowledgeDocument,
  MaterialItem,
  PlantSettings,
  ProductionLine,
  ReferenceItem,
  ReferenceWeekPlan,
  ShiftSlotKey,
  WeekSchedule,
  WeeklyShiftGrid,
} from '../types/aps';
import { SHIFT_SLOTS } from '../domain/planningEngine';

export const DEFAULT_PLANT_SETTINGS: PlantSettings = {
  plantName: 'Lyon Industrial Plant — Site 02',
  shiftALabel: 'Shift A (Morning)',
  shiftAHours: '06:00 – 14:00',
  shiftACapacity: 4300,
  shiftBLabel: 'Shift B (Afternoon / Evening)',
  shiftBHours: '14:00 – 22:00',
  shiftBCapacity: 4100,
  saturdayShiftBCapacity: 2400,
  operatingDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
  overCapacityThresholdPct: 92,
};

export const DEMO_MATERIALS: MaterialItem[] = [
  {
    id: 'mat-01',
    code: 'RM-STL-304',
    name: 'Cold-Rolled Stainless Coil 304 (1.5mm)',
    category: 'Steel & Alloy',
    unit: 'kg',
    onHand: 18400,
    reservedWeekly: 16200,
    safetyStock: 3500,
    supplier: 'ArcelorMittal Europe',
    leadTimeDays: 10,
    nextDeliveryDate: 'Dec 16',
    nextDeliveryQty: 8000,
  },
  {
    id: 'mat-02',
    code: 'RM-ALU-6061',
    name: 'Extruded Aluminum Billet 6061-T6',
    category: 'Steel & Alloy',
    unit: 'kg',
    onHand: 9200,
    reservedWeekly: 10450,
    safetyStock: 2500,
    supplier: 'Constellium Industrial',
    leadTimeDays: 14,
    nextDeliveryDate: 'Dec 17',
    nextDeliveryQty: 6500,
  },
  {
    id: 'mat-03',
    code: 'EL-PCB-48V',
    name: '48V Inverter Control Board Rev.C',
    category: 'Electronics',
    unit: 'pcs',
    onHand: 3900,
    reservedWeekly: 4650,
    safetyStock: 800,
    supplier: 'Infineon Micro Assembly',
    leadTimeDays: 21,
    nextDeliveryDate: 'Dec 18',
    nextDeliveryQty: 2200,
  },
  {
    id: 'mat-04',
    code: 'EL-SEN-HALL',
    name: 'Precision Hall-Effect Position Sensor',
    category: 'Electronics',
    unit: 'pcs',
    onHand: 14200,
    reservedWeekly: 11800,
    safetyStock: 2000,
    supplier: 'TDK Micronas',
    leadTimeDays: 18,
    nextDeliveryDate: 'Dec 19',
    nextDeliveryQty: 5000,
  },
  {
    id: 'mat-05',
    code: 'PL-PA66-GF30',
    name: 'Polyamide PA66 GF30 Structural Resin',
    category: 'Molded Polymers',
    unit: 'kg',
    onHand: 11800,
    reservedWeekly: 8900,
    safetyStock: 2200,
    supplier: 'BASF Performance Materials',
    leadTimeDays: 8,
    nextDeliveryDate: 'Dec 15',
    nextDeliveryQty: 4000,
  },
  {
    id: 'mat-06',
    code: 'FS-SEAL-FKM',
    name: 'Viton FKM High-Temp Radial Seal 42mm',
    category: 'Fasteners & Seals',
    unit: 'pcs',
    onHand: 22400,
    reservedWeekly: 24100,
    safetyStock: 4000,
    supplier: 'Freudenberg Sealing',
    leadTimeDays: 12,
    nextDeliveryDate: 'Dec 16',
    nextDeliveryQty: 15000,
  },
  {
    id: 'mat-07',
    code: 'SC-BRG-6205',
    name: 'Sealed Precision Ball Bearing 6205-2RS',
    category: 'Sub-Components',
    unit: 'pcs',
    onHand: 16800,
    reservedWeekly: 13200,
    safetyStock: 2800,
    supplier: 'SKF Industrial Supply',
    leadTimeDays: 15,
    nextDeliveryDate: 'Dec 18',
    nextDeliveryQty: 7500,
  },
  {
    id: 'mat-08',
    code: 'RM-COP-BUS',
    name: 'Electrolytic Copper Busbar Strip 4mm',
    category: 'Steel & Alloy',
    unit: 'kg',
    onHand: 4100,
    reservedWeekly: 3850,
    safetyStock: 900,
    supplier: 'Aurubis AG',
    leadTimeDays: 11,
    nextDeliveryDate: 'Dec 17',
    nextDeliveryQty: 2400,
  },
  {
    id: 'mat-09',
    code: 'SC-ACT-SOL',
    name: 'Linear Solenoid Actuator Core 24V',
    category: 'Sub-Components',
    unit: 'pcs',
    onHand: 5400,
    reservedWeekly: 4950,
    safetyStock: 1000,
    supplier: 'Kendrion Drives',
    leadTimeDays: 16,
    nextDeliveryDate: 'Dec 19',
    nextDeliveryQty: 3000,
  },
  {
    id: 'mat-10',
    code: 'FS-BLT-M8TI',
    name: 'M8x25 Flange Bolt Class 10.9 Zinc',
    category: 'Fasteners & Seals',
    unit: 'pcs',
    onHand: 88000,
    reservedWeekly: 54000,
    safetyStock: 15000,
    supplier: 'Bossard Fastening',
    leadTimeDays: 5,
    nextDeliveryDate: 'Dec 15',
    nextDeliveryQty: 40000,
  },
  {
    id: 'mat-11',
    code: 'EL-CON-IP67',
    name: 'IP67 6-Pin Waterproof Harness Connector',
    category: 'Electronics',
    unit: 'pcs',
    onHand: 7900,
    reservedWeekly: 7200,
    safetyStock: 1500,
    supplier: 'TE Connectivity',
    leadTimeDays: 14,
    nextDeliveryDate: 'Dec 17',
    nextDeliveryQty: 4500,
  },
  {
    id: 'mat-12',
    code: 'RM-STL-DC04',
    name: 'Deep-Draw Steel Sheet DC04 (2.0mm)',
    category: 'Steel & Alloy',
    unit: 'kg',
    onHand: 24600,
    reservedWeekly: 19400,
    safetyStock: 4000,
    supplier: 'Thyssenkrupp Steel',
    leadTimeDays: 9,
    nextDeliveryDate: 'Dec 16',
    nextDeliveryQty: 12000,
  },
  {
    id: 'mat-13',
    code: 'PL-PBT-V0',
    name: 'Flame-Retardant PBT UL94-V0 Housing Compound',
    category: 'Molded Polymers',
    unit: 'kg',
    onHand: 6900,
    reservedWeekly: 5100,
    safetyStock: 1200,
    supplier: 'Celanese Engineered',
    leadTimeDays: 10,
    nextDeliveryDate: null,
    nextDeliveryQty: 0,
  },
  {
    id: 'mat-14',
    code: 'SC-GKT-SIL',
    name: 'Die-Cut Silicone Thermal Interface Pad',
    category: 'Fasteners & Seals',
    unit: 'pcs',
    onHand: 19500,
    reservedWeekly: 14800,
    safetyStock: 3000,
    supplier: 'Parker Chomerics',
    leadTimeDays: 7,
    nextDeliveryDate: 'Dec 18',
    nextDeliveryQty: 10000,
  },
];

// Realistic 43 industrial manufacturing references (count is never hardcoded in business logic)
interface RawRefSeed {
  code: string;
  name: string;
  customer: string;
  line: ProductionLine;
  family: string;
  rate: number;
  batch: number;
  setup: number;
  weight: number;
  bomIds: [string, string];
  baseObjective: number;
  dueDay: DayKey;
  priority: 'Critical' | 'High' | 'Standard';
  pattern: 'mon_tue' | 'tue_wed' | 'wed_thu' | 'thu_fri' | 'fri_sat' | 'spread' | 'early_heavy';
  coveragePct: number;
  shortfallUnits?: number;
}

const REFERENCE_SEEDS: RawRefSeed[] = [
  { code: 'REF-101A', name: 'E-Axle Stator Housing Shell', customer: 'Bosch Mobility', line: 'Line 1 — Stamping', family: 'EV Drivetrain', rate: 420, batch: 300, setup: 35, weight: 2.4, bomIds: ['mat-01', 'mat-10'], baseObjective: 1650, dueDay: 'thu', priority: 'Critical', pattern: 'early_heavy', coveragePct: 100 },
  { code: 'REF-102B', name: 'Inverter Thermal Backplate', customer: 'Bosch Mobility', line: 'Line 2 — CNC Machining', family: 'Power Electronics', rate: 360, batch: 250, setup: 45, weight: 1.8, bomIds: ['mat-02', 'mat-14'], baseObjective: 1400, dueDay: 'fri', priority: 'Critical', pattern: 'wed_thu', coveragePct: 76, shortfallUnits: 280 },
  { code: 'REF-103C', name: '48V Mild-Hybrid Controller Assembly', customer: 'Valeo Powertrain', line: 'Line 4 — Final Assembly', family: 'Power Electronics', rate: 280, batch: 200, setup: 30, weight: 1.3, bomIds: ['mat-03', 'mat-11'], baseObjective: 1200, dueDay: 'fri', priority: 'Critical', pattern: 'thu_fri', coveragePct: 72, shortfallUnits: 320 },
  { code: 'REF-104A', name: 'Rotor Retention Flange Ring', customer: 'Valeo Powertrain', line: 'Line 1 — Stamping', family: 'EV Drivetrain', rate: 500, batch: 400, setup: 25, weight: 0.9, bomIds: ['mat-12', 'mat-10'], baseObjective: 1800, dueDay: 'wed', priority: 'High', pattern: 'mon_tue', coveragePct: 100 },
  { code: 'REF-105D', name: 'High-Voltage Busbar Carrier Module', customer: 'Schneider Electric', line: 'Line 3 — Sub-Assembly', family: 'Grid Switchgear', rate: 340, batch: 250, setup: 30, weight: 1.6, bomIds: ['mat-08', 'mat-13'], baseObjective: 1350, dueDay: 'thu', priority: 'High', pattern: 'tue_wed', coveragePct: 93, shortfallUnits: 90 },
  { code: 'REF-106A', name: 'Precision Actuator Valve Block', customer: 'Bosch Mobility', line: 'Line 2 — CNC Machining', family: 'Hydraulics', rate: 310, batch: 200, setup: 50, weight: 2.9, bomIds: ['mat-02', 'mat-06'], baseObjective: 1100, dueDay: 'fri', priority: 'Critical', pattern: 'wed_thu', coveragePct: 78, shortfallUnits: 210 },
  { code: 'REF-107B', name: 'Breaker Arc-Chute Frame Plate', customer: 'Schneider Electric', line: 'Line 1 — Stamping', family: 'Grid Switchgear', rate: 480, batch: 350, setup: 20, weight: 1.1, bomIds: ['mat-01', 'mat-12'], baseObjective: 1500, dueDay: 'thu', priority: 'Standard', pattern: 'spread', coveragePct: 100 },
  { code: 'REF-108C', name: 'Magnetic Position Encoder Hub', customer: 'Siemens Energy', line: 'Line 3 — Sub-Assembly', family: 'Turbine Controls', rate: 320, batch: 200, setup: 35, weight: 0.7, bomIds: ['mat-04', 'mat-07'], baseObjective: 950, dueDay: 'fri', priority: 'High', pattern: 'thu_fri', coveragePct: 100 },
  { code: 'REF-109A', name: 'Traction Converter Cooling Manifold', customer: 'Alstom Rail', line: 'Line 2 — CNC Machining', family: 'Rail Traction', rate: 260, batch: 150, setup: 60, weight: 4.2, bomIds: ['mat-02', 'mat-06'], baseObjective: 850, dueDay: 'sat', priority: 'High', pattern: 'fri_sat', coveragePct: 82, shortfallUnits: 150 },
  { code: 'REF-110B', name: 'Dual-Clutch Solenoid Cartridge', customer: 'Magna Systems', line: 'Line 4 — Final Assembly', family: 'Transmission', rate: 300, batch: 250, setup: 25, weight: 0.95, bomIds: ['mat-09', 'mat-06'], baseObjective: 1250, dueDay: 'thu', priority: 'High', pattern: 'tue_wed', coveragePct: 88, shortfallUnits: 110 },
  { code: 'REF-111C', name: 'Battery Disconnect Relay Base', customer: 'Bosch Mobility', line: 'Line 3 — Sub-Assembly', family: 'Power Electronics', rate: 380, batch: 300, setup: 20, weight: 0.65, bomIds: ['mat-08', 'mat-05'], baseObjective: 1450, dueDay: 'wed', priority: 'Standard', pattern: 'mon_tue', coveragePct: 100 },
  { code: 'REF-112A', name: 'Differential Carrier Bearing Cap', customer: 'Magna Systems', line: 'Line 2 — CNC Machining', family: 'Transmission', rate: 350, batch: 250, setup: 40, weight: 2.1, bomIds: ['mat-01', 'mat-07'], baseObjective: 1150, dueDay: 'thu', priority: 'Standard', pattern: 'tue_wed', coveragePct: 100 },
  { code: 'REF-113B', name: 'Thermal Management Pump Housing', customer: 'Valeo Powertrain', line: 'Line 2 — CNC Machining', family: 'Thermal Systems', rate: 330, batch: 250, setup: 45, weight: 1.5, bomIds: ['mat-05', 'mat-06'], baseObjective: 1300, dueDay: 'fri', priority: 'High', pattern: 'wed_thu', coveragePct: 91 },
  { code: 'REF-114A', name: 'Switchgear Drive Linkage Arm', customer: 'Schneider Electric', line: 'Line 1 — Stamping', family: 'Grid Switchgear', rate: 520, batch: 400, setup: 20, weight: 0.85, bomIds: ['mat-12', 'mat-10'], baseObjective: 1600, dueDay: 'wed', priority: 'Standard', pattern: 'early_heavy', coveragePct: 100 },
  { code: 'REF-115D', name: 'Bogie Brake Caliper Sensor Bracket', customer: 'Alstom Rail', line: 'Line 1 — Stamping', family: 'Rail Traction', rate: 410, batch: 300, setup: 30, weight: 1.75, bomIds: ['mat-01', 'mat-04'], baseObjective: 920, dueDay: 'fri', priority: 'Standard', pattern: 'thu_fri', coveragePct: 100 },
  { code: 'REF-116B', name: 'Servo Pitch Control Drive Module', customer: 'Siemens Energy', line: 'Line 4 — Final Assembly', family: 'Turbine Controls', rate: 240, batch: 150, setup: 40, weight: 2.6, bomIds: ['mat-03', 'mat-04'], baseObjective: 780, dueDay: 'sat', priority: 'Critical', pattern: 'fri_sat', coveragePct: 74, shortfallUnits: 180 },
  { code: 'REF-117A', name: 'OBC EMI Shielding Enclosure', customer: 'Valeo Powertrain', line: 'Line 1 — Stamping', family: 'Power Electronics', rate: 460, batch: 350, setup: 25, weight: 1.2, bomIds: ['mat-01', 'mat-14'], baseObjective: 1400, dueDay: 'thu', priority: 'Standard', pattern: 'tue_wed', coveragePct: 100 },
  { code: 'REF-118C', name: 'Torque Vectoring Clutch Pack Hub', customer: 'Magna Systems', line: 'Line 2 — CNC Machining', family: 'Transmission', rate: 290, batch: 200, setup: 50, weight: 3.1, bomIds: ['mat-01', 'mat-07'], baseObjective: 980, dueDay: 'fri', priority: 'High', pattern: 'wed_thu', coveragePct: 100 },
  { code: 'REF-119B', name: 'Medium-Voltage Terminal Block Kit', customer: 'Schneider Electric', line: 'Line 3 — Sub-Assembly', family: 'Grid Switchgear', rate: 440, batch: 300, setup: 15, weight: 0.55, bomIds: ['mat-08', 'mat-13'], baseObjective: 1320, dueDay: 'thu', priority: 'Standard', pattern: 'spread', coveragePct: 96 },
  { code: 'REF-120A', name: 'eCompressor Scroll End Plate', customer: 'Valeo Powertrain', line: 'Line 2 — CNC Machining', family: 'Thermal Systems', rate: 310, batch: 200, setup: 45, weight: 1.9, bomIds: ['mat-02', 'mat-07'], baseObjective: 1050, dueDay: 'fri', priority: 'High', pattern: 'thu_fri', coveragePct: 84, shortfallUnits: 120 },
  { code: 'REF-121D', name: 'Pantograph Insulator Support Base', customer: 'Alstom Rail', line: 'Line 3 — Sub-Assembly', family: 'Rail Traction', rate: 300, batch: 200, setup: 30, weight: 2.3, bomIds: ['mat-05', 'mat-10'], baseObjective: 760, dueDay: 'sat', priority: 'Standard', pattern: 'fri_sat', coveragePct: 100 },
  { code: 'REF-122A', name: 'ABS Hydraulic Accumulator Sleeve', customer: 'Bosch Mobility', line: 'Line 2 — CNC Machining', family: 'Hydraulics', rate: 390, batch: 300, setup: 35, weight: 0.78, bomIds: ['mat-01', 'mat-06'], baseObjective: 1280, dueDay: 'wed', priority: 'High', pattern: 'mon_tue', coveragePct: 92 },
  { code: 'REF-123B', name: 'DC-DC Converter Potted Sub-Unit', customer: 'Bosch Mobility', line: 'Line 4 — Final Assembly', family: 'Power Electronics', rate: 270, batch: 200, setup: 35, weight: 1.45, bomIds: ['mat-03', 'mat-14'], baseObjective: 1120, dueDay: 'fri', priority: 'Critical', pattern: 'thu_fri', coveragePct: 79, shortfallUnits: 160 },
  { code: 'REF-124C', name: 'Wind Nacelle Yaw Brake Sensor Pod', customer: 'Siemens Energy', line: 'Line 4 — Final Assembly', family: 'Turbine Controls', rate: 250, batch: 150, setup: 30, weight: 1.15, bomIds: ['mat-04', 'mat-11'], baseObjective: 680, dueDay: 'thu', priority: 'Standard', pattern: 'tue_wed', coveragePct: 100 },
  { code: 'REF-125A', name: 'Transfer Case Shift Fork Carrier', customer: 'Magna Systems', line: 'Line 1 — Stamping', family: 'Transmission', rate: 450, batch: 350, setup: 25, weight: 1.35, bomIds: ['mat-12', 'mat-10'], baseObjective: 1380, dueDay: 'wed', priority: 'Standard', pattern: 'early_heavy', coveragePct: 100 },
  { code: 'REF-126B', name: 'Smart Meter Optical Shunt Chassis', customer: 'Schneider Electric', line: 'Line 3 — Sub-Assembly', family: 'Grid Switchgear', rate: 420, batch: 300, setup: 20, weight: 0.48, bomIds: ['mat-08', 'mat-11'], baseObjective: 1260, dueDay: 'thu', priority: 'Standard', pattern: 'tue_wed', coveragePct: 100 },
  { code: 'REF-127A', name: 'Coolant 4-Way Valve Manifold Body', customer: 'Valeo Powertrain', line: 'Line 3 — Sub-Assembly', family: 'Thermal Systems', rate: 360, batch: 250, setup: 25, weight: 0.88, bomIds: ['mat-05', 'mat-09'], baseObjective: 1180, dueDay: 'fri', priority: 'High', pattern: 'wed_thu', coveragePct: 95 },
  { code: 'REF-128D', name: 'Traction Motor Bearing End Shield', customer: 'Alstom Rail', line: 'Line 2 — CNC Machining', family: 'Rail Traction', rate: 230, batch: 150, setup: 55, weight: 4.8, bomIds: ['mat-01', 'mat-07'], baseObjective: 640, dueDay: 'sat', priority: 'Standard', pattern: 'fri_sat', coveragePct: 100 },
  { code: 'REF-129B', name: 'Fuel Cell Pressure Regulator Block', customer: 'Bosch Mobility', line: 'Line 2 — CNC Machining', family: 'Hydraulics', rate: 280, batch: 200, setup: 45, weight: 1.65, bomIds: ['mat-01', 'mat-06'], baseObjective: 890, dueDay: 'thu', priority: 'High', pattern: 'wed_thu', coveragePct: 90 },
  { code: 'REF-130C', name: 'Aux Inverter Gate Driver Cage', customer: 'Siemens Energy', line: 'Line 3 — Sub-Assembly', family: 'Turbine Controls', rate: 310, batch: 200, setup: 25, weight: 0.92, bomIds: ['mat-11', 'mat-13'], baseObjective: 840, dueDay: 'fri', priority: 'Standard', pattern: 'thu_fri', coveragePct: 100 },
  { code: 'REF-131A', name: 'AWD Coupling Pressure Plate', customer: 'Magna Systems', line: 'Line 1 — Stamping', family: 'Transmission', rate: 470, batch: 350, setup: 25, weight: 1.6, bomIds: ['mat-12', 'mat-07'], baseObjective: 1420, dueDay: 'thu', priority: 'Standard', pattern: 'spread', coveragePct: 100 },
  { code: 'REF-132B', name: 'Charging Inlet Locking Actuator', customer: 'Valeo Powertrain', line: 'Line 4 — Final Assembly', family: 'EV Drivetrain', rate: 350, batch: 250, setup: 20, weight: 0.52, bomIds: ['mat-09', 'mat-11'], baseObjective: 1240, dueDay: 'thu', priority: 'High', pattern: 'tue_wed', coveragePct: 97 },
  { code: 'REF-133A', name: 'DIN-Rail Contactor Core Bracket', customer: 'Schneider Electric', line: 'Line 1 — Stamping', family: 'Grid Switchgear', rate: 540, batch: 400, setup: 15, weight: 0.42, bomIds: ['mat-12', 'mat-10'], baseObjective: 1620, dueDay: 'wed', priority: 'Standard', pattern: 'mon_tue', coveragePct: 100 },
  { code: 'REF-134C', name: 'Hydraulic Steering Torque Sensor Unit', customer: 'Bosch Mobility', line: 'Line 4 — Final Assembly', family: 'Hydraulics', rate: 290, batch: 200, setup: 35, weight: 1.05, bomIds: ['mat-04', 'mat-06'], baseObjective: 960, dueDay: 'fri', priority: 'High', pattern: 'wed_thu', coveragePct: 94 },
  { code: 'REF-135B', name: 'Rail Door Pneumatic Valve Assembly', customer: 'Alstom Rail', line: 'Line 4 — Final Assembly', family: 'Rail Traction', rate: 260, batch: 150, setup: 30, weight: 1.9, bomIds: ['mat-09', 'mat-06'], baseObjective: 720, dueDay: 'sat', priority: 'Standard', pattern: 'fri_sat', coveragePct: 100 },
  { code: 'REF-136A', name: 'Generator Exciter Brush Holder', customer: 'Siemens Energy', line: 'Line 3 — Sub-Assembly', family: 'Turbine Controls', rate: 330, batch: 200, setup: 25, weight: 0.84, bomIds: ['mat-08', 'mat-10'], baseObjective: 880, dueDay: 'thu', priority: 'Standard', pattern: 'tue_wed', coveragePct: 100 },
  { code: 'REF-137D', name: 'E-Drive Reduction Gear Spacer Ring', customer: 'Magna Systems', line: 'Line 2 — CNC Machining', family: 'EV Drivetrain', rate: 380, batch: 300, setup: 35, weight: 0.72, bomIds: ['mat-01', 'mat-07'], baseObjective: 1140, dueDay: 'fri', priority: 'Standard', pattern: 'thu_fri', coveragePct: 100 },
  { code: 'REF-138B', name: 'HV Interlock Harness Junction Box', customer: 'Valeo Powertrain', line: 'Line 3 — Sub-Assembly', family: 'Power Electronics', rate: 370, batch: 250, setup: 20, weight: 0.68, bomIds: ['mat-13', 'mat-11'], baseObjective: 1080, dueDay: 'thu', priority: 'Standard', pattern: 'spread', coveragePct: 100 },
  { code: 'REF-139A', name: 'Arc-Fault Sensor Mounting Plate', customer: 'Schneider Electric', line: 'Line 1 — Stamping', family: 'Grid Switchgear', rate: 490, batch: 350, setup: 20, weight: 0.62, bomIds: ['mat-01', 'mat-10'], baseObjective: 1340, dueDay: 'wed', priority: 'Standard', pattern: 'mon_tue', coveragePct: 100 },
  { code: 'REF-140C', name: 'Brake-by-Wire Pedal Force Module', customer: 'Bosch Mobility', line: 'Line 4 — Final Assembly', family: 'Hydraulics', rate: 300, batch: 200, setup: 30, weight: 1.18, bomIds: ['mat-04', 'mat-05'], baseObjective: 1040, dueDay: 'fri', priority: 'High', pattern: 'thu_fri', coveragePct: 98 },
  { code: 'REF-141B', name: 'Substation Relay Latching Mechanism', customer: 'Siemens Energy', line: 'Line 3 — Sub-Assembly', family: 'Turbine Controls', rate: 340, batch: 250, setup: 25, weight: 0.96, bomIds: ['mat-09', 'mat-10'], baseObjective: 920, dueDay: 'fri', priority: 'Standard', pattern: 'wed_thu', coveragePct: 100 },
  { code: 'REF-142A', name: 'Axle Disconnect Dog-Clutch Collar', customer: 'Magna Systems', line: 'Line 2 — CNC Machining', family: 'Transmission', rate: 320, batch: 200, setup: 40, weight: 1.85, bomIds: ['mat-01', 'mat-07'], baseObjective: 1020, dueDay: 'sat', priority: 'Standard', pattern: 'fri_sat', coveragePct: 100 },
  { code: 'REF-143D', name: 'HVAC Heat-Pump Expansion Manifold', customer: 'Valeo Powertrain', line: 'Line 4 — Final Assembly', family: 'Thermal Systems', rate: 290, batch: 200, setup: 35, weight: 1.4, bomIds: ['mat-02', 'mat-14'], baseObjective: 960, dueDay: 'sat', priority: 'High', pattern: 'fri_sat', coveragePct: 86, shortfallUnits: 80 },
];

export const DEMO_REFERENCES: ReferenceItem[] = REFERENCE_SEEDS.map((seed, idx) => ({
  id: `ref-${String(idx + 1).padStart(2, '0')}`,
  code: seed.code,
  name: seed.name,
  customer: seed.customer,
  line: seed.line,
  family: seed.family,
  standardShiftRate: seed.rate,
  batchSize: seed.batch,
  setupMinutes: seed.setup,
  unitWeightKg: seed.weight,
  bom: [
    { materialId: seed.bomIds[0], quantityPerUnit: Number((0.45 + (idx % 4) * 0.25).toFixed(2)), unit: seed.bomIds[0].startsWith('mat-01') || seed.bomIds[0].startsWith('mat-02') || seed.bomIds[0].startsWith('mat-05') || seed.bomIds[0].startsWith('mat-08') || seed.bomIds[0].startsWith('mat-12') || seed.bomIds[0].startsWith('mat-13') ? 'kg' : 'pcs' },
    { materialId: seed.bomIds[1], quantityPerUnit: 1 + (idx % 3), unit: 'pcs' },
  ],
}));

function buildEmptyGrid(): WeeklyShiftGrid {
  const grid = {} as WeeklyShiftGrid;
  for (const { slot } of SHIFT_SLOTS) {
    grid[slot] = { planned: 0, actual: 0 };
  }
  return grid;
}

const PATTERN_WEIGHTS: Record<RawRefSeed['pattern'], Array<[ShiftSlotKey, number]>> = {
  mon_tue: [
    ['mon_A', 0.35],
    ['mon_B', 0.3],
    ['tue_A', 0.2],
    ['tue_B', 0.15],
  ],
  tue_wed: [
    ['tue_A', 0.3],
    ['tue_B', 0.3],
    ['wed_A', 0.25],
    ['wed_B', 0.15],
  ],
  wed_thu: [
    ['wed_A', 0.3],
    ['wed_B', 0.25],
    ['thu_A', 0.25],
    ['thu_B', 0.2],
  ],
  thu_fri: [
    ['thu_A', 0.25],
    ['thu_B', 0.3],
    ['fri_A', 0.25],
    ['fri_B', 0.2],
  ],
  fri_sat: [
    ['fri_A', 0.35],
    ['fri_B', 0.3],
    ['sat_A', 0.25],
    ['sat_B', 0.1],
  ],
  spread: [
    ['mon_A', 0.2],
    ['tue_B', 0.2],
    ['wed_A', 0.2],
    ['thu_B', 0.2],
    ['fri_A', 0.2],
  ],
  early_heavy: [
    ['mon_A', 0.3],
    ['mon_B', 0.25],
    ['tue_A', 0.25],
    ['wed_A', 0.2],
  ],
};

function generateWeekRows(
  weekMultiplier: number,
  weekStatus: 'Closed' | 'Active' | 'Draft',
  shiftOffset: number
): ReferenceWeekPlan[] {
  // Active week has actuals completed through Thursday Shift A
  const activeCompletedSlots = new Set<ShiftSlotKey>([
    'mon_A',
    'mon_B',
    'tue_A',
    'tue_B',
    'wed_A',
    'wed_B',
    'thu_A',
  ]);

  return REFERENCE_SEEDS.map((seed, idx) => {
    const objective = Math.round((seed.baseObjective * weekMultiplier) / 10) * 10;
    const shortfall =
      weekStatus === 'Closed'
        ? 0
        : seed.shortfallUnits
          ? Math.round((seed.shortfallUnits * (weekStatus === 'Active' ? 1 : 0.7)) / 10) * 10
          : 0;
    const targetPlanned = Math.max(0, objective - shortfall);

    const grid = buildEmptyGrid();
    const weights = PATTERN_WEIGHTS[seed.pattern];

    let allocated = 0;
    weights.forEach(([slot, w], wIdx) => {
      // Slightly rotate slots across different weeks so week navigation feels authentic
      const slotIdx = SHIFT_SLOTS.findIndex((s) => s.slot === slot);
      const shiftedIdx = (slotIdx + shiftOffset + SHIFT_SLOTS.length) % SHIFT_SLOTS.length;
      const targetSlot = SHIFT_SLOTS[shiftedIdx].slot;

      const qty =
        wIdx === weights.length - 1
          ? Math.max(0, targetPlanned - allocated)
          : Math.round((targetPlanned * w) / 10) * 10;
      allocated += qty;

      let actual = 0;
      if (weekStatus === 'Closed') {
        // Closed week: realistic +/- 3% variance
        const delta = ((idx + wIdx) % 5 === 0 ? -10 : (idx + wIdx) % 3 === 0 ? 10 : 0);
        actual = Math.max(0, qty + delta);
      } else if (weekStatus === 'Active' && activeCompletedSlots.has(targetSlot)) {
        const delta = (idx + wIdx) % 4 === 0 ? -20 : (idx + wIdx) % 3 === 0 ? 10 : 0;
        actual = Math.max(0, qty + delta);
      }

      grid[targetSlot] = {
        planned: (grid[targetSlot]?.planned ?? 0) + qty,
        actual: (grid[targetSlot]?.actual ?? 0) + actual,
      };
    });

    return {
      referenceId: `ref-${String(idx + 1).padStart(2, '0')}`,
      customerObjective: objective,
      dueDay: seed.dueDay,
      priority: seed.priority,
      materialCoveragePct: weekStatus === 'Closed' ? 100 : seed.coveragePct,
      shifts: grid,
      notes:
        shortfall > 0
          ? `Constrained by incoming material buffer (${seed.coveragePct}% covered).`
          : undefined,
    };
  });
}

export const DEMO_WEEKS: WeekSchedule[] = [
  {
    id: '2026-W50',
    label: 'Week 50',
    dateRange: 'Dec 07 – Dec 12, 2026',
    dayDates: { mon: 'Dec 07', tue: 'Dec 08', wed: 'Dec 09', thu: 'Dec 10', fri: 'Dec 11', sat: 'Dec 12' },
    status: 'Closed',
    rows: generateWeekRows(0.95, 'Closed', 0),
  },
  {
    id: '2026-W51',
    label: 'Week 51',
    dateRange: 'Dec 14 – Dec 19, 2026',
    dayDates: { mon: 'Dec 14', tue: 'Dec 15', wed: 'Dec 16', thu: 'Dec 17', fri: 'Dec 18', sat: 'Dec 19' },
    status: 'Active',
    rows: generateWeekRows(1.0, 'Active', 0),
  },
  {
    id: '2026-W52',
    label: 'Week 52',
    dateRange: 'Dec 21 – Dec 26, 2026',
    dayDates: { mon: 'Dec 21', tue: 'Dec 22', wed: 'Dec 23', thu: 'Dec 24', fri: 'Dec 25', sat: 'Dec 26' },
    status: 'Draft',
    rows: generateWeekRows(0.92, 'Draft', 2),
  },
  {
    id: '2027-W01',
    label: 'Week 01',
    dateRange: 'Dec 28 – Jan 02, 2027',
    dayDates: { mon: 'Dec 28', tue: 'Dec 29', wed: 'Dec 30', thu: 'Dec 31', fri: 'Jan 01', sat: 'Jan 02' },
    status: 'Draft',
    rows: generateWeekRows(1.04, 'Draft', 1),
  },
];

export const DEMO_INCOMING_MATERIALS: IncomingMaterialDelivery[] = [
  {
    id: 'inc-01',
    poNumber: 'PO-2026-8841',
    materialId: 'mat-02',
    materialCode: 'RM-ALU-6061',
    materialName: 'Extruded Aluminum Billet 6061-T6',
    supplier: 'Constellium Industrial',
    quantity: 6500,
    unit: 'kg',
    expectedDay: 'Thu Dec 17',
    expectedShift: 'A',
    status: 'Delayed',
    impactedReferences: ['REF-102B', 'REF-106A', 'REF-109A', 'REF-120A'],
  },
  {
    id: 'inc-02',
    poNumber: 'PO-2026-8847',
    materialId: 'mat-03',
    materialCode: 'EL-PCB-48V',
    materialName: '48V Inverter Control Board Rev.C',
    supplier: 'Infineon Micro Assembly',
    quantity: 2200,
    unit: 'pcs',
    expectedDay: 'Fri Dec 18',
    expectedShift: 'A',
    status: 'In Transit',
    impactedReferences: ['REF-103C', 'REF-116B', 'REF-123B'],
  },
  {
    id: 'inc-03',
    poNumber: 'PO-2026-8834',
    materialId: 'mat-06',
    materialCode: 'FS-SEAL-FKM',
    materialName: 'Viton FKM High-Temp Radial Seal 42mm',
    supplier: 'Freudenberg Sealing',
    quantity: 15000,
    unit: 'pcs',
    expectedDay: 'Wed Dec 16',
    expectedShift: 'B',
    status: 'Confirmed',
    impactedReferences: ['REF-106A', 'REF-110B', 'REF-113B'],
  },
  {
    id: 'inc-04',
    poNumber: 'PO-2026-8839',
    materialId: 'mat-01',
    materialCode: 'RM-STL-304',
    materialName: 'Cold-Rolled Stainless Coil 304 (1.5mm)',
    supplier: 'ArcelorMittal Europe',
    quantity: 8000,
    unit: 'kg',
    expectedDay: 'Wed Dec 16',
    expectedShift: 'A',
    status: 'Confirmed',
    impactedReferences: ['REF-101A', 'REF-107B', 'REF-117A'],
  },
  {
    id: 'inc-05',
    poNumber: 'PO-2026-8852',
    materialId: 'mat-08',
    materialCode: 'RM-COP-BUS',
    materialName: 'Electrolytic Copper Busbar Strip 4mm',
    supplier: 'Aurubis AG',
    quantity: 2400,
    unit: 'kg',
    expectedDay: 'Thu Dec 17',
    expectedShift: 'B',
    status: 'In Transit',
    impactedReferences: ['REF-105D', 'REF-111C', 'REF-119B'],
  },
  {
    id: 'inc-06',
    poNumber: 'PO-2026-8860',
    materialId: 'mat-09',
    materialCode: 'SC-ACT-SOL',
    materialName: 'Linear Solenoid Actuator Core 24V',
    supplier: 'Kendrion Drives',
    quantity: 3000,
    unit: 'pcs',
    expectedDay: 'Sat Dec 19',
    expectedShift: 'A',
    status: 'Confirmed',
    impactedReferences: ['REF-110B', 'REF-127A', 'REF-132B'],
  },
];

export const DEMO_CUSTOMER_PROGRAMS: CustomerProgram[] = [
  {
    id: 'cust-01',
    customer: 'Bosch Mobility',
    programCode: 'EDI-BOS-2026-Q4',
    ediRevision: 'Rev 51.2',
    contractHorizon: 'W50 – W06 Rolling',
    deliveryWindow: 'Thu 18:00 & Fri 16:00',
    priority: 'Critical',
    contactName: 'Markus Lindner',
    referenceIds: DEMO_REFERENCES.filter((r) => r.customer === 'Bosch Mobility').map((r) => r.id),
    lastSyncDate: 'Dec 14, 07:45',
  },
  {
    id: 'cust-02',
    customer: 'Valeo Powertrain',
    programCode: 'EDI-VAL-48V-EU',
    ediRevision: 'Rev 51.0',
    contractHorizon: 'W50 – W04 Rolling',
    deliveryWindow: 'Fri 14:00 Gate 3',
    priority: 'Critical',
    contactName: 'Claire Moreau',
    referenceIds: DEMO_REFERENCES.filter((r) => r.customer === 'Valeo Powertrain').map((r) => r.id),
    lastSyncDate: 'Dec 14, 08:10',
  },
  {
    id: 'cust-03',
    customer: 'Schneider Electric',
    programCode: 'SCH-SWG-LYON',
    ediRevision: 'Rev 50.8',
    contractHorizon: 'W50 – W08 Rolling',
    deliveryWindow: 'Thu 14:00 Weekly',
    priority: 'High',
    contactName: 'Antoine Mercier',
    referenceIds: DEMO_REFERENCES.filter((r) => r.customer === 'Schneider Electric').map((r) => r.id),
    lastSyncDate: 'Dec 13, 17:30',
  },
  {
    id: 'cust-04',
    customer: 'Magna Systems',
    programCode: 'MGN-TRN-2026',
    ediRevision: 'Rev 51.1',
    contractHorizon: 'W50 – W05 Rolling',
    deliveryWindow: 'Fri 18:00 & Sat 12:00',
    priority: 'High',
    contactName: 'Lukas Brenner',
    referenceIds: DEMO_REFERENCES.filter((r) => r.customer === 'Magna Systems').map((r) => r.id),
    lastSyncDate: 'Dec 14, 06:55',
  },
  {
    id: 'cust-05',
    customer: 'Siemens Energy',
    programCode: 'SIE-TRB-CTRL',
    ediRevision: 'Rev 51.0',
    contractHorizon: 'W50 – W08 Rolling',
    deliveryWindow: 'Sat 10:00 Express',
    priority: 'High',
    contactName: 'Katrin Hoffmann',
    referenceIds: DEMO_REFERENCES.filter((r) => r.customer === 'Siemens Energy').map((r) => r.id),
    lastSyncDate: 'Dec 13, 19:20',
  },
  {
    id: 'cust-06',
    customer: 'Alstom Rail',
    programCode: 'ALS-TRC-FR04',
    ediRevision: 'Rev 50.4',
    contractHorizon: 'W50 – W10 Rolling',
    deliveryWindow: 'Sat 14:00 Rail Depot',
    priority: 'Standard',
    contactName: 'Nicolas Bernard',
    referenceIds: DEMO_REFERENCES.filter((r) => r.customer === 'Alstom Rail').map((r) => r.id),
    lastSyncDate: 'Dec 12, 16:05',
  },
];

export const DEMO_KNOWLEDGE_DOCUMENTS: KnowledgeDocument[] = [
  {
    id: 'doc-01',
    fileName: 'Bosch_Mobility_EDI_Calloff_W51_W54.xlsx',
    fileType: 'Excel',
    category: 'Customer Programs',
    version: 'v3.2',
    uploadDate: '2026-12-14',
    uploadedBy: 'S. Laurent',
    sizeLabel: '1.8 MB',
    status: 'Demo Indexed',
    summary: 'Firm 4-week OEM call-off schedule for 8 Bosch Mobility active references with mandatory Friday gate cutoffs.',
    extractedPreview: [
      { field: 'Customer', value: 'Bosch Mobility (Plant Stuttgart)' },
      { field: 'Horizon', value: 'W51 – W54 (Firm W51/W52)' },
      { field: 'Total Weekly Demand', value: '9,440 units (8 references)' },
      { field: 'Penalty Clause', value: 'Tier-1 priority on REF-101A, REF-102B, REF-123B' },
    ],
  },
  {
    id: 'doc-02',
    fileName: 'Master_BOM_Explosion_All_References_Q4.csv',
    fileType: 'CSV',
    category: 'BOM',
    version: 'v4.0',
    uploadDate: '2026-12-13',
    uploadedBy: 'M. El Jellouli',
    sizeLabel: '642 KB',
    status: 'Demo Indexed',
    summary: 'Complete multi-level Bill of Materials mapping raw materials, fasteners, and electronic boards across active references.',
    extractedPreview: [
      { field: 'Active References', value: '43 production references' },
      { field: 'Unique Components', value: '14 tracked raw/sub-components' },
      { field: 'Scrap Factor', value: '1.8% stamping / 1.2% CNC machining' },
      { field: 'Validation', value: '100% component code match' },
    ],
  },
  {
    id: 'doc-03',
    fileName: 'Incoming_Supplier_PO_Tracker_Dec2026.xlsx',
    fileType: 'Excel',
    category: 'Materials',
    version: 'v2.4',
    uploadDate: '2026-12-14',
    uploadedBy: 'H. Benali',
    sizeLabel: '920 KB',
    status: 'Demo Indexed',
    summary: 'Confirmed and in-transit purchase orders from key European suppliers including aluminum billet delay alert.',
    extractedPreview: [
      { field: 'Open Shipments', value: '6 deliveries scheduled W51' },
      { field: 'Delay Alert', value: 'PO-2026-8841 (RM-ALU-6061) shifted to Thu Shift A' },
      { field: 'Buffer Policy', value: 'Minimum 48h safety stock on electronics' },
      { field: 'Lead Buyer', value: 'Procurement Desk — Lyon' },
    ],
  },
  {
    id: 'doc-04',
    fileName: 'SOP_Line2_CNC_Tooling_Changeover_Matrix.pdf',
    fileType: 'PDF',
    category: 'Production Procedures',
    version: 'v1.7',
    uploadDate: '2026-12-08',
    uploadedBy: 'R. Kowalski',
    sizeLabel: '3.4 MB',
    status: 'Demo Indexed',
    summary: 'SMED changeover sequence rules for Line 2 CNC cells minimizing fixture swap times between aluminum and steel runs.',
    extractedPreview: [
      { field: 'Scope', value: 'Line 2 — CNC Machining (Cells 2A–2D)' },
      { field: 'Same-Alloy Swap', value: '20 min standard changeover' },
      { field: 'Alloy-to-Steel Swap', value: '50 min full coolant flush required' },
      { field: 'Recommended Batch', value: 'Minimum 200 units per setup' },
    ],
  },
  {
    id: 'doc-05',
    fileName: 'Plant02_Shift_Capacity_and_Overtime_Rules.docx',
    fileType: 'Word',
    category: 'Company Rules',
    version: 'v2.0',
    uploadDate: '2026-11-29',
    uploadedBy: 'D. Moreau',
    sizeLabel: '410 KB',
    status: 'Demo Indexed',
    summary: 'Operational rules governing Shift A (06:00–14:00), Shift B (14:00–22:00), and Saturday Shift B voluntary scheduling.',
    extractedPreview: [
      { field: 'Shift A Window', value: '06:00 – 14:00 (Max 4,300 u/shift)' },
      { field: 'Shift B Window', value: '14:00 – 22:00 (Max 4,100 u/shift)' },
      { field: 'Saturday Shift B', value: 'Reduced ceiling: 2,400 u/shift' },
      { field: 'Escalation Trigger', value: 'Approval needed above 95% shift load' },
    ],
  },
  {
    id: 'doc-06',
    fileName: 'Line_Capacity_Benchmarks_2026_Q4.pdf',
    fileType: 'PDF',
    category: 'Capacity',
    version: 'v1.5',
    uploadDate: '2026-12-02',
    uploadedBy: 'R. Kowalski',
    sizeLabel: '2.1 MB',
    status: 'Demo Indexed',
    summary: 'Verified OEE throughput benchmarks and preventive maintenance windows across Lines 1 through 4.',
    extractedPreview: [
      { field: 'Line 1 Stamping', value: '91.5% OEE · PM every Sat 18:00' },
      { field: 'Line 2 CNC', value: '86.0% OEE · Bottleneck watch on 5-axis' },
      { field: 'Line 3 Sub-Assembly', value: '93.2% OEE · Flexible staffing' },
      { field: 'Line 4 Final Assembly', value: '89.4% OEE · End-of-line test bench' },
    ],
  },
  {
    id: 'doc-07',
    fileName: 'Valeo_Powertrain_Delivery_Charter_2026.pdf',
    fileType: 'PDF',
    category: 'Customer Programs',
    version: 'v1.2',
    uploadDate: '2026-12-10',
    uploadedBy: 'S. Laurent',
    sizeLabel: '1.5 MB',
    status: 'Demo Indexed',
    summary: 'Logistics packaging, ASN timing, and split-shipment authorization rules for Valeo Powertrain 48V modules.',
    extractedPreview: [
      { field: 'ASN Lead Time', value: 'Minimum 4 hours before dispatch' },
      { field: 'Split Shipment', value: 'Permitted on REF-103C with 24h notice' },
      { field: 'Pallet Standard', value: 'KLT 4314 returnable totes' },
    ],
  },
  {
    id: 'doc-08',
    fileName: 'Quality_Hold_Release_Protocol.txt',
    fileType: 'TXT',
    category: 'Other',
    version: 'v1.0',
    uploadDate: '2026-12-05',
    uploadedBy: 'A. Petit',
    sizeLabel: '34 KB',
    status: 'Review Needed',
    summary: 'Plain-text QA checklist for releasing quarantined incoming electronic batches prior to Line 4 kitting.',
    extractedPreview: [
      { field: 'Inspection Sample', value: 'AQL 0.65 incoming sampling' },
      { field: 'Release Authority', value: 'Shift Quality Lead + APS Planner' },
    ],
  },
];
