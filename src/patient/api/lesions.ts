import { File } from 'expo-file-system';

import { isEligibilityNoRecord, isNoActiveRecord, NO_CHRONIC_RECORD_MESSAGE, NoChronicRecordError } from '@/patient/api/home';
import { ApiError, getApiBaseUrl } from '@/shared/api/client';
import type {
  LesionEpisodeResponse,
  LesionLocationResponse,
  LesionPhotoResponse,
} from '@/shared/api/generated/schema';
import { ResponseCode } from '@/shared/api/response-codes';
import * as lesionsService from '@/shared/api/services/lesions';
import * as mediaService from '@/shared/api/services/media';
import * as uas7Service from '@/shared/api/services/uas7';

// Patient skin-lesion episodes, body locations and photos (task 4.1). With EXPO_PUBLIC_API_URL it reads the backend; without
// it the module keeps a small fictional store in memory and changes it like the server would.

export type LesionStage = 'start' | 'peak' | 'normal';

export const STAGE_LABELS: Record<LesionStage, string> = {
  start: 'Khởi phát',
  peak: 'Đỉnh điểm',
  normal: 'Bình thường',
};

export type TimeUnit = 'hour' | 'day';

/** `occurrence_context` is free text on the backend; "Khac" is the one value that asks for `other_occurrence_context`. */
export const OTHER_CONTEXT = 'Khac';
export const CONTEXT_OPTIONS: readonly { value: string; label: string }[] = [
  { value: 'Sau an', label: 'Sau ăn' },
  { value: 'Sau dung thuoc', label: 'Sau dùng thuốc' },
  { value: 'Khi gang suc', label: 'Khi gắng sức' },
  { value: 'Khi gap lanh/nong', label: 'Khi gặp lạnh/nóng' },
  { value: 'Khi cang thang', label: 'Khi căng thẳng' },
  { value: OTHER_CONTEXT, label: 'Khác' },
];

export type LesionEpisode = {
  id: string;
  chronicRecordId: string | null;
  name: string;
  /** Offset date-time string as the backend sends it, or null. */
  onsetAt: string | null;
  occurrenceContext: string | null;
  otherOccurrenceContext: string | null;
  medicationUsedNearOnset: string | null;
  medicationDuration: string | null;
  timeUnit: TimeUnit | null;
  details: string | null;
};

export type LesionLocation = {
  id: string;
  episodeId: string;
  bodyLocation: string;
  onsetAt: string | null;
};

export type LesionPhoto = {
  id: string;
  episodeId: string;
  locationId: string;
  attachmentId: string | null;
  /** Signed URL (or a local uri in mock mode); null when the backend gave none. */
  imageUrl: string | null;
  capturedAt: string | null;
  stage: LesionStage | null;
  itch: number | null;
  pain: number | null;
  burning: number | null;
};

export type EpisodeInput = {
  name: string;
  onsetAt: Date | null;
  occurrenceContext: string | null;
  otherOccurrenceContext: string | null;
  medicationUsedNearOnset: string | null;
  medicationDuration: string | null;
  timeUnit: TimeUnit | null;
  details: string | null;
};

export type PhotoScores = {
  stage: LesionStage;
  itch: number;
  pain: number;
  burning: number;
  capturedAt: Date;
};

export type NewPhotoInput = PhotoScores & {
  episodeId: string;
  locationId: string;
  /** Local uri from the camera or the library. */
  uri: string;
  /** From the picker; the upload falls back to a JPEG name and type. */
  mimeType?: string;
  fileName?: string;
};

// ---- Dates ----

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** "2026-12-14T08:30:00+07:00": the phone's local time with its offset. Not `toISOString()`, which is UTC. */
export function toOffsetDateTime(date: Date): string {
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const abs = Math.abs(offset);
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}` +
    `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
  );
}

export function formatDate(value: string | null): string {
  if (value == null) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/** "14/12/2026 (08:30)" */
export function formatDateTime(value: string | null): string {
  if (value == null) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${formatDate(value)} (${pad(date.getHours())}:${pad(date.getMinutes())})`;
}

export function dateToDateText(date: Date): string {
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

export function dateToTimeText(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** DD/MM/YYYY plus optional HH:mm (default 00:00) as a local Date; null when it is not a real date. */
export function parseDateInput(dateText: string, timeText: string): Date | null {
  const d = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(dateText.trim());
  if (!d) return null;
  const t = timeText.trim() === '' ? [0, 0] : /^(\d{1,2}):(\d{2})$/.exec(timeText.trim())?.slice(1).map(Number);
  if (!t) return null;
  const [day, month, year] = [Number(d[1]), Number(d[2]), Number(d[3])];
  const [hour, minute] = t;
  const date = new Date(year, month - 1, day, hour, minute);
  const real =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    hour < 24 &&
    minute < 60;
  return real ? date : null;
}

// ---- Errors ----

const EPISODE_HAS_CHILD_MESSAGE = 'Hãy xoá hết vị trí/ảnh trước khi xoá đợt.';
const LOCATION_HAS_CHILD_MESSAGE = 'Hãy xoá hết ảnh của vị trí này trước khi xoá vị trí.';
const NOT_FOUND_MESSAGE = 'Không tìm thấy dữ liệu. Có thể đã bị xoá.';
const FORBIDDEN_MESSAGE = 'Bạn không có quyền thực hiện thao tác này.';
const FILE_TOO_BIG_MESSAGE = 'Ảnh quá lớn (tối đa 5MB). Hãy chọn ảnh nhỏ hơn.';

/** Message for the patient from the backend error code (never the backend's own wording). */
export function lesionErrorMessage(error: unknown, fallback: string, hasChildMessage = EPISODE_HAS_CHILD_MESSAGE): string {
  if (!(error instanceof ApiError)) return fallback;
  if (isNoChronicRecord(error)) return NO_CHRONIC_RECORD_MESSAGE;
  switch (error.code) {
    case ResponseCode.RESOURCE_NOT_FOUND:
      return NOT_FOUND_MESSAGE;
    case ResponseCode.ACCESS_DENIED:
      return FORBIDDEN_MESSAGE;
    case ResponseCode.FILE_TOO_LARGE:
      return FILE_TOO_BIG_MESSAGE;
    case ResponseCode.UNSUPPORTED_MEDIA_TYPE:
      return error.message;
    // Only deleting an episode or a location can conflict.
    case ResponseCode.CONFLICT:
      return hasChildMessage;
    default:
      return fallback;
  }
}

export function locationErrorMessage(error: unknown, fallback: string): string {
  return lesionErrorMessage(error, fallback, LOCATION_HAS_CHILD_MESSAGE);
}

export function isNoChronicRecord(error: unknown): boolean {
  return error instanceof NoChronicRecordError || isNoActiveRecord(error);
}

// ---- Mappers ----

function toTimeUnit(value: string | undefined): TimeUnit | null {
  return value === 'hour' || value === 'day' ? value : null;
}

function toStage(value: string | undefined): LesionStage | null {
  return value === 'start' || value === 'peak' || value === 'normal' ? value : null;
}

export function toEpisode(dto: LesionEpisodeResponse): LesionEpisode {
  return {
    id: String(dto.episode_id ?? ''),
    chronicRecordId: dto.chronic_record_id == null ? null : String(dto.chronic_record_id),
    name: dto.lesion_episode_name ?? '',
    onsetAt: dto.onset_at ?? null,
    occurrenceContext: dto.occurrence_context ?? null,
    otherOccurrenceContext: dto.other_occurrence_context ?? null,
    medicationUsedNearOnset: dto.medication_used_near_onset ?? null,
    medicationDuration: dto.medication_duration_before_onset ?? null,
    timeUnit: toTimeUnit(dto.time_unit),
    details: dto.episode_details ?? null,
  };
}

export function toLocation(dto: LesionLocationResponse): LesionLocation {
  return {
    id: String(dto.location_id ?? ''),
    episodeId: String(dto.episode_id ?? ''),
    bodyLocation: dto.body_location ?? '',
    onsetAt: dto.onset_at ?? null,
  };
}

export function toPhoto(dto: LesionPhotoResponse): LesionPhoto {
  return {
    id: String(dto.photo_id ?? ''),
    episodeId: String(dto.episode_id ?? ''),
    locationId: String(dto.location_id ?? ''),
    attachmentId: dto.attachment_id == null ? null : String(dto.attachment_id),
    imageUrl: dto.attachment?.file_url ?? dto.photo_url ?? null,
    capturedAt: dto.captured_at ?? null,
    stage: toStage(dto.progression_stage),
    itch: dto.diem_ngua_nrs ?? null,
    pain: dto.diem_dau_nrs ?? null,
    burning: dto.diem_bong_rat_nrs ?? null,
  };
}

function episodeBody(input: EpisodeInput) {
  const other = input.occurrenceContext === OTHER_CONTEXT;
  const hasDuration = input.medicationDuration != null && input.medicationDuration !== '';
  return {
    lesion_episode_name: input.name.trim(),
    onset_at: input.onsetAt ? toOffsetDateTime(input.onsetAt) : undefined,
    occurrence_context: input.occurrenceContext ?? undefined,
    other_occurrence_context: other ? (input.otherOccurrenceContext ?? undefined) : undefined,
    medication_used_near_onset: input.medicationUsedNearOnset ?? undefined,
    medication_duration_before_onset: hasDuration ? (input.medicationDuration ?? undefined) : undefined,
    time_unit: hasDuration ? (input.timeUnit ?? undefined) : undefined,
    episode_details: input.details ?? undefined,
  };
}

// ---- Mock store ----

const MOCK_LATENCY_MS = 300;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type MockStore = { episodes: LesionEpisode[]; locations: LesionLocation[]; photos: LesionPhoto[]; nextId: number };

function seedStore(): MockStore {
  const now = new Date();
  const earlier = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 3, 9, 0);
  const later = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 20, 15);
  return {
    episodes: [
      {
        id: '1',
        chronicRecordId: '1',
        name: 'Đợt bùng phát sau ăn hải sản',
        onsetAt: toOffsetDateTime(earlier),
        occurrenceContext: 'Sau an',
        otherOccurrenceContext: null,
        medicationUsedNearOnset: null,
        medicationDuration: null,
        timeUnit: null,
        details: 'Nổi sẩn phù ở ngực và lưng, ngứa nhiều về đêm.',
      },
    ],
    locations: [
      { id: '1', episodeId: '1', bodyLocation: 'Ngực phải (trước)', onsetAt: toOffsetDateTime(earlier) },
      { id: '2', episodeId: '1', bodyLocation: 'Thắt lưng (sau)', onsetAt: toOffsetDateTime(earlier) },
    ],
    photos: [
      {
        id: '1',
        episodeId: '1',
        locationId: '1',
        attachmentId: '1',
        imageUrl: null,
        capturedAt: toOffsetDateTime(earlier),
        stage: 'start',
        itch: 6,
        pain: 1,
        burning: 2,
      },
      {
        id: '2',
        episodeId: '1',
        locationId: '1',
        attachmentId: '2',
        imageUrl: null,
        capturedAt: toOffsetDateTime(later),
        stage: 'peak',
        itch: 8,
        pain: 2,
        burning: 3,
      },
    ],
    nextId: 10,
  };
}

const store = seedStore();

function mockId(): string {
  store.nextId += 1;
  return String(store.nextId);
}

function mockNotFound(): ApiError {
  return new ApiError(NOT_FOUND_MESSAGE, 404, ResponseCode.RESOURCE_NOT_FOUND);
}

// ---- Active record ----

/** Id of the patient's active chronic (MAN) record. Throws NoChronicRecordError when there is none. */
export async function getActiveChronicRecordId(): Promise<string> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    return '1';
  }
  try {
    const eligibility = await uas7Service.checkUas7Eligibility();
    if (eligibility.active_record_id == null) {
      throw new NoChronicRecordError(new ApiError(NO_CHRONIC_RECORD_MESSAGE, 409, ResponseCode.CONFLICT));
    }
    return String(eligibility.active_record_id);
  } catch (error) {
    if (error instanceof NoChronicRecordError) throw error;
    throw isEligibilityNoRecord(error) ? new NoChronicRecordError(error) : error;
  }
}

// ---- Episodes ----

export async function listEpisodes(): Promise<LesionEpisode[]> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    return [...store.episodes].sort((a, b) => (b.onsetAt ?? '').localeCompare(a.onsetAt ?? ''));
  }
  const recordId = await getActiveChronicRecordId();
  const list = await lesionsService.getMyLesionEpisodes({ query: { chronic_record_id: recordId } });
  return list
    .map(toEpisode)
    .sort((a, b) => new Date(b.onsetAt ?? 0).getTime() - new Date(a.onsetAt ?? 0).getTime());
}

export async function getEpisode(id: string): Promise<LesionEpisode> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    const found = store.episodes.find((item) => item.id === id);
    if (!found) throw mockNotFound();
    return found;
  }
  return toEpisode(await lesionsService.getLesionEpisode({ params: { lesion_episode_id: id } }));
}

function mockEpisodeFrom(id: string, input: EpisodeInput, chronicRecordId: string | null): LesionEpisode {
  const body = episodeBody(input);
  return {
    id,
    chronicRecordId,
    name: body.lesion_episode_name,
    onsetAt: body.onset_at ?? null,
    occurrenceContext: body.occurrence_context ?? null,
    otherOccurrenceContext: body.other_occurrence_context ?? null,
    medicationUsedNearOnset: body.medication_used_near_onset ?? null,
    medicationDuration: body.medication_duration_before_onset ?? null,
    timeUnit: toTimeUnit(body.time_unit),
    details: body.episode_details ?? null,
  };
}

export async function createEpisode(input: EpisodeInput): Promise<LesionEpisode> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    const created = mockEpisodeFrom(mockId(), input, '1');
    store.episodes.push(created);
    return created;
  }
  const recordId = await getActiveChronicRecordId();
  return toEpisode(
    await lesionsService.createLesionEpisode({ body: { chronic_record_id: recordId, ...episodeBody(input) } }),
  );
}

export async function updateEpisode(id: string, input: EpisodeInput): Promise<LesionEpisode> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    const index = store.episodes.findIndex((item) => item.id === id);
    if (index < 0) throw mockNotFound();
    const updated = mockEpisodeFrom(id, input, store.episodes[index].chronicRecordId);
    store.episodes[index] = updated;
    return updated;
  }
  return toEpisode(
    await lesionsService.editLesionEpisode({ params: { lesion_episode_id: id }, body: episodeBody(input) }),
  );
}

export async function deleteEpisode(id: string): Promise<void> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    if (store.locations.some((item) => item.episodeId === id) || store.photos.some((item) => item.episodeId === id)) {
      throw new ApiError(EPISODE_HAS_CHILD_MESSAGE, 409, ResponseCode.CONFLICT, 'EPISODE_HAS_CHILD_DATA');
    }
    store.episodes = store.episodes.filter((item) => item.id !== id);
    return;
  }
  await lesionsService.deleteLesionEpisode({ params: { lesion_episode_id: id } });
}

// ---- Locations ----

export async function listLocations(episodeId: string): Promise<LesionLocation[]> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    return store.locations.filter((item) => item.episodeId === episodeId);
  }
  const list = await lesionsService.getLesionLocations({ query: { episode_id: episodeId } });
  return list.map(toLocation);
}

export async function createLocation(episodeId: string, bodyLocation: string): Promise<LesionLocation> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    const created: LesionLocation = {
      id: mockId(),
      episodeId,
      bodyLocation,
      onsetAt: toOffsetDateTime(new Date()),
    };
    store.locations.push(created);
    return created;
  }
  return toLocation(
    await lesionsService.createLesionLocation({ body: { episode_id: episodeId, body_location: bodyLocation } }),
  );
}

/** One location of an episode. The backend has no "get one location" API, so it reads the episode's list. */
export async function getLocation(episodeId: string, id: string): Promise<LesionLocation> {
  const found = (await listLocations(episodeId)).find((item) => item.id === id);
  if (!found) throw mockNotFound();
  return found;
}

/**
 * PUT /lesion-locations/{id} (LESION_EDIT_LESION_LOCATION): moves a location to another body part, e.g. after a wrong tap.
 * `bodyLocation` is "<vùng> (trước|sau)" as 4.1 stores it. The backend leaves the fields it does not receive unchanged.
 */
export async function updateLocation(id: string, bodyLocation: string): Promise<LesionLocation> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    const index = store.locations.findIndex((item) => item.id === id);
    if (index < 0) throw mockNotFound();
    store.locations[index] = { ...store.locations[index], bodyLocation };
    return store.locations[index];
  }
  return toLocation(
    await lesionsService.editLesionLocation({ params: { lesion_location_id: id }, body: { body_location: bodyLocation } }),
  );
}

export async function deleteLocation(id: string): Promise<void> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    if (store.photos.some((item) => item.locationId === id)) {
      throw new ApiError(LOCATION_HAS_CHILD_MESSAGE, 409, ResponseCode.CONFLICT, 'LOCATION_HAS_CHILD_DATA');
    }
    store.locations = store.locations.filter((item) => item.id !== id);
    return;
  }
  await lesionsService.deleteLesionLocation({ params: { lesion_location_id: id } });
}

// ---- Photos ----

function byCapturedAt(a: LesionPhoto, b: LesionPhoto): number {
  return new Date(a.capturedAt ?? 0).getTime() - new Date(b.capturedAt ?? 0).getTime();
}

/** Oldest first. */
export async function listPhotos(locationId: string): Promise<LesionPhoto[]> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    return store.photos.filter((item) => item.locationId === locationId).sort(byCapturedAt);
  }
  const list = await lesionsService.getLesionPhotos({ query: { location_id: locationId } });
  return list.map(toPhoto).sort(byCapturedAt);
}

export async function getPhoto(locationId: string, photoId: string): Promise<LesionPhoto> {
  const photos = await listPhotos(locationId);
  const found = photos.find((item) => item.id === photoId);
  if (!found) throw mockNotFound();
  return found;
}

function scoreBody(scores: PhotoScores) {
  return {
    captured_at: toOffsetDateTime(scores.capturedAt),
    progression_stage: scores.stage,
    diem_ngua_nrs: scores.itch,
    diem_dau_nrs: scores.pain,
    diem_bong_rat_nrs: scores.burning,
  };
}

/** Uploads the picture (attachment, purpose LESION_PHOTO) and then records the photo; a failed 2nd step removes the attachment. */
export async function createPhoto(input: NewPhotoInput): Promise<LesionPhoto> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    const created: LesionPhoto = {
      id: mockId(),
      episodeId: input.episodeId,
      locationId: input.locationId,
      attachmentId: mockId(),
      imageUrl: input.uri,
      capturedAt: toOffsetDateTime(input.capturedAt),
      stage: input.stage,
      itch: input.itch,
      pain: input.pain,
      burning: input.burning,
    };
    store.photos.push(created);
    return created;
  }
  const recordId = await getActiveChronicRecordId();
  const form = new FormData();
  // The app's global fetch is expo/fetch, which cannot send React Native's `{ uri, name, type }` part ("Unsupported
  // FormDataPart implementation"). It sends a part that has `bytes()`, so the picked file is read with expo-file-system.
  const file = new File(input.uri);
  form.append('file', {
    name: input.fileName || file.name || 'lesion.jpg',
    type: input.mimeType || 'image/jpeg',
    bytes: () => file.bytes(),
  } as unknown as Blob);
  const attachment = await mediaService.createAttachment({
    query: { record_id: recordId, purpose_category: 'LESION_PHOTO' },
    body: form,
  });
  if (attachment.attachment_id == null) {
    throw new ApiError('Không tải được ảnh lên. Hãy thử lại.');
  }
  const attachmentId = String(attachment.attachment_id);
  try {
    return toPhoto(
      await lesionsService.createLesionPhoto({
        body: {
          attachment_id: attachmentId,
          episode_id: input.episodeId,
          location_id: input.locationId,
          ...scoreBody(input),
        },
      }),
    );
  } catch (error) {
    try {
      await mediaService.deleteAttachment({ params: { attachment_id: attachmentId } });
    } catch {
      // Best effort: the original error is the one to show.
    }
    throw error;
  }
}

export async function updatePhoto(id: string, scores: PhotoScores): Promise<void> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    const index = store.photos.findIndex((item) => item.id === id);
    if (index < 0) throw mockNotFound();
    store.photos[index] = {
      ...store.photos[index],
      capturedAt: toOffsetDateTime(scores.capturedAt),
      stage: scores.stage,
      itch: scores.itch,
      pain: scores.pain,
      burning: scores.burning,
    };
    return;
  }
  await lesionsService.editLesionPhoto({ params: { photo_id: id }, body: scoreBody(scores) });
}

export async function deletePhoto(id: string): Promise<void> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    store.photos = store.photos.filter((item) => item.id !== id);
    return;
  }
  await lesionsService.deleteLesionPhoto({ params: { photo_id: id } });
}
