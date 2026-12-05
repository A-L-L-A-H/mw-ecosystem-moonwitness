/**
 * cloud-agent: restart a container through the socket proxy.
 *
 * Only containers on the allowlist may be restarted (ADR-0006). The container
 * name is validated by the proxy client before any request is dispatched.
 */

import { SocketProxyClient, createSocketProxyClient } from '../proxy.ts';

export interface RestartContainerOptions {
  /** Container name (without the leading "/"). */
  name: string;
  /** Optional client override, mostly for tests. */
  client?: SocketProxyClient;
  /** Seconds to wait before sending SIGKILL. */
  timeoutSeconds?: number;
}

export interface DockerOperationResult {
  ok: boolean;
  status: number;
  container: string;
  message: string;
}

export async function restartContainer(
  options: RestartContainerOptions,
): Promise<DockerOperationResult> {
  const client = options.client ?? createSocketProxyClient();
  const name = options.name.replace(/^\//, '');
  const timeout = options.timeoutSeconds ?? 30;

  const query = `t=${encodeURIComponent(String(timeout))}`;
  const response = await client.request({
    method: 'POST',
    path: `/containers/${encodeURIComponent(name)}/restart?${query}`,
  });

  return {
    ok: response.status >= 200 && response.status < 300,
    status: response.status,
    container: name,
    message:
      response.status >= 200 && response.status < 300
        ? `Container ${name} restarted`
        : `Failed to restart ${name}: HTTP ${response.status}`,
  };
}

export const restart = restartContainer;
export default restartContainer;
