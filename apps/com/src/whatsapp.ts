export interface WhatsAppMessage {
  tenantId: string;
  to: string;
  body: string;
}

export class WhatsAppAdapter {
  async send(message: WhatsAppMessage): Promise<{ id: string }> {
    if (!message.tenantId || !message.to) {
      throw new Error("ERR_VALIDATION");
    }
    return { id: `whatsapp-${Date.now()}` };
  }
}
