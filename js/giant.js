// The rules of the giant: how it gathers, how desks answer it, how shops vote, how it
// ends. No page and no network in here, so the page, the agents, the bridge and the
// tests all run the same rules.
import {
  GIANT_SHARE, LIFE_SECONDS, PRODUCTS, SECONDS_PER_OFFER, SHOPS, SUPPLIERS,
} from "./market-data.js";

export const pounds = (pence) => `£${(pence / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const refuse = (reason) => ({ ok: false, reason });

export class Giant {
  constructor() {
    this.listeners = [];
    this.mine = null;
    this.version = 0;
    this.clear("cups");
  }

  /** Call back with an event name after every change. */
  onChange(listener) {
    this.listeners.push(listener);
  }

  changed(event, detail = {}) {
    this.version += 1;
    for (const listener of this.listeners) listener(event, detail);
  }

  clear(productId) {
    this.productId = productId;
    this.stage = "asleep"; // asleep, awake, signed
    this.secondsLeft = LIFE_SECONDS;
    this.desks = {};
    this.log = [];
    this.vote = null;
    this.receipt = null;
  }

  get product() {
    return PRODUCTS[this.productId];
  }

  /** Every shop that would be part of a giant for this product, the visitor's included. */
  members() {
    const members = SHOPS.map((shop) => ({
      id: shop.id, name: shop.name, kind: shop.kind,
      quantity: shop.need[this.productId], pays: shop.pays[this.productId],
    }));
    if (this.mine) members.push({ id: "mine", kind: "your shop", ...this.mine });
    return members;
  }

  volume() {
    return this.members().reduce((sum, shop) => sum + shop.quantity, 0);
  }

  /** The lowest price a desk can live with at this volume. Never shown to anyone. */
  static floor(supplier, productId, volume) {
    const cut = supplier.maxCut * volume / (volume + supplier.half);
    return Math.round(supplier.list[productId] * (1 - cut));
  }

  // ---- What a visitor or an agent can do ----

  /** Add or replace the visitor's shop. */
  join({ shopName, productId, quantity, priceToday }) {
    const name = String(shopName ?? "").trim().slice(0, 24);
    const pays = Math.round(Number(priceToday) * 100);
    if (this.stage === "awake") return refuse("The giant is already bargaining. Send it home first, then join the next one.");
    if (!name) return refuse("The shop needs a name.");
    if (!Object.hasOwn(PRODUCTS, productId)) return refuse("Choose paper cups, oat milk or strong flour.");
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 200) return refuse("The monthly quantity must be a whole number from 1 to 200.");
    if (!(pays >= 100 && pays <= 50000)) return refuse("The price you pay today must be between £1 and £500 a unit.");
    this.clear(productId);
    this.mine = { name, quantity, pays };
    this.changed("joined");
    return { ok: true, ...this.state() };
  }

  /** Switch to a product. A shop that joined for another one leaves, and this says so. */
  choose(productId) {
    const left = this.mine && productId !== this.productId
      ? `${this.mine.name} joined for ${this.product.name.toLowerCase()}, so it isn't in this giant. Join again to add it.` : "";
    if (left) this.mine = null;
    this.clear(productId);
    return left;
  }

  /** Gather the street into one buyer and get an opening price from all three desks. */
  wake({ productId }) {
    if (!Object.hasOwn(PRODUCTS, productId)) return refuse("Choose paper cups, oat milk or strong flour.");
    if (this.stage === "awake") return refuse("A giant is already awake. Finish with it or send it home first.");
    const left = this.choose(productId);
    const volume = this.volume();
    for (const supplier of Object.values(SUPPLIERS)) {
      const list = supplier.list[productId];
      const floor = Giant.floor(supplier, productId, volume);
      this.desks[supplier.id] = { list, ask: Math.round(list - (list - floor) * 0.3), offers: 0, status: "open" };
    }
    this.stage = "awake";
    this.changed("woke");
    return { ok: true, ...(left ? { note: left } : {}), ...this.state() };
  }

  /** Make one offer to one desk. It costs five of the giant's sixty seconds. */
  offer({ supplierId, pricePerUnit }) {
    if (this.stage !== "awake") return refuse("There is no giant awake. Wake one first.");
    const supplier = Object.hasOwn(SUPPLIERS, supplierId) ? SUPPLIERS[supplierId] : null;
    if (!supplier) return refuse("There is no such desk.");
    const desk = this.desks[supplierId];
    const price = Math.round(Number(pricePerUnit) * 100);
    if (!(price > 0)) return refuse("The offer must be a price above £0.");
    if (this.secondsLeft < SECONDS_PER_OFFER) return refuse("The giant's minute is over. Call the vote.");
    if (desk.status === "final") return refuse(`${supplier.name} has given its final price, ${pounds(desk.ask)}.`);
    if (price >= desk.ask) return refuse(`${supplier.name} already asks less than that: ${pounds(desk.ask)}.`);

    const floor = Giant.floor(supplier, this.productId, this.volume());
    const before = desk.ask;
    const rival = this.bestRival(supplierId);
    const insulted = price < floor * 0.8;
    let give = supplier.give * (insulted ? 0.35 : 1);
    if (rival && rival.ask < desk.ask) give += 0.16;
    if (price >= floor && desk.ask - price <= desk.list * 0.02) {
      desk.ask = price;
    } else {
      desk.ask = Math.round(desk.ask - (desk.ask - Math.max(floor, price)) * give);
    }
    desk.offers += 1;
    if (desk.offers >= 4 || desk.ask - floor <= desk.list * 0.006) desk.status = "final";
    this.secondsLeft -= SECONDS_PER_OFFER;
    this.vote = null;
    const entry = {
      supplierId, offered: price, before, ask: desk.ask,
      reply: Giant.reply({ price, before, desk, insulted, rival, turn: this.log.length }),
      rivalQuoted: rival && rival.ask < before ? rival : null,
    };
    this.log.push(entry);
    this.changed("offered", entry);
    return {
      ok: true, desk: supplier.name, offered: pounds(price), nowAsks: pounds(desk.ask),
      reply: entry.reply, finalPrice: desk.status === "final", secondsLeft: this.secondsLeft, version: this.version,
    };
  }

  static reply({ price, before, desk, insulted, rival, turn }) {
    const ask = pounds(desk.ask);
    if (desk.ask === price) return `Done. ${ask}.`;
    if (insulted) return `That's not an offer, that's a dare. ${ask}.`;
    if (desk.status === "final") return [`${ask}, and that's my last word.`, `${ask}. Not a penny under.`, `${ask}. Take it or walk.`][turn % 3];
    if (rival && rival.ask < before) {
      return [`They said what? Fine. ${ask}.`, `I can't lose the whole street. ${ask}.`, `${ask}. You're heavier than you look.`, `All right, ${ask}. Mind the ceiling.`][turn % 4];
    }
    return [`Not at ${pounds(price)}. I can do ${ask}.`, `I'm already the cheapest here. ${ask}.`][turn % 2];
  }

  /** The lowest price another desk has really given. The giant can't quote any other. */
  bestRival(supplierId) {
    let best = null;
    for (const [id, desk] of Object.entries(this.desks)) {
      if (id !== supplierId && (!best || desk.ask < best.ask)) best = { supplierId: id, ask: desk.ask };
    }
    return best;
  }

  /**
   * Ask every shop, in secret, whether this desk's price beats what it pays today. A shop
   * that would lose stays home. That shrinks the giant and raises the price, so the rest
   * are asked again until nobody else leaves.
   */
  countVote(supplierId) {
    const supplier = SUPPLIERS[supplierId];
    const fullFloor = Giant.floor(supplier, this.productId, this.volume());
    let staying = this.members();
    let price = this.desks[supplierId].ask;
    for (;;) {
      const next = staying.filter((shop) => (shop.pays - price) * shop.quantity - supplier.drop > 0);
      if (next.length === staying.length) break;
      staying = next;
      if (!staying.length) break;
      const volume = staying.reduce((sum, shop) => sum + shop.quantity, 0);
      price = Math.round(this.desks[supplierId].ask * Giant.floor(supplier, this.productId, volume) / fullFloor);
    }
    const lines = staying.map((shop) => {
      const saving = (shop.pays - price) * shop.quantity - supplier.drop;
      const share = Math.round(saving * GIANT_SHARE);
      return { id: shop.id, name: shop.name, quantity: shop.quantity, cost: price * shop.quantity + supplier.drop, keeps: saving - share, share };
    });
    const sum = (field) => lines.reduce((total, line) => total + line[field], 0);
    return {
      supplierId, price, drop: supplier.drop, lines, in: lines.length,
      out: this.members().filter((shop) => !staying.some((other) => other.id === shop.id)).map((shop) => shop.id),
      volume: sum("quantity"), keeps: sum("keeps"), share: sum("share"),
    };
  }

  callVote({ supplierId }) {
    if (this.stage !== "awake") return refuse("There is no giant awake. Wake one first.");
    if (!Object.hasOwn(SUPPLIERS, supplierId)) return refuse("There is no such desk.");
    this.vote = this.countVote(supplierId);
    this.changed("voted");
    return { ok: true, vote: this.publicVote(), version: this.version };
  }

  /** The desk whose vote saves the street the most. */
  bestDesk() {
    if (this.stage !== "awake") return null;
    return Object.keys(SUPPLIERS).map((id) => this.countVote(id)).sort((a, b) => b.keeps - a.keeps)[0].supplierId;
  }

  /** Read-only: would signing work, and what exactly would be signed? */
  checkSign({ supplierId, expectedVersion }) {
    if (this.stage !== "awake") return refuse("There is no giant awake, so there is nothing to sign.");
    if (!Object.hasOwn(SUPPLIERS, supplierId)) return refuse("There is no such desk.");
    if (expectedVersion !== undefined && expectedVersion !== this.version) return refuse("Something changed since that price was read. Read the state again.");
    const vote = this.countVote(supplierId);
    if (!vote.in) return refuse("No shop would save money at this desk, so nobody will sign.");
    return { ok: true, vote };
  }

  sign(args) {
    const check = this.checkSign(args);
    if (!check.ok) return check;
    this.vote = check.vote;
    this.receipt = { number: `GIANT-${String(1000 + this.version)}`, ...check.vote };
    this.stage = "signed";
    this.changed("signed");
    return { ok: true, receipt: this.receipt.number, vote: this.publicVote(), note: "Demonstration only. Nothing was ordered or paid.", version: this.version };
  }

  sendHome() {
    this.clear(this.productId);
    this.changed("home");
  }

  // ---- The giant's own habit, used by the page's button and by estimates ----

  /** The next offer the giant would make by itself, or null when it is done. */
  nextOffer() {
    if (this.stage !== "awake" || this.secondsLeft < SECONDS_PER_OFFER) return null;
    const open = Object.entries(this.desks).filter(([, desk]) => desk.status === "open");
    if (!open.length) return null;
    const fewest = Math.min(...open.map(([, desk]) => desk.offers));
    const [supplierId, desk] = open.filter(([, item]) => item.offers === fewest).sort((a, b) => b[1].ask - a[1].ask)[0];
    const rival = this.bestRival(supplierId);
    const aim = Math.min(desk.ask * (0.8 + 0.05 * desk.offers), rival.ask * 0.97);
    return { supplierId, pricePerUnit: Math.round(aim) / 100 };
  }

  /** What one shop could expect: a whole minute, played out on a fresh street. */
  static estimate({ productId, quantity, priceToday }) {
    const trial = new Giant();
    const joined = trial.join({ shopName: "Your shop", productId, quantity, priceToday });
    if (!joined.ok) return joined;
    trial.wake({ productId });
    for (let next = trial.nextOffer(); next; next = trial.nextOffer()) trial.offer(next);
    const vote = trial.countVote(trial.bestDesk());
    const mine = vote.lines.find((line) => line.id === "mine");
    return {
      ok: true, product: PRODUCTS[productId].name, unit: PRODUCTS[productId].unitDetail,
      desk: SUPPLIERS[vote.supplierId].name, shopsTogether: vote.in, pricePerUnit: pounds(vote.price),
      deliveryPerShop: pounds(vote.drop), youWouldJoin: Boolean(mine),
      youKeepPerMonth: mine ? pounds(mine.keeps) : null, giantsShare: mine ? pounds(mine.share) : null,
      note: mine ? "Sample street, invented shops and prices." : "At this price and quantity your shop is better off with the deal it has. Sample street, invented shops and prices.",
    };
  }

  // ---- What may be read ----

  publicVote() {
    if (!this.vote) return null;
    const vote = this.vote;
    const mine = vote.lines.find((line) => line.id === "mine");
    return {
      supplierId: vote.supplierId, desk: SUPPLIERS[vote.supplierId].name, pricePerUnit: pounds(vote.price),
      deliveryPerShop: pounds(vote.drop), shopsIn: vote.in, shopsStayingHome: vote.out.length, units: vote.volume,
      streetKeepsPerMonth: pounds(vote.keeps), giantsShare: pounds(vote.share),
      yourShop: this.mine ? (mine ? { joins: true, pays: pounds(mine.cost), keepsPerMonth: pounds(mine.keeps) } : { joins: false, reason: "Its price today is already better." }) : null,
    };
  }

  /** Everything an agent may know. Other shops' prices are sealed and never in here. */
  state() {
    const desks = Object.values(SUPPLIERS).map((supplier) => {
      const desk = this.desks[supplier.id];
      return {
        supplierId: supplier.id, name: supplier.name, manner: supplier.manner, deliveryPerShop: pounds(supplier.drop),
        listPrice: pounds(supplier.list[this.productId]),
        ...(desk ? { asks: pounds(desk.ask), offersTaken: desk.offers, finalPrice: desk.status === "final" } : {}),
      };
    });
    return {
      version: this.version, giant: this.stage, secondsLeft: this.secondsLeft, secondsPerOffer: SECONDS_PER_OFFER,
      product: { ...this.product }, products: Object.values(PRODUCTS),
      shopsTogether: this.members().length, unitsTogether: this.volume(),
      yourShop: this.mine ? { name: this.mine.name, quantity: this.mine.quantity, paysToday: pounds(this.mine.pays) } : null,
      desks, bestDeskSoFar: this.bestDesk(), vote: this.publicVote(), receipt: this.receipt?.number ?? null,
      facts: {
        sealed: "Other shops' names on the street are public, but what each pays today is sealed. Desks see only the total quantity.",
        giantsShare: `The giant keeps ${GIANT_SHARE * 100}% of what it saves a shop, and nothing if it saves nothing.`,
        demo: "The shops, desks and prices are invented. Signing orders nothing and takes no payment.",
      },
    };
  }
}
