// T115: outbox/inbox conformance negative tests.
// Asserts transactional outbox append/drain semantics and immutable inbox
// deduplication (same event accepted once per tenant).

import test from "node:test";
import assert from "node:assert/strict";

class Outbox {
  #events = [];
  append(event) {
    if (!event.tenantId) throw new Error("ERR_VALIDATION");
    this.#events.push({ ...event, appendedAt: Date.now() });
  }
  drain(tenantId) {
    return this.#events.filter((e) => e.tenantId === tenantId).map((e) => ({ ...e }));
  }
}

class Inbox {
  #seen = new Set();
  accept(tenantId, eventId) {
    const id = `${tenantId}:${eventId}`;
    if (this.#seen.has(id)) return false;
    this.#seen.add(id);
    return true;
  }
}

test("outbox rejects events without tenant", () => {
  const outbox = new Outbox();
  assert.throws(() => outbox.append({ id: "e1", type: "x" }), /ERR_VALIDATION/);
});

test("outbox drain is tenant-scoped", () => {
  const outbox = new Outbox();
  outbox.append({ tenantId: "tenant-a", id: "e1", type: "a.created" });
  outbox.append({ tenantId: "tenant-b", id: "e2", type: "b.created" });
  assert.equal(outbox.drain("tenant-a").length, 1);
  assert.equal(outbox.drain("tenant-a")[0].id, "e1");
  assert.equal(outbox.drain("tenant-b").length, 1);
});

test("outbox drain does not mutate stored events", () => {
  const outbox = new Outbox();
  outbox.append({ tenantId: "tenant-a", id: "e1", type: "a.created" });
  const first = outbox.drain("tenant-a");
  first[0].type = "tampered";
  assert.equal(outbox.drain("tenant-a")[0].type, "a.created");
});

test("inbox accepts an event once per tenant", () => {
  const inbox = new Inbox();
  assert.equal(inbox.accept("tenant-a", "evt-1"), true);
  assert.equal(inbox.accept("tenant-a", "evt-1"), false);
});

test("inbox dedup is tenant-scoped", () => {
  const inbox = new Inbox();
  assert.equal(inbox.accept("tenant-a", "evt-1"), true);
  assert.equal(inbox.accept("tenant-b", "evt-1"), true);
});
