import { supabase } from '@/lib/supabase';
import { getSessionId, getStoredVisitorInfo } from '@/lib/visitorTracking';

export interface DeviceInfo {
  platform: string;
  device_type: string;
  browser: string;
  os_version: string;
  user_agent: string;
  language: string;
  screen_resolution: string;
  timezone: string;
  referrer: string;
}

const INSTALL_TRACKED_KEY = 'protech-install-tracked';

function parseBrowser(ua: string): string {
  if (/edg\//i.test(ua)) return 'Edge';
  if (/opr\//i.test(ua) || /opera/i.test(ua)) return 'Opera';
  if (/firefox\//i.test(ua)) return 'Firefox';
  if (/chrome\//i.test(ua)) return 'Chrome';
  if (/safari/i.test(ua)) return 'Safari';
  return 'Unknown';
}

function parseOS(ua: string): { os: string; version: string } {
  const androidMatch = ua.match(/android\s([\d.]+)/i);
  if (androidMatch) return { os: 'Android', version: androidMatch[1] };

  const windowsMatch = ua.match(/windows nt ([\d.]+)/i);
  if (windowsMatch) return { os: 'Windows', version: windowsMatch[1] };

  const iosMatch = ua.match(/(?:iphone|ipad|ipod).*os\s([\d_]+)/i);
  if (iosMatch) return { os: 'iOS', version: iosMatch[1].replace(/_/g, '.') };

  const macMatch = ua.match(/mac os x\s([\d_.]+)/i);
  if (macMatch) return { os: 'macOS', version: macMatch[1].replace(/_/g, '.') };

  if (/linux/i.test(ua)) return { os: 'Linux', version: '' };
  return { os: 'Unknown', version: '' };
}

export function getDeviceInfo(): DeviceInfo {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const { os, version } = parseOS(ua);

  const isMobile = /android|iphone|ipod|windows phone/i.test(ua);
  const isTablet = /ipad/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua));
  const deviceType = isTablet ? 'tablet' : isMobile ? 'mobile' : 'desktop';

  return {
    platform: os,
    device_type: deviceType,
    browser: parseBrowser(ua),
    os_version: version,
    user_agent: ua,
    language: typeof navigator !== 'undefined' ? navigator.language || '' : '',
    screen_resolution:
      typeof screen !== 'undefined' ? `${screen.width}x${screen.height}` : '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
    referrer: typeof document !== 'undefined' ? document.referrer || 'direct' : 'direct',
  };
}

export function isInstallTracked(): boolean {
  try {
    return localStorage.getItem(INSTALL_TRACKED_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Record an app install. One row per device: repeats are skipped via a
 * localStorage flag so page reloads do not create duplicates.
 */
export async function trackAppInstall(installMethod: 'native' | 'button' | 'ios-instructions'): Promise<void> {
  if (isInstallTracked()) return;

  const device = getDeviceInfo();
  const visitor = getStoredVisitorInfo();

  const { error } = await supabase.from('app_installs').insert({
    session_id: getSessionId(),
    customer_email: visitor?.email || null,
    customer_name: visitor?.name || null,
    ...device,
    install_method: installMethod,
  });

  if (!error) {
    try {
      localStorage.setItem(INSTALL_TRACKED_KEY, 'true');
    } catch {
      // storage unavailable — install is still recorded in the database
    }
  }
}
