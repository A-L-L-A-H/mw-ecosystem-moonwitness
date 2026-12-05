export interface SmsMessage {
  tenantId: string;
  to: string;
  body: string;
}

export class SmsAdapter {
  async send(message: SmsMessage): Promise<{ id: string }> {
    if (!message.tenantId || !message.to) {
      throw new Error("ERR_VALIDATION");
    }
    return { id: `sms-${Date.now()}` };
  }
}
