//! Event system for MW Blueprint

use mw_common::{EntityId, MwError};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// An event in the system
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Event {
    pub id: EntityId,
    pub event_type: String,
    pub payload: serde_json::Value,
    pub timestamp: chrono::DateTime<chrono::Utc>,
    pub correlation_id: Option<EntityId>,
    pub causation_id: Option<EntityId>,
}

impl Event {
    pub fn new(event_type: impl Into<String>, payload: serde_json::Value) -> Self {
        Self {
            id: EntityId::new(),
            event_type: event_type.into(),
            payload,
            timestamp: chrono::Utc::now(),
            correlation_id: None,
            causation_id: None,
        }
    }

    pub fn with_correlation(mut self, correlation_id: EntityId) -> Self {
        self.correlation_id = Some(correlation_id);
        self
    }

    pub fn with_causation(mut self, causation_id: EntityId) -> Self {
        self.causation_id = Some(causation_id);
        self
    }
}

/// Event bus trait for publishing and subscribing to events
#[async_trait::async_trait]
pub trait EventBus: Send + Sync {
    async fn publish(&self, event: Event) -> Result<(), MwError>;
    async fn subscribe(&self, event_type: &str, handler: Box<dyn EventHandler>) -> Result<(), MwError>;
}

/// Event handler trait
#[async_trait::async_trait]
pub trait EventHandler: Send + Sync {
    async fn handle(&self, event: Event) -> Result<(), MwError>;
}

/// In-memory event bus implementation for testing and development
pub struct InMemoryEventBus {
    handlers: tokio::sync::RwLock<HashMap<String, Vec<Box<dyn EventHandler>>>>,
}

impl InMemoryEventBus {
    pub fn new() -> Self {
        Self {
            handlers: tokio::sync::RwLock::new(HashMap::new()),
        }
    }
}

#[async_trait::async_trait]
impl EventBus for InMemoryEventBus {
    async fn publish(&self, event: Event) -> Result<(), MwError> {
        tracing::debug!(event_id = %event.id, event_type = %event.event_type, "publishing event");
        let handlers = self.handlers.read().await;
        if let Some(handlers) = handlers.get(&event.event_type) {
            for handler in handlers {
                handler.handle(event.clone()).await?;
            }
        }
        Ok(())
    }

    async fn subscribe(&self, event_type: &str, handler: Box<dyn EventHandler>) -> Result<(), MwError> {
        let mut handlers = self.handlers.write().await;
        handlers.entry(event_type.to_string()).or_default().push(handler);
        Ok(())
    }
}

impl Default for InMemoryEventBus {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Arc;
    use tokio::sync::Mutex;

    struct TestHandler {
        received: Arc<Mutex<Vec<Event>>>,
    }

    #[async_trait::async_trait]
    impl EventHandler for TestHandler {
        async fn handle(&self, event: Event) -> Result<(), MwError> {
            self.received.lock().await.push(event);
            Ok(())
        }
    }

    #[tokio::test]
    async fn test_event_bus_publish_subscribe() {
        let bus = InMemoryEventBus::new();
        let received = Arc::new(Mutex::new(Vec::new()));
        let handler = TestHandler {
            received: received.clone(),
        };

        bus.subscribe("test_event", Box::new(handler)).await.unwrap();

        let event = Event::new("test_event", serde_json::json!({"key": "value"}));
        bus.publish(event).await.unwrap();

        let received = received.lock().await;
        assert_eq!(received.len(), 1);
        assert_eq!(received[0].event_type, "test_event");
        assert_eq!(received[0].payload["key"], "value");
    }

    #[test]
    fn test_event_serialization_and_correlation() {
        let cid = EntityId::new();
        let caus_id = EntityId::new();
        let event = Event::new("order.created", serde_json::json!({"amount": 100}))
            .with_correlation(cid)
            .with_causation(caus_id);

        assert_eq!(event.correlation_id, Some(cid));
        assert_eq!(event.causation_id, Some(caus_id));

        let serialized = serde_json::to_string(&event).expect("must serialize");
        let deserialized: Event = serde_json::from_str(&serialized).expect("must deserialize");

        assert_eq!(deserialized.id, event.id);
        assert_eq!(deserialized.event_type, "order.created");
        assert_eq!(deserialized.correlation_id, Some(cid));
        assert_eq!(deserialized.causation_id, Some(caus_id));
        assert_eq!(deserialized.payload, serde_json::json!({"amount": 100}));
    }
}
