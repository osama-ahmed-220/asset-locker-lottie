use lottie_parser::{parse_dotlottie_bytes, parse_json_bytes};

const TINY: &str = r#"{"v":"5.7.1","w":512,"h":512,"fr":30,"ip":0,"op":60,"layers":[{},{}]}"#;

#[test]
fn parses_minimal_json() {
    let meta = parse_json_bytes(TINY.as_bytes()).unwrap();
    assert_eq!(meta.width, 512);
    assert_eq!(meta.height, 512);
    assert_eq!(meta.frame_rate, 30.0);
    assert_eq!(meta.layer_count, 2);
    assert!((meta.duration_seconds - 2.0).abs() < 1e-9);
    assert_eq!(meta.content_hash.len(), 64);
}

#[test]
fn rejects_zero_dimensions() {
    let bad = r#"{"v":"5","w":0,"h":100,"fr":30,"ip":0,"op":60,"layers":[]}"#;
    assert!(parse_json_bytes(bad.as_bytes()).is_err());
}

#[test]
fn rejects_invalid_zip() {
    assert!(parse_dotlottie_bytes(b"not a zip").is_err());
}

#[test]
fn rejects_inverted_timeline() {
    let bad = r#"{"v":"5","w":100,"h":100,"fr":30,"ip":60,"op":0,"layers":[]}"#;
    assert!(parse_json_bytes(bad.as_bytes()).is_err());
}

#[test]
fn rejects_oversized_input() {
    let big = vec![b'x'; 26_214_401];
    assert!(parse_json_bytes(&big).is_err());
}

#[test]
fn rejects_malformed_json() {
    assert!(parse_json_bytes(b"not valid json {{{").is_err());
}
