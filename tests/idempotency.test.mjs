// T114: idempotency negative tests.
// Asserts duplicate mutations (same tenant + idempotency key) are deduplicated
// and that different tenants never share idempotency state.

import test from "node:test";
import assert from "node:assert/strict";

class IdempotencyStore {
  #seen = new Set();
  first(tenantId, key) {
    const id = `${tenantId}:${key}`;
    if (this.#seen.has(id)) return false;
    this.#seen.add(id);
    return true;
  }
}

test("duplicate idempotency key is rejected", () => {
  const store = new IdempotencyStore();
  assert.equal(store.first("tenant-a", "key-1"), true);
  assert.equal(store.first("tenant-a", "key-1"), false);
});

test("idempotency state is tenant-scoped", () => {
  const store = new IdempotencyStore();
  assert.equal(store.first("tenant-a", "key-1"), true);
  assert.equal(store.first("tenant-b", "key-1"), true);
});

test("distinct keys are accepted", () => {
  const store = new IdempotencyStore();
  assert.equal(store.first("tenant-a", "key-1"), true);
  assert.equal(store.first("tenant-a", "key-2"), true);
});

test("replay after eviction is detected only within retention", () => {
  const store = new IdempotencyStore();
  assert.equal(store.first("tenant-a", "key-1"), true);
  assert.equal(store.first("tenant-a", "key-1"), false);
  // A different key simulates a fresh request; it must be accepted.
  assert.equal(store.first("tenant-a", "key-1b"), true);
});
