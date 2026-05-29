mod parser;
mod thumbnail;
mod validation;

use serde::Serialize;
use wasm_bindgen::prelude::*;

pub use parser::{parse_dotlottie_bytes, parse_json_bytes};
pub use validation::ValidationError;

#[derive(Debug, Serialize)]
pub struct Metadata {
    pub width: u32,
    pub height: u32,
    pub frame_rate: f64,
    pub duration_seconds: f64,
    pub layer_count: u32,
    pub byte_size: u32,
    pub content_hash: String,
    pub middle_frame: f64,
}

#[wasm_bindgen]
pub fn parse_json(bytes: &[u8]) -> Result<JsValue, JsValue> {
    parse_json_bytes(bytes)
        .map_err(|e| JsValue::from_str(&e.to_string()))
        .and_then(|m| serde_wasm_bindgen::to_value(&m).map_err(JsValue::from))
}

#[wasm_bindgen]
pub fn parse_dotlottie(bytes: &[u8]) -> Result<JsValue, JsValue> {
    parse_dotlottie_bytes(bytes)
        .map_err(|e| JsValue::from_str(&e.to_string()))
        .and_then(|m| serde_wasm_bindgen::to_value(&m).map_err(JsValue::from))
}
