use crate::thumbnail::middle_frame;
use crate::validation::{validate_lottie, validate_size, validate_zip_magic, ValidationError};
use crate::Metadata;
use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::io::Read;

#[derive(Deserialize)]
struct LottieJson {
    w: u32,
    h: u32,
    fr: f64,
    ip: f64,
    op: f64,
    #[serde(default)]
    layers: Vec<serde_json::Value>,
}

pub fn parse_json_bytes(bytes: &[u8]) -> Result<Metadata, ValidationError> {
    validate_size(bytes.len())?;
    let lottie: LottieJson = serde_json::from_slice(bytes).map_err(ValidationError::Json)?;
    validate_lottie(lottie.w, lottie.h, lottie.fr, lottie.ip, lottie.op)?;
    Ok(build_metadata(&lottie, bytes))
}

pub fn parse_dotlottie_bytes(bytes: &[u8]) -> Result<Metadata, ValidationError> {
    validate_size(bytes.len())?;
    validate_zip_magic(bytes)?;
    let cursor = std::io::Cursor::new(bytes);
    let mut archive = zip::ZipArchive::new(cursor).map_err(|_| ValidationError::InvalidZip)?;
    let animation = first_animation_json(&mut archive)?;
    let lottie: LottieJson = serde_json::from_slice(&animation).map_err(ValidationError::Json)?;
    validate_lottie(lottie.w, lottie.h, lottie.fr, lottie.ip, lottie.op)?;
    Ok(build_metadata(&lottie, bytes))
}

fn first_animation_json(
    archive: &mut zip::ZipArchive<std::io::Cursor<&[u8]>>,
) -> Result<Vec<u8>, ValidationError> {
    for i in 0..archive.len() {
        let mut entry = archive.by_index(i).map_err(|_| ValidationError::InvalidZip)?;
        let name = entry.name().to_owned();
        if name.starts_with("animations/") && name.ends_with(".json") {
            let mut buf = Vec::with_capacity(entry.size() as usize);
            entry
                .read_to_end(&mut buf)
                .map_err(|_| ValidationError::InvalidZip)?;
            return Ok(buf);
        }
    }
    Err(ValidationError::NoAnimation)
}

fn build_metadata(lottie: &LottieJson, bytes: &[u8]) -> Metadata {
    let duration = (lottie.op - lottie.ip).abs() / lottie.fr;
    let mut hasher = Sha256::new();
    hasher.update(bytes);
    Metadata {
        width: lottie.w,
        height: lottie.h,
        frame_rate: lottie.fr,
        duration_seconds: duration,
        layer_count: lottie.layers.len() as u32,
        byte_size: bytes.len() as u32,
        content_hash: hex::encode(hasher.finalize()),
        middle_frame: middle_frame(lottie.ip, lottie.op),
    }
}
