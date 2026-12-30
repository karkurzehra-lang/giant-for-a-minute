// The two reads that the page and the bridge both offer, with one description each.
import { Giant } from "./giant.js";
import { PRODUCTS } from "./market-data.js";

export const productInput = {
  type: "string", enum: Object.keys(PRODUCTS),
  description: "cups is paper cups, by the case of 1,000. oat is oat milk, by the case of 12 litres. flour is strong flour, by the 16 kg sack.",
};
export const quantityInput = { type: "integer", minimum: 1, maximum: 200, description: "Units the shop buys a month." };
export const priceInput = { type: "number", minimum: 1, maximum: 500, description: "Pounds the shop pays for one unit today, such as 68 or 21.5." };

export const estimateSpec = {
  name: "estimate_saving",
  description: "Work out what one shop would keep a month if it joined a giant for a product, by playing a whole bargaining minute on a fresh sample street. Changes nothing. Call it when someone asks whether they would save. Needs the product, units a month and the price a unit paid today.",
  effect: "read",
  inputSchema: {
    type: "object", additionalProperties: false, required: ["productId", "quantity", "priceToday"],
    properties: { productId: productInput, quantity: quantityInput, priceToday: priceInput },
  },
  execute: (args) => Giant.estimate(args),
};
