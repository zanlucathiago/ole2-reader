---
"ole2-reader": minor
---

Initial release: a zero-dependency reader for OLE2 / Compound File Binary (CFB)
containers. `openOle2(bytes)` lists the storages and streams (`entries()`) and
returns any stream's raw bytes (`readStream`, `hasStream`), for both regular and
mini streams. Node and the browser, dual ESM/CJS, fully typed, and fuzz-hardened
to throw `Ole2Error` on malformed input rather than crash.
