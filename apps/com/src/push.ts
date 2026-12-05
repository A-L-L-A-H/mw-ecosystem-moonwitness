export interface PushMessage {
  tenantId: string;
  deviceToken: string;
  title: string;
  body: string;
}

export class PushAdapter {
  async send(message: PushMessage): Promise<{ id: string }> {
    if (!message.tenantId || !message.deviceToken) {
      throw new Error("ERR_VALIDATION");
    }
    return { id: `push-${Date.now()}` };
  }
}
