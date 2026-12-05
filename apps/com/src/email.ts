export interface EmailMessage {
  tenantId: string;
  to: string;
  subject: string;
  body: string;
}

export class EmailAdapter {
  async send(message: EmailMessage): Promise<{ id: string }> {
    if (!message.tenantId || !message.to) {
      throw new Error("ERR_VALIDATION");
    }
    return { id: `email-${Date.now()}` };
  }
}
