# ole2-reader

## 0.2.0

### Minor Changes

- [`a9cba23`](https://github.com/zanlucathiago/ole2-reader/commit/a9cba236e0de18183aff782952d9fe6231ae5c39) Thanks [@zanlucathiago](https://github.com/zanlucathiago)! - Initial release: a zero-dependency reader for OLE2 / Compound File Binary (CFB)
  containers. `openOle2(bytes)` lists the storages and streams (`entries()`) and
  returns any stream's raw bytes (`readStream`, `hasStream`), for both regular and
  mini streams. Node and the browser, dual ESM/CJS, fully typed, and fuzz-hardened
  to throw `Ole2Error` on malformed input rather than crash.
