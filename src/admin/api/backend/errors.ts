import { ApiError } from '@/shared/api/client';

// Some backend errors say too little for the form they come from ("Dữ liệu bị trùng hoặc đang được dùng"). The admin modules
// catch them by `errorKey` or `code` and throw a clearer Vietnamese sentence instead; a key that belongs to one form field becomes an
// `AdminFieldError`, which the form shows under that field.

/** An error that belongs to form fields: `fields` maps a field key to its message. */
export class AdminFieldError extends ApiError {
  readonly fields: Record<string, string>;

  constructor(fields: Record<string, string>, message = 'Vui lòng kiểm tra các ô được đánh dấu.', errorKey?: string) {
    super(message, 400, undefined, errorKey);
    this.name = 'AdminFieldError';
    this.fields = fields;
  }
}

export type ErrorTranslation = string | { field: string; message: string };

/**
 * Runs `task`; an `ApiError` whose `errorKey` (or `code`) is in `messages` is thrown again with the Vietnamese text, or as an
 * `AdminFieldError` for the field. Other errors pass through unchanged.
 */
export async function translateErrors<T>(task: Promise<T>, messages: Record<string, ErrorTranslation>): Promise<T> {
  try {
    return await task;
  } catch (error) {
    if (error instanceof ApiError) {
      const translation = (error.errorKey && messages[error.errorKey]) || (error.code && messages[error.code]);
      if (typeof translation === 'string') {
        throw new ApiError(translation, error.status, error.code, error.errorKey);
      }
      if (translation) {
        throw new AdminFieldError({ [translation.field]: translation.message }, translation.message, error.errorKey);
      }
    }
    throw error;
  }
}

/** The field errors of `error`, or `{}`; and the message to show above the buttons when it is not a field error. */
export function splitFormError(error: unknown): { fields: Record<string, string>; message?: string } {
  if (error instanceof AdminFieldError) {
    return { fields: error.fields };
  }
  if (error instanceof Error) {
    return { fields: {}, message: error.message };
  }
  return { fields: {}, message: 'Không lưu được. Thử lại sau.' };
}
