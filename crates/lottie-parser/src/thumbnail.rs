pub fn middle_frame(ip: f64, op: f64) -> f64 {
    ip + (op - ip).abs() / 2.0
}
