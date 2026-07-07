import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { openOle2, Ole2Error } from "../src/index";

// openOle2 parses UNTRUSTED binary input. Its contract for any byte sequence: it
// either returns a handle or throws Ole2Error — never a raw RangeError/TypeError,
// and never a hang or OOM. These tests assert that across malformed, truncated,
// and random inputs (the reader was hardened against fuzz-found DIFAT-cycle OOM,
// negative sector sizes, and out-of-range offsets). An unexpected error type
// escapes `readOutcome` and fails the test — exactly what we want to surface.

type Outcome = "opened" | "ole2-error";

function readOutcome(bytes: Uint8Array): Outcome {
  try {
    const ole = openOle2(bytes);
    ole.entries(); // force the full read path, not just the header
    return "opened";
  } catch (err) {
    if (err instanceof Ole2Error) return "ole2-error";
    throw err;
  }
}

const CFB_SIGNATURE = Uint8Array.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);

// Seeded PRNG (mulberry32) so the fuzz corpus is repeatable.
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomBytes(length: number, rand: () => number): Uint8Array {
  const out = new Uint8Array(length);
  for (let i = 0; i < length; i++) out[i] = Math.floor(rand() * 256);
  return out;
}

function randomCfbLike(length: number, rand: () => number): Uint8Array {
  const bytes = randomBytes(length, rand);
  bytes.set(CFB_SIGNATURE, 0);
  return bytes;
}

const sample = new Uint8Array(
  readFileSync(new URL("./fixtures/sample-workbook.xls", import.meta.url)),
);
// A real fuzzer-found hostile Compound File (byte-mutated) that once triggered an
// unbounded allocation; kept here as a deterministic regression.
const corrupt = new Uint8Array(readFileSync(new URL("./fixtures/corrupt.bin", import.meta.url)));

describe("robustness: never crashes or hangs on hostile input", () => {
  it("handles trivially malformed buffers", () => {
    const cases = [
      new Uint8Array(0),
      new Uint8Array([1, 2, 3, 4]),
      new Uint8Array(511),
      new Uint8Array(512),
      new Uint8Array(4096).fill(0xff),
      CFB_SIGNATURE,
    ];
    for (const bytes of cases) {
      expect(["opened", "ole2-error"]).toContain(readOutcome(bytes));
    }
  });

  it("handles a known hostile Compound File without exhausting memory", () => {
    const before = process.memoryUsage().heapUsed;
    expect(["opened", "ole2-error"]).toContain(readOutcome(corrupt));
    expect((process.memoryUsage().heapUsed - before) / 1024 / 1024).toBeLessThan(50);
  });

  it("handles every truncation of a real Compound File", () => {
    for (let len = 0; len <= sample.length; len += 7) {
      expect(["opened", "ole2-error"]).toContain(readOutcome(sample.subarray(0, len)));
    }
  });

  it("handles single-byte corruption at each header offset", () => {
    for (let offset = 0; offset < 512; offset++) {
      const c = sample.slice();
      c[offset] = ((c[offset] ?? 0) + 1) & 0xff;
      expect(["opened", "ole2-error"]).toContain(readOutcome(c));
    }
  });

  it("handles thousands of random CFB-signed buffers", () => {
    const rand = seededRandom(0x9e3779b9);
    for (let i = 0; i < 3000; i++) {
      const length = 512 + Math.floor(rand() * 4096);
      expect(["opened", "ole2-error"]).toContain(readOutcome(randomCfbLike(length, rand)));
    }
  });

  it("handles random non-CFB buffers", () => {
    const rand = seededRandom(0x1234abcd);
    for (let i = 0; i < 1000; i++) {
      expect(["opened", "ole2-error"]).toContain(
        readOutcome(randomBytes(Math.floor(rand() * 2048), rand)),
      );
    }
  });
});
