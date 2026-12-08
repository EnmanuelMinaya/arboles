const UNIT_MS = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 } as const;

/** Converts a duration like "30s", "1m", "2h" or "1d" to milliseconds. */
export function parseTtlToMs(ttl: string): number {
  const match = /^(\d+)\s*([smhd])$/.exec(ttl.trim());
  if (!match) {
    throw new Error(
      `Invalid duration "${ttl}"; use a number plus s, m, h or d`,
    );
  }
  return Number(match[1]) * UNIT_MS[match[2] as keyof typeof UNIT_MS];
}
