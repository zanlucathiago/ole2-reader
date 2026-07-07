import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { openOle2, Ole2Error } from "../src/index";

// A real Compound File: an Excel 97-2003 workbook, which stores its data in an
// OLE2 container with a single "Workbook" stream under the root. It exercises the
// full read path (header → FAT → directory → stream) without depending on any
// format-specific parsing. See test/fixtures/README.md.
const workbook = new Uint8Array(
  readFileSync(new URL("./fixtures/sample-workbook.xls", import.meta.url)),
);

describe("openOle2 (integration on a real Compound File)", () => {
  it("lists the storage and stream entries", () => {
    const entries = openOle2(workbook).entries();
    expect(entries).toEqual([
      { name: "Root Entry", type: "root", size: 0 },
      { name: "Workbook", type: "stream", size: 4096 },
    ]);
  });

  it("reads a named stream's raw bytes", () => {
    const bytes = openOle2(workbook).readStream("Workbook");
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes?.length).toBe(4096);
    // The workbook stream begins with a BIFF BOF record (type 0x0809).
    expect(bytes?.[0]).toBe(0x09);
    expect(bytes?.[1]).toBe(0x08);
  });

  it("reports stream existence", () => {
    const ole = openOle2(workbook);
    expect(ole.hasStream("Workbook")).toBe(true);
    expect(ole.hasStream("Nope")).toBe(false);
  });

  it("returns undefined for a missing stream", () => {
    expect(openOle2(workbook).readStream("DoesNotExist")).toBeUndefined();
  });

  it("does not read a storage/root as a stream", () => {
    const ole = openOle2(workbook);
    expect(ole.hasStream("Root Entry")).toBe(false);
    expect(ole.readStream("Root Entry")).toBeUndefined();
  });

  it("accepts an ArrayBuffer as well as a Uint8Array", () => {
    const ab = workbook.buffer.slice(
      workbook.byteOffset,
      workbook.byteOffset + workbook.byteLength,
    );
    expect(openOle2(ab).hasStream("Workbook")).toBe(true);
  });

  it("throws Ole2Error when the bytes are not a Compound File", () => {
    expect(() => openOle2(new Uint8Array([1, 2, 3, 4]))).toThrow(Ole2Error);
  });
});
