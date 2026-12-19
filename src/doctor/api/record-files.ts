import { File as FileSystemFile } from 'expo-file-system';

import { ApiError } from '@/shared/api/client';
import type { AttachmentResponse } from '@/shared/api/generated/schema';
import * as mediaService from '@/shared/api/services/media';

// Files of a medical record (MEDIA_*_ATTACHMENT), for the "Tệp" tab of D3 (D8, task 3.9). Backend only: the old
// attachments.ts keeps the mock photo screens of the old record flow.

/** The backend refuses a file over 5 MB (AttachmentServiceImpl), below its 10 MB multipart limit. */
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

/** The backend stores at most 100 characters of purpose. */
export const PURPOSE_MAX = 100;

export type RecordFile = {
  id: string;
  name: string;
  /** A short-lived signed link: read it again from the list rather than keeping it. '' when the backend sent none. */
  url: string;
  isImage: boolean;
  /** Bytes, or null. */
  size: number | null;
  purpose: string;
  description: string;
  /** ISO moment, or ''. */
  createdAt: string;
};

function toRecordFile(dto: AttachmentResponse): RecordFile {
  const format = (dto.media_type ?? dto.file_format ?? '').toLowerCase();
  return {
    id: String(dto.attachment_id ?? ''),
    name: dto.original_file_name ?? 'Tệp',
    url: dto.file_url ?? '',
    isImage: format.startsWith('image') || ['jpg', 'jpeg', 'png', 'heic', 'webp'].includes(format),
    size: dto.file_size_bytes ?? null,
    purpose: dto.purpose_category ?? '',
    description: dto.file_description ?? '',
    createdAt: dto.created_at ?? '',
  };
}

/** The files of the record, newest first. */
export async function listRecordFiles(recordId: string): Promise<RecordFile[]> {
  const list = await mediaService.getAttachments({ query: { record_id: recordId } });
  return (list ?? []).map(toRecordFile).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** What the picker hands over: the part of `ImagePickerAsset` the upload needs. */
export type PickedFile = {
  uri: string;
  fileName?: string | null;
  fileSize?: number;
  mimeType?: string;
  /** On web only: the browser's own file (`ImagePickerAsset.file`). */
  webFile?: Blob;
};

/**
 * Uploads one photo to the record and resolves to the id of the new attachment. The file goes in the multipart field `file`; the record, purpose and description go
 * in the query. A file known to be over 5 MB is refused here, before it is sent.
 */
export async function uploadRecordFile(recordId: string, file: PickedFile, purpose: string, description: string): Promise<number> {
  if (file.fileSize !== undefined && file.fileSize > MAX_FILE_BYTES) {
    throw new ApiError('Ảnh lớn hơn 5 MB. Chọn ảnh nhỏ hơn.', 413);
  }
  const name = file.fileName || 'photo.jpg';
  const form = new FormData();
  if (file.webFile) {
    form.append('file', file.webFile, name);
  } else {
    // The app's global fetch is expo/fetch, which cannot send React Native's `{ uri, name, type }` part ("Unsupported
    // FormDataPart implementation"). It sends a part that has `bytes()`, so the file is read with expo-file-system, as
    // src/patient/api/lesions.ts does.
    const picked = new FileSystemFile(file.uri);
    form.append('file', {
      name,
      type: file.mimeType || 'image/jpeg',
      bytes: () => picked.bytes(),
    } as unknown as Blob);
  }
  const trimmedPurpose = purpose.trim();
  const trimmedDescription = description.trim();
  const created = await mediaService.createAttachment({
    query: {
      record_id: recordId,
      ...(trimmedPurpose === '' ? {} : { purpose_category: trimmedPurpose }),
      ...(trimmedDescription === '' ? {} : { file_description: trimmedDescription }),
    },
    body: form,
  });
  return created.attachment_id ?? 0;
}

/** A file still linked elsewhere (e.g. to a lesion photo) is refused with ATTACHMENT_IN_USE. */
export async function deleteRecordFile(id: string): Promise<void> {
  await mediaService.deleteAttachment({ params: { attachment_id: id } });
}
