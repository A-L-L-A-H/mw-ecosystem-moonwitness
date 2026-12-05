export interface TelegramMessage {
  tenantId: string;
  chatId: string;
  body: string;
}

export class TelegramAdapter {
  async send(message: TelegramMessage): Promise<{ id: string }> {
    if (!message.tenantId || !message.chatId) {
      throw new Error("ERR_VALIDATION");
    }
    return { id: `telegram-${Date.now()}` };
  }
}
