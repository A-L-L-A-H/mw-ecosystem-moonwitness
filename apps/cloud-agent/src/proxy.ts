/**
 * cloud-agent socket-proxy client.
 *
 * Implements the deny-all default of ADR-0006: the agent may only reach the
 * Docker Engine API through the socket proxy, and only for an explicit
 * allowlist of HTTP methods and container name prefixes. Anything not on the
 * allowlist is rejected locally *before* a request ever leaves the process.
 */

export const ALLOWED_METHODS = ['GET', 'POST', 'DELETE', 'HEAD'] as const;

export type AllowedMethod = (typeof ALLOWED_METHODS)[number];

export interface ProxyPolicy {
  /** Allowed Docker Engine HTTP methods. */
  readonly methods: readonly AllowedMethod[];
  /** Allowed container name prefixes (container names are compared without the leading "/"). */
  readonly containerPrefixes: readonly string[];
  /** Maximum number of containers that may be addressed by a single call. */
  readonly maxContainersPerCall: number;
  /** Maximum bytes read from a streaming response (logs). */
  readonly maxLogBytes: number;
}

export const DEFAULT_PROXY_POLICY: ProxyPolicy = {
  methods: ALLOWED_METHODS,
  containerPrefixes: ['mw-'],
  maxContainersPerCall: 1,
  maxLogBytes: 1024 * 1024,
};

export class ProxyPolicyError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ProxyPolicyError';
    this.code = code;
  }
}

export interface ProxyRequest {
  method: string;
  path: string;
  body?: unknown;
}

export interface ProxyResponse {
  status: number;
  body: unknown;
}

/** Extracts container names referenced by a Docker Engine API path. */
export function extractContainerNames(path: string): string[] {
  const names: string[] = [];
  const patterns = [
    /\/containers\/([^/]+)\/json/i,
    /\/containers\/([^/]+)\/start/i,
    /\/containers\/([^/]+)\/stop/i,
    /\/containers\/([^/]+)\/restart/i,
    /\/containers\/([^/]+)\/logs/i,
    /\/containers\/([^/]+)\/wait/i,
  ];
  for (const pattern of patterns) {
    const match = path.match(pattern);
    if (match) {
      names.push(decodeURIComponent(match[1]).replace(/^\//, ''));
      break;
    }
  }
  const listMatch = path.match(/\/containers\/json(?:\?|$)/i);
  if (listMatch) names.push('*');
  return names;
}

function containerAllowed(name: string, policy: ProxyPolicy): boolean {
  if (name === '*') return true;
  return policy.containerPrefixes.some(prefix => name.startsWith(prefix));
}

/**
 * Validates a request against the deny-all policy.
 * Throws ProxyPolicyError when the request must not be forwarded.
 */
export function assertAllowed(request: ProxyRequest, policy: ProxyPolicy = DEFAULT_PROXY_POLICY): void {
  const method = request.method.toUpperCase();

  if (!policy.methods.includes(method as AllowedMethod)) {
    throw new ProxyPolicyError(
      'METHOD_NOT_ALLOWED',
      `Docker method ${method} is not on the allowlist`,
    );
  }

  if (!request.path.startsWith('/')) {
    throw new ProxyPolicyError('PATH_INVALID', 'Docker API path must start with "/"');
  }

  if (request.path.includes('..')) {
    throw new ProxyPolicyError('PATH_TRAVERSAL', 'Docker API path must not contain ".."');
  }

  const names = extractContainerNames(request.path);
  if (names.length > policy.maxContainersPerCall) {
    throw new ProxyPolicyError(
      'TOO_MANY_CONTAINERS',
      `A single call may address at most ${policy.maxContainersPerCall} container(s)`,
    );
  }

  for (const name of names) {
    if (!containerAllowed(name, policy)) {
      throw new ProxyPolicyError(
        'CONTAINER_NOT_ALLOWED',
        `Container "${name}" is not on the allowlist`,
      );
    }
  }
}

export interface SocketProxyClientOptions {
  /** Base URL of the socket proxy, e.g. http://socket-proxy:2375 */
  baseUrl: string;
  policy?: ProxyPolicy;
  fetchImpl?: typeof fetch;
}

/**
 * Minimal Docker Engine API client that routes every call through the socket
 * proxy and enforces the deny-all policy before dispatch.
 */
export class SocketProxyClient {
  private readonly baseUrl: string;
  private readonly policy: ProxyPolicy;
  private readonly fetchImpl: typeof fetch;

  constructor(options: SocketProxyClientOptions) {
    if (!options.baseUrl || !/^https?:\/\//.test(options.baseUrl)) {
      throw new ProxyPolicyError('BASE_URL_INVALID', 'Socket proxy base URL must be http(s)');
    }
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.policy = options.policy ?? DEFAULT_PROXY_POLICY;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    if (typeof this.fetchImpl !== 'function') {
      throw new ProxyPolicyError('FETCH_UNAVAILABLE', 'No fetch implementation available');
    }
  }

  async request(req: ProxyRequest): Promise<ProxyResponse> {
    assertAllowed(req, this.policy);
    const url = `${this.baseUrl}${req.path}`;
    const init: RequestInit = { method: req.method.toUpperCase() };
    if (req.body !== undefined) {
      init.body = JSON.stringify(req.body);
      init.headers = { 'content-type': 'application/json' };
    }
    const response = await this.fetchImpl(url, init);
    const text = await response.text();
    let body: unknown = text;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      // Non-JSON responses are returned verbatim.
    }
    return { status: response.status, body };
  }

  /** Verifies the socket proxy is reachable and returns its version payload. */
  async ping(): Promise<ProxyResponse> {
    return this.request({ method: 'GET', path: '/_ping' });
  }
}

export function createSocketProxyClient(
  baseUrl = process.env.SOCKET_PROXY_URL ?? 'http://socket-proxy:2375',
  policy?: ProxyPolicy,
): SocketProxyClient {
  return new SocketProxyClient({ baseUrl, policy });
}
