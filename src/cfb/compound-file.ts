import { ByteReader } from "../byte-reader";
import { parseCfbHeader, type CfbHeader } from "./cfb-header";
import { parseDirectory, findRoot, type DirectoryEntry } from "./directory";
import { buildFat, followChain, readChainBytes } from "./sector-chains";

// One directory entry surfaced to callers: a storage (folder) or a stream (a
// named blob such as "Workbook" in .xls or "WordDocument" in .doc).
export interface Ole2Entry {
  readonly name: string;
  readonly type: "root" | "storage" | "stream";
  readonly size: number; // stream length in bytes; 0 for storages
}

// A read-only view over an opened Compound File. Knows nothing about the format
// stored inside (Excel, Word, Outlook, …) — it just lists and extracts streams.
export interface CompoundFile {
  // All storage and stream entries, in directory order.
  entries(): Ole2Entry[];
  // The raw bytes of a named stream, or undefined if there is no such stream.
  readStream(name: string): Uint8Array | undefined;
  // Whether a stream with this exact name exists.
  hasStream(name: string): boolean;
}

const OBJECT_TYPE_STREAM = 2;

const OBJECT_TYPE_LABEL: Readonly<Record<number, Ole2Entry["type"]>> = {
  1: "storage",
  2: "stream",
  5: "root",
};

// Everything derived once when the file is opened, so each readStream call is a
// cheap lookup rather than a re-parse.
interface OpenedFile {
  readonly bytes: Uint8Array;
  readonly header: CfbHeader;
  readonly fat: number[];
  readonly directory: readonly DirectoryEntry[];
  readonly miniStream: Uint8Array;
  readonly miniFat: number[];
}

export function openCompoundFile(bytes: Uint8Array): CompoundFile {
  const header = parseCfbHeader(bytes);
  const fat = buildFat(bytes, header);
  const directory = parseDirectory(directoryBytes(bytes, header, fat));
  const file: OpenedFile = {
    bytes,
    header,
    fat,
    directory,
    miniStream: readMiniStreamContainer(bytes, header, fat, directory),
    miniFat: buildMiniFat(bytes, header, fat),
  };

  const findStream = (name: string): DirectoryEntry | undefined =>
    directory.find((e) => e.name === name && e.objectType === OBJECT_TYPE_STREAM);

  return {
    entries() {
      return directory
        .filter((e) => e.objectType in OBJECT_TYPE_LABEL)
        .map((e) => ({
          name: e.name,
          type: OBJECT_TYPE_LABEL[e.objectType] as Ole2Entry["type"],
          size: e.objectType === OBJECT_TYPE_STREAM ? e.size : 0,
        }));
    },
    readStream(name) {
      const entry = findStream(name);
      if (!entry) return undefined;
      return entry.size < header.miniStreamCutoff
        ? readMiniStream(file, entry)
        : readRegularStream(file, entry);
    },
    hasStream(name) {
      return findStream(name) !== undefined;
    },
  };
}

function directoryBytes(bytes: Uint8Array, header: CfbHeader, fat: number[]): Uint8Array {
  const chain = followChain(fat, header.firstDirSector);
  return readChainBytes(bytes, chain, header.sectorSize, chain.length * header.sectorSize);
}

// A stream at or above the cutoff lives directly in the main FAT sectors.
function readRegularStream(file: OpenedFile, entry: DirectoryEntry): Uint8Array {
  const chain = followChain(file.fat, entry.startSector);
  return readChainBytes(file.bytes, chain, file.header.sectorSize, entry.size);
}

// The root entry's chain is the container that holds all small streams packed
// into mini sectors; it is itself a regular stream in the main FAT.
function readMiniStreamContainer(
  bytes: Uint8Array,
  header: CfbHeader,
  fat: number[],
  directory: readonly DirectoryEntry[],
): Uint8Array {
  const root = findRoot(directory);
  if (!root) return new Uint8Array(0);
  const chain = followChain(fat, root.startSector);
  return readChainBytes(bytes, chain, header.sectorSize, root.size);
}

// The mini-FAT is a regular stream chain in the main file; each 4-byte entry
// links mini sectors the way the FAT links normal sectors.
function buildMiniFat(bytes: Uint8Array, header: CfbHeader, fat: number[]): number[] {
  const chain = followChain(fat, header.firstMiniFatSector);
  const raw = readChainBytes(bytes, chain, header.sectorSize, chain.length * header.sectorSize);
  return toU32Array(raw);
}

// A stream below the cutoff is stored in mini sectors within the mini-stream
// container, chained through the mini-FAT.
function readMiniStream(file: OpenedFile, entry: DirectoryEntry): Uint8Array {
  const { miniStream, miniFat, header } = file;
  const chain = followChain(miniFat, entry.startSector);
  const out = new Uint8Array(chain.length * header.miniSectorSize);
  chain.forEach((id, index) => {
    const start = id * header.miniSectorSize;
    out.set(
      miniStream.subarray(start, start + header.miniSectorSize),
      index * header.miniSectorSize,
    );
  });
  return out.subarray(0, entry.size);
}

function toU32Array(raw: Uint8Array): number[] {
  const reader = new ByteReader(raw);
  const values: number[] = [];
  const count = Math.floor(raw.length / 4);
  for (let i = 0; i < count; i++) values.push(reader.u32());
  return values;
}
