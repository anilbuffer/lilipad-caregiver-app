// Mock care plans. No real patient details belong in this file.
//
// DRAFT: every plan here was written for the demo. In the real app a plan comes from the agency's
// system, written by the case manager or the supervising nurse.

import { doseLines } from '@/data/medications';
import { demoGoals, demoMeds } from '@/data/services';

export type CarePlan = {
  /** One or two plain sentences about what the support is for. */
  summary: string;
  reviewed: string;
  nextReview: string;
  goals: string[];
  /** Things to be careful about on every visit. */
  precautions: string[];
  /** Medications given during a visit, for the roles that give them. */
  medications?: string[];
  /** How the person likes things done. */
  preferences: string[];
  contacts: { role: string; name: string; phone: string }[];
};

// 555-01xx phone numbers are never real.
export const carePlans: Record<string, CarePlan> = {
  'Emma Rodriguez': {
    summary: 'Support with personal care and keeping the home running, so Emma can stay living at home.',
    reviewed: 'Dec 1, 2026',
    nextReview: 'Jun 1, 2027',
    goals: ['Bathe safely with standby help', 'Walk to the mailbox each day', 'Help prepare dinner twice a week'],
    precautions: [
      'Fall risk: use the gait belt for every transfer',
      'Low-salt diet',
      'Hard of hearing in the left ear: speak on her right side',
    ],
    preferences: ['Likes a shower in the morning, before breakfast', 'Tea, not coffee'],
    contacts: [
      { role: 'Case manager', name: 'Priya Shah', phone: '(406) 555-0126' },
      { role: 'Supervising nurse', name: 'Dana Whitfield, RN', phone: '(406) 555-0118' },
      { role: 'Emergency contact (daughter)', name: 'Lucia Rodriguez', phone: '(406) 555-0163' },
    ],
  },
  'Leo Tran': {
    summary: 'Support to live in his own apartment and take part in community life, working on his service plan goals.',
    reviewed: 'Nov 3, 2026',
    nextReview: 'May 3, 2027',
    goals: ['Cook one meal a week on his own', 'Ride the bus to the library', 'Manage a weekly shopping budget'],
    precautions: ['Gets anxious in loud, crowded places: plan quiet routes', 'Peanut allergy: check food labels'],
    preferences: ['Likes to know the plan for the visit at the start', 'Enjoys the library and the climbing gym'],
    contacts: [
      { role: 'Case manager', name: 'Priya Shah', phone: '(406) 555-0126' },
      { role: 'Emergency contact (mother)', name: 'Mai Tran', phone: '(406) 555-0185' },
    ],
  },
  'Noah Bennett': {
    summary:
      'Skilled nursing at home for a child with a tracheostomy and a feeding tube, so he can stay with his family.',
    reviewed: 'Dec 8, 2026',
    nextReview: 'Feb 8, 2027',
    goals: [
      'Keep the airway clear and oxygen levels in range',
      'Tolerate tube feeds on schedule',
      'No unplanned hospital stays',
    ],
    precautions: [
      'Tracheostomy: spare tube and suction at the bedside at all times',
      'Seizure history: follow the seizure plan',
      'Nothing by mouth: all feeds and medications by tube',
    ],
    medications: [
      'Seizure medication by tube · 8:00 AM',
      'Nebulizer treatment · 12:00 PM',
      'Seizure medication by tube · 8:00 PM',
    ],
    preferences: ['Calms with soft music', 'Parents like a short handover at the start and end of each shift'],
    contacts: [
      { role: 'Supervising nurse', name: 'Dana Whitfield, RN', phone: '(406) 555-0118' },
      { role: 'Parent', name: 'Rachel Bennett', phone: '(406) 555-0171' },
    ],
  },
  'Walter Brooks': {
    summary: 'Attendant support that Walter directs himself: personal care, meals and housekeeping.',
    reviewed: 'Nov 12, 2026',
    nextReview: 'May 12, 2027',
    goals: ['Stay independent with dressing', 'Keep the kitchen safe to use'],
    precautions: ['Uses a walker: keep walkways clear', 'Diabetic: meals at regular times'],
    preferences: ['Prefers to choose the order of tasks himself'],
    contacts: [
      { role: 'Case manager', name: 'Priya Shah', phone: '(406) 555-0126' },
      { role: 'Supervising nurse', name: 'Dana Whitfield, RN', phone: '(406) 555-0118' },
      { role: 'Authorized representative (son)', name: 'Marcus Brooks', phone: '(406) 555-0177' },
    ],
  },
  'Grace Nolan': {
    summary: 'Residential support at home every day: daily living, community life and medications.',
    reviewed: 'Oct 20, 2026',
    nextReview: 'Apr 20, 2027',
    goals: ['Order a meal on her own', 'Ride the bus with support', 'Take part in one community activity a week'],
    precautions: ['Seizure history: follow the seizure plan', 'Do not leave alone in the community'],
    medications: ['Seizure tablet · 8:00 AM', 'Vitamin D · 8:00 AM', 'Seizure tablet · 8:00 PM'],
    preferences: ['Likes a quiet morning routine', 'Enjoys music in the car'],
    contacts: [
      { role: 'Case manager', name: 'Priya Shah', phone: '(406) 555-0126' },
      { role: 'Guardian', name: 'Helen Nolan', phone: '(406) 555-0191' },
    ],
  },
};

/** The medications to record for a person, from their plan. A short made-up list when the plan has none. */
export const medsFor = (client: string) => {
  const due = doseLines(client);
  return due.length ? due : (carePlans[client]?.medications ?? demoMeds);
};

/** The goals to work on with a person, from their plan. */
export const goalsFor = (client: string) => carePlans[client]?.goals ?? demoGoals;
