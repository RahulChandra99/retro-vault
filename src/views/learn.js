import { GUIDES } from "../data/guides.js";
import { esc } from "../util.js";

export default function learn(el, { args }) {
  const g = GUIDES.find((x) => x.id === args[0]);
  if (!g) {
    el.innerHTML = `<h1>Learn</h1>
      ${GUIDES.map((x) => `<a class="card li" href="#/learn/${x.id}" style="display:block"><div class="t">${esc(x.title)}</div><div class="sub">${x.sections.length} short sections</div></a>`).join("")}
      <a class="card li" href="#/consoles" style="display:block"><div class="t">Console price ladder</div><div class="sub">Every major retro console, what to check, cheapest to priciest</div></a>`;
    return;
  }
  el.innerHTML = `<a href="#/learn" class="muted small">← Learn</a><h1>${esc(g.title)}</h1>
    <div class="card guide">${g.sections.map(([h, body]) => `<section><h2>${h}</h2>${body}</section>`).join("")}</div>`;
}
