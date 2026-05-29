use thiserror::Error;

const MAX_BYTES: usize = 26_214_400;
const ZIP_MAGIC: [u8; 4] = [0x50, 0x4B, 0x03, 0x04];

#[derive(Debug, Error)]
pub enum ValidationError {
    #[error("file exceeds {MAX_BYTES} bytes")]
    TooLarge,
    #[error("invalid lottie json: {0}")]
    Json(#[from] serde_json::Error),
    #[error("invalid zip header")]
    InvalidZip,
    #[error("no animations/*.json entry in archive")]
    NoAnimation,
    #[error("dimensions must be positive")]
    InvalidDimensions,
    #[error("frame rate must be positive")]
    InvalidFrameRate,
    #[error("duration must be positive")]
    InvalidDuration,
}

pub fn validate_size(len: usize) -> Result<(), ValidationError> {
    if len > MAX_BYTES {
        Err(ValidationError::TooLarge)
    } else {
        Ok(())
    }
}

pub fn validate_zip_magic(bytes: &[u8]) -> Result<(), ValidationError> {
    if bytes.len() < 4 || bytes[..4] != ZIP_MAGIC {
        Err(ValidationError::InvalidZip)
    } else {
        Ok(())
    }
}

pub fn validate_lottie(w: u32, h: u32, fr: f64, ip: f64, op: f64) -> Result<(), ValidationError> {
    if w == 0 || h == 0 {
        return Err(ValidationError::InvalidDimensions);
    }
    if fr <= 0.0 {
        return Err(ValidationError::InvalidFrameRate);
    }
    if op <= ip {
        return Err(ValidationError::InvalidDuration);
    }
    Ok(())
}
