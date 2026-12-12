import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { getSavedDraft } from '@/patient/api/intake';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { BnChip } from '@/patient/components/bn-chip';
import { RadioDot } from '@/patient/components/choice-row';
import { BnToggle } from '@/patient/components/bn-toggle';
import { PhotoPlaceholder } from '@/patient/components/photo-placeholder';
import { DangerNotice } from '@/patient/components/record/danger-notice';
import { ChoicePill, DateChips } from '@/patient/components/record/date-chips';
import { ChipRows, GridQuestion, LineInput } from '@/patient/components/record/grid-question';
import { MedCards } from '@/patient/components/record/med-cards';
import { LesionForms } from '@/patient/components/record/lesion-forms';
import { PeopleList } from '@/patient/components/record/people-list';
import { PhotoReuse, shotDay } from '@/patient/components/record/photo-reuse';
import { SaveBadge } from '@/patient/components/record/save-badge';
import { TriStateTable } from '@/patient/components/record/tri-state-table';
import { ThemedText } from '@/shared/components/themed-text';
import { DoctorChatIllustration } from '@/shared/components/worklist/illustrations/doctor-chat';
import { Colors, FontFamily } from '@/shared/constants/theme';
import { useRecordDraft, type SaveStatus } from '@/patient/logic/record/record-draft';
import type { AnswerValue, Question, QuestionDangerNotice, QuestionNote, QuestionOption } from '@/patient/logic/record/types';

const TRI_STATE: QuestionOption[] = [
  { value: 'yes', label: 'Có' },
  { value: 'no', label: 'Không' },
  { value: 'unknown', label: 'Không rõ' },
];

const NOTE_TONES: Record<NonNullable<QuestionNote['tone']>, { background: string; ink: string; icon: AntIconName }> = {
  info: { background: Colors.primarySoft, ink: Colors.primary, icon: 'InfoCircleFilled' },
  success: { background: Colors.successSoft, ink: Colors.success, icon: 'BranchesOutlined' },
  peach: { background: Colors.peachSoft, ink: Colors.text, icon: 'InfoCircleFilled' },
};

const SOURCE_TONES = {
  purple: { background: Colors.tagPurpleBg, border: Colors.tagPurpleBorder, text: Colors.tagPurpleText },
  gold: { background: Colors.tagGoldBg, border: Colors.tagGoldBorder, text: Colors.tagGoldText },
  orange: { background: Colors.tagNewBg, border: Colors.tagNewBorder, text: Colors.tagNewText },
  green: { background: Colors.successSoft, border: Colors.tagSuccessBorder, text: Colors.success },
  neutral: { background: Colors.fillQuaternary, border: Colors.tagDefaultBorder, text: Colors.text },
} as const;

export type SourceTagTone = keyof typeof SOURCE_TONES;

/** Colour of a tag by what it says: "BA ..." purple, "SUY LUẬN" gold, "MỚI" orange, anything else (a "Theo B.2") grey. */
function sourceTone(label: string) {
  if (label.startsWith('BA ')) {
    return SOURCE_TONES.purple;
  }
  if (label === 'SUY LUẬN') {
    return SOURCE_TONES.gold;
  }
  return label === 'MỚI' ? SOURCE_TONES.orange : SOURCE_TONES.neutral;
}

/**
 * The small tag of the design: where a question comes from ("BA CẤP 2.1", "SUY LUẬN", "MỚI") or a note on a section. `tone`
 * overrides the colour that the words would give (BN-B0: "APP" purple, "Đã có" green, "Chưa duyệt" gold).
 */
export function SourceTag({ label, tone: forced }: { label: string; tone?: SourceTagTone }) {
  const tone = forced ? SOURCE_TONES[forced] : sourceTone(label);
  return (
    <View style={[styles.tag, { backgroundColor: tone.background, borderColor: tone.border }]}>
      <ThemedText style={[styles.tagText, { color: tone.text }]}>{label}</ThemedText>
    </View>
  );
}

function isChosen(value: AnswerValue | undefined, option: string): boolean {
  return Array.isArray(value) ? (value as unknown[]).includes(option) : value === option;
}

/** Ticks or unticks an option of a multiple-choice question; an `exclusive` option ("Không có") and the others drop each other. */
function toggleMulti(current: string[], option: string, exclusive: string[] = []): string[] {
  if (current.includes(option)) {
    return current.filter((item) => item !== option);
  }
  if (exclusive.includes(option)) {
    return [option];
  }
  return [...current.filter((item) => !exclusive.includes(item)), option];
}

function asStrings(value: AnswerValue | undefined): string[] {
  return Array.isArray(value) ? (value as string[]) : [];
}

type OptionRowProps = {
  option: QuestionOption;
  selected: boolean;
  /** Round radio for one answer, square tick for several. */
  multiple: boolean;
  /** A field inside the row under the label, shown while the row is chosen (BN-A5 "Nôn" with its "lần"). */
  trailing?: ReactNode;
  onPress: () => void;
};

/** One answer as a row (BN-A2, BN-B2): at least 52 high, primary-tinted with a 2 px border when chosen, red for a danger answer. */
function OptionRow({ option, selected, multiple, trailing, onPress }: OptionRowProps) {
  const danger = option.danger === true;
  return (
    <Pressable
      accessibilityRole={multiple ? 'checkbox' : 'radio'}
      accessibilityLabel={option.label}
      accessibilityState={multiple ? { checked: selected } : { selected }}
      onPress={onPress}
      style={[styles.row, selected && styles.rowSelected, selected && danger && styles.rowDanger]}>
      {multiple ? (
        <View style={[styles.box, selected && (danger ? styles.boxDanger : styles.boxSelected)]}>
          {selected ? (
            <ThemedText themeColor="onPrimary" style={styles.boxTick}>
              ✓
            </ThemedText>
          ) : null}
        </View>
      ) : (
        <RadioDot selected={selected} danger={danger} />
      )}
      <View style={styles.rowText}>
        <ThemedText
          themeColor={selected && danger ? 'error' : 'text'}
          style={[styles.rowLabel, selected && styles.rowLabelSelected]}>
          {option.label}
        </ThemedText>
        {option.hint ? (
          <ThemedText themeColor="inkSecondary" style={styles.rowHint}>
            {option.hint}
          </ThemedText>
        ) : null}
        {selected ? trailing : null}
      </View>
    </Pressable>
  );
}

type FieldProps = {
  question: Question;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue) => void;
};

/** A number with a fixed unit after it: a small box ("2 lần") or, with `variant: 'stepper'`, the − and + buttons of BN-B2. */
function NumberField({ question, value, onChange }: FieldProps) {
  const current = typeof value === 'number' ? value : undefined;

  if (question.variant === 'stepper') {
    const shown = current ?? 0;
    return (
      <View style={styles.stepper}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Giảm"
          onPress={() => onChange(Math.max(0, shown - 1))}
          style={styles.stepperMinus}>
          <AntIcon name="MinusOutlined" size={16} color={Colors.text} />
        </Pressable>
        <View accessibilityLabel={`${shown} ${question.unit ?? ''}`} style={styles.stepperValue}>
          <ThemedText themeColor="primary" style={styles.stepperNumber}>
            {shown}
          </ThemedText>
          {question.unit ? (
            <ThemedText themeColor="inkSecondary" style={styles.stepperUnit}>
              {question.unit}
            </ThemedText>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tăng"
          onPress={() => onChange(shown + 1)}
          style={styles.stepperPlus}>
          <ThemedText themeColor="onPrimary" style={styles.stepperPlusText}>
            +
          </ThemedText>
        </Pressable>
      </View>
    );
  }

  const tile = question.variant === 'tile';
  const input = (
    <TextInput
      accessibilityLabel={question.label}
      keyboardType="number-pad"
      maxLength={tile ? 3 : 4}
      placeholderTextColor={Colors.inkTertiary}
      selectionColor={Colors.primary}
      value={current === undefined ? '' : String(current)}
      onChangeText={(text) => {
        const digits = text.replace(/\D/g, '');
        onChange(digits === '' ? '' : Number(digits));
      }}
      style={tile ? styles.tileNumber : question.variant === 'inline' ? styles.inlineBox : styles.numberBox}
    />
  );
  const unit = question.unit ? (
    <ThemedText
      themeColor="inkSecondary"
      style={tile ? styles.tileUnit : question.variant === 'inline' ? styles.inlineUnit : styles.numberUnit}>
      {question.unit}
    </ThemedText>
  ) : null;

  // BN-A8: a bordered tile with a small caption and a big number.
  if (tile) {
    return (
      <View style={styles.tileBox}>
        <ThemedText themeColor="inkTertiary" style={styles.tileCaption}>
          {question.label}
        </ThemedText>
        <View style={styles.tileValue}>
          {input}
          {unit}
        </View>
      </View>
    );
  }

  return (
    <View style={question.variant === 'inline' ? styles.inlineRow : styles.numberRow}>
      {input}
      {unit}
    </View>
  );
}

/** The free-text box of BN-B1 (three lines, left empty when the patient does not remember) or, as `line`, the one-line field of BN-A4. */
function TextBox({ question, value, onChange }: FieldProps) {
  const [focused, setFocused] = useState(false);
  if (question.variant === 'line') {
    return (
      <LineInput
        accessibilityLabel={question.label || question.placeholder || ''}
        placeholder={question.placeholder}
        value={typeof value === 'string' ? value : ''}
        onChangeText={onChange}
      />
    );
  }
  return (
    <TextInput
      accessibilityLabel={question.label}
      multiline
      numberOfLines={3}
      placeholder={question.placeholder}
      placeholderTextColor={Colors.inkTertiary}
      selectionColor={Colors.primary}
      textAlignVertical="top"
      value={typeof value === 'string' ? value : ''}
      onChangeText={onChange}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[styles.textBox, focused && styles.textBoxFocused]}
    />
  );
}

/** "Chụp 02.09": the day a photo of the intake was taken, when its id carries the time (`photo-<ms>`). */
function shotLabel(id: string | undefined): string {
  const day = shotDay(id);
  return day ? `Chụp ${day} · bấm để thêm ảnh` : 'Bấm để thêm ảnh';
}

/**
 * BN-A2: the photos of Bước 2 that the record reuses. Shows nothing when the intake has none. ASSUMPTION: the card only shows;
 * adding photos stays in the intake (the design's "bấm để thêm ảnh" has no screen behind it in this phase).
 */
function PhotoCard() {
  const photos = (getSavedDraft()?.photos ?? []).filter((photo) => photo.status !== 'failed');
  if (photos.length === 0) {
    return null;
  }
  return (
    <View style={styles.photoCard}>
      <View style={styles.photoThumb}>
        {photos[0].uri ? (
          <Image source={{ uri: photos[0].uri }} contentFit="cover" style={styles.photoImage} />
        ) : (
          <PhotoPlaceholder height={56} radius={10} label="ảnh" />
        )}
      </View>
      <View style={styles.photoText}>
        <ThemedText style={styles.photoTitle}>{`Dùng ${photos.length} ảnh từ Bước 2`}</ThemedText>
        <ThemedText themeColor="inkSecondary" style={styles.photoHint}>
          {shotLabel(photos[0].id)}
        </ThemedText>
      </View>
      <AntIcon name="CheckCircleFilled" size={20} color={Colors.primary} />
    </View>
  );
}

/** The tinted box under a question, or alone as a `notice`. */
function NoteBox({ note }: { note: QuestionNote }) {
  const tone = NOTE_TONES[note.tone ?? 'info'];
  // BN-B9a: a 48 px picture instead of the icon, 16 px corners, text 14/21 in the normal ink.
  if (note.illustration) {
    return (
      <View style={[styles.note, styles.notePicture, { backgroundColor: tone.background }]}>
        <DoctorChatIllustration size={48} />
        <ThemedText style={[styles.noteText, styles.notePictureText]}>
          {typeof note.text === 'function' ? note.text() : note.text}
        </ThemedText>
      </View>
    );
  }
  return (
    <View style={[styles.note, { backgroundColor: tone.background }]}>
      <View style={styles.noteIcon}>
        <AntIcon name={note.icon ?? tone.icon} size={14} color={tone.ink} />
      </View>
      <ThemedText style={styles.noteText}>{typeof note.text === 'function' ? note.text() : note.text}</ThemedText>
    </View>
  );
}

/** The red box of a dangerous answer; "Tôi vẫn ổn" closes it. It is drawn only while such an answer is chosen, so it opens again next time. */
function DangerGate({ notice }: { notice: QuestionDangerNotice }) {
  const [open, setOpen] = useState(true);
  return open ? (
    <DangerNotice title={notice.title} text={notice.text} plain={notice.plain} onDismiss={() => setOpen(false)} />
  ) : null;
}

type QuestionViewProps = {
  question: Question;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue) => void;
  status?: SaveStatus;
  onRetry: () => void;
  /** Space between the label and the answers: the step's own gap in the design (BN-A1 18, BN-A3 14). Default 12. */
  gap?: number;
};

/**
 * Draws one question by its `kind` with its tag, hint, save state, the note under it and the fields of the chosen option
 * (`children`). `visibleWhen` is checked by the caller (`DraftQuestion`), which also reads the value from the draft.
 */
export function QuestionView({ question, value, onChange, status, onRetry, gap }: QuestionViewProps) {
  const options = question.options ?? [];
  const labelStyle = question.labelStyle ?? 'title';
  // A caption sits 10 from its answers and a sub-question 8 (BN-B3b and BN-B4c use 10: `headGap`); only a title follows the step's gap.
  const headGap =
    question.headGap ??
    (labelStyle === 'caption' || labelStyle === 'small' ? 10 : labelStyle === 'subtitle' ? 8 : (gap ?? 12));
  // The fields of an option that sit inside its row (`inline`) or beside the buttons (`beside`) are drawn there; the rest open under the question.
  const isInline = (child: Question) => child.variant === 'inline' || child.variant === 'beside';
  const isCard = (child: Question) => child.kind === 'meds' || child.kind === 'people';
  const chosenChildren = Object.entries(question.children ?? {})
    .filter(([option]) => isChosen(value, option))
    .map(([option, children]) => [option, children.filter((child) => !isInline(child))] as const)
    .filter(([, children]) => children.length > 0);
  const dangerKey = options
    .filter((option) => option.danger && isChosen(value, option.value))
    .map((option) => option.value)
    .join('|');

  // Draw-only kinds and the bare fields (no title, tag or badge of their own).
  // A notice with a label is a title only (BN-B4c "Mỗi lần sưng kéo dài bao lâu?"); without one it is its note alone.
  if (question.kind === 'notice' && !question.label) {
    return question.note ? <NoteBox note={question.note} /> : null;
  }
  if (question.kind === 'photos') {
    return <PhotoCard />;
  }
  if (question.kind === 'number' && ['tile', 'inline', 'beside'].includes(question.variant ?? '')) {
    return <NumberField question={question} value={value} onChange={onChange} />;
  }

  const inlineOf = (option: string): ReactNode => {
    const fields = (question.children?.[option] ?? []).filter(isInline);
    return fields.length > 0 ? fields.map((field) => <DraftQuestion key={field.id} question={field} />) : undefined;
  };

  let control = null;
  switch (question.kind) {
    case 'single':
      control =
        question.variant === 'chips' ? (
          <View accessibilityRole="radiogroup" accessibilityLabel={question.label} style={styles.pills}>
            {options.map((option) => (
              <ChoicePill
                key={option.value}
                label={option.label}
                selected={isChosen(value, option.value)}
                onPress={() => onChange(option.value)}
              />
            ))}
          </View>
        ) : (
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={question.label}
            style={[styles.rows, question.rowGap !== undefined && { gap: question.rowGap }]}>
            {options.map((option) => (
              <OptionRow
                key={option.value}
                option={option}
                multiple={false}
                selected={isChosen(value, option.value)}
                trailing={inlineOf(option.value)}
                onPress={() => onChange(option.value)}
              />
            ))}
          </View>
        );
      break;
    case 'multi': {
      const chosen = asStrings(value);
      const toggle = (option: string) => onChange(toggleMulti(chosen, option, question.exclusive));
      const pill = (option: QuestionOption) => (
        <BnChip
          key={option.value}
          label={option.label}
          selected={chosen.includes(option.value)}
          danger={option.danger}
          onPress={() => toggle(option.value)}
        />
      );
      // Rows first, then the options that have a `group` as pills under their caption (BN-B3b, BN-B4a); the blocks sit a step gap apart.
      const groups = [...new Set(options.flatMap((option) => (option.group ? [option.group] : [])))];
      control =
        question.variant === 'chips' ? (
          <View style={styles.pills}>{options.map(pill)}</View>
        ) : (
          <View style={groups.length > 0 ? { gap: headGap } : undefined}>
            <View style={[styles.rows, question.rowGap !== undefined && { gap: question.rowGap }]}>
              {options
                .filter((option) => !option.group)
                .map((option) => (
                  <OptionRow
                    key={option.value}
                    option={option}
                    multiple
                    selected={chosen.includes(option.value)}
                    trailing={inlineOf(option.value)}
                    onPress={() => toggle(option.value)}
                  />
                ))}
            </View>
            {groups.map((group) => (
              <View key={group} style={styles.groupBlock}>
                <ThemedText themeColor="inkTertiary" style={styles.caption}>
                  {group}
                </ThemedText>
                <View style={styles.pills}>{options.filter((option) => option.group === group).map(pill)}</View>
              </View>
            ))}
          </View>
        );
      break;
    }
    case 'triState': {
      const toggle = (
        <BnToggle
          accessibilityLabel={question.label}
          options={options.length > 0 ? options : TRI_STATE}
          value={typeof value === 'string' ? value : undefined}
          onChange={onChange}
        />
      );
      // BN-B5: the field of the chosen answer sits to the right of the buttons.
      const beside = typeof value === 'string' ? inlineOf(value) : undefined;
      control = beside ? (
        <View style={styles.beside}>
          {toggle}
          {beside}
        </View>
      ) : (
        toggle
      );
      break;
    }
    case 'triStateTable':
      control = <TriStateTable question={question} value={value} onChange={onChange} />;
      break;
    case 'number':
      control = <NumberField question={question} value={value} onChange={onChange} />;
      break;
    case 'text':
      control = <TextBox question={question} value={value} onChange={onChange} />;
      break;
    case 'chips':
      control = (
        <ChipRows
          options={options}
          columns={question.columns ?? 3}
          fontSize={question.chipFontSize}
          value={value}
          label={question.label}
          onChange={onChange}
        />
      );
      break;
    case 'dateChips':
      control = <DateChips label={question.label} options={options} value={value} onChange={onChange} />;
      break;
    case 'grid':
      control = <GridQuestion question={question} value={value} onChange={onChange} />;
      break;
    case 'meds':
      control = <MedCards question={question} value={value} onChange={onChange} />;
      break;
    case 'people':
      control = <PeopleList value={value} onChange={onChange} />;
      break;
    case 'group':
      control = (
        <View style={styles.group}>
          {(question.children?.all ?? []).map((child) => (
            <View key={child.id} style={styles.groupCell}>
              <DraftQuestion question={child} />
            </View>
          ))}
        </View>
      );
      break;
    case 'notice':
      break;
    case 'lesionForms':
      control = <LesionForms value={value} onChange={onChange} gap={gap} />;
      break;
    case 'photoReuse':
      control = <PhotoReuse value={value} onChange={onChange} gap={gap} />;
      break;
    default:
      return null;
  }

  return (
    <View style={[styles.block, { gap: headGap }, question.nudge !== undefined && { marginTop: question.nudge }]}>
      {question.label || question.source || question.hint || status ? (
        <View style={styles.head}>
          {(question.source && !question.sourceInline) || status ? (
            <View style={styles.tagRow}>
              {question.source && !question.sourceInline ? (
                <View style={styles.tags}>
                  <SourceTag label={question.source} />
                  {question.extraTag ? <SourceTag label={question.extraTag} /> : null}
                </View>
              ) : (
                <View />
              )}
              <SaveBadge key={status ?? 'none'} status={status} onRetry={onRetry} />
            </View>
          ) : null}
          {question.label ? (
            <View style={question.sourceInline ? styles.labelRow : undefined}>
              <ThemedText
                accessibilityRole="header"
                themeColor={
                  labelStyle === 'caption' ? 'inkTertiary' : labelStyle === 'plain' || labelStyle === 'small' ? 'inkSecondary' : 'text'
                }
                style={styles[labelStyle]}>
                {question.label}
                {question.labelSuffix ? (
                  <ThemedText themeColor="inkTertiary" style={styles.labelSuffix}>{` ${question.labelSuffix}`}</ThemedText>
                ) : null}
              </ThemedText>
              {question.source && question.sourceInline ? <SourceTag label={question.source} /> : null}
            </View>
          ) : null}
          {question.hint ? (
            <ThemedText themeColor="inkSecondary" style={styles.hint}>
              {question.hint}
            </ThemedText>
          ) : null}
        </View>
      ) : null}
      {control}
      {question.dangerNotice && dangerKey !== '' ? <DangerGate key={dangerKey} notice={question.dangerNotice} /> : null}
      {chosenChildren.map(([option, children]) => (
        // The drug and family cards open at full width (BN-A7, BN-A9); other fields hang off a guide line.
        <View
          key={option}
          style={[children.every(isCard) ? styles.cards : styles.child, question.tightChildren && styles.childTight]}>
          {children.map((child) => (
            <DraftQuestion key={child.id} question={child} />
          ))}
        </View>
      ))}
      {question.note ? <NoteBox note={question.note} /> : null}
    </View>
  );
}

/** A question wired to the record draft: reads its answer and save state, writes with `setAnswer`, hides itself by `visibleWhen`. */
export function DraftQuestion({ question, gap }: { question: Question; gap?: number }) {
  const { answers, status, setAnswer, retry } = useRecordDraft();
  if (question.visibleWhen && !question.visibleWhen(answers)) {
    return null;
  }
  return (
    <QuestionView
      question={question}
      value={answers[question.id]}
      onChange={(next) => setAnswer(question.id, next)}
      status={status[question.id]}
      onRetry={() => retry(question.id)}
      gap={gap}
    />
  );
}

const styles = StyleSheet.create({
  block: {
    gap: 12,
  },
  head: {
    gap: 6,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    borderRadius: 4,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 12,
    lineHeight: 20,
  },
  title: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  caption: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  plain: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 400,
  },
  labelSuffix: {
    fontWeight: 400,
  },
  labelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  groupBlock: {
    gap: 10,
  },
  beside: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  hint: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 400,
  },
  rows: {
    gap: 8,
  },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  rowSelected: {
    // The chosen row has a 2 px border; the padding drops by 1 px so the row keeps its size.
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  rowDanger: {
    borderColor: Colors.error,
    backgroundColor: Colors.errorSoft,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowLabel: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  rowLabelSelected: {
    fontWeight: 600,
  },
  rowHint: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  box: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  boxSelected: {
    borderWidth: 0,
    backgroundColor: Colors.primary,
  },
  boxDanger: {
    borderWidth: 0,
    backgroundColor: Colors.error,
  },
  boxTick: {
    fontSize: 14,
    lineHeight: 14,
    fontWeight: 700,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  group: {
    flexDirection: 'row',
    gap: 10,
  },
  groupCell: {
    flex: 1,
    minWidth: 0,
  },
  numberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  numberBox: {
    minWidth: 48,
    height: 48,
    paddingVertical: 0,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
    fontFamily: FontFamily.body,
    fontSize: 16,
    fontWeight: 600,
    color: Colors.text,
    textAlign: 'center',
  },
  numberUnit: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 400,
  },
  // BN-A5: the small box inside the "Nôn" row.
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  inlineBox: {
    minWidth: 44,
    height: 36,
    paddingVertical: 0,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
    fontFamily: FontFamily.body,
    fontSize: 15,
    fontWeight: 600,
    color: Colors.text,
    textAlign: 'center',
  },
  inlineUnit: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  // BN-A8: "SỐ LẦN BỊ TRƯỚC 2 lần".
  tileBox: {
    gap: 2,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
  },
  tileCaption: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.6,
  },
  tileValue: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  tileNumber: {
    minWidth: 32,
    paddingVertical: 0,
    paddingHorizontal: 0,
    fontFamily: FontFamily.body,
    fontSize: 24,
    lineHeight: 32,
    fontWeight: 700,
    color: Colors.text,
  },
  tileUnit: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 400,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepperMinus: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  stepperValue: {
    flex: 1,
    height: 52,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 10,
    borderRadius: 16,
    backgroundColor: Colors.primarySoft,
  },
  stepperNumber: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: 700,
  },
  stepperUnit: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  stepperPlus: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: Colors.primary,
  },
  stepperPlusText: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: 500,
  },
  // Design: Ant TextArea with 12 px corners, 15 px text, three lines (96 px).
  textBox: {
    minHeight: 96,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
    fontFamily: FontFamily.body,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.text,
  },
  textBoxFocused: {
    borderColor: Colors.primary,
  },
  // Design (BN-A2): 56 px picture, two lines and a tick, on a faint grey card.
  photoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 16,
    backgroundColor: Colors.fillQuaternary,
  },
  photoThumb: {
    width: 56,
    height: 56,
    overflow: 'hidden',
    borderRadius: 10,
  },
  photoImage: {
    width: 56,
    height: 56,
  },
  photoText: {
    flex: 1,
    minWidth: 0,
  },
  photoTitle: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 600,
  },
  photoHint: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  cards: {
    gap: 12,
  },
  child: {
    gap: 12,
    marginLeft: 14,
    paddingLeft: 14,
    borderLeftWidth: 2,
    borderLeftColor: Colors.primaryBorder,
  },
  // BN-B3d: the field sits 6 under the rows (margin -8 on the step's 14).
  childTight: {
    marginTop: -8,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  notePicture: {
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
  },
  notePictureText: {
    fontSize: 14,
    lineHeight: 21,
  },
  noteIcon: {
    paddingTop: 3,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
});
