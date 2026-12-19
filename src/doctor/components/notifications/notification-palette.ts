import { RP } from '@/shared/components/flat-records/record-palette';

/**
 * Colours of the inbox. The purple and orange family is the one of the record list (`RP`); the rest is what only this
 * screen uses. Flat fills only: the one shadow is a hard edge (offset Y, no blur).
 */
export const NP = {
  ...RP,
  page: '#FBF6F2',
  cardBorder: '#EEEAF6',
  unreadFill: '#FFFCFA',
  textSoft: '#55536A',
  textMuted: '#6A6785',
  linkUnderline: '#C9C0EE',
  linkDisabled: '#9A97B2',
  badge: '#F1EEFB',
  deleteHover: '#FF5A5F',
  deleteInk: '#C2333A',
  toast: '#2B2A5E',
  toastEdge: '#14133A',
  undo: '#FFB08F',
} as const;
