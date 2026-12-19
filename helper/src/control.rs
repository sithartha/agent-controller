//! CLI control of a running headless helper over its loopback HTTP API.
//!
//! Used by `--pair-code`, `--pair-status`, `--pair-approve`, and `--pair-deny`
//! so a server without a local UI can be paired over SSH.

use anyhow::{anyhow, Context, Result};
use serde_json::{json, Value};

pub fn loopback_url(port: u16, path: &str) -> String {
    format!("http://127.0.0.1:{port}{path}")
}

/// Fetch the helper's loopback pairing status (code, pending request, rendezvous).
pub fn pair_status(port: u16) -> Result<Value> {
    let url = loopback_url(port, "/status");
    let response = ureq::get(&url)
        .call()
        .with_context(|| format!("helper is not reachable at {url}"))?;
    response
        .into_json::<Value>()
        .context("helper returned invalid status JSON")
}

/// Return the current pairing code from the running helper.
pub fn pair_code(port: u16) -> Result<String> {
    let status = pair_status(port)?;
    status
        .get("pairingCode")
        .and_then(Value::as_str)
        .map(str::to_string)
        .filter(|code| !code.is_empty())
        .ok_or_else(|| anyhow!("no pairing code is available from the helper"))
}

/// Approve or deny the pending pairing request through the running helper.
pub fn decide_pairing(port: u16, approve: bool) -> Result<Value> {
    let url = loopback_url(port, "/pair/decision");
    let response = ureq::post(&url)
        .send_json(json!({ "decision": if approve { "approve" } else { "deny" } }))
        .with_context(|| format!("helper is not reachable at {url}"))?;
    let value = response
        .into_json::<Value>()
        .context("helper returned an invalid decision response")?;
    if value.get("relayed").and_then(Value::as_bool) != Some(true) {
        return Err(anyhow!("helper did not relay the pairing decision: {value}"));
    }
    Ok(value)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn loopback_url_stays_on_localhost() {
        assert_eq!(loopback_url(38964, "/status"), "http://127.0.0.1:38964/status");
    }
}
