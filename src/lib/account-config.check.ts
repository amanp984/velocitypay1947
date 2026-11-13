import assert from "node:assert/strict";
import {
  DEFAULT_ACCOUNT_VISIBILITY,
  isAccountFieldVisible,
  normalizeAccountVisibility,
} from "./account-config";

assert.equal(Object.values(DEFAULT_ACCOUNT_VISIBILITY).every(Boolean), true);

const visibility = normalizeAccountVisibility({ ifsc: false });
assert.equal(isAccountFieldVisible(visibility, "ifsc"), false);
assert.equal(isAccountFieldVisible(visibility, "holderName"), true);

console.info("Account visibility checks passed.");