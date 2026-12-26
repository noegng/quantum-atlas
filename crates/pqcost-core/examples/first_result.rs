#![allow(
    clippy::disallowed_macros,
    reason = "a command-line example prints; the library does not"
)]
//! First result for a new contributor: the model's reference scenarios,
//! computed here and compared with the values worked out by hand.
//!
//!   cargo run --locked -p pqcost-core --example first_result
//!
//! Integers only and nothing timed, so every machine prints the same lines.

use std::process::ExitCode;

use pqcost_core::{evaluate_json, migration_json};
use serde_json::Value;

type Evaluate = fn(&str) -> String;

const SCENARIOS: [(&str, Evaluate); 7] = [
    (
        include_str!("../tests/scenarios/01-ed25519-baseline.json"),
        evaluate_json,
    ),
    (
        include_str!("../tests/scenarios/02-falcon-carried.json"),
        evaluate_json,
    ),
    (
        include_str!("../tests/scenarios/03-falcon-registered.json"),
        evaluate_json,
    ),
    (
        include_str!("../tests/scenarios/04-ml-dsa-44-two-signers.json"),
        evaluate_json,
    ),
    (
        include_str!("../tests/scenarios/05-hybrid-aerie.json"),
        evaluate_json,
    ),
    (
        include_str!("../tests/migration/01-falcon-ed25519-payer.json"),
        migration_json,
    ),
    (
        include_str!("../tests/migration/02-ml-dsa-44-self-signed.json"),
        migration_json,
    ),
];

fn main() -> Result<ExitCode, serde_json::Error> {
    let (mut same, mut total) = (0, 0);
    for (text, evaluate) in SCENARIOS {
        let scenario: Value = serde_json::from_str(text)?;
        let out: Value = serde_json::from_str(&evaluate(&scenario["request"].to_string()))?;
        match scenario["name_en"].as_str() {
            Some(name) => println!("{name}"),
            None => println!(
                "Account migration to {}",
                scenario["request"]["migration"]["target_scheme"]
            ),
        }
        for (field, want) in scenario["expect"].as_object().into_iter().flatten() {
            let got = out["result"].pointer(field).unwrap_or(&Value::Null);
            total += 1;
            if got == want {
                same += 1;
            } else {
                println!("  DIFFERENT {field}: computed {got}, reference {want}");
            }
            if field == "/tx/total_bytes" {
                println!("  transaction: {got} bytes (estimate)");
            }
            if field == "/saturation/disk/max_tps" {
                println!("  disk limit: {got} transactions per second (estimate)");
            }
            if field == "/v1/duration_s" {
                println!("  migration, v1 format: {got} s (estimate)");
            }
        }
    }
    println!("{same}/{total} values identical to the reference");
    Ok(if same == total {
        ExitCode::SUCCESS
    } else {
        ExitCode::FAILURE
    })
}
