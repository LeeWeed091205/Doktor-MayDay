/** "7f3a1b6e-4d02-4c8a-9e17-3b5f0a8d2c21" -> "7f3a…c21": first 4 and last 3 characters, as AD-25 and AD-52 show a patient_uuid. */
export function shortenUuid(uuid: string): string {
  return `${uuid.slice(0, 4)}…${uuid.slice(-3)}`;
}
