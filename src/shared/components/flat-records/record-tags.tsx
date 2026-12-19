import type { RecordTone } from '@/shared/components/flat-records/record-palette';
import { StatusTag, type TagIconName } from '@/shared/components/flat-records/status-tag';

type RecordKind = 'CAP' | 'MAN';

/**
 * The acute (CAP) or chronic (MAN) kind of a record from what a backend screen sends. The doctor app gets 'CAP' and 'MAN';
 * the nurse screens read the same records and only guessed other spellings [Unverified], so a value that contains "cap" or
 * "man" counts. Anything else is unknown.
 */
function kindOfType(type: string | null | undefined): RecordKind | undefined {
  const key = (type ?? '').toLowerCase();
  if (key.includes('man')) return 'MAN';
  if (key.includes('cap')) return 'CAP';
  return undefined;
}

const TYPE_LABEL: Record<RecordKind, string> = { CAP: 'Mày đay cấp', MAN: 'Mày đay mạn' };
const TYPE_ICON: Record<RecordKind, TagIconName> = { CAP: 'bolt', MAN: 'calendar' };

/**
 * The colour of a record, by its type and nothing else (tags, card, filter chip and folders all follow it):
 * Mày đay cấp → orange, Mày đay mạn → purple, an unknown type → grey.
 */
export function recordTone(type: string | null | undefined): RecordTone {
  const kind = kindOfType(type);
  if (kind === 'CAP') return 'orange';
  if (kind === 'MAN') return 'purple';
  return 'grey';
}

/** "Mày đay cấp" or "Mày đay mạn", in the colour of the type (`tone`, from `recordTone`). Nothing for an unknown type. */
export function RecordTypeTag({
  type,
  tone = 'purple',
  phase = 0,
  fontSize,
}: {
  type: string | null | undefined;
  tone?: RecordTone;
  phase?: number;
  fontSize?: number;
}) {
  const kind = kindOfType(type);
  return kind ? <StatusTag label={TYPE_LABEL[kind]} tone={tone} icon={TYPE_ICON[kind]} phase={phase} fontSize={fontSize} /> : null;
}

/** "HS-3": the record code, on a pale fill. */
export function RecordCodeTag({ code, phase = 2 }: { code: string; phase?: number }) {
  return <StatusTag label={code} tone="code" icon="doc" phase={phase} />;
}

/** "Mã BN 2": the patient code, with no fill. */
export function PatientCodeTag({ label, phase = 3 }: { label: string; phase?: number }) {
  return <StatusTag label={label} tone="plain" icon="person" phase={phase} />;
}
