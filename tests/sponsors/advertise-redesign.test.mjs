import assert from "node:assert/strict";
import {describe,test} from "node:test";
import {readFileSync} from "node:fs";
const js=readFileSync(new URL("../../assets/js/sponsors.js",import.meta.url),"utf8");
const css=readFileSync(new URL("../../assets/css/shell.css",import.meta.url),"utf8");
describe("advertise redesign",()=>{
  test("inventory header + slots left + toggle + per-day + calendar + mock",()=>{
    for(const t of ["sp-inv-head","slotsLeftText","sp-dur-toggle","perDay","calendarStrip","placementMock","of \"+inv.capacity+\" left","Next 14 days"])assert.ok(js.includes(t),t);
    for(const c of [".sp-left-pill",".sp-cal-day",".sp-mock",".sp-toggle-btn",".sp-inv-head"])assert.ok(css.includes(c),c);
  });
  test("no dashed slot cards",()=>{assert.ok(!css.includes(".sp-slotpick{display:flex;gap:10px;align-items:flex-start;background:var(--yellow-soft);border:2px dashed"));});
});
