import { ApiError, getApiBaseUrl, request } from '@/shared/api/client';
import { getRecord } from '@/doctor/api/records';

// ASSUMPTION (blocker B2): the backend contract is not published yet. The paths (/lab-catalog, /records/<id>/lab-orders,
// /records/<id>/photos, ...) and the field names below follow the BS-37..BS-40 design and its sample data. Replace them
// when BE delivers OpenAPI.

export type LabGroup = 'special' | 'routine' | 'imaging';

/** One test the doctor can order (BS-37). */
export type LabCatalogItem = {
  id: string;
  name: string;
  group: LabGroup;
  /** "Đặc biệt", "Thường quy" or "Chẩn đoán hình ảnh". */
  groupLabel: string;
};

export type LabOrderStatus = 'resulted' | 'pending';
/** Colour of the flag line of a result: normal is green, abnormal is red, a note is grey. */
export type LabFlagTone = 'normal' | 'abnormal' | 'note';

/** One ordered test of a record, with its result when the lab has one (BS-38). */
export type LabOrder = {
  id: string;
  catalogId: string;
  name: string;
  status: LabOrderStatus;
  valueText: string;
  flagLabel: string;
  flagTone: LabFlagTone;
  /** "10:05"; empty while the result is pending. */
  resultAt?: string;
};

/** A value that comes from the hospital system (BS-38 "CHỈ SỐ TỪ HIS"). */
export type LabHisValue = {
  name: string;
  value: string;
  unit: string;
  /** "Cao"; empty when the value is in range. */
  flag?: string;
};

export type LabOrdersResult = {
  source: 'mock' | 'http';
  /** ISO 8601 date-time of the first order; missing while the record has none. */
  orderedAt?: string;
  orders: LabOrder[];
  hisValues: LabHisValue[];
  /** "09:20" of "CHỈ SỐ TỪ HIS · 09:20". */
  hisSyncedAt?: string;
};

export type PhotoSource = 'patient' | 'doctor';
export type PhotoStatus = 'ready' | 'uploading' | 'failed';

/** One photo of a record (BS-39 grid, BS-40 detail). */
export type Photo = {
  id: string;
  caption: string;
  source: PhotoSource;
  /** "08:40" of "BN gửi 08:40". */
  sentAt: string;
  status: PhotoStatus;
  /** 0-100 while `uploading`. */
  progress?: number;
  /** Number of upload attempts while `failed` ("lần 3/3"). */
  attempt?: number;
  /** Local or remote image; a sample photo has none and the screens draw a striped placeholder. */
  uri?: string;
  /** "B2.2 · Ảnh sẩn phù". */
  linkedField: string;
  /** "14/09/2026 · Mốc đỉnh · 8/10". */
  lesionEpisode: string;
};

/** What the picker hands over: the subset of `ImagePickerAsset` this module needs. */
export type PhotoAsset = {
  uri: string;
  fileName?: string | null;
  fileSize?: number;
  mimeType?: string;
};

/** `ApiError` only carries message and status; the attachment screens also show the trace ID. */
export class AttachmentsApiError extends ApiError {
  readonly traceId?: string;

  constructor(message: string, status: number, details: { traceId?: string } = {}) {
    super(message, status);
    this.name = 'AttachmentsApiError';
    this.traceId = details.traceId;
  }
}

/** Mock scenarios, picked from the dev screen `/dev/attachments`. They only affect the mock branch. */
export type AttachmentsScenario = 'normal' | 'error' | 'uploadError';

/** BS-39 says "tối đa 10 MB mỗi ảnh". */
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/heic', 'image/heif'];
/** Pause between two progress reports of a mock upload. */
const UPLOAD_STEP_MS = 300;

const LAB_CATALOG: LabCatalogItem[] = [
  { id: 'asst', name: 'Test huyết thanh tự thân (ASST)', group: 'special', groupLabel: 'Đặc biệt' },
  { id: 'bat', name: 'BAT (hoạt hoá basophil)', group: 'special', groupLabel: 'Đặc biệt' },
  { id: 'ige-tpo', name: 'IgE kháng TPO', group: 'special', groupLabel: 'Đặc biệt' },
  { id: 'ige-il24', name: 'IgE kháng IL-24', group: 'special', groupLabel: 'Đặc biệt' },
  { id: 'cbc', name: 'Công thức máu (WBC, EO, BA)', group: 'routine', groupLabel: 'Thường quy' },
  { id: 'crp-esr', name: 'CRP, máu lắng 1h/2h', group: 'routine', groupLabel: 'Thường quy' },
  { id: 'thyroid', name: 'FT3, FT4, TSH', group: 'routine', groupLabel: 'Thường quy' },
  { id: 'anti-tpo', name: 'Anti-TPO định lượng', group: 'routine', groupLabel: 'Thường quy' },
  { id: 'ana', name: 'ANA Hep2', group: 'routine', groupLabel: 'Thường quy' },
  { id: 'thyroid-us', name: 'Siêu âm tuyến giáp', group: 'imaging', groupLabel: 'Chẩn đoán hình ảnh' },
];

type RecordAttachments = {
  orderedAt?: string;
  orders: LabOrder[];
  hisValues: LabHisValue[];
  hisSyncedAt?: string;
  photos: Photo[];
};

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function clock(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** ISO date-time for today at HH:mm on this device, so the mock always reads "today". */
function todayAt(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

const LINKED_FIELD = 'B2.2 · Ảnh sẩn phù';
const LESION_EPISODE = '14/09/2026 · Mốc đỉnh · 8/10';

// Fictional data only: the sample of the BS-37..BS-40 design.
function createSampleAttachments(): RecordAttachments {
  const photo = (id: string, caption: string, source: PhotoSource, sentAt: string, extra: Partial<Photo> = {}): Photo => ({
    id,
    caption,
    source,
    sentAt,
    status: 'ready',
    linkedField: LINKED_FIELD,
    lesionEpisode: LESION_EPISODE,
    ...extra,
  });

  return {
    orderedAt: todayAt('08:50'),
    orders: [
      {
        id: 'lo-1',
        catalogId: 'thyroid',
        name: 'FT3, FT4, TSH',
        status: 'resulted',
        valueText: 'TSH 2,1 μU/mL · FT4 15 pmol/L',
        flagLabel: 'Bình thường',
        flagTone: 'normal',
        resultAt: '10:05',
      },
      {
        id: 'lo-2',
        catalogId: 'ige-tpo',
        name: 'IgE kháng TPO',
        status: 'resulted',
        valueText: 'Dương tính',
        flagLabel: 'Bất thường',
        flagTone: 'abnormal',
        resultAt: '10:12',
      },
      {
        id: 'lo-3',
        catalogId: 'asst',
        name: 'Test huyết thanh tự thân (ASST)',
        status: 'pending',
        valueText: 'Chưa có kết quả',
        flagLabel: 'Dự kiến sau 30 phút đọc test',
        flagTone: 'note',
      },
      {
        id: 'lo-4',
        catalogId: 'bat',
        name: 'BAT (hoạt hoá basophil)',
        status: 'pending',
        valueText: 'Chưa có kết quả',
        flagLabel: 'Gửi mẫu ngoài · 3–5 ngày',
        flagTone: 'note',
      },
    ],
    hisValues: [
      { name: 'WBC', value: '7,2', unit: 'G/L' },
      { name: 'EO', value: '0,45', unit: 'G/L' },
      { name: 'CRP', value: '12', unit: 'mg/L', flag: 'Cao' },
      { name: 'IgE toàn phần', value: '310', unit: 'IU/mL', flag: 'Cao' },
      { name: 'TSH', value: '2,1', unit: 'μU/mL' },
    ],
    hisSyncedAt: '09:20',
    photos: [
      photo('ph-1', 'Cẳng tay trái', 'patient', '08:40'),
      photo('ph-2', 'Mi mắt phải', 'patient', '08:41'),
      photo('ph-3', 'Lưng', 'patient', '08:42'),
      photo('ph-4', 'Da vẽ nổi', 'doctor', '09:30'),
      photo('ph-5', 'Ảnh mới', 'doctor', '09:41', { status: 'uploading', progress: 64 }),
      photo('ph-6', 'Ảnh mới', 'doctor', '09:41', { status: 'failed', attempt: 3 }),
    ],
  };
}

function createMockState(): Record<string, RecordAttachments> {
  return {
    'HS-2026-00412': createSampleAttachments(),
    'HS-2026-00301': createSampleAttachments(),
  };
}

// Mock state lives in memory: an order sent or a photo added must still be there when the screen is opened again.
let mockState = createMockState();
let mockScenario: AttachmentsScenario = 'normal';
let nextOrderNumber = 100;
let nextPhotoNumber = 100;

export function setAttachmentsScenario(scenario: AttachmentsScenario): void {
  mockScenario = scenario;
}

export function getAttachmentsScenario(): AttachmentsScenario {
  return mockScenario;
}

/** Back to the sample data and the 'normal' scenario. */
export function resetAttachmentsMock(): void {
  mockState = createMockState();
  mockScenario = 'normal';
  nextOrderNumber = 100;
  nextPhotoNumber = 100;
}

function failIfErrorScenario(): void {
  if (mockScenario === 'error') {
    throw new AttachmentsApiError('Máy chủ trả lỗi 503.', 503, { traceId: 'd41f-7b20' });
  }
}

/** A record that exists in `records.ts` but has no sample data starts with nothing ordered and no photo. */
function attachmentsOf(recordId: string): RecordAttachments {
  if (!mockState[recordId]) {
    mockState[recordId] = { orders: [], hisValues: [], photos: [] };
  }
  return mockState[recordId];
}

/** Throws the 404 of `getRecord` for a record that does not exist; the mock reads `records.ts`, it never changes it. */
async function requireRecord(recordId: string): Promise<RecordAttachments> {
  await getRecord(recordId);
  return attachmentsOf(recordId);
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/** Tests the doctor can order (BS-37), in the design's order. */
export async function listLabCatalog(): Promise<LabCatalogItem[]> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    return LAB_CATALOG.map((item) => ({ ...item }));
  }

  return request<LabCatalogItem[]>('/lab-catalog');
}

/** Orders, results and HIS values of a record (BS-38). Throws an `ApiError` with status 404 for an unknown record. */
export async function getLabOrders(recordId: string): Promise<LabOrdersResult> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    const state = await requireRecord(recordId);
    return {
      source: 'mock',
      orderedAt: state.orderedAt,
      orders: state.orders.map((order) => ({ ...order })),
      hisValues: state.hisValues.map((value) => ({ ...value })),
      hisSyncedAt: state.hisSyncedAt,
    };
  }

  const result = await request<Omit<LabOrdersResult, 'source'>>(`/records/${encodeURIComponent(recordId)}/lab-orders`);
  return { ...result, source: 'http' };
}

/**
 * Orders tests for a record (BS-37 "Gửi n chỉ định") and returns all its orders. Throws an `ApiError` with status 422
 * for an empty list or a test that is not in the catalogue, and 409 for a test already ordered for this record.
 */
export async function submitLabOrders(recordId: string, catalogIds: string[]): Promise<LabOrder[]> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    const state = await requireRecord(recordId);
    const ids = [...new Set(catalogIds)];
    if (ids.length === 0) {
      throw new ApiError('Chưa chọn xét nghiệm nào.', 422);
    }
    const items = ids.map((id) => LAB_CATALOG.find((candidate) => candidate.id === id));
    if (items.some((item) => !item)) {
      throw new ApiError('Có xét nghiệm không có trong danh mục.', 422);
    }
    if (ids.some((id) => state.orders.some((order) => order.catalogId === id))) {
      throw new ApiError('Có xét nghiệm đã được chỉ định cho bệnh án này.', 409);
    }

    for (const item of items as LabCatalogItem[]) {
      nextOrderNumber += 1;
      state.orders.push({
        id: `lo-${nextOrderNumber}`,
        catalogId: item.id,
        name: item.name,
        status: 'pending',
        valueText: 'Chưa có kết quả',
        // Copy drafted by the agent: the design only draws the notes of the two special tests of its sample.
        flagLabel: item.group === 'special' ? 'Dự kiến sau 30 phút đọc test' : 'Chờ khoa Xét nghiệm nhận mẫu',
        flagTone: 'note',
      });
    }
    state.orderedAt ??= new Date().toISOString();
    return state.orders.map((order) => ({ ...order }));
  }

  return request<LabOrder[]>(`/records/${encodeURIComponent(recordId)}/lab-orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ catalogIds }),
  });
}

/** Photos of a record in the order of the BS-39 grid. */
export async function listPhotos(recordId: string): Promise<Photo[]> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    const state = await requireRecord(recordId);
    return state.photos.map((photo) => ({ ...photo }));
  }

  return request<Photo[]>(`/records/${encodeURIComponent(recordId)}/photos`);
}

/** One photo (BS-40). Throws an `ApiError` with status 404 for an unknown photo. */
export async function getPhoto(recordId: string, photoId: string): Promise<Photo> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    const state = await requireRecord(recordId);
    const found = state.photos.find((photo) => photo.id === photoId);
    if (!found) {
      throw new ApiError('Không tìm thấy ảnh.', 404);
    }
    return { ...found };
  }

  return request<Photo>(`/records/${encodeURIComponent(recordId)}/photos/${encodeURIComponent(photoId)}`);
}

/**
 * Adds a photo the doctor took or picked (BS-39). The mock reports 0, 25, 64 and 100 % through `onProgress`.
 * Throws an `ApiError` with status 413 for a file over 10 MB and 415 for a format other than JPG, PNG or HEIC; a file
 * without a known type is accepted. In the 'uploadError' scenario the upload stops at 64 %, the photo is kept as
 * `failed` and the call throws a 503.
 */
export async function uploadPhoto(
  recordId: string,
  asset: PhotoAsset,
  onProgress?: (percent: number) => void,
): Promise<Photo> {
  if (asset.fileSize !== undefined && asset.fileSize > MAX_PHOTO_BYTES) {
    throw new ApiError('Ảnh lớn hơn 10 MB.', 413);
  }
  if (asset.mimeType && !ALLOWED_MIME_TYPES.includes(asset.mimeType.toLowerCase())) {
    throw new ApiError('Chỉ nhận ảnh JPG, PNG hoặc HEIC.', 415);
  }

  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    const state = await requireRecord(recordId);
    nextPhotoNumber += 1;
    const created: Photo = {
      id: `ph-${nextPhotoNumber}`,
      caption: 'Ảnh mới',
      source: 'doctor',
      sentAt: clock(new Date()),
      status: 'ready',
      uri: asset.uri,
      linkedField: LINKED_FIELD,
      lesionEpisode: LESION_EPISODE,
    };

    for (const percent of [0, 25, 64]) {
      onProgress?.(percent);
      await wait(UPLOAD_STEP_MS);
    }
    if (mockScenario === 'uploadError') {
      state.photos.push({ ...created, status: 'failed', attempt: 1 });
      throw new AttachmentsApiError('Lỗi mạng.', 503, { traceId: 'd41f-7b21' });
    }
    onProgress?.(100);
    state.photos.push(created);
    return { ...created };
  }

  // `request` hands `init` to `fetch` as it is, so a `FormData` body works; React Native sets the multipart boundary.
  onProgress?.(0);
  const form = new FormData();
  form.append('file', {
    uri: asset.uri,
    name: asset.fileName ?? 'photo.jpg',
    type: asset.mimeType ?? 'image/jpeg',
  } as unknown as Blob);
  const created = await request<Photo>(`/records/${encodeURIComponent(recordId)}/photos`, { method: 'POST', body: form });
  onProgress?.(100);
  return created;
}

/**
 * Tries again to upload a photo that failed (BS-39 "Thử lại"). Throws an `ApiError` with status 404 for an unknown
 * photo and 409 for one that has not failed. In the 'uploadError' scenario it fails again and counts the attempt (at most 3).
 */
export async function retryPhoto(recordId: string, photoId: string): Promise<Photo> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    const state = await requireRecord(recordId);
    const found = state.photos.find((photo) => photo.id === photoId);
    if (!found) {
      throw new ApiError('Không tìm thấy ảnh.', 404);
    }
    if (found.status !== 'failed') {
      throw new ApiError('Ảnh này không ở trạng thái lỗi.', 409);
    }

    await wait(UPLOAD_STEP_MS);
    if (mockScenario === 'uploadError') {
      found.attempt = Math.min((found.attempt ?? 0) + 1, 3);
      throw new AttachmentsApiError('Lỗi mạng.', 503, { traceId: 'd41f-7b22' });
    }
    found.status = 'ready';
    delete found.attempt;
    delete found.progress;
    return { ...found };
  }

  return request<Photo>(
    `/records/${encodeURIComponent(recordId)}/photos/${encodeURIComponent(photoId)}/retry`,
    { method: 'POST' },
  );
}
