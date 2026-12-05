export class InboxDedup {
  private readonly seen = new Set<string>();

  accept(tenantId: string, eventId: string): boolean {
    const key = `${tenantId}:${eventId}`;
    if (this.seen.has(key)) {
      return false;
    }
    this.seen.add(key);
    return true;
  }
}
