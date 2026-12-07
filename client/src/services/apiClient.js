const DEFAULT_TIMEOUT_MS = 15000;

const resolveBaseUrl = () => {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (configured && configured.trim()) {
    return configured.trim().replace(/\/+$/, '');
  }
  return '/api';
};

export const API_BASE_URL = resolveBaseUrl();

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(endpoint, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    timeoutMs = DEFAULT_TIMEOUT_MS,
    signal: externalSignal,
  } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(new Error('REQUEST_TIMEOUT')), timeoutMs);

  const onExternalAbort = () => controller.abort(externalSignal?.reason);
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      throw new ApiError('Request was cancelled', { code: 'REQUEST_CANCELLED' });
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  let payload = body;
  if (body !== undefined && !(body instanceof FormData) && typeof body === 'object') {
    requestHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  try {
    const response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: payload,
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const parsedBody = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      const errorPayload = isJson && parsedBody?.error ? parsedBody.error : {};
      throw new ApiError(
        errorPayload.message || `Request failed with status ${response.status}`,
        {
          status: response.status,
          code: errorPayload.code || 'HTTP_ERROR',
          details: errorPayload.details || null,
        }
      );
    }

    return parsedBody;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error?.name === 'AbortError' || controller.signal.aborted) {
      const isTimeout = controller.signal.reason?.message === 'REQUEST_TIMEOUT';
      throw new ApiError(
        isTimeout ? 'Request timed out while waiting for the server' : 'Request was cancelled',
        { code: isTimeout ? 'REQUEST_TIMEOUT' : 'REQUEST_CANCELLED' }
      );
    }
    throw new ApiError('Unable to reach the backend API server', {
      code: 'NETWORK_ERROR',
    });
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}
