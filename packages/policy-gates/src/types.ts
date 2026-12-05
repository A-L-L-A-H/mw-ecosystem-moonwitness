// Shared policy-gates types for the mw-blueprint workspace.
//
// These types describe the core domain of policy evaluation: a policy contains
// one or more gates, each gate produces a decision based on matching rules
// against a subject and context. All types are intentionally free of runtime
// side effects so they can be imported across TypeScript services without
// pulling in implementation details.

/** The final outcome of evaluating a single gate. */
export type GateDecision = 'allow' | 'deny' | 'abstain' | 'error';

/** The severity of a policy gate violation. */
export type GateSeverity = 'low' | 'medium' | 'high' | 'critical';

/** How a gate is applied across its rules. */
export type GateMode = 'all' | 'any' | 'none';

/** A single rule that can match against a subject/context. */
export interface GateRule {
  /** Stable identifier for the rule within its gate. */
  id: string;
  /** Human-readable description of what the rule checks. */
  description: string;
  /** Optional severity override for this rule. */
  severity?: GateSeverity;
  /** When true, the rule is not evaluated. */
  disabled?: boolean;
  /** Condition that must hold for the rule to match. */
  condition: GateCondition;
  /** Effect produced when the rule matches. */
  effect: GateEffect;
}

/** A condition evaluated against a subject and evaluation context. */
export interface GateCondition {
  /** The field path (dot-separated) on the subject to inspect. */
  field: string;
  /** The operator to apply. */
  operator: GateOperator;
  /** The value(s) to compare against. */
  value: unknown;
}

/** Supported comparison operators for gate conditions. */
export type GateOperator =
  | 'eq'
  | 'neq'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'in'
  | 'notIn'
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'endsWith'
  | 'matches' // regex
  | 'exists'
  | 'notExists'
  | 'between'
  | 'and'
  | 'or'
  | 'not';

/** The effect produced when a rule condition matches. */
export interface GateEffect {
  /** The decision to emit when this rule matches. */
  decision: GateDecision;
  /** Optional human-readable reason for the decision. */
  reason?: string;
  /** Optional metadata attached to the decision. */
  metadata?: Record<string, unknown>;
}

/** A named policy gate composed of rules and a combining mode. */
export interface PolicyGate {
  /** Stable identifier for the gate within its policy. */
  id: string;
  /** Human-readable name of the gate. */
  name: string;
  /** How the gate's rules are combined. */
  mode: GateMode;
  /** Rules evaluated by this gate. */
  rules: GateRule[];
  /** When true, the gate is skipped during evaluation. */
  disabled?: boolean;
}

/** A named policy containing one or more gates. */
export interface Policy {
  /** Stable identifier for the policy. */
  id: string;
  /** Human-readable name of the policy. */
  name: string;
  /** Optional version of the policy document. */
  version?: string;
  /** Gates belonging to this policy. */
  gates: PolicyGate[];
  /** When true, the policy is not evaluated. */
  disabled?: boolean;
}

/** The result of evaluating a single gate. */
export interface GateEvaluationResult {
  gateId: string;
  gateName: string;
  decision: GateDecision;
  /** Rules that matched during evaluation. */
  matchedRules: string[];
  /** Rules that were evaluated but did not match. */
  unmatchedRules: string[];
  /** Rules skipped because the gate or rule was disabled. */
  skippedRules: string[];
  /** Severity associated with the result (defaulted from matched rule). */
  severity: GateSeverity;
  /** Optional human-readable explanation. */
  reason?: string;
  /** Optional metadata merged from matched rule effects. */
  metadata?: Record<string, unknown>;
  /** Milliseconds spent evaluating this gate. */
  evalMs: number;
}

/** The result of evaluating a whole policy. */
export interface PolicyEvaluationResult {
  policyId: string;
  policyName: string;
  /** Overall decision: deny if any gate denies, otherwise allow unless abstain/error. */
  decision: GateDecision;
  /** Per-gate evaluation results. */
  gateResults: GateEvaluationResult[];
  /** Whether the policy was skipped because it was disabled. */
  skipped: boolean;
  /** Total milliseconds spent evaluating the policy. */
  evalMs: number;
}

/** The subject being evaluated against a policy (e.g. a user, service, token). */
export interface PolicySubject {
  /** Stable identifier of the subject. */
  id: string;
  /** Type of subject (e.g. 'user', 'service-account', 'api-key'). */
  type: string;
  /** Arbitrary attributes attached to the subject. */
  attributes: Record<string, unknown>;
  /** Optional tenant/organization the subject belongs to. */
  tenantId?: string;
  /** Optional roles granted to the subject. */
  roles?: string[];
}

/** The context in which a policy is evaluated (request, environment, etc.). */
export interface PolicyContext {
  /** Stable identifier of the evaluation request. */
  requestId: string;
  /** Arbitrary request/environment attributes. */
  attributes: Record<string, unknown>;
  /** Optional action being authorized (e.g. 'read', 'write', 'deploy'). */
  action?: string;
  /** Optional resource the action targets. */
  resource?: string;
  /** Optional tenant/organization scope of the request. */
  tenantId?: string;
  /** Timestamp when the evaluation was initiated. */
  timestamp: number;
}

/** Input to a policy evaluation. */
export interface PolicyEvaluationInput {
  /** The subject to evaluate. */
  subject: PolicySubject;
  /** The context of the evaluation. */
  context: PolicyContext;
}

/** Output of a policy evaluation, including the input that produced it. */
export interface PolicyEvaluationOutput {
  input: PolicyEvaluationInput;
  result: PolicyEvaluationResult;
}

/** Registration entry for a policy in a policy store. */
export interface PolicyRegistration {
  policy: Policy;
  /** Timestamp when the policy was registered. */
  registeredAt: number;
  /** Optional source of the policy (e.g. file path, config key). */
  source?: string;
}

/** Error raised during policy evaluation. */
export interface PolicyEvaluationError {
  code: string;
  message: string;
  policyId?: string;
  gateId?: string;
  ruleId?: string;
  cause?: unknown;
}

/** Namespace grouping shared policy-gate type exports. */
export namespace PolicyGates {
  export type Decision = GateDecision;
  export type Severity = GateSeverity;
  export type Mode = GateMode;
  export type Operator = GateOperator;
  export type Rule = GateRule;
  export type Condition = GateCondition;
  export type Effect = GateEffect;
  export type Gate = PolicyGate;
  export type PolicyType = Policy;
  export type Subject = PolicySubject;
  export type Context = PolicyContext;
  export type Input = PolicyEvaluationInput;
  export type Output = PolicyEvaluationOutput;
  export type Result = PolicyEvaluationResult;
  export type GateResult = GateEvaluationResult;
  export type Registration = PolicyRegistration;
  export type Error = PolicyEvaluationError;
}
