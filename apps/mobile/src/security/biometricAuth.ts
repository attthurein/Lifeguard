export type BiometricKind = 'face' | 'fingerprint' | 'iris' | 'biometrics';

export interface BiometricCapabilities {
  available: boolean;
  hasHardware: boolean;
  isEnrolled: boolean;
  kind: BiometricKind;
}

export interface BiometricAuthResult {
  ok: boolean;
  error?: string;
}

export interface BiometricAuthAdapter {
  hasHardwareAsync(): Promise<boolean>;
  isEnrolledAsync(): Promise<boolean>;
  supportedAuthenticationTypesAsync(): Promise<number[]>;
  authenticateAsync(options: {
    promptMessage: string;
    cancelLabel?: string;
    fallbackLabel?: string;
    disableDeviceFallback?: boolean;
  }): Promise<{ success: boolean; error?: string }>;
}

// Matches expo-local-authentication AuthenticationType enum values
const AUTH_TYPE_FINGERPRINT = 1;
const AUTH_TYPE_FACIAL_RECOGNITION = 2;
const AUTH_TYPE_IRIS = 3;

function isWebOrNodeRuntime(): boolean {
  const g = globalThis as unknown as {
    document?: unknown;
    window?: unknown;
    navigator?: { product?: string };
  };
  if (g.document && g.window) return true;
  if (
    typeof process !== 'undefined' &&
    Boolean(process.versions?.node) &&
    g.navigator?.product !== 'ReactNative'
  ) {
    return true;
  }
  return false;
}

async function resolveAdapter(
  override?: BiometricAuthAdapter
): Promise<BiometricAuthAdapter | null> {
  if (override) return override;
  if (isWebOrNodeRuntime()) return null;

  try {
    const LocalAuth = await import('expo-local-authentication');
    return {
      hasHardwareAsync: () => LocalAuth.hasHardwareAsync(),
      isEnrolledAsync: () => LocalAuth.isEnrolledAsync(),
      supportedAuthenticationTypesAsync: () => LocalAuth.supportedAuthenticationTypesAsync(),
      authenticateAsync: (opts) => LocalAuth.authenticateAsync(opts),
    };
  } catch {
    return null;
  }
}

export async function getBiometricCapabilities(
  adapterOverride?: BiometricAuthAdapter
): Promise<BiometricCapabilities> {
  const adapter = await resolveAdapter(adapterOverride);
  if (!adapter) {
    return {
      available: false,
      hasHardware: false,
      isEnrolled: false,
      kind: 'biometrics',
    };
  }

  try {
    const [hasHardware, isEnrolled, types] = await Promise.all([
      adapter.hasHardwareAsync(),
      adapter.isEnrolledAsync(),
      adapter.supportedAuthenticationTypesAsync(),
    ]);

    let kind: BiometricKind = 'biometrics';
    if (types.includes(AUTH_TYPE_FACIAL_RECOGNITION)) {
      kind = 'face';
    } else if (types.includes(AUTH_TYPE_FINGERPRINT)) {
      kind = 'fingerprint';
    } else if (types.includes(AUTH_TYPE_IRIS)) {
      kind = 'iris';
    }

    return {
      available: hasHardware && isEnrolled,
      hasHardware,
      isEnrolled,
      kind,
    };
  } catch {
    return {
      available: false,
      hasHardware: false,
      isEnrolled: false,
      kind: 'biometrics',
    };
  }
}

export async function authenticateWithBiometrics(params: {
  promptMessage: string;
  cancelLabel?: string;
  fallbackLabel?: string;
  adapter?: BiometricAuthAdapter;
}): Promise<BiometricAuthResult> {
  const adapter = await resolveAdapter(params.adapter);
  if (!adapter) {
    return { ok: false, error: 'biometrics_unavailable' };
  }

  try {
    const res = await adapter.authenticateAsync({
      promptMessage: params.promptMessage,
      cancelLabel: params.cancelLabel,
      fallbackLabel: params.fallbackLabel,
      disableDeviceFallback: false,
    });
    return {
      ok: Boolean(res.success),
      error: res.success ? undefined : (res.error ?? 'authentication_failed'),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'authentication_failed',
    };
  }
}
