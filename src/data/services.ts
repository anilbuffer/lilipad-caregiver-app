// The service lines the agency offers, and what a visit under each one asks the caregiver to record.
//
// DRAFT: every task list, medication and goal below was written for this demo. None of it is the
// agency's official list. Replace each list with the approved one before real use.

export type ServiceLine = 'CNA' | 'PDN' | 'CFC' | 'IHSS' | 'HCBS' | 'IRSS';

/** Medicaid waivers and benefits the agency accepts. */
export type Waiver = 'CES' | 'CHRP' | 'SLS' | 'DD' | 'EBD' | 'CHCBS' | 'CIH' | 'CFC';
export const waivers: Waiver[] = ['CES', 'CHRP', 'SLS', 'DD', 'EBD', 'CHCBS', 'CIH', 'CFC'];

export type TaskGroup = {
  title: string;
  tasks: string[];
  /**
   * Activities of daily living (bathing, dressing, eating and the like) are recorded apart from
   * the other tasks of the service. A group without this is a service task group.
   */
  adl?: boolean;
};

export type ServiceInfo = {
  /** Short name for tags, for example "CNA". */
  short: string;
  /** Full name of the service line. */
  name: string;
  /** Who does this work. */
  role: string;
  /**
   * Skilled care is given by a nurse or nurse aide and records ADLs. Unskilled care is given by an
   * attendant, family caregiver or host home provider and records Tasks.
   */
  care: 'skilled' | 'unskilled';
  /**
   * Everything the service can ask for, in groups. What one client's visit actually asks for is set
   * per client and service in careConfig.
   */
  groups: TaskGroup[];
  /** Blood pressure, pulse and so on are recorded. */
  vitals?: boolean;
  /** Medications are given, and each one is logged with the time it was given. */
  meds?: boolean;
  /** The caregiver only reminds, and confirms that they did. */
  reminders?: boolean;
  /**
   * A care note is part of the record. 'clock_out' means it must be written before the visit is
   * closed; 'late' means it may follow within the agency's late-charting window.
   */
  notes?: 'clock_out' | 'late';
  /** Set by office staff: breaks are recorded on visits of this service. */
  breaks?: boolean;
  /** Set by office staff: miles driven and travel time are recorded on visits of this service. */
  mileage?: boolean;
  /** The visit works toward goals from the person's service plan. */
  goals?: boolean;
  /** A report that can be sent during the visit, and what it is called. */
  report?: { title: string; hint: string };
  /** A day's log instead of a visit with clock in and out. */
  daily?: boolean;
  /** The visit can take place out in the community, not only at the client's home. */
  community?: boolean;
  /**
   * The client directs their own care and decides when the caregiver comes, so the agency sets no
   * schedule: the caregiver starts each visit on arrival.
   */
  selfDirected?: boolean;
};

const PERSONAL_CARE: TaskGroup = {
  adl: true,
  title: 'Personal care',
  tasks: ['Bathing', 'Dressing', 'Grooming', 'Toileting', 'Moving and transfers', 'Eating'],
};
const HOMEMAKER: TaskGroup = {
  title: 'Homemaker',
  tasks: ['Meal preparation', 'Light housekeeping', 'Laundry', 'Shopping and errands'],
};
const HEALTH_MAINTENANCE: TaskGroup = {
  title: 'Health maintenance',
  tasks: ['Skin care', 'Range-of-motion exercises'],
};

export const services: Record<ServiceLine, ServiceInfo> = {
  CNA: {
    short: 'CNA',
    name: 'Certified Nurse Aide',
    role: 'Certified nurse aide',
    care: 'skilled',
    notes: 'late',
    breaks: true,
    groups: [
      {
        adl: true,
        title: 'Personal care',
        tasks: [
          'Bathing',
          'Dressing',
          'Grooming',
          'Oral care',
          'Toileting',
          'Transfers and positioning',
          'Feeding help',
        ],
      },
      {
        title: 'Nurse aide tasks',
        tasks: ['Skin check', 'Range-of-motion exercises', 'Intake and output recorded', 'Catheter or ostomy care'],
      },
    ],
    vitals: true,
    report: {
      title: 'Change in condition',
      hint: 'Tell the supervising nurse what changed, for example new pain, a fall, or a skin problem.',
    },
  },
  PDN: {
    short: 'PDN',
    name: 'Private Duty Nursing',
    role: 'Nurse (RN or LPN)',
    care: 'skilled',
    notes: 'clock_out',
    breaks: true,
    groups: [
      {
        adl: true,
        title: 'Daily living',
        tasks: ['Bathing and hygiene', 'Positioning and transfers', 'Diaper or toileting care'],
      },
      {
        title: 'Nursing care',
        tasks: [
          'Head-to-toe assessment',
          'Airway or trach care',
          'Ventilator check',
          'Feeding tube care',
          'Wound care',
        ],
      },
      { title: 'Monitoring', tasks: ['Seizure monitoring', 'Pain check', 'Intake and output recorded'] },
    ],
    vitals: true,
    meds: true,
    report: {
      title: 'Change in condition',
      hint: 'Record what changed and who you told, for example the physician or the case manager.',
    },
  },
  CFC: {
    short: 'CFC',
    name: 'Community First Choice',
    role: 'Attendant',
    care: 'unskilled',
    reminders: true,
    breaks: true,
    mileage: true,
    groups: [PERSONAL_CARE, HOMEMAKER, HEALTH_MAINTENANCE],
  },
  IHSS: {
    short: 'IHSS',
    name: 'In-Home Support Services',
    role: 'Attendant',
    care: 'unskilled',
    reminders: true,
    groups: [PERSONAL_CARE, HOMEMAKER, HEALTH_MAINTENANCE],
    selfDirected: true,
  },
  HCBS: {
    short: 'HCBS',
    name: 'Home and Community Based Services',
    role: 'Family caregiver',
    care: 'unskilled',
    notes: 'clock_out',
    mileage: true,
    groups: [
      { title: 'Daily living', tasks: ['Personal care', 'Meal preparation', 'Household tasks'] },
      { title: 'Community', tasks: ['Community outing', 'Appointments or errands', 'Social activity'] },
      { title: 'Skills', tasks: ['Skill practice', 'Behavior support'] },
    ],
    goals: true,
    community: true,
  },
  IRSS: {
    short: 'IRSS',
    name: 'Individual Residential Services and Supports',
    role: 'Family caregiver or host home provider',
    care: 'unskilled',
    notes: 'clock_out',
    mileage: true,
    groups: [
      {
        title: 'Daily supports',
        tasks: ['Personal care', 'Meals', 'Household tasks', 'Community activity', 'Appointments', 'Overnight support'],
      },
    ],
    meds: true,
    daily: true,
    report: {
      title: 'Incident report',
      hint: 'Describe what happened, when, and what you did, for example a fall, an injury, or a missed medication.',
    },
  },
};

/** Vital signs recorded on CNA and nursing visits. Each is typed as text, for example "120/80". */
export const vitalFields = [
  { key: 'bp', label: 'Blood pressure', unit: 'mmHg', hint: '120/80' },
  { key: 'pulse', label: 'Pulse', unit: 'bpm', hint: '72' },
  { key: 'temp', label: 'Temperature', unit: '°F', hint: '98.6' },
  { key: 'resp', label: 'Breathing rate', unit: '/min', hint: '16' },
  { key: 'spo2', label: 'Oxygen', unit: '%', hint: '98' },
] as const;
export type VitalKey = (typeof vitalFields)[number]['key'];

/** Made-up medications due during a visit, for the lines that record them. */
export const demoMeds = ['Morning tablets · 8:00 AM', 'Inhaler · 12:00 PM', 'Evening tablets · 6:00 PM'];

/** Made-up goals from a service plan, for the lines that work toward them. */
export const demoGoals = ['Order a meal on their own', 'Ride the bus with support', 'Help prepare dinner twice a week'];

/** "CFC – Personal Care", built from the line and what the visit is mostly for. */
export const serviceLabel = (line: ServiceLine, focus?: string) =>
  `${services[line].short} – ${focus ?? services[line].name}`;

/** Just the care, without the program code: "CFC – Personal Care" gives "Personal Care". */
export const careName = (service: string) => service.split(' – ').pop() ?? service;
