// Run: node --test "tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { Giant } from "../js/giant.js";
import { PRODUCTS, SHOPS } from "../js/market-data.js";

const play = (productId) => {
  const giant = new Giant();
  giant.wake({ productId });
  for (let next = giant.nextOffer(); next; next = giant.nextOffer()) assert.ok(giant.offer(next).ok);
  return giant;
};

test("a minute is twelve offers, and every desk ends below its list price", () => {
  for (const id of Object.keys(PRODUCTS)) {
    const giant = play(id);
    assert.ok(giant.log.length <= 12);
    for (const desk of Object.values(giant.desks)) assert.ok(desk.ask < desk.list);
    assert.equal(giant.secondsLeft, 60 - giant.log.length * 5);
  }
});

test("nobody who joins loses money, and the money adds up", () => {
  for (const id of Object.keys(PRODUCTS)) {
    const giant = play(id);
    for (const desk of Object.keys(giant.desks)) {
      const vote = giant.countVote(desk);
      for (const line of vote.lines) {
        const shop = SHOPS.find((item) => item.id === line.id);
        assert.ok(line.keeps > 0);
        assert.equal(line.cost + line.keeps + line.share, shop.need[id] * shop.pays[id]);
      }
    }
  }
});

test("the giant only quotes a rival price that a desk really gave", () => {
  const giant = play("flour");
  const given = new Set(giant.log.flatMap((entry) => [entry.ask, entry.before]));
  for (const entry of giant.log) if (entry.rivalQuoted) assert.ok(given.has(entry.rivalQuoted.ask));
});

test("what other shops pay never leaves in the state", () => {
  const giant = play("cups");
  giant.callVote({ supplierId: giant.bestDesk() });
  const text = JSON.stringify(giant.state());
  assert.ok(!text.includes("pays\":6") && !text.includes("Nonna"));
});

test("signing refuses a stale version and an empty street", () => {
  const giant = new Giant();
  assert.equal(giant.sign({ supplierId: "harrow" }).ok, false);
  giant.wake({ productId: "oat" });
  assert.equal(giant.sign({ supplierId: "harrow", expectedVersion: giant.version - 1 }).ok, false);
});

test("a shop that joined for another product leaves, and is told so", () => {
  const giant = new Giant();
  giant.join({ shopName: "Test", productId: "cups", quantity: 5, priceToday: 68 });
  const woke = giant.wake({ productId: "oat" });
  assert.equal(giant.mine, null);
  assert.match(woke.note, /joined for paper cups/);
});
