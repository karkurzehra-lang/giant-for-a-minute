// What other agentic sites may ask this one. Both reads run on a fresh sample street, so
// they show only public facts and nothing one visitor did on the page.
import { estimateSpec } from "../js/action-specs.js";
import { Giant } from "../js/giant.js";

const shared = { availability: "bridge", callerOrigins: ["*"] };

export const registerActions = (actions) => {
  actions.register({
    ...shared,
    name: "get_giant_state",
    description: "Read the sample street before any giant wakes: what it trades, how many shops and units are together, and each desk's list price and delivery charge. Changes nothing.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => new Giant().state(),
  });
  actions.register({ ...estimateSpec, ...shared });
};
