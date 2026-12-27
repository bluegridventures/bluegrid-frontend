import { useEffect } from 'react';
import { usePlatformSettingsStore } from '../../store/features/platform/usePlatformStores';

/** Platform display name from GET /platform/settings (loaded once, shared by the layout and pages). */
export default function usePlatformName(fallback = 'Platform') {
  const { data, hasLoaded, isLoading, load } = usePlatformSettingsStore();
  useEffect(() => { if (!hasLoaded && !isLoading) load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return data?.displayName || fallback;
}
