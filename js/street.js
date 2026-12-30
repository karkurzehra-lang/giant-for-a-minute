// Draws the street, and stacks it into a giant.
import { SHOPS } from "./market-data.js";

const NS = "http://www.w3.org/2000/svg";
const WALLS = ["#e8503a", "#2f62d0", "#f2b21b", "#1f8a63", "#ef8fa8", "#7a4fc0", "#19a3b5"];
const ROOFS = ["gable", "flat", "step", "round"];

/** How much bigger a shop gets inside the giant. */
const GROWTH = 1.27;

// Where each shop stands in the giant: x from its middle, y of its feet, size.
const BODY = {
  s1: [-44, 612, 1], s2: [44, 612, 1], s3: [-40, 546, 1], s4: [40, 546, 1],
  s5: [-62, 478, 1], s6: [0, 478, 1], s7: [62, 478, 1], s8: [-62, 412, 1], s9: [62, 412, 1],
  s10: [-124, 404, 0.96], s11: [124, 404, 0.96], s12: [-176, 436, 0.96], s13: [176, 436, 0.96],
  s14: [0, 344, 1.5], mine: [0, 412, 1],
};

export class Street {
  constructor(svg) {
    this.svg = svg;
    this.shops = new Map();
    if (!svg.ownerDocument?.createElementNS) return; // the tests' page has no drawing
    this.sky();
    SHOPS.forEach((shop, index) => this.add(shop.id, shop.name, index));
  }

  node(tag, attributes, parent, text) {
    const node = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }

  sky() {
    this.node("rect", { x: 0, y: 612, width: 620, height: 28, class: "road" }, this.svg);
    this.node("path", { d: "M20 626h580", class: "road-line" }, this.svg);
    this.shadow = this.node("ellipse", { cx: 310, cy: 614, rx: 120, ry: 9, class: "shadow" }, this.svg);
  }

  add(id, name, index) {
    const wall = id === "mine" ? "#fff" : WALLS[index % WALLS.length];
    const group = this.node("g", { class: `shop${id === "mine" ? " mine" : ""}` }, this.svg);
    group.style.transitionDelay = `${(index * 37) % 260}ms`;
    const roof = {
      gable: "M-29-46 0-64 29-46z", flat: "M-29-54h58v9h-58z",
      step: "M-29-45v-6h10v-6h38v6h10v6z", round: "M-29-45a29 18 0 0 1 58 0z",
    }[ROOFS[index % 4]];
    this.node("path", { d: roof, class: "roof" }, group);
    this.node("rect", { x: -28, y: -46, width: 56, height: 46, fill: wall }, group);
    this.node("rect", { x: -23, y: -25, width: 27, height: 18, class: "glass" }, group);
    this.node("rect", { x: 9, y: -27, width: 14, height: 27, class: "door" }, group);
    this.node("path", { d: "M-28-34h56l3 9h-62z", class: "awning" }, group);
    if (id === "mine") this.node("path", { d: "M0-37c-3-5-10-3-10 2 0 5 6 8 10 11 4-3 10-6 10-11 0-5-7-7-10-2z", class: "heart" }, group);
    if (id === "s14") this.face(group);
    this.node("title", {}, group, name);
    this.shops.set(id, group);
  }

  face(group) {
    const face = this.node("g", { class: "face" }, group);
    this.node("rect", { x: -28, y: -46, width: 56, height: 46, class: "skin" }, face);
    for (const x of [-12, 12]) {
      this.node("circle", { cx: x, cy: -28, r: 8, class: "eye" }, face);
      this.node("circle", { cx: x, cy: -28, r: 3.6, class: "pupil" }, face);
    }
    this.mouth = this.node("path", { d: "M-10-11h20", class: "mouth" }, face);
  }

  /** Put every shop where the giant's rules say it is. */
  draw(giant) {
    if (!this.shops.size) return;
    if (giant.mine && !this.shops.has("mine")) this.add("mine", giant.mine.name, 14);
    if (!giant.mine && this.shops.has("mine")) {
      this.shops.get("mine").remove();
      this.shops.delete("mine");
    }
    const awake = giant.stage === "awake";
    const out = new Set(giant.vote ? giant.vote.out : []);
    const offers = giant.log.length;
    this.svg.classList.toggle("awake", awake);
    this.svg.classList.toggle("signed", giant.stage === "signed");
    [...this.shops.keys()].forEach((id, index) => {
      const group = this.shops.get(id);
      const home = [index < 8 ? 44 + index * 76 : 82 + (index - 8) * 76, index < 8 ? 536 : 612, 1];
      let [x, y, size] = home;
      if (awake && !out.has(id)) {
        [x, y, size] = BODY[id];
        // It waves the arm on the side it is bargaining with.
        const raised = offers && (offers % 2 ? ["s13"] : ["s12"]).includes(id);
        if (raised && id === "s12") [x, y] = [-140, 342];
        if (raised && id === "s13") [x, y] = [140, 342];
        x = 310 + x * GROWTH;
        y = 612 - (612 - y) * GROWTH;
        size *= GROWTH;
      } else if (awake) {
        // A shop that stays home waits at the edge of the road.
        x = [...out].indexOf(id) % 2 ? 580 : 40;
        y = 612 - Math.floor([...out].indexOf(id) / 2) * 68;
      }
      group.style.transform = `translate(${x}px, ${y}px) scale(${size})`;
      group.classList.toggle("out", out.has(id));
    });
    this.mouth.setAttribute("d", offers % 2 ? "M-9-13q9 11 18 0z" : "M-10-11h20");
  }
}
