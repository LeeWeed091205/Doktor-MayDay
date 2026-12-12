import { useNetworkState } from 'expo-network';

/** False only when the device reports no connection; an unknown state counts as online so the notice never flashes. */
export function useOnline(): boolean {
  const state = useNetworkState();
  return state.isConnected !== false && state.isInternetReachable !== false;
}
