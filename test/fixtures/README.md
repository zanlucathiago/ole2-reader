# Test fixtures

## `sample-workbook.xls`

A **synthetic** OLE2 / Compound File — an Excel 97-2003 workbook generated with
Python's `xlwt`. We use it purely as a real, valid compound file: it has a root
storage and a single `Workbook` stream, which exercises the full container read
path (header → FAT → directory → stream) without this library needing to
understand the BIFF content inside.

It's committed on purpose so the tests run against a real compound file with no
external tooling. Regenerate with:

```py
import xlwt
wb = xlwt.Workbook()
s = wb.add_sheet("Types")
s.write(0, 0, "Emitente")
wb.save("test/fixtures/sample-workbook.xls")
```

## `corrupt.bin`

A **hostile** compound file: a byte-mutated workbook that a fuzzer found could
trigger an unbounded allocation before the reader was hardened. Committed as a
deterministic regression (`test/robustness.test.ts`): opening it must throw
`Ole2Error` and must not exhaust memory. Do not "repair" it.
