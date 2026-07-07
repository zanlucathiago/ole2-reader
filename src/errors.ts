// Thrown for any input that isn't a valid OLE2 / Compound File, or that is
// structurally corrupt (bad signature, truncated, cyclic/oversized chains).
// Carries a message that names the offending value and what was expected, so
// callers can branch on it to tell "not a compound file" from a real bug.
export class Ole2Error extends Error {
  constructor(message: string) {
    super(message);
    this.name = "Ole2Error";
  }
}
