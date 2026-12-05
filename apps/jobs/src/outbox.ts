export interface OutboxEvent {
  id: string;
  tenantId: string;
  type: string;
  payload: Record<string, unknown>;
}

export class TransactionalOutbox {
  private readonly events: OutboxEvent[] = [];

  append(event: OutboxEvent): void {
    if (!event.tenantId) {
      throw new Error("ERR_VALIDATION");
    }
    this.events.push(event);
  }

  drain(tenantId: string): OutboxEvent[] {
    const events = this.events.filter((event) => event.tenantId === tenantId);
    return [...events];
  }
}
