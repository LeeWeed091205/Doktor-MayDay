import { Platform } from 'react-native';

import { getApiBaseUrl } from '@/shared/api/client';

/**
 * The backend signs its MinIO links for `localhost:9000` (the signature covers the `host` header), which a real phone
 * cannot reach. The link is therefore sent to the machine that serves the API, on the same port, and the original host
 * goes in the `Host` header so the signature still matches. [Unverified on a device: it is the same request that works
 * from Node with a `Host: localhost:9000` header.]
 */
export function reachableMedia(url: string): { uri: string; headers?: Record<string, string> } {
  const apiBase = getApiBaseUrl();
  if (!apiBase || Platform.OS === 'web') {
    return { uri: url };
  }
  try {
    const link = new URL(url);
    const local = ['localhost', '127.0.0.1', '10.0.2.2'].includes(link.hostname);
    const apiHost = new URL(apiBase).hostname;
    if (!local || ['localhost', '127.0.0.1'].includes(apiHost)) {
      return { uri: url };
    }
    return { uri: url.replace(link.host, `${apiHost}:${link.port || '9000'}`), headers: { Host: link.host } };
  } catch {
    return { uri: url };
  }
}
