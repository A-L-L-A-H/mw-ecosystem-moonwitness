//! Generated Rust DTOs from contracts for MW Blueprint

use mw_common::EntityId;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Base envelope for all contract messages
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Envelope {
    pub id: EntityId,
    pub timestamp: chrono::DateTime<chrono::Utc>,
    pub version: String,
    pub headers: HashMap<String, String>,
    pub payload: serde_json::Value,
}

impl Envelope {
    pub fn new(version: String, payload: serde_json::Value) -> Self {
        Self {
            id: EntityId::new(),
            timestamp: chrono::Utc::now(),
            version,
            headers: HashMap::new(),
            payload,
        }
    }
}

/// Contract registry for managing schemas
pub struct ContractRegistry {
    schemas: HashMap<String, serde_json::Value>,
}

impl ContractRegistry {
    pub fn new() -> Self {
        Self {
            schemas: HashMap::new(),
        }
    }

    pub fn register(&mut self, name: String, schema: serde_json::Value) {
        self.schemas.insert(name, schema);
    }

    pub fn get(&self, name: &str) -> Option<&serde_json::Value> {
        self.schemas.get(name)
    }
}

impl Default for ContractRegistry {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_envelope_creation() {
        let envelope = Envelope::new("1.0".to_string(), serde_json::json!({"test": "data"}));
        assert_eq!(envelope.version, "1.0");
        assert!(!envelope.id.to_string().is_empty());
    }

    #[test]
    fn test_contract_registry() {
        let mut registry = ContractRegistry::new();
        registry.register("test".to_string(), serde_json::json!({"type": "object"}));
        assert!(registry.get("test").is_some());
        assert!(registry.get("missing").is_none());
    }
}