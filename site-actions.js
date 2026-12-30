// Offers the page's own operations to the agents. The page's buttons call the same
// methods on App.page, so people and agents play by one set of rules.
import { estimateSpec, priceInput, productInput, quantityInput } from "./js/action-specs.js";
import { SUPPLIERS } from "./js/market-data.js";
import { App } from "./js/page.js";

const deskInput = { type: "string", enum: Object.keys(SUPPLIERS), description: "The desk's supplierId from website_get_giant_state." };
const input = (properties, required = Object.keys(properties)) => ({ type: "object", additionalProperties: false, required, properties });

/** Make the offers one after another, with a pause so the visitor can watch each one. */
async function makeOffers({ offers }) {
  const replies = [];
  for (const [index, offer] of offers.entries()) {
    if (index) await new Promise((done) => setTimeout(done, 700));
    const answer = App.page.offer(offer);
    replies.push(answer.ok ? answer : { supplierId: offer.supplierId, ...answer });
  }
  return { ok: replies.some((reply) => reply.ok), replies, secondsLeft: App.page.secondsLeft, version: App.page.version };
}

const SPECS = [
  {
    name: "get_giant_state",
    description: "Read the street: whether a giant is awake, seconds left, the product, how many shops and units are together, each desk's list price, current price and delivery charge, the best desk so far, the last vote, the visitor's own shop, and the state version. Call it before answering about any of these, and again in each turn: the visitor can also use the page. Never contains what other shops pay.",
    effect: "read", inputSchema: input({}), execute: () => App.page.state(),
  },
  estimateSpec,
  {
    name: "join_giant",
    description: "Add the visitor's shop to the street, or replace it. Call it only when the visitor wants to join and has given all four details. Refused while a giant is awake.",
    effect: "write",
    inputSchema: input({ shopName: { type: "string", minLength: 1, maxLength: 24, description: "The shop's name." }, productId: productInput, quantity: quantityInput, priceToday: priceInput }),
    execute: (args) => App.page.join(args),
  },
  {
    name: "wake_giant",
    description: "Gather every shop into one buyer for a product and get an opening price from all three desks. Starts the sixty seconds. Call it only when the visitor wants to bargain or get a deal. Refused if a giant is already awake: then carry on with that one.",
    effect: "write", inputSchema: input({ productId: productInput }), execute: (args) => App.page.wake(args),
  },
  {
    name: "make_offers",
    description: "Make one round of offers: up to three, one to each desk, each below what that desk asks now. Each offer costs five of the sixty seconds, and a desk hears at most four. Returns every desk's reply and new price. Can't be taken back, but commits nobody: only signing does.",
    effect: "write",
    inputSchema: input({
      offers: {
        type: "array", minItems: 1, maxItems: 3, description: "One offer for each desk still open.",
        items: input({ supplierId: deskInput, pricePerUnit: { type: "number", minimum: 0.01, maximum: 500, description: "Pounds a unit." } }),
      },
    }),
    execute: makeOffers,
  },
  {
    name: "call_vote",
    description: "Ask every shop in secret whether a desk's current price beats what it pays today. Shops that would lose stay home, which can raise the price for the rest. Returns the final price, how many join, and what the visitor's shop keeps. Commits nobody.",
    effect: "write", inputSchema: input({ supplierId: deskInput }), execute: (args) => App.page.callVote(args),
  },
  {
    name: "sign_deal",
    description: "Sign the demonstration deal with one desk for every shop that votes for it, and end the giant. Call it only when the visitor asked for a signed deal. Read website_get_giant_state or call the vote first in the same turn, and pass that version. The browser asks the visitor to confirm. Orders and charges nothing.",
    effect: "irreversible",
    inputSchema: input({ supplierId: deskInput, expectedVersion: { type: "integer", minimum: 0, description: "The version from the latest result in this turn." } }),
    execute: (args) => App.page.sign(args),
  },
];

export const registerActions = (actions) => SPECS.forEach((spec) => actions.register(spec));
