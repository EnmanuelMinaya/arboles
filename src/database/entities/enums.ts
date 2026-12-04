/**
 * Postgres enum types shared by the entities.
 * The `enumName` on each column fixes the database type name, so migrations
 * stay stable even if a column is renamed.
 */

/** What a player is reporting about a tree. */
export enum TreeReportType {
  BadReception = 'bad_reception',
  WrongLocation = 'wrong_location',
  Removed = 'removed',
  WrongSpecies = 'wrong_species',
  Other = 'other',
}

/** Lifecycle of a report in the admin queue. */
export enum TreeReportStatus {
  Open = 'open',
  Resolved = 'resolved',
  Dismissed = 'dismissed',
}

/**
 * Admin override for on-device visit validation.
 * - none: the flag follows player reports (automatic threshold)
 * - force_on / force_off: the admin decision wins over reports
 */
export enum DeviceCheckOverride {
  None = 'none',
  ForceOn = 'force_on',
  ForceOff = 'force_off',
}
