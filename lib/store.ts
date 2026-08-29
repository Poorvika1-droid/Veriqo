import { createHash, randomBytes } from "crypto";
import { mkdirSync, readFileSync, writeFileSync } from "fs";
import { resolve } from "path";
import { seedState } from "./seed";
import type { VeriqoState } from "./types";

// VERIQO_DATA_DIR is set in .env.local to the absolute project root.
// This is the only reliable way to get a stable path inside Next.js
// compiled API routes where both __dirname and process.cwd() are wrong.
const PROJECT_ROOT = process.env.VERIQO_DATA_DIR ?? resolve(".");
const DATA_DIR     = resolve(PROJECT_ROOT, "data");
const DATA_PATH    = resolve(DATA_DIR, "veriqo.json");

function ensureFile() {
  mkdirSync(DATA_DIR, { recursive: true });
  try {
    readFileSync(DATA_PATH, "utf8");
  } catch {
    writeFileSync(DATA_PATH, JSON.stringify(seedState(), null, 2), "utf8");
  }
}

export function readState(): VeriqoState {
  ensureFile();
  return JSON.parse(readFileSync(DATA_PATH, "utf8")) as VeriqoState;
}

export function writeState(state: VeriqoState) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(DATA_PATH, JSON.stringify(state, null, 2), "utf8");
}

export function mutateState<T>(fn: (state: VeriqoState) => T): T {
  const state = readState();
  const result = fn(state);
  writeState(state);
  return result;
}

export function uid(prefix: string) {
  return `${prefix}_${randomBytes(6).toString("hex")}`;
}

export function sha256(input: string) {
  return createHash("sha256").update(input).digest("hex");
}

export function nowIso() {
  return new Date().toISOString();
}
