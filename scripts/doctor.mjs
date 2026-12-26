#!/usr/bin/env node
// What this machine can already run, and the command for what it lacks.
//   node scripts/doctor.mjs
// Reads versions only: installs nothing, downloads nothing, writes nothing.
// Exits with 1 when the first result or the dashboard cannot be built.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => readFileSync(join(root, path), "utf8");
const wanted = {
  rust: /^channel = "(.+)"$/m.exec(read("rust-toolchain.toml"))[1],
  node: Number(/\d+/.exec(JSON.parse(read("web/package.json")).engines.node)[0]),
  bindgen: /^wasm-bindgen = "=(.+)"$/m.exec(read("Cargo.toml"))[1],
};

// cargo install puts binaries in ~/.cargo/bin, not always on PATH. A rustup
// proxy may download the pinned toolchain when asked its version: forbidden
// here, and never called before `rustup toolchain list` shows the toolchain.
const env = { ...process.env, PATH: `${process.env.PATH}${delimiter}${join(homedir(), ".cargo/bin")}`, RUSTUP_AUTO_INSTALL: "0" };
const run = (program, ...args) => {
  try {
    return execFileSync(program, args, { cwd: root, env, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
};

function rust() {
  const toolchains = run("rustup", "toolchain", "list");
  const viaRustup = toolchains !== null;
  if (viaRustup && !toolchains.split("\n").some((t) => t.startsWith(`${wanted.rust}-`))) return { found: "rustup, without the pinned toolchain", fix: "rustup show   # installs the toolchain of rust-toolchain.toml" };
  const rustc = (...args) => (viaRustup ? run("rustup", "run", wanted.rust, "rustc", ...args) : run("rustc", ...args));
  const version = rustc("--version")?.split(" ")[1];
  if (version !== wanted.rust) return { found: version ?? "none", fix: viaRustup ? "rustup show" : "install rustup: https://rustup.rs/" };
  return { ok: true, found: version, wasm: existsSync(join(rustc("--print", "sysroot"), "lib/rustlib/wasm32-unknown-unknown")) };
}

const { wasm = false, ...toolchain } = rust();
const node = Number(process.versions.node.split(".")[0]);
const bindgen = run("wasm-bindgen", "--version")?.split(" ")[1];
const browser = run("agent-browser", "--version");

const checks = [
  { for: "first", name: `Rust ${wanted.rust}`, ...toolchain },
  { for: "site", name: `Node.js ${wanted.node} or later`, ok: node >= wanted.node, found: process.versions.node, fix: "https://nodejs.org/" },
  { for: "site", name: "Rust target wasm32-unknown-unknown", ok: wasm, found: wasm ? "installed" : "none", fix: `rustup target add wasm32-unknown-unknown --toolchain ${wanted.rust}` },
  { for: "site", name: `wasm-bindgen ${wanted.bindgen}`, ok: bindgen === wanted.bindgen, found: bindgen ?? "none", fix: `cargo install wasm-bindgen-cli --version "=${wanted.bindgen}" --locked` },
  { for: "site", name: "Dashboard dependencies", ok: existsSync(join(root, "web/node_modules/.package-lock.json")), found: "web/node_modules", fix: "cd web && npm ci" },
  { for: "site", name: "Model compiled to WebAssembly", ok: existsSync(join(root, "web/src/wasm/pqcost_wasm_bg.wasm")), found: "web/src/wasm", fix: "scripts/build-wasm.sh" },
  { for: "optional", name: "agent-browser (rendered-page checks)", ok: browser !== null, found: browser ?? "none", fix: "optional: CI runs these checks too" },
];

for (const c of checks) {
  console.log(`${c.ok ? "ok     " : c.for === "optional" ? "absent " : "MISSING"}  ${c.name}${c.ok ? ` (${c.found})` : `\n           found: ${/^web\//.test(c.found) ? "none" : c.found}\n           fix:   ${c.fix}`}`);
}

const ready = (level) => checks.filter((c) => c.for === level).every((c) => c.ok);
const [first, site] = [ready("first"), ready("first") && ready("site")];
console.log(`\nFirst result: ${first ? "ready. Run: cargo run --locked -p pqcost-core --example first_result" : "fix Rust first (see above)"}`);
console.log(`Dashboard:    ${site ? "ready. Run: cd web && npm run dev" : "fix the lines marked MISSING, from top to bottom"}`);
process.exit(first && site ? 0 : 1);
