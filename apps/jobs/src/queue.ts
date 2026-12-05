export interface Job {
  id: string;
  tenantId: string;
  type: string;
  payload: Record<string, unknown>;
  idempotencyKey: string;
}

export class JobQueue {
  private readonly jobs: Job[] = [];

  enqueue(job: Job): void {
    if (!job.tenantId || !job.idempotencyKey) {
      throw new Error("ERR_VALIDATION");
    }
    if (this.jobs.some((existing) => existing.tenantId === job.tenantId && existing.idempotencyKey === job.idempotencyKey)) {
      return;
    }
    this.jobs.push(job);
  }

  list(tenantId: string): Job[] {
    return this.jobs.filter((job) => job.tenantId === tenantId);
  }
}
