import { Linking } from 'react-native';

// ASSUMPTION: the design leaves the hotline number empty ("chờ viện cung cấp", BN-03), so no real number is in the code.
// Set HOTLINE_NUMBER once the hospital provides it; until then the call screen shows the masked number of the design.
export const HOTLINE_NUMBER: string = '';

/** The number as BN-03 draws it while the real one is unknown. */
const HOTLINE_MASKED = '0243 •••• •••';

export function hotlineLabel(): string {
  return HOTLINE_NUMBER || HOTLINE_MASKED;
}

/** Opens the phone dialer (`tel:`). Returns false when there is no number yet or the device cannot place a call. */
export async function dialHotline(): Promise<boolean> {
  if (!HOTLINE_NUMBER) {
    return false;
  }
  try {
    await Linking.openURL(`tel:${HOTLINE_NUMBER.replace(/\s+/g, '')}`);
    return true;
  } catch {
    return false;
  }
}
