import type { RequestLogDetail as RequestLogDetailDto, RequestLogSummary } from '@/shared/api/generated/schema';
import * as requestLogService from '@/shared/api/services/request-log';

// The requests the backend answered, as it keeps them in Redis for a short while (`/admin/request-logs`, ADMIN only). They
// back "Nhật ký hệ thống" when the app talks to the backend: the backend has no audit log (who changed what), only this.

export const REQUEST_LOG_METHODS = ['GET', 'POST', 'PUT', 'DELETE'] as const;
export type RequestLogMethod = (typeof REQUEST_LOG_METHODS)[number];

export const REQUEST_LOG_PAGE_SIZE = 30;

export type RequestLogFilter = {
  /** Part of the path, e.g. "medical-records". */
  path: string;
  method?: RequestLogMethod;
  errorsOnly: boolean;
};

export const DEFAULT_REQUEST_LOG_FILTER: RequestLogFilter = { path: '', errorsOnly: false };

export type RequestLog = {
  id: string;
  /** ISO date-time. */
  timestamp: string;
  method: string;
  path: string;
  query: string;
  /** HTTP status, or null when the backend did not record it. */
  status: number | null;
  /** The `code` of the answer ("1000", "1003"...), or ''. */
  responseCode: string;
  durationMs: number | null;
  userId: string;
  role: string;
  clientIp: string;
  errorType: string;
  errorMessage: string;
};

export type RequestLogDetail = RequestLog & {
  requestHeaders: { name: string; value: string }[];
  requestContentType: string;
  requestBody: string;
  responseContentType: string;
  responseBody: string;
  stackTrace: string;
};

export type RequestLogStats = {
  total: number;
  success: number;
  clientErrors: number;
  serverErrors: number;
  averageDurationMs: number;
  topFailingPaths: { path: string; count: number }[];
};

export type RequestLogPage = {
  items: RequestLog[];
  page: number;
  hasMore: boolean;
  total: number;
};

/** Fields the backend leaves empty come as `null`, so they are compared with `== null`. */
function toLog(dto: RequestLogSummary | undefined): RequestLog {
  return {
    id: dto?.id ?? '',
    timestamp: dto?.timestamp ?? '',
    method: dto?.method ?? '',
    path: dto?.path ?? '',
    query: dto?.query ?? '',
    status: dto?.status ?? null,
    responseCode: dto?.response_code ?? '',
    durationMs: dto?.duration_ms ?? null,
    userId: dto?.user_id == null ? '' : String(dto.user_id),
    role: dto?.role ?? '',
    clientIp: dto?.client_ip ?? '',
    errorType: dto?.error_type ?? '',
    errorMessage: dto?.error_message ?? '',
  };
}

/** GET /admin/request-logs, newest first. `page` counts from 1, as the backend takes it. */
export async function listRequestLogs(filter: RequestLogFilter, page: number): Promise<RequestLogPage> {
  const path = filter.path.trim();
  const data = await requestLogService.list({
    query: {
      path: path || undefined,
      method: filter.method,
      errors_only: filter.errorsOnly || undefined,
      page,
      page_size: REQUEST_LOG_PAGE_SIZE,
    },
  });
  const totalPages = data.total_pages ?? 0;
  return {
    items: (data.items ?? []).map(toLog),
    page,
    hasMore: page < totalPages,
    total: data.total_items ?? 0,
  };
}

/** GET /admin/request-logs/{log_id}. A log that expired answers 404 (code 1004). */
export async function getRequestLog(id: string): Promise<RequestLogDetail> {
  const dto: RequestLogDetailDto = await requestLogService.detail({ params: { log_id: id } });
  return {
    ...toLog(dto.summary),
    id: dto.summary?.id ?? id,
    requestHeaders: Object.entries(dto.request_headers ?? {}).map(([name, value]) => ({ name, value })),
    requestContentType: dto.request_content_type ?? '',
    requestBody: dto.request_body ?? '',
    responseContentType: dto.response_content_type ?? '',
    responseBody: dto.response_body ?? '',
    stackTrace: dto.stack_trace ?? '',
  };
}

/** GET /admin/request-logs/stats: totals over every log the backend still keeps. */
export async function getRequestLogStats(): Promise<RequestLogStats> {
  const dto = await requestLogService.stats();
  return {
    total: dto.total ?? 0,
    success: dto.success ?? 0,
    clientErrors: dto.client_errors ?? 0,
    serverErrors: dto.server_errors ?? 0,
    averageDurationMs: dto.average_duration_ms ?? 0,
    topFailingPaths: (dto.top_failing_paths ?? []).map((item) => ({ path: item.path ?? '', count: item.count ?? 0 })),
  };
}

/** DELETE /admin/request-logs: removes every log. */
export async function clearRequestLogs(): Promise<void> {
  await requestLogService.clear();
}
