/**
 * cloud-agent: read container logs through the socket proxy.
 *
 * The log stream is bounded by the policy's maxLogBytes so that a single call
 * cannot exhaust the agent's memory (ADR-0006 resource bounds).
 */

import { SocketProxyClient, createSocketProxyClient } from '../proxy.ts';

export interface ContainerLogsOptions {
  /** Container name (without the leading "/"). */
  name: string;
  /** Optional client override, mostly for tests. */
  client?: SocketProxyClient;
  /** Number of tail lines to read. */
  tail?: number;
  /** Maximum bytes to read from the stream. */
  maxBytes?: number;
}

export interface ContainerLogsResult {
  ok: boolean;
  status: number;
  container: string;
  logs: string;
  truncated: boolean;
}

export async function containerLogs(
  options: ContainerLogsOptions,
): Promise<ContainerLogsResult> {
  const client = options.client ?? createSocketProxyClient();
  const name = options.name.replace(/^\//, '');
  const tail = options.tail ?? 200;
  const maxBytes = options.maxBytes ?? 1024 * 1024;

  const query = `stdout=1&stderr=1&tail=${encodeURIComponent(String(tail))}`;
  const response = await client.request({
    method: 'GET',
    path: `/containers/${encodeURIComponent(name)}/logs?${query}`,
  });

  const raw =
    typeof response.body === 'string'
      ? response.body
      : JSON.stringify(response.body ?? '');

  const truncated = raw.length > maxBytes;
  const logs = truncated ? raw.slice(0, maxBytes) : raw;

  return {
    ok: response.status >= 200 && response.status < 300,
    status: response.status,
    container: name,
    logs,
    truncated,
  };
}

export const logs = containerLogs;
export default containerLogs;
