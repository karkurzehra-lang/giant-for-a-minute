# Giant for a Minute

Small shops join into one giant buyer for sixty seconds, bargain with wholesalers, and go back to being small shops.

An entry for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/).

**Live site:** https://karkurzehra-lang.github.io/giant-for-a-minute/

## The idea

A café that buys six cases of paper cups a month pays a small-shop price. Fourteen of them together would not. But forming a buying group takes meetings, trust and someone to run it, so it rarely happens.

Here, a group lasts one minute. The shops' agents stack up into one giant, which bargains with three wholesale desks. Then every shop votes in secret. A shop that would lose money stays home, even if that raises the price for the rest.

The giant would earn its keep by taking 8% of what it saves, and nothing if it saves nothing.

## The agents

They run in the visitor's browser, on the visitor's own AI key.

| Agent | Job | Can't |
| --- | --- | --- |
| `giant_host` | Talks with the shop owner, estimates a saving, joins a shop, wakes the giant | Bargain or sign |
| `giant_bargainer` | Makes up to twelve offers, five seconds each | Bluff or sign |
| `shops_keeper` | Calls the secret vote and signs | Sign before the visitor confirms |

The page also works without a key: its button plays the same rules with a fixed bargaining habit.

Other agentic sites can call the network at `https://karkurzehra-lang.github.io/giant-for-a-minute/giant_for_a_minute`. They can read the street and ask what a shop would save.

## Files

- `js/giant.js`: the rules, with no page and no network in them
- `js/market-data.js`: the invented shops, desks and prices
- `js/page.js`, `js/street.js`: the page and its drawing
- `site-actions.js`, `bridge/bridge-actions.js`: what this site's agents and other sites' agents may do
- `giant_for_a_minute.hocon`: the source of the agent network. `giant_for_a_minute.network.json` is built from it
- `runtime/`: the browser runtime from [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web), unchanged, under its own license

Run the tests with `node --test "tests/*.test.mjs"`. To run the site, serve this folder over HTTP.

## Limits

- The shops, wholesalers, quantities and prices are invented. Nothing is ordered and no money moves.
- The desks follow written rules. They are not real companies and have not agreed to anything.
- What the other sample shops pay is hidden from the agents and the page, but it is in the public source code. A real service would keep it on each shop's side.

## Credits

Claude, an AI assistant, helped develop the idea, code and text. Fonts: Bricolage Grotesque and Figtree, under the SIL Open Font License.
