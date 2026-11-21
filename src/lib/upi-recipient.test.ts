import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { maskUpiId, parseUpiQrData, paymentMethodLabel, resolveRecipientName } from "./upi-recipient";

describe("Scan Any QR recipient data", () => {
  it("keeps a plain UPI ID separate from recipient name", () => {
    assert.deepEqual(parseUpiQrData("aman@okaxis"), { upiId: "aman@okaxis" });
    assert.equal(resolveRecipientName("", "", undefined), "UPI Recipient");
  });

  it("extracts QR recipient name, UPI ID, amount, and currency separately", () => {
    assert.deepEqual(
      parseUpiQrData("upi://pay?pa=aman%40okaxis&pn=Aman%20Prajapati&am=500&cu=INR"),
      { upiId: "aman@okaxis", recipientName: "Aman Prajapati", amount: 500, currency: "INR" },
    );
  });

  it("prefers the user's editable recipient name", () => {
    assert.equal(resolveRecipientName("  Aman P.  ", "Saved Beneficiary", "QR Name"), "Aman P.");
    assert.equal(resolveRecipientName("", "Saved Beneficiary", "QR Name"), "Saved Beneficiary");
  });

  it("masks the UPI name while preserving its provider", () => {
    assert.equal(maskUpiId("aman@okaxis"), "a•••@okaxis");
    assert.equal(maskUpiId(""), "");
  });

  it("uses the separately stored method and falls back for old rows", () => {
    assert.equal(paymentMethodLabel("upi", null), "UPI");
    assert.equal(paymentMethodLabel("bank_transfer", "aman@okaxis"), "Bank account");
    assert.equal(paymentMethodLabel(null, "aman@okaxis"), "UPI");
  });
});