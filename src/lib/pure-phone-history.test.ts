import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { maskPhonePeAccount } from "./pure-phone-history";

describe("PHONE PE account masking", () => {
  it("shows exactly the final four account digits", () => {
    assert.equal(maskPhonePeAccount("1234567890"), "XXXXXXXXXX7890");
  });

  it("keeps a stable mask when its input is already masked", () => {
    assert.equal(maskPhonePeAccount("xx 0035"), "XXXXXXXXXX0035");
  });

  it("renders the supplied preview's last four digits without exposing an account number", () => {
    assert.equal(maskPhonePeAccount("3902"), "XXXXXXXXXX3902");
  });

  it("does not display an account value when there are no digits", () => {
    assert.equal(maskPhonePeAccount(""), "");
  });
});