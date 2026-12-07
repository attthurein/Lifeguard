export const DEFAULT_AUTO_LOCK_MS = 60_000 as const; // 1 minute

export interface PinRecord {
  saltHex: string;
  hashHex: string;
  kdfIterations?: number;
}

export interface PinLockState {
  failedAttempts: number;
  lockedUntilMs: number;
}

export type PinHashFn = (pin: string, saltHex: string) => Promise<string> | string;

/**
 * Exponential lockout schedule after repeated failed PIN attempts.
 * Never destroys the user's database on failed attempts.
 */
export function computeLockoutDurationMs(failedAttempts: number): number {
  if (failedAttempts < 3) return 0;
  if (failedAttempts === 3) return 5_000;
  if (failedAttempts === 4) return 15_000;
  if (failedAttempts === 5) return 60_000;
  return 300_000; // 5 minutes max backoff
}

export function isValidPinFormat(pin: string): boolean {
  return /^\d{4,8}$/.test(pin);
}

export function getRemainingLockoutMs(state: PinLockState, nowMs = Date.now()): number {
  return Math.max(0, state.lockedUntilMs - nowMs);
}

export async function verifyPinWithThrottling(params: {
  pin: string;
  stored: PinRecord;
  state: PinLockState;
  hashPin: PinHashFn;
  nowMs?: number;
}): Promise<{ ok: boolean; nextState: PinLockState; remainingLockoutMs: number }> {
  const nowMs = params.nowMs ?? Date.now();
  const remaining = getRemainingLockoutMs(params.state, nowMs);
  if (remaining > 0) {
    return {
      ok: false,
      nextState: params.state,
      remainingLockoutMs: remaining,
    };
  }

  const candidateHash = await params.hashPin(params.pin, params.stored.saltHex);
  const matches = constantTimeEquals(candidateHash, params.stored.hashHex);

  if (matches) {
    return {
      ok: true,
      nextState: { failedAttempts: 0, lockedUntilMs: 0 },
      remainingLockoutMs: 0,
    };
  }

  const nextFailures = params.state.failedAttempts + 1;
  const delayMs = computeLockoutDurationMs(nextFailures);
  return {
    ok: false,
    nextState: {
      failedAttempts: nextFailures,
      lockedUntilMs: delayMs > 0 ? nowMs + delayMs : 0,
    },
    remainingLockoutMs: delayMs,
  };
}

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function shouldAutoLock(
  backgroundedAtMs: number | null,
  autoLockMs: number,
  nowMs = Date.now()
): boolean {
  if (backgroundedAtMs === null) return false;
  return nowMs - backgroundedAtMs >= autoLockMs;
}
