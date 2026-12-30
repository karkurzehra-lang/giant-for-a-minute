// The page: one giant, its street, and the controls. The agents use App.page too.
import { Giant, pounds } from "./giant.js";
import { PRODUCTS, SUPPLIERS } from "./market-data.js";
import { Street } from "./street.js";

const $ = (id) => document.querySelector(`#${id}`);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const make = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

export class App {
  static page = new Giant();
  static playing = false;

  static start() {
    App.street = new Street($("street"));
    App.buildGoods();
    App.page.onChange((event, detail) => App.draw(event, detail));
    $("go").addEventListener("click", App.go);
    $("home").addEventListener("click", () => App.page.sendHome());
    $("join").addEventListener("submit", App.join);
    $("join-product").addEventListener("change", () => App.suggest($("join-product").value));
    $("price-today").addEventListener("input", () => { App.typedPrice = true; });
    App.draw("start", {});
  }

  static buildGoods() {
    for (const product of Object.values(PRODUCTS)) {
      const label = make("label");
      const radio = make("input");
      radio.type = "radio";
      radio.name = "good";
      radio.value = product.id;
      radio.addEventListener("change", () => App.pick(product.id));
      label.append(radio, make("span", "", product.name));
      $("goods").append(label);
      const option = make("option", "", `${product.name} (${product.unitDetail})`);
      option.value = product.id;
      $("join-product").append(option);
    }
    App.radios = [...($("goods").querySelectorAll?.("input") ?? [])];
  }

  static pick(productId) {
    const left = App.page.choose(productId);
    App.page.changed("picked");
    App.suggest(productId);
    $("join-say").textContent = left;
  }

  /** Put a likely product and price in the form, unless the visitor typed a price. */
  static suggest(productId) {
    $("join-product").value = productId;
    if (!App.typedPrice) $("price-today").value = { cups: "68", oat: "22.50", flour: "20" }[productId];
  }

  /** The big button: wake, bargain, vote, sign, start again. */
  static async go() {
    const giant = App.page;
    if (App.playing) return;
    if (giant.stage === "signed") return giant.sendHome();
    if (giant.stage === "awake" && giant.vote && !giant.nextOffer()) {
      const signed = giant.sign({ supplierId: giant.vote.supplierId });
      if (!signed.ok) $("say").textContent = signed.reason;
      return;
    }
    App.playing = true;
    const pace = matchMedia("(prefers-reduced-motion: reduce)").matches ? 500 : 1500;
    if (giant.stage === "asleep") {
      giant.wake({ productId: giant.productId });
      await wait(pace * 1.6);
    }
    for (let next = giant.nextOffer(); next; next = giant.nextOffer()) {
      giant.offer(next);
      await wait(pace);
    }
    App.playing = false;
    if (giant.stage === "awake") giant.callVote({ supplierId: giant.bestDesk() });
  }

  static join(event) {
    event.preventDefault();
    const form = new FormData(event.target);
    const joined = App.page.join({
      shopName: form.get("shopName"), productId: form.get("productId"),
      quantity: Number(form.get("quantity")), priceToday: Number(form.get("priceToday")),
    });
    $("join-say").textContent = joined.ok
      ? `${App.page.mine.name} is on the street. Wake the giant when you're ready.` : joined.reason;
    if (joined.ok) $("stage").scrollIntoView({ block: "center" });
  }

  // ---- Drawing ----

  static draw(event, detail) {
    const giant = App.page;
    App.street.draw(giant);
    for (const radio of App.radios) {
      radio.checked = radio.value === giant.productId;
      radio.disabled = giant.stage === "awake";
    }
    $("seconds").textContent = String(giant.secondsLeft);
    $("clock").classList.toggle("on", giant.stage === "awake");
    App.drawDesks(event === "offered" ? detail : null);
    App.drawWords(event, detail);
    App.drawResult();
  }

  static drawDesks(latest) {
    const giant = App.page;
    const best = giant.stage === "awake" ? giant.bestDesk() : null;
    const chosen = giant.vote?.supplierId ?? null;
    const cards = Object.values(SUPPLIERS).map((supplier) => {
      const desk = giant.desks[supplier.id];
      const list = supplier.list[giant.productId];
      const card = make("article", "desk");
      if (latest?.supplierId === supplier.id) card.classList.add("talking");
      if ((chosen ?? best) === supplier.id && giant.log.length) card.classList.add("best");
      const head = make("div", "desk-head");
      head.append(make("h3", "", supplier.name), make("span", "desk-note", desk?.status === "final" ? "Final price" : `${pounds(supplier.drop)} a drop`));
      const price = make("p", "price");
      price.append(make("strong", "", pounds(desk ? desk.ask : list)));
      price.append(make("span", "", desk ? `was ${pounds(list)}` : `a ${giant.product.unit}, phoning alone`));
      const bar = make("div", "bar");
      const fill = make("i");
      fill.style.width = `${Math.round((desk ? desk.ask : list) / list * 100)}%`;
      bar.append(fill);
      const last = giant.log.filter((entry) => entry.supplierId === supplier.id).at(-1);
      card.append(head, price, bar, make("p", "reply", last ? `“${last.reply}”` : supplier.manner));
      return card;
    });
    $("desks").replaceChildren(...cards);
  }

  static drawWords(event, detail) {
    const giant = App.page;
    const name = giant.product.name.toLowerCase();
    let bubble = "";
    let say = `${giant.members().length} shops, ${giant.volume()} ${giant.product.unit}s of ${name} a month between them.`;
    let go = "Wake the giant";
    if (giant.stage === "awake") {
      go = App.playing ? "Bargaining…" : "Let it bargain";
      bubble = `Good morning. I'd like ${giant.volume()} ${giant.product.unit}s of ${name}.`;
      if (event === "offered") {
        const desk = SUPPLIERS[detail.supplierId].name;
        bubble = detail.rivalQuoted
          ? `${SUPPLIERS[detail.rivalQuoted.supplierId].name} said ${pounds(detail.rivalQuoted.ask)}. ${desk}, ${pounds(detail.offered)}?`
          : `${desk}. ${pounds(detail.offered)}.`;
      }
      if (giant.vote) {
        const vote = giant.publicVote();
        bubble = vote.shopsStayingHome ? "Not everyone is coming. That's their right." : "Everyone's in.";
        say = `${vote.shopsIn} shops say yes to ${vote.desk} at ${vote.pricePerUnit}. ${vote.shopsStayingHome} stay home, because the deal they have is better.`;
        go = giant.nextOffer() ? "Keep bargaining" : "Sign the demo deal";
      }
    }
    if (giant.stage === "signed") {
      go = "Start another minute";
      say = "Signed. The giant is a street again.";
    }
    $("bubble").textContent = bubble;
    $("bubble").hidden = !bubble;
    $("say").textContent = say;
    $("go").textContent = go;
    $("go").disabled = App.playing && giant.stage === "awake" && !giant.vote;
    $("home").hidden = giant.stage !== "awake" || App.playing;
  }

  static drawResult() {
    const giant = App.page;
    const vote = giant.vote;
    $("result").hidden = !vote;
    if (!vote) return;
    const words = giant.publicVote();
    $("result-title").textContent = giant.stage === "signed"
      ? `The street keeps ${words.streetKeepsPerMonth} a month` : `The street would keep ${words.streetKeepsPerMonth} a month`;
    $("result-line").textContent = `${words.desk}, ${words.pricePerUnit} a ${giant.product.unit}, ${words.deliveryPerShop} delivery to each shop.${
      words.yourShop ? (words.yourShop.joins ? ` ${giant.mine.name} keeps ${words.yourShop.keepsPerMonth}.` : ` ${giant.mine.name} stays home: its price today is already better.`) : ""}`;
    const rows = vote.lines.map((line) => {
      const row = make("tr", line.id === "mine" ? "mine" : "");
      row.append(make("td", "", line.name), make("td", "", String(line.quantity)), make("td", "", pounds(line.cost)), make("td", "", line.id === "mine" ? pounds(line.keeps) : "Sealed"));
      return row;
    });
    for (const shop of giant.members().filter((member) => vote.out.includes(member.id))) {
      const row = make("tr", "gone");
      row.append(make("td", "", shop.name), make("td", "", String(shop.quantity)), make("td", "", "Stays home"), make("td", "", "Sealed"));
      rows.push(row);
    }
    $("rows").replaceChildren(...rows);
    $("result-note").textContent = `The giant takes ${words.giantsShare}, 8% of what it saved. Each shop sees only its own saving.${giant.receipt ? ` Demo receipt ${giant.receipt.number}: nothing was ordered or paid.` : ""}`;
  }

  /** What the confirmation dialog shows before an agent signs. */
  static dealDetails(vote) {
    const giant = App.page;
    const mine = vote.lines.find((line) => line.id === "mine");
    return {
      "Desk": SUPPLIERS[vote.supplierId].name,
      "Buying": `${vote.volume} ${giant.product.unit}s of ${giant.product.name.toLowerCase()} a month`,
      "Price": `${pounds(vote.price)} a ${giant.product.unit}, plus ${pounds(vote.drop)} delivery to each shop`,
      "Shops": `${vote.in} join, ${vote.out.length} stay home`,
      ...(giant.mine ? { "Your shop": mine ? `pays ${pounds(mine.cost)}, keeps ${pounds(mine.keeps)} a month` : "stays home" } : {}),
      "The giant's share": pounds(vote.share),
    };
  }
}

App.start();
