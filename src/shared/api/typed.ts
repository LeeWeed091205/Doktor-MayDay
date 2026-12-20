import { ApiError, request, type RequestOptions } from '@/shared/api/client';
import { onlyConflictOf } from '@/shared/api/conflicts';
import type { ApiPaths } from '@/shared/api/generated/schema';
import { ResponseCode, responseMessage } from '@/shared/api/response-codes';

/**
 * Typed access to the backend, checked against its own contract: `ApiPaths` is generated from the OpenAPI document of
 * the backend (`npm run api:fetch && npm run api:types`). Calling a path or method the backend does not have, leaving
 * out a path parameter or sending a wrong body is a `tsc` error, and a contract change shows up as one after
 * regenerating.
 *
 * Screens do not call this: they call the role modules (`src/doctor/api`, `src/patient/api`, `src/admin/api`), which keep
 * the mock fallback and map these snake_case types to the app's own. Those modules call `src/shared/api/services`.
 */

export type ApiMethod = 'get' | 'post' | 'put' | 'patch' | 'delete';
export type ApiPath = keyof ApiPaths;

/** The paths that have `method`. */
export type PathFor<M extends ApiMethod> = {
  [P in ApiPath]: M extends keyof ApiPaths[P] ? P : never;
}[ApiPath];

type Operation<P extends ApiPath, M extends ApiMethod> = M extends keyof ApiPaths[P] ? ApiPaths[P][M] : never;

/** `data` of the BaseResponse envelope of `method path`. */
export type ApiData<P extends ApiPath, M extends ApiMethod> = Operation<P, M> extends { data: infer D } ? D : never;
/** Body of `method path`. */
export type ApiBody<P extends ApiPath, M extends ApiMethod> = Operation<P, M> extends { body?: infer B } ? B : never;
/** Query parameters of `method path`. */
export type ApiQuery<P extends ApiPath, M extends ApiMethod> =
  Operation<P, M> extends { query?: infer Q } ? Q : never;
/** Path parameters of `method path`, such as `{ user_id: number }`. */
export type ApiParams<P extends ApiPath, M extends ApiMethod> =
  Operation<P, M> extends { params: infer A } ? A : never;

/** What a call takes besides path and method: the parts the operation has, required when the contract says so. */
export type ApiArgs<P extends ApiPath, M extends ApiMethod> = Omit<Operation<P, M>, 'data'>;

/** Options of the client that make sense per call. */
export type CallOptions = Pick<RequestOptions, 'anonymous' | 'silentExpiry' | 'signal' | 'headers'>;

// Optional when nothing in the arguments is required, so `call('get', '/profile/person')` needs no `{}`.
type ArgsTuple<P extends ApiPath, M extends ApiMethod> =
  object extends ApiArgs<P, M>
    ? [args?: ApiArgs<P, M>, options?: CallOptions]
    : [args: ApiArgs<P, M>, options?: CallOptions];

function fillPath(path: string, params: Record<string, unknown> | undefined): string {
  return path.replace(/\{([^}]+)\}/g, (_, name: string) => {
    const value = params?.[name];
    if (value === undefined || value === null || value === '') {
      throw new Error(`Missing path parameter "${name}" for ${path}`);
    }
    return encodeURIComponent(String(value));
  });
}

/** Names a conflict when the endpoint can answer only one, and replaces the generic sentence by that error's own. */
function named(error: unknown, method: string, path: string): unknown {
  if (!(error instanceof ApiError) || error.code !== ResponseCode.CONFLICT || error.errorKey !== undefined) {
    return error;
  }
  const conflict = onlyConflictOf(method, path);
  if (!conflict) {
    return error;
  }
  const generic = error.message === responseMessage(ResponseCode.CONFLICT, undefined);
  return new ApiError(generic ? conflict.message : error.message, error.status, error.code, conflict.key);
}

/** Calls `method path` of the backend and returns `data` of its envelope. Errors are `ApiError`, as with `request`. */
export function call<M extends ApiMethod, P extends PathFor<M>>(
  method: M,
  path: P,
  ...[args, options]: ArgsTuple<P, M>
): Promise<ApiData<P, M>> {
  const { params, query, body } = (args ?? {}) as {
    params?: Record<string, unknown>;
    query?: RequestOptions['query'];
    body?: unknown;
  };
  return request<ApiData<P, M>>(fillPath(path, params), {
    ...options,
    method: method.toUpperCase(),
    query,
    body,
  }).catch((error: unknown) => {
    throw named(error, method, path);
  });
}
