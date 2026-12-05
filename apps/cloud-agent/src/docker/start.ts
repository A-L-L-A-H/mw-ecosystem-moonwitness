/**
 * cloud-agent: start a container through the socket proxy.
 *
 * Only containers on the allowlist may be started (ADR-0006). The container
 * name is validated by the proxy client before any request is dispatched.
 */

import { SocketProxyClient, createSocketProxyClient } from '../proxy.ts';

export interface StartContainerOptions {
  /** Container name (without the leading "/"). */
  name: string;
  /** Optional client override, mostly for tests. */
  client?: SocketProxyClient;
  /** Optional timeout in milliseconds (default 30s). */
  timeoutMs?: number;
}

export interface DockerOperationResult {
  ok: boolean;
  status: number;
  container: string;
  message: string;
}

export async function startContainer(
  options: StartContainerOptions,
): Promise<DockerOperationResult> {
  const client = options.client ?? createSocketProxyClient();
  const name = options.name.replace(/^\//, '');

  const response = await client.request({
    method: 'POST',
    path: `/containers/${encodeURIComponent(name)}/start`,
  });

  return {
    ok: response.status >= 200 && response.status < 300,
    status: response.status,
    container: name,
    message:
      response.status >= 200 && response.status < 300
        ? `Container ${name} started`
        : `Failed to start ${name}: HTTP ${response.status}`,
  };
}

export const start = startContainer;
export default startContainer;
