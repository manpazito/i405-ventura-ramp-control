// Final presentation, CEE C281, Team 3 (8 min, individual). Build from the repository root:
//   npm install --prefix /tmp/deck pptxgenjs && NODE_PATH=/tmp/deck/node_modules node docs/final_presentation/build_deck.js
// Ramp numbers: docs/mid_report (run 20261119T200447_267513Z). Signal numbers:
// docs/final_report/data/signal_study (run 20261130T012104_127388Z), experiments/signal_control.md.
// The theme step needs the pptx skill's apply_theme.js; set APPLY_THEME to its path, or the
// deck keeps Office's stock palette.
const path = require("path");
const pptxgen = require("pptxgenjs");

const REPO = path.resolve(__dirname, "..", "..");
const RAMP = `${REPO}/docs/mid_report/fig`;
const SIG = `${REPO}/docs/final_report/fig`;
const PRES = `${REPO}/docs/final_presentation`;
const OUT = `${PRES}/final_presentation.pptx`;

const THEME = {
  name: "Ventura Ramp",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1B1F23", lt1: "FFFFFF", dk2: "1F2E36", lt2: "EDF1F3",
    accent1: "0B7A55", accent2: "E4572E", accent3: "F2A900",
    accent4: "2F6FB0", accent5: "5F6B73", accent6: "1AA37A",
    hlink: "2F6FB0", folHlink: "5F6B73",
  },
};

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pres.title = "Feedback Traffic Control: I-405 Ramp Metering and an Actuated Signal";
pres.author = "Manuel A. Martinez Garcia";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const FOOT = "M. A. Martinez Garcia  ·  CEE C281  ·  Team 3";

pres.defineSlideMaster({
  title: "TITLE_DARK",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: 0.8, y: 1.1, w: 7.9, h: 0.4, fontSize: 14, bold: true, color: C.accent3, charSpacing: 2, margin: 0 }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 1.6, w: 8.0, h: 2.2, fontSize: 36, bold: true, color: C.background1, fontFace: THEME.headFontFace, valign: "top", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "subtitle", type: "body", x: 0.8, y: 3.9, w: 7.9, h: 1.1, fontSize: 17, color: C.background2, valign: "top", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  margin: [0.5, 0.6, 0.6, 0.6],
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: 0.6, y: 0.32, w: 12.1, h: 0.3, fontSize: 12, bold: true, color: C.accent1, charSpacing: 2, margin: 0 }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.62, w: 12.1, h: 0.75, fontSize: 30, bold: true, color: C.text2, fontFace: THEME.headFontFace, valign: "middle", align: "left", margin: 0 }, text: "" } },
    { text: { text: FOOT, options: { x: 0.6, y: 7.05, w: 6, h: 0.3, fontSize: 10, color: C.accent5, margin: 0 } } },
  ],
  slideNumber: { x: 12.2, y: 7.05, w: 0.5, h: 0.3, fontSize: 10, color: C.accent5, align: "right" },
});
pres.defineSlideMaster({
  title: "CONTENT_DARK",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: 0.6, y: 0.32, w: 12.1, h: 0.3, fontSize: 12, bold: true, color: C.accent3, charSpacing: 2, margin: 0 }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.62, w: 12.1, h: 0.75, fontSize: 30, bold: true, color: C.background1, fontFace: THEME.headFontFace, valign: "middle", align: "left", margin: 0 }, text: "" } },
    { text: { text: FOOT, options: { x: 0.6, y: 7.05, w: 6, h: 0.3, fontSize: 10, color: C.background2, margin: 0 } } },
  ],
  slideNumber: { x: 12.2, y: 7.05, w: 0.5, h: 0.3, fontSize: 10, color: C.background2, align: "right" },
});

// ---------- helpers ----------
function head(s, kicker, title) {
  s.addText(kicker, { placeholder: "kicker" });
  s.addText(title, { placeholder: "title" });
}
function card(s, x, y, w, h, name, fill = C.background2) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: { color: fill }, objectName: name });
}
function txt(s, text, o) {
  s.addText(text, { isTextBox: true, margin: 0, valign: "top", fontSize: 15, color: C.text1, ...o });
}
function stat(s, x, y, w, big, label, color = C.accent1, name = "stat", size = 28, h = 1.3) {
  card(s, x, y, w, h, name);
  txt(s, big, { x: x + 0.2, y: y + 0.12, w: w - 0.4, h: 0.6, fontSize: size, bold: true, color, fontFace: THEME.headFontFace });
  txt(s, label, { x: x + 0.2, y: y + 0.72, w: w - 0.4, h: h - 0.8, fontSize: 12, color: C.accent5 });
}
function img(s, file, x, y, w, h, alt) {
  s.addImage({ path: file, x, y, w, h, altText: alt });
}
function bullets(items, o = {}) {
  return items.map((t, i) => ({
    text: t,
    options: { bullet: { indent: 14 }, breakLine: i < items.length - 1, paraSpaceAfter: 6, ...o },
  }));
}
function point(s, n, x, y, w, headText, body, h = 1.2) {
  s.addShape(pres.shapes.OVAL, { x, y: y + 0.02, w: 0.42, h: 0.42, fill: { color: C.accent1 }, line: { color: C.accent1 }, objectName: `num${n}` });
  txt(s, String(n), { x, y: y + 0.02, w: 0.42, h: 0.42, fontSize: 15, bold: true, color: C.background1, align: "center", valign: "middle" });
  txt(s, [
    { text: headText, options: { bold: true, breakLine: true, fontSize: 15, color: C.text2 } },
    { text: body, options: { fontSize: 13, color: C.text1 } },
  ], { x: x + 0.6, y, w: w - 0.6, h });
}
const th = (t) => ({ text: t, options: { bold: true, color: C.background1, fill: { color: C.text2 } } });
const TABLE = { fontSize: 12, color: C.text1, valign: "middle", border: { type: "solid", pt: 0.75, color: "D5DCE0" }, fill: { color: C.background1 } };
const good = (t) => ({ text: t, options: { bold: true, color: C.accent1 } });
const bad = (t) => ({ text: t, options: { bold: true, color: C.accent2 } });

// ================= 1. Title =================
pres.addSection({ title: "Introduction" });
let s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Introduction" });
s.addText("CEE C281 · FINAL PRESENTATION · TEAM 3 · PATHWAY: SIGNAL CONTROL", { placeholder: "kicker" });
s.addText("Feedback Traffic Control:\nI-405 Ramp Metering and an\nActuated Traffic Signal", { placeholder: "title" });
s.addText("A shared foundation on a calibrated model of the I-405 SB Ventura Blvd on-ramp, and the final pathway: detector-actuated control of an isolated intersection against a Webster fixed-time plan", { placeholder: "subtitle" });
txt(s, [
  { text: "Manuel A. Martinez Garcia", options: { bold: true, breakLine: true, fontSize: 18, color: C.background1 } },
  { text: "CEE C281, Fall 2026  ·  Team 3 (individual project)  ·  30 November 2026", options: { fontSize: 14, color: C.background2 } },
], { x: 0.8, y: 5.55, w: 7.9, h: 0.9 });
card(s, 9.1, 0.9, 3.6, 5.6, "settings card", C.background1);
img(s, `${RAMP}/site_geometry.png`, 9.55, 1.05, 2.7, 2.85, "Plan view of the I-405 SB Ventura Blvd loop on-ramp with the meter line");
img(s, `${SIG}/intersection_layout.png`, 9.75, 3.95, 2.3, 2.3, "Plan view of the isolated two-phase intersection with stop-bar detectors");
txt(s, "Foundation: the real ramp  ·  Pathway: the intersection", { x: 9.3, y: 6.2, w: 3.2, h: 0.3, fontSize: 10, color: C.accent5, align: "center" });
s.addNotes("~10 s. Individual project, team 3. Two parts: the shared ramp-metering foundation on a real I-405 ramp, and my final pathway, signal control on an isolated intersection.");

// ================= 2. Motivation =================
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Introduction" });
head(s, "MOTIVATION AND PROBLEM", "Can detectors beat a fixed plan when demand moves?");
img(s, `${SIG}/intersection_layout.png`, 0.6, 1.5, 4.6, 4.6, "Isolated intersection: four single-lane approaches, two phases, 18 m stop-bar detectors");
txt(s, "Built for the pathway: no scaffold was supplied. 4 through approaches, 2 NEMA phases, IDM vehicles.", { x: 0.6, y: 6.15, w: 4.6, h: 0.6, fontSize: 11, color: C.accent5 });
card(s, 5.6, 1.5, 7.15, 2.05, "question card");
txt(s, [
  { text: "Question", options: { bold: true, breakLine: true, fontSize: 16, color: C.accent1 } },
  { text: "Does a detector-actuated controller cut delay per arriving vehicle by at least 1 s against Webster's fixed-time plan, under balanced demand, a 40 % directional shift, demand above capacity, and a failed detector? Which actuated setting carries the result?", options: { fontSize: 15 } },
], { x: 5.85, y: 1.62, w: 6.7, h: 1.85 });
stat(s, 5.6, 3.8, 2.25, "≥ 1 s/veh", "a difference counts: 95 % paired interval excludes 0 and the mean reaches 1 s", C.accent1, "stat rule", 24, 1.55);
stat(s, 8.05, 3.8, 2.25, "< 2 m/s", "queued: a vehicle upstream of the stop line below 2 m/s, plus any held at the boundary", C.accent2, "stat queue", 24, 1.55);
stat(s, 10.5, 3.8, 2.25, "∫(1 − v/v₀)", "delay: every vehicle on the network plus boundary wait, divided by all arrivals", C.text2, "stat delay", 22, 1.55);
txt(s, [
  { text: "Why it matters: ", options: { bold: true, color: C.text2 } },
  { text: "a pretimed plan has constant capacity, so a demand change either wastes green or builds a queue (Lecture 06). Actuation reallocates green, but it costs more and depends on detectors that fail.", options: {} },
], { x: 5.6, y: 5.6, w: 7.15, h: 1.2, fontSize: 14 });
s.addNotes("~45 s. The course pathway asks for a signal controller that responds to observations. Problem: a pretimed plan has constant capacity, so when demand moves it wastes green on one street and builds a queue on the other. Question on screen with its numbers: 1 s per vehicle, 95 % paired interval. Queue and delay are defined so that vehicles held outside still count.");

// ================= 3. Foundation =================
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Introduction" });
head(s, "SHARED FOUNDATION · I-405 SB VENTURA BLVD ON-RAMP", "The loop the signal reuses, first tested on a real ramp");
img(s, `${RAMP}/tradeoff.png`, 0.6, 1.5, 6.4, 3.05, "Ramp metering: freeway congestion against street queue and time per vehicle");
txt(s, "Microscopic IDM model of the real ramp, calibrated on PeMS and checked on held-out days (≤ 3–10 % error); 4 metering rules × 35 one-change cases × 10 seeds = 1,400 runs.", { x: 0.6, y: 4.65, w: 6.4, h: 0.7, fontSize: 12, color: C.accent5 });
stat(s, 0.6, 5.4, 2.0, "0 of 4", "rules change congestion ≥ 5 min at observed demand", C.accent2, "stat ramp1", 24, 1.5);
stat(s, 2.8, 5.4, 2.0, "−13 min", "ALINEA, demand −10 %: helps only below saturation", C.accent1, "stat ramp2", 24, 1.5);
stat(s, 5.0, 5.4, 2.0, "25 veh", "ramp storage: the queue rule, not the freeway, sets the rate", C.text2, "stat ramp3", 24, 1.5);
card(s, 7.35, 1.5, 5.4, 5.25, "carry card");
txt(s, [
  { text: "What carries over to the signal", options: { bold: true, breakLine: true, fontSize: 16, color: C.accent1 } },
  ...bullets([
    "Observe → estimate → decide → act → log, every decision with its reason",
    "Detector records only (count, occupancy, quality flag); simulator truth withheld",
    "Bounds, a fallback when detectors fail, and a logged fallback state",
    "IDM vehicles, Poisson arrivals, vehicles held at the boundary are counted",
    "Paired seeds, predictions before runs, the 95 % interval rule",
  ], { fontSize: 14 }).map((r) => ({ ...r, options: { ...r.options, breakLine: true } })),
  { text: "Lesson: a controller can only redistribute what the bottleneck passes. The signal is where control has capacity to allocate.", options: { fontSize: 14, italic: true, color: C.text2 } },
], { x: 7.6, y: 1.65, w: 4.95, h: 5.0 });
s.addNotes("~45 s. Foundation, the mid-term work in one slide. I modeled the real I-405 southbound Ventura on-ramp, calibrated it on PeMS and compared Caltrans' rules with ALINEA in 1,400 runs. At observed demand no rule matters, because the queue comes from downstream and the ramp only stores 25 vehicles; ALINEA helps only below saturation, and it moves the wait onto the street. What I reuse: the decision loop, detector-only inputs, the fallback and the evaluation discipline.");

// ================= 4. Model =================
pres.addSection({ title: "Methodology" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Methodology" });
head(s, "METHODOLOGY · MODEL", "The intersection model and its discharge check");
card(s, 0.6, 1.5, 6.0, 2.45, "idm card");
txt(s, [
  { text: "Vehicles: Intelligent Driver Model (Treiber et al. 2000)", options: { bold: true, breakLine: true, color: C.accent1 } },
  { text: "dv/dt = a [ 1 − (v / v₀)", options: { fontSize: 17, fontFace: "Cambria" } },
  { text: "δ", options: { fontSize: 17, fontFace: "Cambria", superscript: true } },
  { text: " − (s* / s)² ]", options: { fontSize: 17, fontFace: "Cambria", breakLine: true } },
  { text: "Red: the stop line is a standing obstacle. Yellow: stop if v²/2d ≤ 3.0 m/s², else proceed.", options: { fontSize: 13, breakLine: true } },
  { text: "v₀ = 13.4 m/s; a, b, s₀ from the site model; T = 1.0 s, δ = 4.", options: { fontSize: 13, color: C.accent5 } },
], { x: 0.85, y: 1.62, w: 5.55, h: 2.25 });
card(s, 0.6, 4.15, 6.0, 2.65, "boundary card");
txt(s, [
  { text: "Geometry, demand and checks", options: { bold: true, breakLine: true, color: C.accent1 } },
  ...bullets([
    "4 single-lane through approaches, 250 m storage (~35 veh), 20 m box, no turns or pedestrians",
    "Poisson arrivals per approach and seed: every controller sees the same vehicles",
    "Blocked arrivals wait at the boundary and count in delay and queues",
    "Every step: vehicle conservation, conflicting greens, both phases in the box, red runs",
  ], { fontSize: 13 }),
], { x: 0.85, y: 4.27, w: 5.55, h: 2.45 });
txt(s, "Discharge check (slides 44–45): 20 queued cars released at green", { x: 7.0, y: 1.5, w: 5.75, h: 0.35, fontSize: 14, bold: true, color: C.text2 });
stat(s, 7.0, 1.95, 1.8, "1,909", "veh/h saturation flow; lecture base 1,900", C.accent1, "stat sat", 26);
stat(s, 8.98, 1.95, 1.8, "1.89 s", "saturation headway", C.accent1, "stat hw", 26);
stat(s, 10.95, 1.95, 1.8, "0.67 s", "start-up lost time (HCM 2 s: IDM has no reaction delay)", C.accent2, "stat lost", 26);
card(s, 7.0, 3.5, 5.75, 3.3, "timing card");
txt(s, [
  { text: "Intergreen (slide 37), from the approach speed", options: { bold: true, breakLine: true, color: C.accent1 } },
  { text: "yellow = t_pr + v/(2a) = 1.0 + 13.4/6 → 3.5 s", options: { breakLine: true, fontFace: "Cambria", fontSize: 15 } },
  { text: "all-red = (W + L)/v = 25/13.4 → 2.0 s", options: { breakLine: true, fontFace: "Cambria", fontSize: 15 } },
  { text: "lost time per phase t_L = l₁ + I − e = 4.17 s", options: { breakLine: true, fontFace: "Cambria", fontSize: 15 } },
  { text: "", options: { breakLine: true } },
  { text: "T = 1.0 s was chosen so the queue discharges at the lecture's 1,900 veh/h; the freeway's calibrated 1.51 s gives 1,500. This is matching a textbook value, not calibration.", options: { fontSize: 13, color: C.accent5 } },
], { x: 7.25, y: 3.62, w: 5.3, h: 3.1 });
s.addNotes("~40 s. No scaffold was supplied, so I built the smallest one the guide asks for. Same IDM as the freeway; red is a standing obstacle at the stop line; on yellow a driver stops only if it can within 3 m/s². I checked discharge the way the lecture defines it: 20 queued cars give 1,909 veh/h against the base 1,900. Lost time is small because IDM has no reaction delay; that is a stated limit. Yellow and all-red come from the ITE formulas in the lecture.");

// ================= 5. Control strategy =================
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Methodology" });
head(s, "METHODOLOGY · CONTROL STRATEGY", "Four controllers, detector data only, fallback for faults");
const steps = [
  ["Observe", "18 m stop-bar zone every 0.5 s: count, occupancy, quality flag"],
  ["Diagnose", "missing, or covered 180 s with no new car → failed"],
  ["Decide", "gap-out, max-out or timed split"],
  ["Act", "yellow 3.5 s → all-red 2.0 s → next phase"],
  ["Log", "phase, reason, green used, gap, fallback state"],
];
steps.forEach(([h, b], i) => {
  const x = 0.6 + i * 2.47;
  s.addShape(pres.shapes.CHEVRON, { x, y: 1.5, w: 2.37, h: 0.9, fill: { color: i === 2 ? C.accent1 : C.text2 }, line: { color: C.background1 }, objectName: `step ${h}` });
  txt(s, h, { x: x + 0.35, y: 1.5, w: 1.7, h: 0.9, fontSize: 16, bold: true, color: C.background1, align: "center", valign: "middle" });
  txt(s, b, { x: x + 0.1, y: 2.47, w: 2.2, h: 0.6, fontSize: 11, color: C.accent5, align: "center" });
});
s.addTable([
  [th("Controller"), th("Reads"), th("Control law (Lecture 06)"), th("Bounds and fallback")],
  ["Fixed (baseline)", "clock", "Webster: C = (1.5L + 5)/(1 − Y) = 40 s (bound), g_i ∝ y_i → 14.5 s each", "ignores detectors; cannot fail"],
  ["Time-of-day plans", "clock + schedule", "Webster plan per demand period, switched at a green", "knows the demand in advance: a strong baseline"],
  ["Fully actuated", "stop-bar records", "rest in green; latch calls; after min green end on gap > 2.0 s (gap-out) or 40 s after the call (max-out)", "min 8 s, max 40 s; failed detector → its phase on max recall; all failed → fixed plan"],
  ["Volume-density", "stop-bar records", "as actuated; allowed gap falls 3.0 → 1.0 s, 10 s after the call, over 20 s", "as actuated"],
], { ...TABLE, x: 0.6, y: 3.2, w: 12.15, colW: [1.9, 1.6, 5.05, 3.6], rowH: [0.38, 0.55, 0.45, 0.75, 0.55] });
txt(s, "The state machine enforces min green, full yellow and all-red, one phase at a time. Controllers never see positions, speeds or queues. Webster plans use the model's own measured saturation flow, so the baseline is not artificially poor.", { x: 0.6, y: 6.05, w: 12.15, h: 0.75, fontSize: 13, color: C.accent5 });
s.addNotes("~50 s. Every half second the controller gets only the stop-bar detector record. A detector is failed if its data are missing, or if it stays covered for 3 minutes with no new car entering, which separates a stuck loop from a standing queue. Baseline: Webster's optimum cycle from the lecture, using the model's own saturation flow, so it is a fair baseline; plus time-of-day plans that know the schedule. Actuated: rest in green, latch calls, gap-out after 2 s without a car, or max-out 40 s after the conflicting call. Volume-density shrinks the gap. Fallback: a failed detector puts its phase on max recall; all failed, the fixed plan runs.");

// ================= 6. Experiment design and verification =================
pres.addSection({ title: "Results" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Results" });
head(s, "EXPERIMENTAL DESIGN AND VERIFICATION", "400 paired runs; the model reproduces the HCM delay formula");
const eq = [["5", "scenarios"], ["×", ""], ["8", "controllers"], ["×", ""], ["10", "seeds"], ["=", ""], ["400", "one-hour runs"]];
let ex = 0.7;
eq.forEach(([n, l]) => {
  const w = l ? 1.15 : 0.45;
  txt(s, n, { x: ex, y: 1.5, w, h: 0.85, fontSize: 40, bold: true, color: l ? C.accent1 : C.accent5, align: "center", fontFace: THEME.headFontFace });
  if (l) txt(s, l, { x: ex, y: 2.35, w, h: 0.35, fontSize: 12, color: C.accent5, align: "center" });
  ex += w + 0.1;
});
const groups = [
  ["Nominal", "500 veh/h on every approach"],
  ["Changed demand", "shift at 20 min: E/W 700, N/S 300 (same total)"],
  ["Heavy", "900 veh/h each: above every plan's capacity"],
  ["Failures", "E detector missing, or dead (valid zeros), 10–50 min"],
];
groups.forEach(([h, b], i) => {
  const y = 2.95 + i * 0.95;
  card(s, 0.6, y, 6.6, 0.82, `group ${h}`);
  txt(s, [{ text: `${h}: `, options: { bold: true, color: C.text2 } }, { text: b, options: {} }], { x: 0.8, y: y + 0.12, w: 6.25, h: 0.6, fontSize: 14 });
});
txt(s, "CEE 281 ablation: passage time 1.0 / 3.0 s and max green 25 / 60 s, one change each.", { x: 0.6, y: 6.8 - 0.1, w: 6.6, h: 0.3, fontSize: 12, color: C.accent5 });
txt(s, "Independent check: simulated fixed-plan delay against HCM d₁ + d₂ (slides 64–76)", { x: 7.6, y: 1.5, w: 5.15, h: 0.6, fontSize: 14, bold: true, color: C.text2 });
s.addTable([
  [th("Case"), th("Simulated"), th("HCM"), th("X")],
  ["Heavy, fixed 40 s", "371.6 s", "370.7 s", "1.19"],
  ["Heavy, 150 s plan", "99.7 s", "98.1 s", "1.00"],
  ["Nominal, fixed", "16.6 s", "14.5 s", "0.66"],
], { ...TABLE, fontSize: 13, x: 7.6, y: 2.15, w: 5.15, colW: [2.15, 1.1, 1.1, 0.8], rowH: 0.4 });
stat(s, 7.6, 4.0, 2.45, "0", "steps with conflicting greens, cars of both phases in the box, or red runs, in all 400 runs", C.accent1, "stat safety", 30, 1.6);
stat(s, 10.3, 4.0, 2.45, "31", "tests of the signal code; 10 of 10 deliberate breaks caught", C.text2, "stat tests", 30, 1.6);
txt(s, "Nominal: about 2 s more than HCM, possibly from re-accelerating to v₀ after the box; not checked.", { x: 7.6, y: 5.8, w: 5.15, h: 0.8, fontSize: 12, color: C.accent5 });
s.addNotes("~35 s. Five scenarios cover what the guide requires: nominal, a directional shift, heavy demand, and two detector failures; eight controllers including the ablation; ten seeds with identical arrivals. Verification: in steady demand the simulated fixed-plan delay matches the HCM formula from the lecture almost exactly when oversaturated, and within 2 s at nominal. Zero conflicting greens, box conflicts or red runs in 400 runs.");

// ================= 7. Results summary =================
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Results" });
head(s, "RESULTS · ALL REQUIRED TESTS", "Actuation wins when demand moves, pays when detectors fail");
img(s, `${SIG}/delay_summary.png`, 0.6, 1.5, 7.0, 2.8, "Delay per arriving vehicle by scenario and controller, mean of 10 seeds with 95 % intervals");
s.addTable([
  [th("Actuated − fixed"), th("Delay s/veh"), th("Throughput veh/h"), th("Residual veh"), th("Max queue veh")],
  ["Nominal", "+0.3 [−0.2, 0.8]", "+0.5", "−0.5", "+1.3"],
  ["Shift", good("−15.6 [−20.3, −10.9]"), good("+23.7"), good("−23.7"), good("−11.0")],
  ["Heavy", good("−184.5 [−190, −179]"), good("+385"), good("−385"), good("−85")],
  ["Detector missing", bad("+3.5 [3.0, 4.0]"), "+0.5", "−0.5", bad("+3.1")],
  ["Detector dead", bad("+1.5 [0.6, 2.3]"), "+0.3", "−0.3", bad("+4.3")],
], { ...TABLE, fontSize: 12, x: 0.6, y: 4.45, w: 7.0, colW: [1.6, 1.95, 1.35, 1.05, 1.05], rowH: 0.36 });
point(s, 1, 8.0, 1.55, 4.75, "Nominal: a tie", "Webster's plan fits balanced, steady demand; actuated runs a longer cycle (55 s vs 40 s) for no gain.", 1.15);
point(s, 2, 8.0, 2.85, 4.75, "Shift: −49 % delay", "31.7 → 16.1 s/veh; even beats the time-of-day plan (20.0) by 3.9 s [0.7, 7.0].", 1.15);
point(s, 3, 8.0, 4.15, 4.75, "Heavy: better, not good", "Residual 350 veh vs 735 fixed, but the 150 s time-of-day plan leaves only 157.", 1.15);
point(s, 4, 8.0, 5.45, 4.75, "Failures: fixed plan cannot fail", "Missing: N/S +6.4 s (E/W on recall). Dead: E +8.3 s, undetected.", 1.3);
s.addNotes("~50 s. Each row is a paired difference over 10 seeds against the fixed plan. Nominal: no difference, as the textbook says. Directional shift: actuated halves delay, raises throughput and cuts the residual queue; it even beats time-of-day plans that know the schedule. Heavy: much better than the 40 s plan but well behind a long fixed cycle. Failures: the fixed plan ignores detectors, so it cannot be hurt; actuated loses 3.5 s with a missing detector and 1.5 s with a dead one. Throughput and residual queues are counted, including vehicles held outside.");

// ================= 8. Changed demand =================
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Results" });
head(s, "RESULTS · CHANGED DEMAND", "After the shift, actuation moves green to E/W within a cycle");
img(s, `${SIG}/shift_timeline.png`, 0.6, 1.45, 7.9, 4.74, "Phase timelines of fixed and actuated control at 30-35 min and queues by phase over the hour, shift scenario, seed 1");
txt(s, "Shift scenario, seed 1. Green, yellow, red = indication. Queues: 1 min moving mean.", { x: 0.6, y: 6.25, w: 7.9, h: 0.4, fontSize: 11, color: C.accent5 });
point(s, 1, 8.85, 1.55, 3.9, "Fixed: 14.5 s each way", "E/W at X ≈ 0.93 after the shift: the E+W queue reaches 30 vehicles (seed 1); N/S runs at X ≈ 0.4.", 1.35);
point(s, 2, 8.85, 3.05, 3.9, "Actuated: E/W 29 s, N/S 15 s", "Mean greens after the shift (seed 1): E/W keeps extending while cars arrive; N/S gaps out early. Mean cycle 56 s.", 1.35);
point(s, 3, 8.85, 4.55, 3.9, "Balanced service", "Phase delay difference 5.1 s vs 27.5 s fixed and 17.2 s time-of-day.", 1.2);
s.addNotes("~40 s. This is the phase timeline the guide asks for. Top, fixed: the same 14.5 s for both streets after E/W demand rises to 700, so the E/W queue climbs to 30. Middle, actuated: after the shift E/W greens average 29 s and N/S gaps out after 15 s on average. Bottom: the E/W queue under actuation stays like the balanced period. Service imbalance falls from 27.5 to 5 s.");

// ================= 9. Heavy and failure =================
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Results" });
head(s, "RESULTS · HEAVY DEMAND AND FAILURES", "Where the design needs revision");
img(s, `${SIG}/heavy_timeline.png`, 0.6, 1.45, 6.6, 3.96, "Heavy scenario: phase timelines and queues by phase, seed 1");
txt(s, "Heavy, seed 1, 45–50 min. Actuated maxes out on every phase; fixed and actuated queues grow all hour.", { x: 0.6, y: 5.45, w: 6.6, h: 0.5, fontSize: 11, color: C.accent5 });
card(s, 7.5, 1.5, 5.25, 1.75, "heavy card");
txt(s, [
  { text: "Heavy: max green is binding", options: { bold: true, breakLine: true, color: C.accent2, fontSize: 15 } },
  { text: "98 % of greens max out → 92 s cycle. Per hour more time is lost to intergreen than with a 150 s cycle: 3,236 vs 3,430 veh/h. Max green 60 s recovers −74 s/veh.", options: { fontSize: 13 } },
], { x: 7.7, y: 1.6, w: 4.9, h: 1.6 });
card(s, 7.5, 3.4, 5.25, 1.6, "missing card");
txt(s, [
  { text: "Missing detector: safe but costly", options: { bold: true, breakLine: true, color: C.accent2, fontSize: 15 } },
  { text: "Diagnosed at once; E/W on max recall runs to 40 s every cycle (cycle 71 s). N/S pays +6.4 s/veh. Max green 25 s cuts the cost to +0.6.", options: { fontSize: 13 } },
], { x: 7.7, y: 3.5, w: 4.9, h: 1.45 });
card(s, 7.5, 5.15, 5.25, 1.65, "dead card");
txt(s, [
  { text: "Dead detector: not diagnosed", options: { bold: true, breakLine: true, color: C.accent2, fontSize: 15 } },
  { text: "Valid zeros look like an empty road. E delay 16.8 → 25.1 s; W's calls still bring E/W back. Revision: a no-actuation alarm while the partner detector is busy.", options: { fontSize: 13 } },
], { x: 7.7, y: 5.25, w: 4.9, h: 1.5 });
txt(s, "Residual queue at 60 min: fixed 735, actuated 350, time-of-day 157 vehicles; 243 held at the boundary under actuation.", { x: 0.6, y: 6.0, w: 6.6, h: 0.75, fontSize: 13, color: C.text2, bold: true });
s.addNotes("~45 s. Three cases where the design needs revision. Heavy demand: actuation can only stretch greens to max green, so every phase maxes out and the cycle is 92 s; a long fixed cycle loses less time to yellow and all-red per hour and serves 200 more vehicles. Raising max green to 60 s recovers most of that. Missing detector: diagnosed at once and put on max recall, which is safe but costs the cross street 6 s. Dead detector: reports valid zeros, so nothing notices; the E approach loses 8 s per vehicle. That needs a diagnostic I did not build.");

// ================= 10. Ablation and why =================
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Results" });
head(s, "CEE 281 ABLATION AND ANALYSIS", "Which setting matters depends on what limits the green");
img(s, `${SIG}/ablation.png`, 0.6, 1.45, 8.0, 3.08, "Paired change in delay against actuated for volume-density and four one-change settings, per scenario");
txt(s, "Each point: one setting changed against actuated (2.0 s passage, 40 s max green), mean and 95 % interval over 10 seeds; filled = counts.", { x: 0.6, y: 4.58, w: 8.0, h: 0.5, fontSize: 11, color: C.accent5 });
card(s, 0.6, 5.2, 8.0, 1.6, "mechanism card");
txt(s, [
  { text: "Mechanism. ", options: { bold: true, color: C.text2 } },
  { text: "Below capacity, greens end by gap-out, so the passage time sets the waste: 1.0 s saves 1.6 s/veh, 3.0 s costs 1.8. At capacity the 18 m zone stays covered, greens end by max-out, so only max green matters (60 s: −74 s/veh). Volume-density never differs from actuated by the rule: its gap only shrinks after 10 s of waiting.", options: {} },
], { x: 0.85, y: 5.3, w: 7.55, h: 1.45, fontSize: 13 });
point(s, 1, 8.95, 1.55, 3.8, "Passage time", "Counts at nominal, shift, heavy and dead detector; 1.0 s best in every scenario here.", 1.3);
point(s, 2, 8.95, 3.0, 3.8, "Max green", "Counts only in heavy and with a missing detector, in opposite directions: a trade-off.", 1.3);
point(s, 3, 8.95, 4.45, 3.8, "Predictions", "8 written before the run: 6 supported, 2 in part (actuated beat time-of-day; gap 1.0 s mattered in heavy).", 1.45);
s.addNotes("~45 s. CEE 281 ablation, one setting at a time against the actuated design. Below capacity greens end by gap-out, so passage time is what matters: 1 s saves 1.6 s per vehicle, 3 s costs 1.8. At capacity the detector zone stays covered, greens end at max green, so max green is all that matters, and a longer one helps heavy demand but hurts when a detector fails: a real trade-off. Volume-density never makes a counted difference. Of eight predictions written before the run, six held and two held in part.");

// ================= 11. Demo =================
pres.addSection({ title: "Demonstration" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Demonstration" });
head(s, "DEMONSTRATION", "Interactive replay: fixed and actuated, same arrivals");
img(s, `${PRES}/signal_demo_shift.jpg`, 0.6, 1.45, 7.6, 5.47, "Interactive demo at 40:00 of the shift scenario: fixed plan left, actuated right");
card(s, 8.5, 1.5, 4.25, 0.75, "command card", C.text2);
txt(s, "docs/final_presentation/signal_demo.html", { x: 8.7, y: 1.5, w: 3.95, h: 0.75, fontSize: 13, color: C.background1, fontFace: "Courier New", valign: "middle" });
point(s, 1, 8.5, 2.5, 4.25, "Shift, 40:00", "Fixed: E/W queues of 9 and 7, N/S empty. Actuated: E/W green runs 36 s and ends on gap-out; queues of 1 and 0.", 1.4);
point(s, 2, 8.5, 4.0, 4.25, "Heavy, 50:00", "Actuated: every green maxes out at 40 s. Fixed: 130+ vehicles upstream on every arm.", 1.15);
point(s, 3, 8.5, 5.25, 4.25, "Detector missing, 25:00", "The decision line shows the fallback: max recall (E_stopbar: missing).", 1.15);
txt(s, "Rebuild: uv run python scripts/signal_demo.py (same engine, configuration and seed 1 as the study).", { x: 8.5, y: 6.45, w: 4.25, h: 0.5, fontSize: 11, color: C.accent5 });
s.addNotes("~55 s. DEMO. Open docs/final_presentation/signal_demo.html in a browser before the talk (no server needed). 1) Shift scenario, drag to about 22 min and press Play at 15x: watch the E/W queue build on the fixed side while actuated stretches E/W green; read the decision line: gap-out after 26-36 s. 2) Switch to Heavy, drag to 50 min: actuated says max-out every time; fixed has 150+ waiting per arm. 3) Switch to Detector missing, about 25 min: the decision line shows Fallback: max recall. If the browser fails, talk over this screenshot.");

// ================= 12. Conclusion =================
pres.addSection({ title: "Conclusion" });
s = pres.addSlide({ masterName: "CONTENT_DARK", sectionTitle: "Conclusion" });
head(s, "CONCLUSIONS", "Actuate where demand moves; use long cycles at saturation");
const cols = [
  ["What the evidence supports", [
    "Actuated control halves delay after a directional shift (−15.6 s/veh) and beats time-of-day plans",
    "No gain at balanced steady demand: Webster's plan already fits",
    "At saturation, max green, not responsiveness, decides the result",
  ]],
  ["Failure and fallback", [
    "A missing detector is caught and fails safe, at +3.5 s/veh",
    "A dead detector is not caught: the one unsafe gap in the design",
    "Fixed plans are immune to detector faults; that is their real advantage",
  ]],
  ["Limits and next steps", [
    "Synthetic two-phase intersection, through traffic only, no pedestrians, no start-up reaction",
    "Next: no-actuation diagnostic, demand-scaled max green, advance detectors, turning phases",
    "Foundation: ramp metering cannot fix a queue that comes from downstream",
  ]],
];
cols.forEach(([h, items], i) => {
  const x = 0.6 + i * 4.1;
  card(s, x, 1.6, 3.85, 4.75, `col ${h}`, "2B3E48");
  txt(s, [
    { text: h, options: { bold: true, breakLine: true, fontSize: 17, color: C.accent3 } },
    ...bullets(items, { fontSize: 15, color: C.background1, paraSpaceAfter: 10 }),
  ], { x: x + 0.25, y: 1.8, w: 3.35, h: 4.45 });
});
txt(s, "Simulated comparisons, not field findings.  Code and data: github.com/manpazito/i405-ventura-ramp-control", { x: 0.6, y: 6.55, w: 12.15, h: 0.35, fontSize: 12, color: C.background2 });
s.addNotes("~30 s. Bottom line: actuation pays exactly where a fixed plan is wrong, when demand moves; at saturation the setting that matters is max green, and a long fixed cycle still wins. The fallback works for a missing detector, but a dead one goes unnoticed, which is the first revision I would make. These are simulated comparisons on a synthetic intersection. Thank you.");

// ================= Appendix =================
pres.addSection({ title: "Appendix" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Appendix" });
head(s, "APPENDIX A · SIGNAL PREDICTIONS", "Eight predictions written before the 400 runs");
s.addTable([
  [th("#"), th("Prediction"), th("Outcome"), th("Evidence (delay s/veh, mean [95 % CI])")],
  ["1", "Nominal: actuated does not beat fixed", "Supported", "+0.3 [−0.2, 0.8]"],
  ["2", "Shift: actuated and VD beat fixed by > 5; within 2 of time-of-day", "Part", "−15.6 and −15.4; but actuated beats time-of-day by 3.9 [0.7, 7.0]"],
  ["3", "Heavy: all leave residual queues; time-of-day < actuated < fixed", "Supported", "99.7 < 187.2 < 371.6; boundary 61 / 243 / 621 veh"],
  ["4", "Missing: actuated +≥ 1 vs its nominal, N/S pays; fixed unchanged", "Supported", "20.1 vs 16.9; N/S 23.3 vs 16.9; fixed identical"],
  ["5", "Dead: E delay rises; no fallback logged", "Supported", "E 25.1 vs 16.8; 0 of 412 commands in fallback"],
  ["6", "Passage 1.0 s helps, 3.0 s hurts at nominal; no effect in heavy", "Part", "−1.6 and +1.8; heavy 1.0 s: −2.1 [−4.0, −0.2] counts"],
  ["7", "Heavy: max 60 helps, 25 hurts; no effect at nominal", "Supported", "−73.9, +13.0; nominal −0.8 and +0.2"],
  ["8", "Volume-density = actuated at nominal and shift", "Supported", "+0.3 [−0.0, 0.6], +0.2 [−0.1, 0.6]"],
], { ...TABLE, x: 0.6, y: 1.5, w: 12.15, colW: [0.45, 5.2, 1.2, 5.3], rowH: 0.52 });
txt(s, "Predictions 1–5 were written after a one-seed smoke run of the four main controllers, which is disclosed in experiments/signal_control.md; 6–8 without any run of those settings.", { x: 0.6, y: 6.3, w: 12.15, h: 0.5, fontSize: 12, color: C.accent5 });
s.addNotes("Backup for Q&A: signal prediction scorecard.");

s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Appendix" });
head(s, "APPENDIX B · FULL RESULTS", "Means of 10 seeds, by scenario and controller");
const R = [
  ["Nominal", "16.6 / 16.6 / 16.9", "1,988 / 1,988 / 1,989", "22 / 22 / 21", "12 / 12 / 13", "0.6 / 0.6 / 0.5"],
  ["Shift", "31.7 / 20.0 / 16.1", "1,974 / 1,995 / 1,998", "42 / 21 / 19", "25 / 14 / 14", "27.5 / 17.2 / 5.1"],
  ["Heavy", "371.6 / 99.7 / 187.2", "2,852 / 3,430 / 3,236", "735 / 157 / 350", "209 / 73 / 124", "46.9 / 34.4 / 53.0"],
  ["Detector missing", "16.6 / 16.6 / 20.1", "1,988 / 1,988 / 1,989", "22 / 22 / 21", "12 / 12 / 15", "0.6 / 0.6 / 6.4"],
  ["Detector dead", "16.6 / 16.6 / 18.1", "1,988 / 1,988 / 1,989", "22 / 22 / 21", "12 / 12 / 16", "0.6 / 0.6 / 6.5"],
];
s.addTable([
  [th("Scenario"), th("Delay s/veh"), th("Throughput veh/h"), th("Residual veh"), th("Max queue veh"), th("Phase imbalance s")],
  ...R,
], { ...TABLE, fontSize: 13, x: 0.6, y: 1.5, w: 12.15, colW: [1.9, 2.15, 2.4, 1.75, 1.75, 2.2], rowH: 0.5 });
txt(s, "Each cell: fixed / time-of-day / actuated. Volume-density is within 0.6 s/veh of actuated everywhere. Conflicting greens, box conflicts and red runs: 0 in every run. Source: experiments/signal_control.md; docs/final_report/data/signal_study/evaluation.csv.", { x: 0.6, y: 4.75, w: 12.15, h: 0.8, fontSize: 13, color: C.accent5 });
s.addNotes("Backup: the full main table.");

s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Appendix" });
head(s, "APPENDIX C · FOUNDATION DETAIL", "Ramp metering: ALINEA helps only below saturation");
const cats = ["Baseline", "Demand −10 %", "Demand +10 %", "Ramp −25 %", "Through −25 %", "Free exit", "Detector fault"];
s.addChart(pres.charts.BAR, [
  { name: "ALINEA", labels: cats, values: [2.55, -13.15, -1.85, -6.5, -15.65, -10.25, -1.1] },
  { name: "Caltrans plan", labels: cats, values: [3.25, -3.4, -0.6, -2.65, 0.05, -5.25, 3.25] },
], {
  x: 0.6, y: 1.5, w: 7.3, h: 5.35, barDir: "bar", barGrouping: "clustered", barGapWidthPct: 60,
  chartColors: [THEME.colors.accent6, THEME.colors.accent2],
  catAxisOrientation: "maxMin", catAxisLabelPos: "low", catAxisLabelColor: THEME.colors.dk1, catAxisLabelFontSize: 12, catAxisLabelFontFace: "+mn-lt",
  valAxisLabelColor: THEME.colors.accent5, valAxisLabelFontSize: 11, valAxisLabelFontFace: "+mn-lt",
  valAxisMinVal: -20, valAxisMaxVal: 5, valAxisMajorUnit: 5,
  valGridLine: { color: "D5DCE0", size: 0.75 }, catGridLine: { style: "none" },
  showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0.0", dataLabelFontSize: 10, dataLabelColor: THEME.colors.dk1, dataLabelFontFace: "+mn-lt",
  showLegend: true, legendPos: "t", legendFontSize: 12, legendFontFace: "+mn-lt",
  showTitle: true, title: "Rule minus no meter: minutes of persistent congestion (mean of 10 paired seeds)", titleFontSize: 12, titleColor: THEME.colors.dk2, titleFontFace: "+mn-lt",
});
point(s, 1, 8.2, 1.6, 4.55, "Site", "Loop ramp, 25 veh storage, 85 m acceleration lane; PeMS shows the queue comes from downstream from 06:30 to 10:00.", 1.3);
point(s, 2, 8.2, 3.0, 4.55, "Rules", "Fixed 960 veh/h; Caltrans 15-level occupancy plan with queue override; ALINEA at o_c = 15.8 % with ALINEA/Q; bounds 240–900 veh/h per lane.", 1.55);
point(s, 3, 8.2, 4.65, 4.55, "Calibration", "v₀, T, δ from the fundamental diagram; a from ramp vehicles served; held-out days within 3–10 % (FHWA 15 %).", 1.3);
point(s, 4, 8.2, 5.95, 4.55, "Fault", "Merge detector silent 1 h: ALINEA falls back to the fixed rate in 118 of 120 intervals.", 0.9);
s.addNotes("Backup: the foundation's changed-demand chart and key design facts from the mid-report.");

s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Appendix" });
head(s, "APPENDIX D · AI USE, VERIFICATION AND SOURCES", "AI use, verification and main sources");
txt(s, [
  { text: "AI use and verification", options: { bold: true, breakLine: true, color: C.accent1, fontSize: 15 } },
  { text: "I set up the repository, chose the site, the question and the signal pathway, and drew the ramp sketch. Claude (Claude Code, Anthropic) wrote most of the code, tests, figures, this deck and the demo, and drafted the study designs and reports from my requests. I checked the methods against the course lectures (Lecture 06 for every signal formula), verified the results, and accepted each set of predictions before its runs. Every study has a record under experiments/, contradicted predictions included.", options: { fontSize: 14 } },
], { x: 0.6, y: 1.5, w: 5.8, h: 5.2 });
txt(s, bullets([
  "J. Ma, CEE 181/281 Lecture 06: Traffic Signal Control (Webster, HCM delay, actuated control)",
  "F. V. Webster (1958), Road Research Technical Paper 39: traffic signal settings",
  "TRB Highway Capacity Manual, 7th ed. (2022): signalized intersections",
  "T. Urbanik et al. (2015), NCHRP Report 812: Signal Timing Manual, 2nd ed.",
  "ITE (2020): change and clearance intervals",
  "Treiber, Hennecke, Helbing (2000), Phys. Rev. E 62: Intelligent Driver Model",
  "Papageorgiou et al. (1991), TRR 1320: ALINEA; Caltrans TOM ch. 215 (2025)",
  "Caltrans PeMS, District 7, October 2022",
], { fontSize: 13 }), { x: 6.8, y: 1.5, w: 5.95, h: 5.2 });
s.addNotes("Backup: AI-use disclosure and key sources. The signal formulas were checked against Lecture 06; the original texts (Webster, HCM, NCHRP 812, ITE) are cited from the lecture and still to be read in full.");

(async () => {
  await pres.writeFile({ fileName: OUT });
  if (process.env.APPLY_THEME) {
    const { applyTheme } = require(process.env.APPLY_THEME);
    await applyTheme(OUT, THEME);
  }
  console.log("wrote", OUT);
})();
