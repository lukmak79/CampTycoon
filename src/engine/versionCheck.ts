export interface VersionManifest {
  buildId: string;
  builtAt?: string;
}

const POLL_INTERVAL_MS = 180_000; // Check every 3 minutes
const INITIAL_DELAY_MS = 3_500;
const VISIBILITY_THROTTLE_MS = 15_000;

export function getCurrentBuildId(): string {
  return typeof __APP_BUILD_ID__ === 'string' && __APP_BUILD_ID__.trim().length > 0
    ? __APP_BUILD_ID__.trim()
    : 'dev';
}

export async function fetchRemoteBuildId(
  fetcher: typeof fetch = fetch
): Promise<string | null> {
  try {
    const res = await fetcher(`./version.json?_t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache'
      }
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<VersionManifest> | null;
    if (!data || typeof data.buildId !== 'string') return null;
    const cleaned = data.buildId.trim();
    return cleaned.length > 0 ? cleaned : null;
  } catch {
    return null;
  }
}

export async function checkForAppUpdate(opts: {
  currentBuildId?: string;
  dismissedBuildId?: string | null;
  fetcher?: typeof fetch;
} = {}): Promise<{ hasUpdate: boolean; remoteBuildId: string | null }> {
  const current = opts.currentBuildId ?? getCurrentBuildId();
  if (current === 'dev') {
    return { hasUpdate: false, remoteBuildId: null };
  }

  const remote = await fetchRemoteBuildId(opts.fetcher);
  if (!remote) {
    return { hasUpdate: false, remoteBuildId: null };
  }

  if (remote === current || remote === opts.dismissedBuildId) {
    return { hasUpdate: false, remoteBuildId: remote };
  }

  return { hasUpdate: true, remoteBuildId: remote };
}

export function stripCacheBustParamFromUrl(): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('_v')) {
      url.searchParams.delete('_v');
      window.history.replaceState(null, '', url.toString());
    }
  } catch {
    // Ignore URL parsing issues in non-standard environments
  }
}

let customNavigatorForTests: ((targetUrl: string) => void) | null = null;

export function setReloadNavigatorForTests(fn: ((targetUrl: string) => void) | null): void {
  customNavigatorForTests = fn;
}

export function reloadToFreshBuild(remoteBuildId?: string | null): void {
  if (typeof window === 'undefined') return;
  const token = (remoteBuildId || String(Date.now())).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20);
  let targetUrl = window.location.href;
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('_v', token || String(Date.now()));
    targetUrl = url.toString();
  } catch {
    targetUrl = `${window.location.pathname}?_v=${token || Date.now()}`;
  }

  if (customNavigatorForTests) {
    customNavigatorForTests(targetUrl);
    return;
  }
  window.location.replace(targetUrl);
}

export interface UpdateMonitorHandle {
  triggerCheck: (ignoreDismissed?: boolean) => Promise<{
    status: 'update_found' | 'up_to_date' | 'unavailable';
    remoteBuildId: string | null;
  }>;
  dismissCurrentUpdate: () => void;
  getDetectedBuildId: () => string | null;
  simulateUpdateForUI: (remoteBuildId: string) => void;
}

export function startAutoUpdateMonitor(
  onUpdateAvailable: (remoteBuildId: string) => void
): UpdateMonitorHandle {
  let detectedBuildId: string | null = null;
  let dismissedBuildId: string | null = null;
  let lastCheckAt = 0;
  let inFlight = false;

  const runCheck = async (
    ignoreDismissed = false
  ): Promise<{
    status: 'update_found' | 'up_to_date' | 'unavailable';
    remoteBuildId: string | null;
  }> => {
    const current = getCurrentBuildId();
    if (current === 'dev') {
      return { status: 'unavailable', remoteBuildId: null };
    }
    if (inFlight) {
      return {
        status: detectedBuildId ? 'update_found' : 'up_to_date',
        remoteBuildId: detectedBuildId
      };
    }

    inFlight = true;
    lastCheckAt = Date.now();
    try {
      const res = await checkForAppUpdate({
        currentBuildId: current,
        dismissedBuildId: ignoreDismissed ? null : dismissedBuildId
      });
      if (!res.remoteBuildId) {
        return { status: 'unavailable', remoteBuildId: null };
      }
      if (res.hasUpdate) {
        detectedBuildId = res.remoteBuildId;
        onUpdateAvailable(res.remoteBuildId);
        return { status: 'update_found', remoteBuildId: res.remoteBuildId };
      }
      return { status: 'up_to_date', remoteBuildId: res.remoteBuildId };
    } finally {
      inFlight = false;
    }
  };

  if (typeof window !== 'undefined' && getCurrentBuildId() !== 'dev') {
    window.setTimeout(() => {
      void runCheck(false);
    }, INITIAL_DELAY_MS);

    window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      void runCheck(false);
    }, POLL_INTERVAL_MS);

    document.addEventListener('visibilitychange', () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastCheckAt >= VISIBILITY_THROTTLE_MS
      ) {
        void runCheck(false);
      }
    });

    window.addEventListener('online', () => {
      void runCheck(false);
    });

    window.addEventListener('vite:preloadError', () => {
      detectedBuildId = `preload-${Date.now()}`;
      onUpdateAvailable(detectedBuildId);
    });
  }

  return {
    triggerCheck: (ignoreDismissed = false) => runCheck(ignoreDismissed),
    dismissCurrentUpdate: () => {
      if (detectedBuildId) {
        dismissedBuildId = detectedBuildId;
      }
    },
    getDetectedBuildId: () => detectedBuildId,
    simulateUpdateForUI: (remoteBuildId: string) => {
      detectedBuildId = remoteBuildId;
      dismissedBuildId = null;
      onUpdateAvailable(remoteBuildId);
    }
  };
}
