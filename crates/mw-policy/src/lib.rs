//! Policy evaluation traits for MW Blueprint

use mw_common::{EntityId, MwError};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// A policy decision
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum PolicyDecision {
    Allow,
    Deny,
    Challenge,
}

/// A policy evaluation request
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PolicyRequest {
    pub subject: EntityId,
    pub action: String,
    pub resource: EntityId,
    pub context: HashMap<String, serde_json::Value>,
}

/// A policy evaluation response
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PolicyResponse {
    pub decision: PolicyDecision,
    pub reason: String,
    pub obligations: Vec<String>,
}

/// Policy evaluator trait
#[async_trait::async_trait]
pub trait PolicyEvaluator: Send + Sync {
    async fn evaluate(&self, request: PolicyRequest) -> Result<PolicyResponse, MwError>;
}

/// Simple allow-all policy evaluator for testing
pub struct AllowAllEvaluator;

#[async_trait::async_trait]
impl PolicyEvaluator for AllowAllEvaluator {
    async fn evaluate(&self, _request: PolicyRequest) -> Result<PolicyResponse, MwError> {
        Ok(PolicyResponse {
            decision: PolicyDecision::Allow,
            reason: "Allow-all policy".to_string(),
            obligations: vec![],
        })
    }
}

/// Simple deny-all policy evaluator for testing
pub struct DenyAllEvaluator;

#[async_trait::async_trait]
impl PolicyEvaluator for DenyAllEvaluator {
    async fn evaluate(&self, _request: PolicyRequest) -> Result<PolicyResponse, MwError> {
        Ok(PolicyResponse {
            decision: PolicyDecision::Deny,
            reason: "Deny-all policy".to_string(),
            obligations: vec![],
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    // Minimal async executor using only std, for running async tests without tokio.
    fn block_on<F: std::future::Future>(future: F) -> F::Output {
        let waker = noop_waker();
        let mut cx = std::task::Context::from_waker(&waker);
        let mut future = std::boxed::Box::pin(future);
        loop {
            if let std::task::Poll::Ready(val) = future.as_mut().poll(&mut cx) {
                return val;
            }
        }
    }

    fn noop_waker() -> std::task::Waker {
        unsafe { std::task::Waker::from_raw(noop_raw_waker()) }
    }

    fn noop_raw_waker() -> std::task::RawWaker {
        std::task::RawWaker::new(std::ptr::null_mut(), &NOOP_WAKER_VTABLE)
    }

    static NOOP_WAKER_VTABLE: std::task::RawWakerVTable =
        std::task::RawWakerVTable::new(clone_noop, noop, noop, drop_noop);

    unsafe fn clone_noop(_: *const ()) -> std::task::RawWaker {
        noop_raw_waker()
    }
    unsafe fn noop(_: *const ()) {}
    unsafe fn drop_noop(_: *const ()) {}

    #[test]
    fn test_allow_all_evaluator() {
        let evaluator = AllowAllEvaluator;
        let request = PolicyRequest {
            subject: EntityId::new(),
            action: "read".to_string(),
            resource: EntityId::new(),
            context: HashMap::new(),
        };
        let response = block_on(evaluator.evaluate(request)).unwrap();
        assert_eq!(response.decision, PolicyDecision::Allow);
    }

    #[test]
    fn test_deny_all_evaluator() {
        let evaluator = DenyAllEvaluator;
        let request = PolicyRequest {
            subject: EntityId::new(),
            action: "write".to_string(),
            resource: EntityId::new(),
            context: HashMap::new(),
        };
        let response = block_on(evaluator.evaluate(request)).unwrap();
        assert_eq!(response.decision, PolicyDecision::Deny);
    }
}
