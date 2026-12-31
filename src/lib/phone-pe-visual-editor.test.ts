import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PHONE_PE_EDITOR,
  PHONE_PE_EDITOR_LAYERS,
  PHONE_PE_EDITOR_SCREENS,
  isRequiredPhonePeDisclosure,
  normalizePhonePeEditor,
  resolvePhonePeEditorElement,
  setPhonePeEditorElement,
} from "./phone-pe-visual-editor";

describe("PHONE PE visual editor layout", () => {
  it("keeps every selectable element ID unique on its screen", () => {
    for (const screen of PHONE_PE_EDITOR_SCREENS) {
      const ids = PHONE_PE_EDITOR_LAYERS[screen].map((layer) => layer.id);
      assert.equal(new Set(ids).size, ids.length, `${screen} contains duplicate selectable IDs`);
    }
  });

  it("clamps geometry and drops unsafe color values", () => {
    const normalized = normalizePhonePeEditor({
      elements: { home: { "home.hero": { x: 9000, y: -9000, width: 0, fontSize: 200, fontFamily: "invalid-font", color: "url(javascript:alert(1))" } } },
    });
    const hero = normalized.elements.home["home.hero"];
    assert.equal(hero.x, 2000);
    assert.equal(hero.y, -2000);
    assert.equal(hero.width, 1);
    assert.equal(hero.fontSize, 64);
    assert.equal(hero.fontFamily, undefined);
    assert.equal(hero.color, undefined);
  });

  it("keeps supported per-layer font families", () => {
    const normalized = normalizePhonePeEditor({
      elements: { home: { "home.hero": { fontFamily: "roboto" } } },
    });
    assert.equal(normalized.elements.home["home.hero"]?.fontFamily, "roboto");
  });

  it("normalizes independent responsive size and text presentation controls", () => {
    const normalized = normalizePhonePeEditor({
      elements: { home: { "home.title": { width: 75, widthUnit: "%", height: 24, heightUnit: "%", verticalAlign: "center", letterSpacing: 1.5, lineHeight: 1.25, textTransform: "uppercase", textDecoration: "underline", imageFit: "cover" } } },
    });
    const title = normalized.elements.home["home.title"];
    assert.equal(title.width, 75);
    assert.equal(title.widthUnit, "%");
    assert.equal(title.height, 24);
    assert.equal(title.heightUnit, "%");
    assert.equal(title.verticalAlign, "center");
    assert.equal(title.letterSpacing, 1.5);
    assert.equal(title.lineHeight, 1.25);
    assert.equal(title.textTransform, "uppercase");
    assert.equal(title.textDecoration, "underline");
    assert.equal(title.imageFit, "cover");
  });

  it("persists independently registered Home action elements", () => {
    const configured = setPhonePeEditorElement(DEFAULT_PHONE_PE_EDITOR, "home", "home.action.scan.icon", { x: 12, xUnit: "%" });
    const normalized = normalizePhonePeEditor(configured);
    const layer = resolvePhonePeEditorElement(normalized, "home", "home.action.scan.icon");
    assert.equal(layer.x, 12);
    assert.equal(layer.xUnit, "%");
  });

  it("viewport overrides do not overwrite the shared default layout", () => {
    const mobile = setPhonePeEditorElement(DEFAULT_PHONE_PE_EDITOR, "home", "home.hero", { x: 24 }, "smallMobile");
    assert.equal(resolvePhonePeEditorElement(mobile, "home", "home.hero").x, undefined);
    assert.equal(resolvePhonePeEditorElement(mobile, "home", "home.hero", "smallMobile").x, 24);
    assert.equal(resolvePhonePeEditorElement(mobile, "home", "home.hero", "desktop").x, undefined);
  });

  it("only registered element ids can be changed", () => {
    const unchanged = setPhonePeEditorElement(DEFAULT_PHONE_PE_EDITOR, "home", "transactions.amount", { color: "#ff0000" });
    assert.equal(unchanged, DEFAULT_PHONE_PE_EDITOR);
  });

  it("keeps History rows and Details content independently editable without making the whole card movable", () => {
    const history = setPhonePeEditorElement(DEFAULT_PHONE_PE_EDITOR, "history", "history.row", { x: 12, xUnit: "%" });
    const details = setPhonePeEditorElement(DEFAULT_PHONE_PE_EDITOR, "details", "details.recipient.name", { x: 8, xUnit: "%" });
    assert.equal(resolvePhonePeEditorElement(history, "history", "history.row").x, 12);
    assert.equal(resolvePhonePeEditorElement(details, "details", "details.recipient.name").x, 8);
    assert.equal(PHONE_PE_EDITOR_LAYERS.details.find((layer) => layer.id === "details.card")?.movable, false);
    assert.ok(!PHONE_PE_EDITOR_LAYERS.details.some((layer) => layer.id === "details.header.disclosure"));
    assert.ok(PHONE_PE_EDITOR_LAYERS.details.some((layer) => layer.id === "details.account.holderColon"));
    assert.ok(PHONE_PE_EDITOR_LAYERS.details.some((layer) => layer.id === "details.account.holder"));
    assert.equal(PHONE_PE_EDITOR_LAYERS.details.find((layer) => layer.id === "details.recipient")?.movable, false);
    assert.equal(PHONE_PE_EDITOR_LAYERS.details.find((layer) => layer.id === "details.account")?.movable, false);
    assert.ok(PHONE_PE_EDITOR_LAYERS.history.some((layer) => layer.id === "history.row.recipientName"));
    assert.ok(!PHONE_PE_EDITOR_LAYERS.history.some((layer) => layer.id === "history.row.recipientAccount"));
    assert.ok(!PHONE_PE_EDITOR_LAYERS.history.some((layer) => layer.id === "history.row.recipientBank"));
    assert.ok(PHONE_PE_EDITOR_LAYERS.details.some((layer) => layer.id === "details.recipient.account"));
    assert.ok(PHONE_PE_EDITOR_LAYERS.receipt.some((layer) => layer.id === "receipt.recipient.bank"));
  });

  it("registers the independently selectable PHONE PE detail fields from header through footer", () => {
    const detailIds = new Set(PHONE_PE_EDITOR_LAYERS.details.map((layer) => layer.id));
    const requiredIds = [
      "details.header", "details.back.icon", "details.location.icon", "details.status", "details.dateTime",
      "details.recipient.heading", "details.recipient.logo", "details.recipient.name",
      "details.recipient.account", "details.recipient.bank", "details.recipient.amount",
      "details.account.holderLabel", "details.account.holderColon", "details.account.holder",
      "details.transfer.icon", "details.transfer.heading", "details.transfer.chevron",
      "details.transaction.label", "details.transaction.value", "details.transaction.copy",
      "details.source.label", "details.source.logo", "details.source.account", "details.source.amount",
      "details.reference.label", "details.reference.value", "details.reference.copy",
      "details.action.sendAgain.icon", "details.action.sendAgain.label",
      "details.action.history.icon", "details.action.history.label",
      "details.action.split.icon", "details.action.split.label",
      "details.action.share.icon", "details.action.share.label",
      "details.support.icon", "details.support.title", "details.support.arrow",
      "details.disclosure.brand", "details.disclosure.simulation",
    ];
    for (const id of requiredIds) assert.ok(detailIds.has(id), `missing detail editor layer: ${id}`);
    assert.ok(!detailIds.has("details.account.number"));
    for (const removedId of [
      "details.dateTime.label", "details.dateTime.value",
      "details.paymentMethod.label", "details.paymentMethod.value", "details.paymentMethod",
      "details.statusRow.label", "details.statusRow.value", "details.statusRow",
    ]) assert.ok(!detailIds.has(removedId), `removed detail layer is still registered: ${removedId}`);
  });

  it("keeps application references on Home but excludes them from History row layers", () => {
    assert.ok(PHONE_PE_EDITOR_LAYERS.home.some((layer) => layer.id === "home.latestReference.value"));
    assert.ok(!PHONE_PE_EDITOR_LAYERS.history.some((layer) => layer.id === "history.row.reference"));
    assert.ok(PHONE_PE_EDITOR_LAYERS.history.some((layer) => layer.id === "history.row.receiverLogo"));
    assert.ok(PHONE_PE_EDITOR_LAYERS.history.some((layer) => layer.id === "history.row.senderLogo"));
    for (const hiddenId of [
      "history.row.recipientAccount", "history.row.recipientUpiId", "history.row.recipientBank",
      "history.row.paymentMethod", "history.row.time", "history.row.senderBank",
      "history.row.senderAccount", "history.row.status", "history.row.statusLabel",
    ]) assert.ok(!PHONE_PE_EDITOR_LAYERS.history.some((layer) => layer.id === hiddenId), `${hiddenId} must not be selectable on History`);
  });

  it("registers the PHONE PE Home help, four bill shortcuts, and SIM preview controls", () => {
    const homeIds = new Set(PHONE_PE_EDITOR_LAYERS.home.map((layer) => layer.id));
    const navigationIds = new Set(PHONE_PE_EDITOR_LAYERS.navigation.map((layer) => layer.id));
    for (const id of [
      "home.help", "home.help.icon", "home.hero.demoNotice", "home.promo.disclosure",
      "home.bill.mobile.icon", "home.bill.rent.icon", "home.bill.electricity.icon", "home.bill.loan.icon",
      "home.bills.simDelivery.icon", "home.bills.simDelivery", "home.bills.simDelivery.title", "home.bills.simDelivery.notice", "home.bills.simDelivery.moreLabel",
    ]) assert.ok(homeIds.has(id), `missing Home editor layer: ${id}`);
    for (const id of ["home.search", "home.search.icon", "home.notifications", "home.notifications.icon"]) {
      assert.ok(!homeIds.has(id), `removed Home hero shortcut is still registered: ${id}`);
    }
    assert.ok(navigationIds.has("navigation.search"));
    assert.ok(navigationIds.has("navigation.alerts"));
    assert.ok(!homeIds.has("home.bill.other.icon"));
    assert.ok(!homeIds.has("home.bill.other.label"));
  });

  it("keeps simulated-payment disclosure layers visible, locked, and uneditable", () => {
    const config = normalizePhonePeEditor({
      elements: { home: { "home.disclosure": { visible: false, locked: false, content: "" } } },
    });
    const disclosure = resolvePhonePeEditorElement(config, "home", "home.disclosure");
    assert.equal(isRequiredPhonePeDisclosure("home.disclosure"), true);
    assert.equal(disclosure.visible, true);
    assert.equal(disclosure.locked, true);
    assert.equal(setPhonePeEditorElement(config, "home", "home.disclosure", { visible: false, content: "" }), config);
  });

  it("keeps Home promotion disclosures visible and uneditable", () => {
    for (const id of ["home.hero.demoNotice", "home.promo.disclosure"]) {
      const config = normalizePhonePeEditor({ elements: { home: { [id]: { visible: false, locked: false, content: "" } } } });
      const disclosure = resolvePhonePeEditorElement(config, "home", id);
      assert.equal(isRequiredPhonePeDisclosure(id), true);
      assert.equal(disclosure.visible, true);
      assert.equal(disclosure.locked, true);
      assert.equal(setPhonePeEditorElement(config, "home", id, { visible: false, content: "" }), config);
    }
  });

  it("keeps the History test-transaction notice visible and uneditable", () => {
    const config = normalizePhonePeEditor({
      elements: { history: { "history.notice": { visible: false, locked: false, content: "" } } },
    });
    const notice = resolvePhonePeEditorElement(config, "history", "history.notice");
    assert.equal(isRequiredPhonePeDisclosure("history.notice"), true);
    assert.equal(notice.visible, true);
    assert.equal(notice.locked, true);
    assert.equal(setPhonePeEditorElement(config, "history", "history.notice", { visible: false, content: "" }), config);
  });

  it("normalizes group IDs for independent multi-layer movement", () => {
    const grouped = setPhonePeEditorElement(DEFAULT_PHONE_PE_EDITOR, "details", "details.recipient.name", { groupId: "recipient row!" });
    const element = resolvePhonePeEditorElement(grouped, "details", "details.recipient.name");
    assert.equal(element.groupId, "recipientrow");
  });
});