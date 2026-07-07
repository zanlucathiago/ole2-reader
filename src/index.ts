import { openCompoundFile, type CompoundFile } from "./cfb/compound-file";

export type { Ole2Entry } from "./cfb/compound-file";
export { Ole2Error } from "./errors";

// A read-only handle on an opened OLE2 / Compound File Binary container: list its
// storages and streams, and read a stream's raw bytes. This is the container
// layer that underlies legacy Microsoft binary formats — .xls, .doc, .ppt, .msg
// and more — so a format reader is built on top of `readStream`.
export type Ole2File = CompoundFile;

// Opens an OLE2 / Compound File from its bytes (an ArrayBuffer or Uint8Array,
// e.g. from fs.readFile or a file upload). Throws Ole2Error if the bytes aren't
// a Compound File or are structurally corrupt.
//
// @example
//   const ole = openOle2(await readFile("book.xls"));
//   ole.entries();                 // [{ name: "Workbook", type: "stream", size: 12345 }, ...]
//   const bytes = ole.readStream("Workbook");
export function openOle2(data: ArrayBuffer | Uint8Array): Ole2File {
  return openCompoundFile(data instanceof Uint8Array ? data : new Uint8Array(data));
}
