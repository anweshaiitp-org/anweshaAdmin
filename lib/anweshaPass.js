import qrcode from 'qrcode-generator'

/**
 * Draws the Anwesha 2027 pass on a canvas.
 * data: { name, id, qr, type: 'Individual' | 'Group' | 'Contingent', leader, team, college, days: [1, 2, 3], dates: { 1: '5 Feb' },
 *         accommodation: true | false, venue, look: 'light' | 'night',
 *         art: '1' | '12' | '23' | '123' to pick a colour yourself }
 * qr is the encrypted ticket from the server. Never draw the Anwesha ID as the QR: anyone could copy it, and the gate refuses it.
 */
const W = 1040, H = 420, X = 772;
// Extra-wide Archivo day numbers as outlines, so they look the same in every browser: [advance, outline]
const GLYPHS = {"1": [663, "M88 0V137H279V490H87V589Q136 593 189 606Q243 620 294 642Q346 663 387 688H453V137H631V0Z"], "2": [701, "M51 0V43Q51 89 71 128Q91 166 125 199Q159 232 200 261Q242 290 283 317Q330 348 372 375Q413 402 439 430Q465 459 465 493Q465 515 453 533Q441 552 416 563Q391 574 350 574Q308 574 280 561Q252 548 238 525Q224 503 224 473V447H57Q56 453 55 460Q55 466 55 474Q55 546 92 596Q129 646 198 673Q268 699 366 699Q433 699 485 684Q537 670 572 642Q608 615 626 578Q644 540 644 496Q644 448 624 409Q603 370 568 337Q533 304 489 276Q445 247 399 220Q373 206 350 193Q327 180 310 169Q293 158 284 148H652V0Z"], "3": [704, "M353 -12Q249 -12 180 14Q111 41 77 87Q43 132 43 189V208H210V190Q210 154 243 132Q276 111 341 111Q412 111 446 136Q479 162 479 209Q479 240 464 258Q449 276 424 284Q399 292 370 292H285V407H359Q387 407 410 416Q433 425 448 444Q462 462 462 491Q462 517 448 536Q434 556 407 566Q381 577 344 577Q312 577 285 567Q258 557 242 539Q226 522 226 499V485H66V511Q66 564 100 607Q135 649 201 674Q266 699 356 699Q445 699 508 675Q571 652 604 610Q638 568 638 512Q638 474 623 444Q608 413 581 392Q555 371 522 359V355Q584 340 621 298Q658 255 658 186Q658 129 623 84Q588 39 521 14Q453 -12 353 -12Z"]};
const CARD = "M22 1H756A16 16 0 0 0 788 1H1018A21 21 0 0 1 1039 22V398A21 21 0 0 1 1018 419H788A16 16 0 0 0 756 419H22A21 21 0 0 1 1 398V22A21 21 0 0 1 22 1Z";
// Colours per day combination: [deep, from, to] for light, then for night
const COLOURS = {
  1: [["#D3F1E7", "#00735C", "#3B7400"], ["#031F1C", "#43F0C0", "#CFF85E"]],
  12: [["#FBDDD8", "#C21E2F", "#A85000"], ["#2A0510", "#FF7568", "#FFC84F"]],
  23: [["#D3E6FB", "#0D4FB5", "#006F80"], ["#041634", "#5CC6FF", "#8FF7E3"]],
  123: [["#E2DAFD", "#5127D6", "#B0187E"], ["#140938", "#AE94FF", "#FF85CB"]],
};
// Shown when the fest days are not set in the admin panel
const DATES = { 1: "5 Feb", 2: "6 Feb", 3: "7 Feb" };
// The artwork has four colours; every other choice of days borrows one of them
const artFor = (days) => ({ "123": "123", "12": "12", "13": "12", "23": "23" })[days] || "1";
const RULES = ["Carry original Aadhaar and college ID card. Soft copies are not allowed for campus entry.", "Entry is allowed on the given dates only, after 10 AM."];
const FILES = "/ticket/pass/";
const GOLD = [[0, "#E3B24E"], [0.28, "#FCEBB8"], [0.5, "#EDC76E"], [0.74, "#FFF4D0"], [1, "#E3B24E"]];

// Only the dates this ticket is valid on: "6 Feb 2027", "6 and 7 Feb 2027", or "5 – 7 Feb 2027" for all three
const validDates = (days, dates) => {
  const all = days.map((day) => dates[day] || DATES[day]);
  if (!all.length) return "Date not set yet";
  const last = all[all.length - 1], month = last.split(" ")[1];
  const short = all.map((date) => (date !== last && date.split(" ")[1] === month ? date.split(" ")[0] : date));
  return `${short.length === 3 ? `${short[0]} – ${last}` : short.join(" and ")} 2027`;
};

export const PASS_WIDTH = W;
export const PASS_HEIGHT = H;

const cache = {};
function image(name) {
  return cache[name] || (cache[name] = new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => ok(im); im.onerror = () => { delete cache[name]; no(new Error("Could not load " + name)); };
    im.src = name;
  }));
}
let fontReady;
function font() {
  return fontReady || (fontReady = new FontFace("Archivo Pass", `url(${FILES}archivo.woff2)`, { weight: "100 900" }).load().then((f) => { document.fonts.add(f); }).catch((error) => { fontReady = null; throw error; }));
}

// Security-print lines for the accommodation stub. Each team, or person, gets their own.
function rosettePath(seed) {
    let h = 2166136261;
    for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    const n = 8 + (h % 7), turn = ((h >>> 14) % 628) / 100, mix = 0.18 + ((h >>> 8) % 30) / 100;
    let d = '';
    // Four woven bands: [mid radius, swing, waves around the circle]
    [[62, 34, n], [156, 54, n * 2], [270, 58, n * 3], [396, 66, n * 4]].forEach(([mid, amp, w]) => {
      const steps = w * 16;
      for (let k = 0; k < 12; k++) {
        const ph = (k * Math.PI) / 6;
        for (let i = 0; i <= steps; i++) {
          const t = (i * 2 * Math.PI) / steps;
          const r = mid + amp * (Math.sin(w * t + ph) + mix * Math.sin(n * t + turn)) / (1 + mix);
          d += (i ? 'L' : 'M') + (r * Math.cos(t)).toFixed(1) + ' ' + (r * Math.sin(t)).toFixed(1);
        }
      }
    });
    return d;
  }

function qrCells(value) {
  const code = qrcode(0, "M"); // 0 picks the smallest size that fits
  code.addData(value);
  code.make();
  const all = Array.from({ length: code.getModuleCount() }, (_, i) => i);
  return all.map((r) => all.map((q) => code.isDark(r, q)));
}

export async function drawPass(canvas, data, options) {
  const d = Object.assign({ name: "", id: "", type: "Individual", leader: false, team: "", college: "", qr: "", days: [], dates: {}, accommodation: false, venue: "IIT Patna, Bihta", look: "light" }, data);
  const id = String(d.id).trim();
  const scale = (options && options.scale) || 2, light = d.look !== "night", solo = d.type === "Individual";
  const days = [1, 2, 3].filter((day) => d.days.includes(day)), art = d.art || artFor(days.join(""));
  const [bg, logo] = await Promise.all([image(FILES + (light ? "light-" : "night-") + art + ".jpg"), image("/ticket/anwesha-logo.png"), font()]);
  const [deep, from, to] = COLOURS[art][light ? 0 : 1], ink = light ? "#120E1C" : "#FFFFFF";
  const foil = Boolean(d.accommodation);
  // Draw off screen, so a slow pass never overwrites a newer one half way
  const out = document.createElement("canvas"); out.width = W * scale; out.height = H * scale;
  const c = out.getContext("2d"); c.scale(scale, scale); c.imageSmoothingQuality = "high";

  const grad = (x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, v]) => g.addColorStop(o, v)); return g; };
  const line = (path, colour, width, alpha) => { c.save(); c.globalAlpha = alpha == null ? 1 : alpha; c.strokeStyle = colour; c.lineWidth = width; c.stroke(new Path2D(path)); c.restore(); };
  const setFont = (size, weight) => { c.font = `${weight} ${size}px "Archivo Pass", Archivo, sans-serif`; };
  const width = (t, size, weight) => { setFont(size, weight); return c.measureText(t).width; };
  const fit = (t, size, weight, max) => { while (size > 9 && width(t, size, weight) > max) size -= 0.5; return size; };
  // top and lineHeight are a CSS line box
  const text = (t, x, top, size, lineHeight, weight, colour, align, shadow) => {
    c.save(); setFont(size, weight); c.fillStyle = colour; c.textAlign = align || "left";
    if (shadow && !light) { c.shadowColor = "rgba(0,0,0,0.55)"; c.shadowBlur = 14 * scale; c.shadowOffsetY = 2 * scale; }
    c.fillText(t, x, top + (lineHeight - 1.088 * size) / 2 + 0.878 * size); c.restore();
  };
  const wide = (word, x, baseline, size, paint) => {
    const k = size / 1000, total = [...word].reduce((s, ch) => s + GLYPHS[ch][0], 0) * k;
    c.save(); c.translate(x - total / 2, baseline); c.scale(k, -k);
    for (const ch of word) { paint(new Path2D(GLYPHS[ch][1]), k); c.translate(GLYPHS[ch][0], 0); }
    c.restore();
  };

  // Card, picture, fade, stub
  c.save(); c.clip(new Path2D(CARD));
  c.fillStyle = deep; c.fillRect(0, 0, W, H); c.drawImage(bg, 0, 0, W, H);
  // A soft fade, so the details at the bottom are easy to read on the picture
  const fade = light ? "255,255,255" : "8,4,16";
  c.fillStyle = grad(0, 290, 0, H, [[0, `rgba(${fade},0)`], [0.4, `rgba(${fade},0.82)`], [1, `rgba(${fade},0.92)`]]); c.fillRect(0, 290, X, H - 290);
  c.save(); c.translate(X, 0); c.scale(W - X, H);
  c.fillStyle = foil ? grad(0, 0, 1, 1, GOLD) : light ? "rgba(255,255,255,0.88)" : "rgba(0,0,0,0.74)";
  c.fillRect(0, 0, 1, 1); c.restore();
  if (foil) {
    c.beginPath(); c.rect(X, 0, W - X, H); c.clip(); c.translate(906, 350);
    line(rosettePath(solo ? id : d.college + d.team), "#8A5510", 0.8, 0.14);
  }
  c.restore();

  // Days: solid if paid, outline if not
  [436, 562, 688].forEach((x, i) => {
    const n = String(i + 1), paid = days.includes(i + 1);
    if (paid) {
      wide(n, x, 285, 186, (p) => { c.globalAlpha = light ? 0.12 : 0.42; c.fillStyle = "#05020C"; c.fill(p); });
      const g = grad(376, 145, 750, 285, [[0, light ? from : "#FFFFFF"], [1, to]]);
      wide(n, x, 279, 186, (p) => { c.save(); c.clip(p); c.setTransform(scale, 0, 0, scale, 0, 0); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); });
    } else wide(n, x, 279, 186, (p, k) => { c.globalAlpha = 0.8; c.strokeStyle = ink; c.lineWidth = 2 / k; c.stroke(p); });
  });

  // Frames
  const frame = foil ? "#F7D88A" : light ? from : "#FFE2A6";
  line("M26 9H751.8A21.5 21.5 0 0 0 761 21.6V398.4A21.5 21.5 0 0 0 751.8 411H26A17 17 0 0 1 9 394V26A17 17 0 0 1 26 9Z", frame, 1.2, 0.6);
  line("M792.2 9H1014A17 17 0 0 1 1031 26V394A17 17 0 0 1 1014 411H792.2A21.5 21.5 0 0 0 783 398.4V21.6A21.5 21.5 0 0 0 792.2 9Z", foil ? "#4A3510" : light ? from : "#FFE2A6", 1.2, 0.6);
  c.save(); c.lineCap = "round"; c.setLineDash([0, 7]); line("M772 26V396", foil ? "#1B1206" : from, 2); c.restore();
  line(CARD, foil ? "#F3CF7C" : from, 2);

  // Logo, centred above the day numbers
  const tint = document.createElement("canvas"); tint.width = logo.naturalWidth; tint.height = logo.naturalHeight;
  const t = tint.getContext("2d"); t.drawImage(logo, 0, 0);
  if (light) { t.globalCompositeOperation = "source-in"; t.fillStyle = "#000000"; t.fillRect(0, 0, tint.width, tint.height); }
  const lk = Math.min(300 / tint.width, 96 / tint.height), lw = tint.width * lk, lh = tint.height * lk;
  c.drawImage(tint, 562 - lw / 2, 26 + (96 - lh) / 2, lw, lh);

  // Name, up to two lines, then team and college
  const wrap = (str, size, weight, max) => {
    const words = String(str).trim().split(/\s+/), all = words.join(" ");
    if (width(all, size, weight) <= max) return [all];
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const two = [words.slice(0, i).join(" "), words.slice(i).join(" ")], w = Math.max(...two.map((v) => width(v, size, weight)));
      if (!best || w < best.w) best = { two, w };
    }
    return best && best.w <= max ? best.two : null;
  };
  const block = (str, size, weight, max) => { let r; while (!(r = wrap(str, size, weight, max)) && size > 10) size -= 1; return { rows: r || [String(str)], size }; };
  const place = block(solo || !d.team || d.team === d.college ? d.college : d.team + ", " + d.college, 20, 700, 326), who = block(d.name, 42, 800, 326);
  let y = 316 - 26 * place.rows.length;
  place.rows.forEach((v, i) => text(v, 40, y + 26 * i, place.size, 26, 700, ink, "left", true));
  y -= 6 + (who.size * 45 / 42) * who.rows.length;
  who.rows.forEach((v, i) => text(v, 40, y + (who.size * 45 / 42) * i, who.size, who.size * 45 / 42, 800, ink, "left", true));

  // Venue, valid dates and the entry rules
  const leader = d.type === "Contingent" && d.leader, when = validDates(days, d.dates);
  const size = 20, whenX = 562 - (width(when, size, 800) - 23) / 2; // centred under the day numbers
  text(d.venue, 62, 334, size, 26, 800, ink); text(when, whenX, 334, size, 26, 800, ink);
  c.save(); c.translate(40, 338); c.scale(1.2, 1.2); line("M6.5 14C3 10 1 7.7 1 5.6A5.5 5.5 0 0 1 12 5.6C12 7.7 10 10 6.5 14Z", ink, 1.6); c.fillStyle = ink; c.beginPath(); c.arc(6.5, 5.6, 1.7, 0, 7); c.fill(); c.restore();
  c.save(); c.translate(whenX - 23, 337); c.scale(1.2, 1.2); line("M1 3.5H12V13.5H1ZM1 7H12M4 1.5V4.5M9 1.5V4.5", ink, 1.5); c.restore();
  RULES.forEach((rule, i) => { text("*", 43, 370 + 17 * i, 15, 18, 700, ink); text(rule, 62, 369 + 17 * i, 13, 17, 600, ink); });

  // Stub: heading, QR, ID, badge and "Official entry pass". Gold means accommodation.
  const stubInk = foil ? "#1B1206" : ink, st = 66;
  text("Scan to verify", 906, 32, 20, 28, 500, stubInk, "center");
  const box = (x, y0, s, r) => { c.beginPath(); c.moveTo(x + r, y0); c.arcTo(x + s, y0, x + s, y0 + s, r); c.arcTo(x + s, y0 + s, x, y0 + s, r); c.arcTo(x, y0 + s, x, y0, r); c.arcTo(x, y0, x + s, y0, r); c.closePath(); };
  c.save(); c.shadowColor = "rgba(0,0,0,0.28)"; c.shadowBlur = 18 * scale; c.shadowOffsetY = 6 * scale; c.fillStyle = foil ? "#8A5A12" : from; box(794, st, 224, 12); c.fill(); c.restore();
  c.fillStyle = "#FFFFFF"; box(796, st + 2, 220, 10); c.fill();
  if (d.qr) {
    const rows = qrCells(d.qr), cells = new Path2D();
    rows.forEach((row, r) => row.forEach((on, q) => { if (on) cells.rect(q, r, 1, 1); }));
    // White space of at least 4 squares around it, or scanners miss it
    const unit = 220 / (rows.length + 8);
    c.save(); c.translate(796 + 4 * unit, st + 2 + 4 * unit); c.scale(unit, unit); c.fillStyle = "#0B0B10"; c.fill(cells); c.restore();
  }
  text(id, 906, st + 230, fit(id, 20, 800, 222), 26, 800, stubInk, "center");
  if (solo) {
    text("Official entry pass", 906, st + 262, 20, 42, 500, stubInk, "center");
  } else {
    text("Official entry pass", 906, st + 314, 16, 22, 500, stubInk, "center");
    // Both symbols are our own drawings
    const badgeInk = light ? "#FFFFFF" : deep;
    const w = leader ? 224 : 88, x = 906 - w / 2, y = st + 262;
    c.save(); c.fillStyle = d.type === "Group" ? grad(x, 0, x + w, 0, [[0, from], [1, to]]) : ink;
    c.beginPath(); c.roundRect(x, y, w, 46, 12); c.fill();
    c.translate(leader ? x + 28 : 906, y + 23); c.fillStyle = c.strokeStyle = badgeInk; c.lineCap = c.lineJoin = "round";
    if (d.type === "Group") {
      [[-19, -5, 5.5], [19, -5, 5.5], [0, -8, 7]].forEach(([px, py, r]) => {
        c.beginPath(); c.arc(px, py, r, 0, 7); c.fill();
        c.beginPath(); c.arc(px, py + 3.2 * r, 1.9 * r, Math.PI, 0); c.closePath(); c.fill();
      });
    } else {
      c.lineWidth = 3.5; c.beginPath(); c.moveTo(-13, -14); c.lineTo(-13, 15); c.stroke();
      c.lineWidth = 2; c.beginPath(); c.moveTo(-12, -13); c.lineTo(14, -13); c.lineTo(8, -5); c.lineTo(14, 3); c.lineTo(-12, 3); c.closePath(); c.fill(); c.stroke();
    }
    c.restore();
    if (leader) text("Contingent leader", x + 52, y, fit("Contingent leader", 22, 800, w - 64), 46, 800, badgeInk);
  }

  if (options && options.current && !options.current()) return canvas;
  canvas.width = out.width; canvas.height = out.height; canvas.getContext("2d").drawImage(out, 0, 0);
  return canvas;
}
