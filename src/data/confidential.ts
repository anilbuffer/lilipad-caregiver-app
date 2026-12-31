// Address confidentiality: clients whose home address and location must never be exposed.
//
// What the caregiver app does about it, in one place:
//   1. The address, entry instructions and every GPS reading of such a client are confidential
//      fields. Screens show a mask instead; only the assigned caregiver can reveal the address, close
//      to the visit, for a short time, and every reveal is written to the audit log.
//   2. Authorized office staff switch on an override that makes the state record use the designated
//      substitute address instead of the real one. The caregiver app has no such control.
//   3. Before a visit is sent to the state, the record is sanitized: the real address and
//      coordinates are replaced, free text is dropped, and a last check refuses to send anything
//      that still carries a real location.
//
// DEMO LIMITS, to be honest about them: there is no server yet, so nothing here is really
// encrypted. In the real system these fields are encrypted one by one on the server with a managed
// key, and this module's rules run there. Mock data only: no real person or address is in this file.

import type { Visit } from '@/data/mock';

/** Clients enrolled in an address confidentiality program. Mock. */
const enrolled = ['Walter Brooks'];

export const isConfidential = (client: string) => enrolled.includes(client);

/** What every screen shows in place of a confidential address. */
export const ADDRESS_MASK = 'Confidential address';

/** How long a revealed address stays on screen, in seconds. */
export const REVEAL_SECONDS = 60;
/** The address can be revealed from this many minutes before the visit starts. */
export const REVEAL_LEAD_MINUTES = 60;

/**
 * The designated substitute address the state record uses for a confidential client. One value for
 * the whole agency, set in configuration, never typed per client.
 * PLACEHOLDER: the exact address and its coordinates must be confirmed before real use.
 */
export const substitute = {
  address: 'Designated program address, Denver, CO',
  latitude: 39.7392,
  longitude: -104.9903,
};

/** The address as lists and cards may show it: masked for a confidential client. */
export const listAddress = (client: string, address: string) => (isConfidential(client) ? ADDRESS_MASK : address);

/** Office roles, and which of them may change the override. Schedulers may not. */
export const officeRoles = [
  { key: 'compliance', label: 'Compliance officer', may: true },
  { key: 'admin', label: 'Agency administrator', may: true },
  { key: 'scheduler', label: 'Scheduler', may: false },
] as const;
export type OfficeRole = (typeof officeRoles)[number]['key'];

/** Made-up office staff for the demo. */
export const officeStaff: Record<OfficeRole, string> = {
  compliance: 'Karen Holt',
  admin: 'Miguel Santos',
  scheduler: 'Priya Shah',
};

/** The override as it stands for one client. */
export type AddressOverride = { on: boolean; by: string; approver: string; reason: string; at: string };

export type AuditAction =
  'address_viewed' | 'maps_opened' | 'override_on' | 'override_off' | 'override_refused' | 'evv_sent' | 'evv_held';

/** One line of the audit log. Entries are only ever added, never changed or removed. */
export type AddressAudit = {
  id: string;
  at: string;
  who: string;
  role: string;
  client: string;
  action: AuditAction;
  /** The reason given, the approver, or what was held and why. */
  detail?: string;
};

export const auditLabel: Record<AuditAction, string> = {
  address_viewed: 'Viewed the address',
  maps_opened: 'Opened directions',
  override_on: 'Switched on the substitute address',
  override_off: 'Removed the substitute address',
  override_refused: 'Tried to change the override: not allowed',
  evv_sent: 'State record sent with the substitute address',
  evv_held: 'State record held',
};

/** Whether the assigned caregiver may see the address right now, and a sentence saying why not. */
export function revealGate(visits: Visit[], client: string, today: Date, now: number): { ok: boolean; line: string } {
  const sameDay = (v: Visit) => v.day.getTime() === today.getTime();
  const open = visits.filter(
    (v) => v.client === client && sameDay(v) && !v.callOff && (v.status === 'scheduled' || v.status === 'in_progress'),
  );
  if (!open.length) return { ok: false, line: 'Shown only on the day of a visit with this client that is still open.' };
  if (open.some((v) => v.daily || v.status === 'in_progress' || now >= v.start - REVEAL_LEAD_MINUTES)) {
    return { ok: true, line: `Hidden again after ${REVEAL_SECONDS} seconds. Each time you look is recorded.` };
  }
  return { ok: false, line: `Shown from ${REVEAL_LEAD_MINUTES} minutes before your visit starts.` };
}

/** The visit as it is sent to the state EVV system. */
export type EvvRecord = {
  visitId: string;
  client: string;
  service: string;
  date: string;
  clockIn?: string;
  clockOut?: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  locationSource: 'device' | 'substitute' | 'none';
  signed: boolean;
};

export type EvvResult =
  | { state: 'ready'; record: EvvRecord; sanitized: boolean }
  /** Nothing is sent: the record would expose a real location. */
  | { state: 'held'; why: string };

/**
 * Builds the state record for a visit, sanitized. For a confidential client the real address and
 * coordinates are swapped for the substitute, and free text (notes, entry instructions, reasons)
 * is never part of the record at all.
 *
 * It fails closed. Without the staff override there is no permission to substitute, and the real
 * location must not go out, so the record is held. And whatever was built is checked once more:
 * if the real street or coordinates are still anywhere in it, it is held too.
 */
export function evvRecord(visit: Visit, override: AddressOverride | undefined, date: string): EvvResult {
  const confidential = isConfidential(visit.client);
  const place = visit.clockOutPlace;
  const base = {
    visitId: visit.id,
    client: visit.client,
    service: visit.service,
    date,
    clockIn: visit.clockIn,
    clockOut: visit.clockOut,
    signed:
      !!visit.confirmation && visit.confirmation.by !== 'nobody' && visit.confirmation.remote?.status !== 'requested',
  };
  if (!confidential) {
    return {
      state: 'ready',
      sanitized: false,
      record: {
        ...base,
        address: visit.address,
        latitude: place?.latitude ?? null,
        longitude: place?.longitude ?? null,
        locationSource: place ? 'device' : 'none',
      },
    };
  }
  if (!override?.on) {
    return {
      state: 'held',
      why: 'The substitute address is not switched on for this client. Compliance has been told.',
    };
  }
  const record: EvvRecord = {
    ...base,
    address: substitute.address,
    latitude: substitute.latitude,
    longitude: substitute.longitude,
    locationSource: 'substitute',
  };
  // Last check before anything leaves: no part of the real location may be in the record.
  const out = JSON.stringify(record).toLowerCase();
  const street = visit.address.split(',')[0].trim().toLowerCase();
  const leaks =
    (street && out.includes(street)) ||
    (place && (out.includes(place.latitude.toFixed(3)) || out.includes(place.longitude.toFixed(3))));
  if (leaks) return { state: 'held', why: 'A real location was found in the record. Nothing was sent.' };
  return { state: 'ready', sanitized: true, record };
}
