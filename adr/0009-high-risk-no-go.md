# ADR-0009: High-Risk Engines NO-GO and Gate Tokens

**Status:** Accepted
**Date:** 2026-12-05
**Deciders:** Policy Gate Sentinel, High-Risk Sequencer, Safety Reconciliation, Blueprint Auditor

---

## Context

Several proposed MW engines can affect legal, religious, financial, physical, reputational, or security outcomes: `corpus`, `research`, `scripture-verifier`, `authority-network`, `safety`, `compliance`, `guardian`, `global-law`, `public-sector`, `security-engine`, `charity`, `cosmos`, `myth-engine`, and `lab-engine`. The blueprint §4.6 and REJECT rules classify all of them as NO-GO for MVP. Their only permitted implementation is closed-effect, advisory-only functionality behind named human gate tokens. This ADR records the complete NO-GO matrix and the sequencing rules.

---

## Decision

### 1. MVP posture

- All high-risk engines listed below are **NO-GO for MVP**.
- NO-GO means: no autonomous external effects, no autonomous enforcement, no automatic payments, no automatic reports to authorities, no automatic lab synthesis, no open-ended scanning, no sovereign/legal verdicts.
- Closed effects only: draft, label, flag, record, hash-seal, project, render, queue for human, or emit audit.
- Each effect must display its advisory label in the UI/API response.
- Each closed effect must emit an immutable audit event.

### 2. Gate tokens

Gate tokens are human authorization classes, not API keys:

| Token | Meaning |
|-------|---------|
| `H` | Named human reviewer / operator approval |
| `L` | Legal, privacy, licensing, or due-process approval |
| `S` | Subject-matter scholar / domain reviewer approval |
| `O` | Two-person/operations approval for irreversible or high-blast-radius actions |

A closed effect may be computed without a gate token only when the blueprint explicitly lists it as closed. Any open effect requires the applicable token(s) plus a recorded human identity and decision.

### 3. Engine matrix

| Engine | MVP Gate Tokens | Closed Effects Only | Advisory Labels |
|--------|-----------------|---------------------|-----------------|
| `corpus` | H(curator), L(source rights) | INGEST_DOC, VERSION_ONTOLOGY, CREATE_EMBEDDING, LINK_PROVENANCE, QUARANTINE_SOURCE, EMIT_CORRECTION | SOURCE_BOUND, VERSIONED, RETRIEVAL_NOT_TRUTH |
| `research` | L(licenses), S(domain reviewer) | INGEST_SOURCE, EXTRACT_CLAIM, GRADE_DRAFT, QUARANTINE_RETRACTED, EMIT_CORRECTION | EVIDENCE_GRADED, CONTINGENT, NO_UNIVERSAL_CERTAINTY |
| `scripture-verifier` | S(interfaith) | VERIFY_EXACT_QUOTE, LINK_CANONICAL_SOURCE, SHOW_TRANSLATION_DIFF, DRAFT_CORRECTION, EMIT_AUDIT | EXACT_QUOTE_ONLY, TRANSLATION_VISIBLE, NO_VERDICT |
| `authority-network` | L(privacy), H(verifier) | VERIFY_IDENTITY_DRAFT, PUBLISH_CONSENTED_PROFILE, FLAG_IMPERSONATION, REVOKE_ON_HUMAN, EMIT_AUDIT | CONSENT_BASED, UNVERIFIED_UNTIL_H, NO_BOTS/NO_FAKE_PERSONAS |
| `safety` | L(DPIA), H(review SLA) | LABEL_ADVISORY, FLAG_FOR_HUMAN, QUEUE_REVIEW, DRAFT_MODERATION_NOTE, EMIT_AUDIT | ADVISORY, NO_AUTO_ENFORCE, HUMAN_REVIEW |
| `compliance` | S(scholar board), L(finance) | DRAFT_FATWA_REF, FLAG_ZAKAT_CANDIDATE, CALENDAR_PROJECTION, ADVISE_FINANCE, EMIT_AUDIT | ADVISORY, SCHOLAR_REVIEW_REQUIRED, NO_AUTO_DEBIT |
| `guardian` | L(due process), H(triage) | INTAKE_EVIDENCE, HASH_SEAL, DRAFT_REPORT_PACKET, HUMAN_SUBMIT, APPEAL_RECORD, EMIT_AUDIT | INTAKE_ONLY, HUMAN_SUBMIT, NO_BULK_REPORT |
| `global-law` | L/S(review) | CITE_SOURCE, DRAFT_MIZAN, RECORD_HISAB, FLAG_CONFLICT, EMIT_AUDIT | ADVISORY, SOURCE_BOUND, NO_SOVEREIGN_CLAIM |
| `public-sector` | L(gov/privacy) | INGEST_PUBLIC_RECORD, DRAFT_CITIZEN_INFO, FLAG_DEADLINE, ESCALATE_TO_HUMAN, EMIT_AUDIT | PUBLIC_RECORD_ONLY, NO_AI_DECISION, EXPORT_RESTRICTED |
| `security-engine` | L(scope), O(two-person) | CREATE_SCOPED_SCAN_JOB, PAUSE_JOB, KILL_SWITCH, RECORD_RESULT, EMIT_AUDIT | AUTHORIZED_SCOPE_ONLY, DENY_EGRESS, KILL_SWITCH_ARMED |
| `charity` | L(jurisdiction), S(nisab), H(allocation) | RECORD_LEDGER_EVENT, DRAFT_ALLOCATION, GENERATE_RECEIPT, FLAG_ZAKAT_ELIGIBILITY, PUBLISH_IMPACT, EMIT_AUDIT | TRANSPARENCY_ONLY, HUMAN_APPROVED, NO_AUTO_PAYOUT |
| `cosmos` | L(data licenses), H(science) | INGEST_CATALOG, VERSION_TLE, RENDER_EDUCATION, FLAG_SOURCE_CONFLICT, EMIT_AUDIT | SCIENCE_SOURCE_BOUND, NO_ASTROLOGY, TIME_VERSIONED |
| `myth-engine` | L(source licenses), S(interfaith) | INGEST_CLAIM, DECOMPOSE, LINK_EVIDENCE, DRAFT_NEUTRAL_BRIEF, FLAG_FOR_SCHOLAR_REVIEW, CORRECT | COMPARATIVE_ONLY, NO_VERDICT, UNCERTAINTY_VISIBLE |
| `lab-engine` | L/S/O(institutional) | REGISTER_EXPERIMENT_DRAFT, HAZARD_CLASSIFY_DRAFT, INTERLOCK_CHECK, FREEZE_PROTOCOL, ESCALATE_TO_IRB_IACUC, EMIT_AUDIT | DRAFT_ONLY, INSTITUTIONAL_APPROVAL, NO_AUTO_SYNTHESIS |

### 4. Sequencing after foundations

1. Approval charter — resolve decisions D14–D26, freeze effect schemas, policy tests.
2. Evidence substrate — `corpus`, `research`, `scripture-verifier`, `authority-network`.
3. Human-review rails — `safety`, `compliance`, `guardian`.
4. Controlled audit/legal — `security-engine`, `global-law`, then `public-sector`.
5. Bounded public value — `charity`, `cosmos`.
6. Synthesis/R&D — `myth-engine`, `lab-engine` last.

### 5. Policy tests

`policy/tests/` and `tests/policy/no-go.test.mjs` must assert:

- Every engine above is NO-GO in MVP configuration.
- No closed effect becomes an open effect without a gate record.
- Advisory labels are present on all responses/events.
- No auto-payout, auto-report, auto-enforcement, open-ended scan, astrology verdict, or auto-synthesis path exists.
- Human-tier tasks (T020, T156, T501) are never auto-completed.

---

## Consequences

### Positive

- High-blast-radius capabilities remain advisory and human-gated.
- Closed effects provide value while making uncertainty and authority visible.
- Sequencing prevents evidence/authority substrates from being skipped.

### Negative / Trade-offs

- Full functionality is delayed until human boards, policies, and evidence rights exist.
- More labeling and audit overhead is required for every effect.

### Neutral / Risks

- Ambiguous labels or missing audit records are treated as blockers, not cosmetic issues.
- Any attempt to bypass a gate is a NO-GO violation and must fail policy tests.

---

## Verification

This ADR is verified by:

1. `pwsh -c "if (-not (Test-Path 'adr/0009-high-risk-no-go.md')) { exit 1 }"` exits 0.
2. File contains Status=Accepted, Context, Decision, Consequences sections.
3. All 14 engines, gate tokens, closed effects, and advisory labels are documented.
4. Sequencing order is documented.
5. Policy test requirements are documented.

---

## References

- Blueprint Foundation Plan, §4.6 (High-Risk Engine Gates)
- REJECT rules and audit reconciliation #153
- WorkGraph Phase 0 task T019
