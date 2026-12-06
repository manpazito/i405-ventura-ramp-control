// Final presentation, ramp metering + signal pathway, CEE C281, Team 3 (8 min, individual).
// Styled after the UCLA Samueli School of Engineering template (logo: samueli_logo.png).
// Build from the repository root:
//   npm install --prefix /tmp/deck pptxgenjs && NODE_PATH=/tmp/deck/node_modules node docs/final_presentation/build_deck_ramp_signal.js
// Ramp numbers: docs/mid_report (run 20261119T200447_267513Z) and experiments/release_check.md
// (run 20261130T005550_466824Z). Signal numbers: experiments/signal_control.md (run 20261130T012104_127388Z).
// Slide 12 embeds docs/final_presentation/demo.mp4 (scripts/record_demo_video.py writes it and its cover).
// Set APPLY_THEME to the pptx skill's apply_theme.js to write the theme colors; without it the
// deck keeps Office's stock palette.
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");
const FAQ = require("./faq_ramp_signal.js"); // one block of questions per slide

const REPO = path.resolve(__dirname, "..", "..");
const FIG = `${REPO}/docs/mid_report/fig`;
const SIG = `${REPO}/docs/final_report/fig`;
const PRES = `${REPO}/docs/final_presentation`;
const OUT = `${PRES}/final_presentation_ramp_signal.pptx`;
const LOGO = `${PRES}/samueli_logo.png`;

// Look of the UCLA Samueli School of Engineering template (docs in the i405-case-study
// repository: samueli_template.pptx): Arial, a gray bold title over a UCLA-blue rule, the
// school logo at the bottom left, white slides. Its 10 x 5.625 in layout is drawn here at
// 13.333 x 7.5 in, the same shape.
const THEME = {
  name: "UCLA Samueli",
  headFontFace: "Arial",
  bodyFontFace: "Arial",
  colors: {
    dk1: "3B3C3E", lt1: "FFFFFF", dk2: "00375B", lt2: "EEF3F8",
    accent1: "2774AE", accent2: "B45F06", accent3: "FFC72B",
    accent4: "005587", accent5: "6E6F72", accent6: "2774AE",
    hlink: "00375B", folHlink: "6E6F72",
  },
};
const TITLE_GRAY = "57585B"; // the template's title color
const RULE = "2774AE"; // and its rule
const PANEL = "C9D5E2"; // outline of a panel; the template has no tinted panels
const FS = 0.88; // Arial is wider than the Calibri the boxes were laid out for
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pres.title = "Feedback Traffic Control: I-405 Ramp Metering and an Actuated Signal";
pres.author = "Manuel A. Martinez Garcia";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const W = 13.333;

const FOOT = "M. A. Martinez Garcia  ·  CEE C281  ·  Team 3";

const rule = (x, y, w) => ({ rect: { x, y, w, h: 0.045, fill: { color: RULE }, line: { color: RULE, width: 0 } } });
const FOOTER = [
  { image: { path: LOGO, x: 0.6, y: 6.98, w: 1.55, h: 0.3 } },
  { text: { text: FOOT, options: { x: 6.1, y: 7.02, w: 6.0, h: 0.3, fontSize: 9, color: C.accent5, align: "right", margin: 0 } } },
];

pres.defineSlideMaster({
  title: "TITLE",
  background: { color: C.background1 },
  objects: [
    { image: { path: LOGO, x: 0.8, y: 0.65, w: 2.9, h: 0.562 } },
    { placeholder: { options: { name: "kicker", type: "body", x: 0.8, y: 1.95, w: 7.8, h: 0.35, fontSize: 13, bold: true, color: C.accent1, charSpacing: 2, margin: 0 }, text: "" } },
    rule(0.8, 2.42, 7.8),
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 2.55, w: 7.8, h: 1.75, fontSize: 32, bold: true, color: TITLE_GRAY, valign: "middle", align: "left", margin: 0 }, text: "" } },
    rule(0.8, 4.4, 7.8),
    { placeholder: { options: { name: "subtitle", type: "body", x: 0.8, y: 4.6, w: 7.8, h: 1.1, fontSize: 14, color: C.text1, valign: "top", margin: 0 }, text: "" } },
  ],
});

pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  margin: [0.5, 0.6, 0.6, 0.6],
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: 0.6, y: 0.24, w: 12.1, h: 0.26, fontSize: 11, bold: true, color: C.accent1, charSpacing: 2, margin: 0 }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.5, w: 12.13, h: 0.68, fontSize: 26, bold: true, color: TITLE_GRAY, valign: "middle", align: "left", margin: 0 }, text: "" } },
    rule(0.6, 1.22, 12.13),
    ...FOOTER,
  ],
  slideNumber: { x: 12.2, y: 7.02, w: 0.5, h: 0.3, fontSize: 9, color: C.accent5, align: "right" },
});

// The table and text sizes below were set for Calibri: scale them for Arial in one place.
const addSlide = pres.addSlide.bind(pres);
let slideCount = 0;
pres.addSlide = (options) => {
  const slide = addSlide(options);
  const addTable = slide.addTable.bind(slide);
  slide.addTable = (rows, o = {}) => addTable(rows, { ...o, fontSize: (o.fontSize || 12) * FS });
  // Speaker notes: the script of the slide, then its questions for the Q&A.
  const addNotes = slide.addNotes.bind(slide);
  const faq = FAQ[slideCount++];
  slide.addNotes = (script) => addNotes(`${script}\n\nFAQ (for the Q&A, not part of the talk)\n\n${faq}`);
  return slide;
};

// ---------- helpers ----------
function head(s, kicker, title) {
  s.addText(kicker, { placeholder: "kicker" });
  s.addText(title, { placeholder: "title" });
}
function card(s, x, y, w, h, name) {
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: C.background1 }, line: { color: PANEL, width: 0.75 }, objectName: name });
}
function txt(s, text, o) {
  const size = (n) => Math.round(n * FS * 2) / 2;
  const runs = Array.isArray(text)
    ? text.map((r) => (r.options && r.options.fontSize ? { ...r, options: { ...r.options, fontSize: size(r.options.fontSize) } } : r))
    : text;
  s.addText(runs, { isTextBox: true, margin: 0, valign: "top", color: C.text1, ...o, fontSize: size(o.fontSize || 15) });
}
function stat(s, x, y, w, big, label, color = C.accent1, name = "stat", size = 30) {
  card(s, x, y, w, 1.3, name);
  txt(s, big, { x: x + 0.2, y: y + 0.12, w: w - 0.4, h: 0.6, fontSize: size, bold: true, color, fontFace: THEME.headFontFace });
  txt(s, label, { x: x + 0.2, y: y + 0.72, w: w - 0.4, h: 0.5, fontSize: 12, color: C.accent5 });
}
function img(s, path, x, y, w, h, alt) {
  s.addImage({ path, x, y, w, h, altText: alt });
}
function bullets(items, o = {}) {
  return items.map((t, i) => ({
    text: t,
    options: { bullet: { indent: 14 }, breakLine: i < items.length - 1, paraSpaceAfter: 6, ...o },
  }));
}
// bold head + body beside a short blue bar (the template has no numbered circles)
function point(s, n, x, y, w, headText, body, h = 1.2) {
  s.addShape(pres.shapes.RECTANGLE, { x, y: y + 0.03, w: 0.06, h: 0.44, fill: { color: RULE }, line: { color: RULE, width: 0 }, objectName: `bar${n}` });
  txt(s, [
    { text: headText, options: { bold: true, breakLine: true, fontSize: 15, color: C.text2 } },
    { text: body, options: { fontSize: 13, color: C.text1 } },
  ], { x: x + 0.22, y, w: w - 0.22, h });
}

const TABLE = { fontSize: 12, color: C.text1, valign: "middle", border: { type: "solid", pt: 0.75, color: "D5DCE0" }, fill: { color: C.background1 } };
const good = (t) => ({ text: t, options: { bold: true, color: C.text2 } });
const bad = (t) => ({ text: t, options: { bold: true, color: C.accent2 } });
const th = (t) => ({ text: t, options: { bold: true, color: C.background1, fill: { color: C.accent1 } } });

// ---------- 1. Title ----------
pres.addSection({ title: "Introduction" });
let s = pres.addSlide({ masterName: "TITLE", sectionTitle: "Introduction" });
s.addText("CEE C281 · FINAL PRESENTATION · TEAM 3", { placeholder: "kicker" });
s.addText("Feedback Traffic Control:\nI-405 Ramp Metering and\nan Actuated Signal", { placeholder: "title" });
s.addText("Part 1: the metering rules in use against a calibrated ALINEA at the I-405 SB Ventura Blvd on-ramp. Part 2, the course pathway: detector-actuated control of an isolated intersection against a Webster fixed-time plan.", { placeholder: "subtitle" });
txt(s, [
  { text: "Manuel A. Martinez Garcia", options: { bold: true, breakLine: true, fontSize: 18, color: C.text2 } },
  { text: "CEE C281, Fall 2026  ·  Team 3 (individual project)  ·  30 November 2026", options: { fontSize: 14, color: C.accent5 } },
], { x: 0.8, y: 5.9, w: 7.8, h: 0.9 });
card(s, 9.1, 0.9, 3.6, 5.7, "site card");
img(s, `${FIG}/site_geometry.png`, 9.82, 1.05, 2.16, 2.28, "Plan view of the I-405 SB Ventura Blvd loop on-ramp with the meter line");
img(s, `${SIG}/intersection_layout.png`, 9.85, 3.5, 2.11, 2.0, "Isolated two-phase intersection used for the signal pathway");
txt(s, "Part 1: the real ramp (LA-405 PM 39.09)  ·  Part 2: the intersection", { x: 9.3, y: 5.75, w: 3.2, h: 0.7, fontSize: 11, color: C.accent5, align: "center" });
s.addNotes("~10 s. Two parts: ramp metering at the real I-405 southbound Ventura on-ramp, then the course pathway, an actuated traffic signal that reuses the same control loop.");

// ---------- 2. Motivation ----------
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Introduction" });
head(s, "MOTIVATION AND PROBLEM", "A short loop ramp feeding a freeway that jams every morning");
img(s, `${FIG}/site_geometry.png`, 0.6, 1.6, 4.9, 5.17, "Ramp plan view measured from the AutoCAD sketch; red line is the meter");
stat(s, 5.9, 1.6, 2.15, "25 veh", "fit between the street and the meter", C.accent2, "stat storage");
stat(s, 8.25, 1.6, 2.15, "85 m", "acceleration lane to merge into one freeway lane", C.accent1, "stat accel");
stat(s, 10.6, 1.6, 2.15, "4 h", "mainline below 20 m/s, 06:05–10:00 (PeMS, 11 Oct 2022)", C.accent2, "stat congested");
card(s, 5.9, 3.15, 6.85, 2.55, "question card");
txt(s, [
  { text: "Part 1 · Ramp metering", options: { bold: true, breakLine: true, fontSize: 15, color: C.accent1 } },
  { text: "On the observed morning, does a fixed rate, the Caltrans traffic-responsive plan or ALINEA change persistent congestion beside this ramp by at least 5 minutes? Does it hold when one condition changes?", options: { fontSize: 14, breakLine: true } },
  { text: "Part 2 · Signal control (course pathway)", options: { bold: true, breakLine: true, fontSize: 15, color: C.accent1 } },
  { text: "With the same control loop, does a detector-actuated signal beat a Webster fixed-time plan when demand moves, and how does it fail?", options: { fontSize: 14 } },
], { x: 6.15, y: 3.27, w: 6.4, h: 2.35 });
txt(s, [
  { text: "Why it is not obvious: ", options: { bold: true, color: C.text2 } },
  { text: "a meter only helps near capacity and while its queue fits on the ramp. Here the ramp stores 25 vehicles and the queue often comes from downstream.", options: {} },
], { x: 5.9, y: 5.85, w: 6.85, h: 0.95, fontSize: 13 });
s.addNotes("~30 s. Metered loop ramp: three lanes at the meter narrowing to one, 85 m to merge, about 25 vehicles of storage. On a typical weekday the mainline beside it is below 45 mph for four hours. Question on screen. Ramp metering is Caltrans' standard tool, but theory says it only helps near capacity and only while its queue fits, and this site is short on both. Part 2 asks the course question for a signal.");

pres.addSection({ title: "Part 1 · Ramp metering" });
// ---------- 4. Model ----------
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Part 1 · Ramp metering" });
head(s, "RAMP · METHODOLOGY · MODEL", "A microscopic model of the ramp, the merge and its detectors");
img(s, `${FIG}/design_schematic.png`, 0.6, 1.55, 8.3, 2.71, "Simulated segment: arrivals, ramp with meter, merge, detectors, exit");
card(s, 9.2, 1.55, 3.55, 2.71, "detectors card");
txt(s, [
  { text: "Detectors (30 s loops)", options: { bold: true, breakLine: true, color: C.accent1, fontSize: 15 } },
  ...bullets(["Mainline station: read by the Caltrans plan; where congestion is scored", "Merge loop: read by ALINEA", "Queue and passage loops: ramp queue estimate"], { fontSize: 13 }),
], { x: 9.4, y: 1.7, w: 3.2, h: 2.45 });
card(s, 0.6, 4.5, 5.9, 2.3, "IDM card");
txt(s, [
  { text: "Vehicle motion: Intelligent Driver Model", options: { bold: true, breakLine: true, color: C.accent1, fontSize: 15 } },
  { text: "dv/dt = a [ 1 − (v / v₀)", options: { fontSize: 17, fontFace: "Cambria" } },
  { text: "δ", options: { fontSize: 17, fontFace: "Cambria", superscript: true } },
  { text: " − (s* / s)² ]", options: { fontSize: 17, fontFace: "Cambria", breakLine: true } },
  { text: "s* = s₀ + max(0, vT + vΔv / 2√(ab))", options: { fontSize: 17, fontFace: "Cambria", breakLine: true } },
  { text: "Treiber et al. (2000). Merging: MOBIL safety criterion (Kesting et al. 2007), 0.5 s step, braking bounded.", options: { fontSize: 12, color: C.accent5 } },
], { x: 0.85, y: 4.65, w: 5.45, h: 2.05 });
card(s, 6.8, 4.5, 5.95, 2.3, "assumptions card");
txt(s, [
  { text: "Boundaries and assumptions", options: { bold: true, breakLine: true, color: C.accent1, fontSize: 15 } },
  ...bullets([
    "Poisson arrivals from PeMS 5-min counts; one freeway lane by lane balance",
    "Exit passes the observed flow while PeMS is congested",
    "No vehicle is dropped: the excess waits on Ventura Blvd and is counted",
  ], { fontSize: 13 }),
], { x: 7.05, y: 4.65, w: 5.5, h: 2.05 });
s.addNotes("~30 s. Smallest segment with arrivals, an exit, a bottleneck and a controlled ramp queue, measured from my AutoCAD sketch. Vehicles follow IDM, with mandatory merging under the MOBIL safety rule. Demand comes from PeMS counts; the five-lane station maps to one lane by lane balance, and the exit passes the observed flow when PeMS is congested, which encodes the downstream queue. Nothing is dropped: whoever cannot enter waits on Ventura Blvd and is counted.");

// ---------- 5. Control ----------
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Part 1 · Ramp metering" });
head(s, "RAMP · METHODOLOGY · CONTROL STRATEGY", "Four rules in one loop: observe, estimate, decide, act, log");
const steps = [
  ["Observe", "30 s loop count, occupancy, speed"],
  ["Estimate", "ramp queue n̂ = N_queue − N_passage"],
  ["Decide", "rule picks a rate"],
  ["Act", "clip to 480–1,800 veh/h; release at that rate"],
  ["Log", "reason, inputs, bounds, fallback state"],
];
steps.forEach(([h, b], i) => {
  const x = 0.6 + i * 2.47;
  s.addShape(pres.shapes.CHEVRON, { x, y: 1.6, w: 2.37, h: 1.05, fill: { color: i === 2 ? C.accent1 : C.text2 }, line: { color: C.background1 }, objectName: `step ${h}` });
  txt(s, h, { x: x + 0.35, y: 1.62, w: 1.7, h: 1.0, fontSize: 16, bold: true, color: C.background1, align: "center", valign: "middle" });
  txt(s, b, { x: x + 0.1, y: 2.75, w: 2.2, h: 0.6, fontSize: 12, color: C.accent5, align: "center" });
});
const rows = [
  [th("Rule"), th("Reads"), th("Control law"), th("Safeguard / fallback")],
  ["No meter", "—", "ramp flows freely", "—"],
  ["Fixed rate", "clock", "960 veh/h (8 veh/min/lane)", "none"],
  ["Caltrans local traffic-responsive", "mainline station occupancy", "15-level plan: 900 → 240 veh/h/lane over 5–20 % occupancy", "queue override: +120 veh/h/lane per update while queue loop ≥ 50 % covered"],
  ["ALINEA (Papageorgiou 1991)", "merge-loop occupancy", "rₜ = rₜ₋₁ + K_R (ô − oₜ), ô = o_c = 15.8 %, K_R = 54 veh/h per point", "queue rule (after ALINEA/Q, n* = 20); detector silent → hold 60 s, then fixed rate"],
];
s.addTable(rows, {
  x: 0.6, y: 3.45, w: 12.15, colW: [2.35, 2.2, 3.9, 3.7],
  fontSize: 12, color: C.text1, valign: "middle",
  border: { type: "solid", pt: 0.75, color: "D5DCE0" },
  fill: { color: C.background1 }, rowH: [0.4, 0.38, 0.38, 0.75, 0.75],
});
txt(s, "Bounds 240–900 veh/h per lane, 2 metered lanes (Caltrans RMDM). Rules see loop data only, never simulator truth. Plan values for this ramp are unpublished. On site the meter releases 2 cars per green, first come first served between lanes; the model releases 1 and alternates. Checked in Appendix E: the conclusions hold.", { x: 0.6, y: 6.3, w: 12.15, h: 0.6, fontSize: 12, color: C.accent5 });
s.addNotes("~40 s. Every 30 s the controller observes loop data, estimates the ramp queue from two loop counts, decides, clips to the Caltrans bounds, releases, and logs why. Baselines: no meter and a fixed rate. The Caltrans plan maps upstream occupancy to 15 rate levels, with a queue override. ALINEA integrates the occupancy error at the merge and has a queue rule. If its detector goes silent it holds for 60 s, then falls back to the fixed rate. Controllers see loop data only. On site the meter releases two cars per green, first come first served; I added that, and the conclusions hold (Appendix E). If asked about the queue rule: it is the lecture's rule, stop metering when the queue reaches the ramp entrance (Lecture 05B, slide 22), plus a count rule after descriptions of ALINEA/Q, whose paper I could not obtain; with the lecture's rule alone the results are the same (120-run check).");

// ---------- 6. Calibration ----------
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Part 1 · Ramp metering" });
head(s, "RAMP · CALIBRATION AND VERIFICATION", "Calibrated on PeMS and checked on days not used to fit it");
img(s, `${FIG}/validation.png`, 0.6, 1.6, 7.6, 3.27, "Simulated over observed vehicles and congested minutes on calibration and held-out days");
card(s, 0.6, 5.1, 7.6, 1.7, "params card");
txt(s, [
  { text: "FHWA procedure, two steps", options: { bold: true, breakLine: true, color: C.accent1 } },
  ...bullets([
    "Fundamental diagram, 3 days: v₀ = 29.1 m/s, T = 1.51 s, δ = 20 (capacity 1,980 veh/h)",
    "Whole model, 3 days: a = 2.5 m/s² (ramp vehicles served); then scored on 3 other days",
    "Repeated 29 Nov (revised yield rule, posted release): a = 2.5 again, criteria met (Appendix F)",
  ], { fontSize: 13 }),
], { x: 0.85, y: 5.22, w: 7.15, h: 1.5, fontSize: 15 });
txt(s, "Held-out days, against FHWA's 15 % criterion", { x: 8.55, y: 1.6, w: 4.2, h: 0.35, fontSize: 14, bold: true, color: C.text2 });
stat(s, 8.55, 2.0, 2.0, "≤ 3 %", "vehicles through the merge lane (GEH ≤ 1.1)", C.accent1, "stat merge");
stat(s, 10.75, 2.0, 2.0, "≤ 5 %", "ramp vehicles served (GEH ≤ 1.3)", C.accent1, "stat ramp");
stat(s, 8.55, 3.5, 2.0, "≤ 10 %", "minutes congested at the station", C.accent1, "stat congested");
stat(s, 10.75, 3.5, 2.0, "155", "automated tests; 1,400 runs conserve vehicles, no overlaps", C.text2, "stat tests");
txt(s, [
  { text: "Not calibrated: ", options: { bold: true, color: C.accent2 } },
  { text: "the congested branch (≈ 470 veh/h too much flow), b, s₀ and the merge rule. They are varied in the study instead.", options: {} },
], { x: 8.55, y: 5.1, w: 4.2, h: 1.6, fontSize: 13 });
s.addNotes("~40 s. Calibration follows the FHWA toolbox: free-flow speed, time gap and delta from the fundamental diagram, then acceleration from ramp vehicles served, by a rule written before the run. On three held-out days the model is within 3 % on vehicles, 5 % on ramp vehicles and 10 % on congested minutes. I repeated this step after revising the yield rule and the release, and it still passes. What is not calibrated is varied: 35 cases that each change one thing, four rules, ten paired seeds. A difference counts when its 95 % interval excludes zero and it is at least 5 minutes. If asked: 155 tests; every vehicle is accounted for in every run; a = 2.5 is selected again and the held-out days stay within 12 % (Appendix F).");

// ---------- 8. Nominal ----------
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Part 1 · Ramp metering" });
head(s, "RAMP · RESULTS · NOMINAL", "Observed day: the ramp queue, not the rule, sets the rate");
img(s, `${FIG}/baseline_day.png`, 0.6, 1.5, 6.15, 5.3, "Ramp queue, metering rate and station speed under the four rules, seed 1");
stat(s, 7.1, 1.6, 1.75, "97.1 %", "of demand served, every rule", C.text2, "stat served", 22);
stat(s, 9.0, 1.6, 1.8, "6.8–7.0", "min in system per vehicle", C.text2, "stat time", 22);
stat(s, 10.95, 1.6, 1.8, "204–214", "min of congestion", C.text2, "stat cong", 22);
txt(s, [
  { text: "Why the rules look alike", options: { bold: true, breakLine: true, color: C.accent1, fontSize: 16 } },
  ...bullets([
    "ALINEA and the plan cut to the 480 veh/h minimum at 06:00, but the ramp fills within about 20 min",
    "ALINEA's queue rule then sets the rate in 464 of 600 intervals and the plan's override in 441: storage decides, not the freeway",
    "The fixed rate's 9-min lead over ALINEA [1.0, 16.8] goes away with the site's 2-per-green release (Appendix E)",
  ], { fontSize: 14 }),
], { x: 7.1, y: 3.15, w: 5.65, h: 3.6 });
s.addNotes("~35 s. Baseline, means of 10 seeds: every rule serves 97 % and time per vehicle is within 0.2 min. Against no meter nothing counts. The traces show why: the responsive rules cut to the minimum at 06:00, but 25 vehicles of storage fill in about 20 minutes, and from then on the queue rule or the override sets the rate three quarters of the time. The fixed rate's 9-minute lead comes from holding vehicles on the street, and it goes away with the site's release.");

// ---------- 9. Changed demand and failure ----------
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Part 1 · Ramp metering" });
head(s, "RAMP · RESULTS · CHANGED DEMAND AND FAILURE", "Below saturation ALINEA helps; above it, no rule does");
const cats = ["Baseline", "Demand −10 %", "Demand +10 %", "Ramp −25 %", "Through −25 %", "Free exit", "Detector fault"];
s.addChart(pres.charts.BAR, [
  { name: "ALINEA", labels: cats, values: [2.55, -13.15, -1.85, -6.5, -15.65, -10.25, -1.1] },
  { name: "Caltrans plan", labels: cats, values: [3.25, -3.4, -0.6, -2.65, 0.05, -5.25, 3.25] },
], {
  x: 0.6, y: 1.5, w: 7.3, h: 4.85, barDir: "bar", barGrouping: "clustered", barGapWidthPct: 60,
  chartColors: [HEX.accent1, HEX.accent3],
  catAxisOrientation: "maxMin", catAxisLabelPos: "low", catAxisLabelColor: HEX.dk1, catAxisLabelFontSize: 12, catAxisLabelFontFace: "+mn-lt",
  valAxisLabelColor: HEX.accent5, valAxisLabelFontSize: 11, valAxisLabelFontFace: "+mn-lt",
  valAxisMinVal: -20, valAxisMaxVal: 5, valAxisMajorUnit: 5,
  valGridLine: { color: "D5DCE0", size: 0.75 }, catGridLine: { style: "none" },
  showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0.0", dataLabelFontSize: 10, dataLabelColor: HEX.dk1, dataLabelFontFace: "+mn-lt",
  showLegend: true, legendPos: "t", legendFontSize: 12, legendFontFace: "+mn-lt",
  showTitle: true, title: "Rule minus no meter: congested minutes (mean of 10 paired seeds)", titleFontSize: 11, titleColor: HEX.dk2, titleFontFace: "+mn-lt",
});
txt(s, "On the revised model (final study, 1,640 runs, Appendix G): demand −10 % −7.9 and through −25 % −8.8 still count and repeat on new seeds and a second day; ramp −25 % and free exit no longer count.", { x: 0.6, y: 6.38, w: 7.3, h: 0.5, fontSize: 11, color: C.accent5 });
card(s, 8.2, 1.55, 4.55, 1.75, "counted card");
txt(s, [
  { text: "Counted for ALINEA (95 % CI)", options: { bold: true, breakLine: true, color: C.accent1 } },
  { text: "Demand −10 %: −13.2 [−19.1, −7.2]", options: { breakLine: true } },
  { text: "Through −25 %: −15.7 [−26.2, −5.1]", options: { breakLine: true } },
  { text: "Ramp −25 %: −6.5 [−9.2, −3.8]; free exit: −10.2 [−18.7, −1.8]", options: {} },
], { x: 8.4, y: 1.65, w: 4.2, h: 1.7, fontSize: 13 });
point(s, 1, 8.2, 3.6, 4.55, "Saturated cases: no rule helps", "Demand +10 %, through +25 %, shoulder lane: means −1.9 to +2.1 min.", 1.0);
point(s, 2, 8.2, 4.6, 4.55, "Caltrans plan counts in none of 25", "Where ALINEA and the plan differ, ALINEA wins 5 of 5.", 1.0);
point(s, 3, 8.2, 5.6, 4.55, "Detector fault: degrades gracefully", "Falls back to the fixed rate in 118 of 120 intervals; −1.1 [−6.9, +4.7].", 1.1);
s.addNotes("~45 s. Each bar is a rule minus no meter. ALINEA's reduction counts only where the merge is not saturated: less demand, less through or ramp traffic, a free exit, 6 to 16 minutes. In the saturated cases nothing counts. The Caltrans plan never makes a counted difference. Failure case: with its merge detector silent for an hour, ALINEA holds, then falls back to the fixed rate, with no harm. Even where ALINEA helps the freeway, time per vehicle does not drop. Last night I reran all of this on the revised model: the gains with less demand and less through traffic repeat, on new seeds and a second day. If asked: 1,640 runs, Appendix G; the gains with less ramp traffic and with a free exit do not count there, and ALINEA's lead over the Caltrans plan is not settled.");

// ---------- 10. Why ----------
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Part 1 · Ramp metering" });
head(s, "RAMP · ANALYSIS", "Why: holding vehicles moves the wait onto the street");
img(s, `${FIG}/tradeoff.png`, 0.6, 1.5, 8.1, 3.86, "Freeway congestion against peak street queue and time per vehicle");
card(s, 0.6, 5.55, 8.1, 1.25, "drivers card");
txt(s, [
  { text: "How people drive moves the outcome more than any rule: ", options: { bold: true, color: C.text2 } },
  { text: "a 20 % longer time gap adds 8.4 min per vehicle, 20 % less acceleration adds 5.8. The largest effect of any rule at the baseline is 0.12 min.", options: {} },
], { x: 0.85, y: 5.65, w: 7.6, h: 1.05, fontSize: 14 });
point(s, 1, 9.0, 1.55, 3.75, "Works when", "the merge is near but below capacity and the held vehicles fit in 25 spaces.", 1.2);
point(s, 2, 9.0, 2.85, 3.75, "Fails when", "the queue comes from downstream (no capacity to protect) or the ramp fills (the queue rule must release).", 1.45);
point(s, 3, 9.0, 4.4, 3.75, "Holding harder costs", "ALINEA without its queue rule: −172 congested min, +127 veh on Ventura Blvd, +1.7 min/veh. Fixed 6 veh/min/lane: +336 veh, +4.7 min/veh.", 2.3);
s.addNotes("~30 s. When a rule is allowed to hold, the freeway does improve: ALINEA without its queue rule removes 172 of 211 congested minutes. But 127 more vehicles queue on Ventura and everyone loses 1.7 minutes. So the meter moves the wait; it does not remove it, because the downstream queue caps what the merge can pass. Second lesson: car-following parameters move time per vehicle 50 times more than the choice of rule, so calibration matters more than control here.");

// ---------- S1. Signal design ----------
pres.addSection({ title: "Part 2 · Signal control" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Part 2 · Signal control" });
head(s, "SIGNAL · COURSE PATHWAY · METHODOLOGY", "Same loop, new actuator: a two-phase signal");
img(s, `${SIG}/intersection_layout.png`, 0.6, 1.5, 4.11, 3.9, "Isolated intersection: four single-lane approaches, two phases, stop-bar detectors");
txt(s, "No scaffold was supplied, so the project built one: 4 single-lane through approaches, 250 m of storage, 2 NEMA phases (EW, NS), 18 m stop-bar detectors, the freeway's IDM vehicles.", { x: 0.6, y: 5.5, w: 4.11, h: 1.3, fontSize: 12, color: C.accent5 });
s.addTable([
  [th("Controller"), th("Control law (Lecture 06)"), th("Bounds and fallback")],
  ["Fixed (baseline)", "Webster: C = (1.5L + 5)/(1 − Y) → 40 s, 14.5 s greens", "ignores detectors; cannot fail"],
  ["Time-of-day", "a Webster plan for each demand period", "knows the schedule in advance"],
  ["Fully actuated", "after min green, end on a 2.0 s gap (gap-out) or 40 s after the call (max-out)", "min 8 s, max 40 s; failed detector → max recall; all failed → fixed plan"],
  ["Volume-density", "as actuated; allowed gap shrinks 3.0 → 1.0 s", "as actuated"],
], { ...TABLE, x: 5.0, y: 1.5, w: 7.75, colW: [1.6, 3.4, 2.75], rowH: [0.38, 0.5, 0.4, 0.75, 0.4] });
txt(s, "Yellow 3.5 s and all-red 2.0 s (ITE, slide 37). Controllers read stop-bar records only; a detector is failed when its data are missing or it stays covered 180 s with no new car.", { x: 5.0, y: 4.08, w: 7.75, h: 0.6, fontSize: 12, color: C.accent5 });
stat(s, 5.0, 4.8, 2.45, "1,909", "veh/h queue discharge; lecture base 1,900", C.accent1, "stat sat", 26);
stat(s, 7.65, 4.8, 2.45, "371.6 s", "simulated delay vs HCM 370.7 s (heavy, fixed plan)", C.accent1, "stat hcm", 26);
stat(s, 10.3, 4.8, 2.45, "0", "conflicting greens or red runs in 400 runs", C.accent1, "stat safety", 26);
txt(s, "5 scenarios × 8 controllers × 10 paired seeds = 400 one-hour runs: nominal, directional shift, heavy, detector missing, detector dead.", { x: 5.0, y: 6.25, w: 7.75, h: 0.55, fontSize: 13, color: C.text2 });
s.addNotes("~40 s. Part 2 reuses the loop: detector records in, a bounded decision out, a fallback, and a logged reason. No scaffold was supplied, so I built a two-phase intersection with the same IDM vehicles. The baseline is Webster's optimum from Lecture 06 with the model's own saturation flow, so it is fair. Actuated control gaps out after 2 s without a car or maxes out 40 s after the conflicting call. A failed detector puts its phase on max recall. Checks: the queue discharges at 1,909 veh/h against the lecture's 1,900, the simulated delay matches the HCM formula, and there are no conflicting greens in 400 runs.");

// ================= 7. Results summary =================
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Part 2 · Signal control" });
head(s, "SIGNAL · RESULTS", "Actuation wins when demand moves, pays when detectors fail");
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
s.addNotes("~35 s. Each row is a paired difference over 10 seeds against the fixed plan. Nominal: no difference, as the textbook says. Directional shift: actuated halves delay and cuts the residual queue; it even beats time-of-day plans that know the schedule. Heavy: much better than the 40 s plan but well behind a long fixed cycle. Failures: the fixed plan ignores detectors, so it cannot be hurt; actuated loses 3.5 s with a missing detector and 1.5 s with a dead one. Vehicles held outside are counted.");

// ================= 9. Heavy and failure =================
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Part 2 · Signal control" });
head(s, "SIGNAL · ANALYSIS", "Where the signal design needs revision");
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
s.addNotes("~35 s. Three cases where the design needs revision. Heavy demand: every phase maxes out, so the cycle is 92 s; a long fixed cycle loses less time to yellow and all-red and serves 200 more vehicles an hour. Raising max green to 60 s recovers most of that. Missing detector: diagnosed at once and put on max recall, safe but it costs the cross street 6 s. Dead detector: it reports valid zeros, so nothing notices, and the E approach loses 8 s per vehicle. That needs a diagnostic I did not build.");

// ---------- Demo (both) ----------
pres.addSection({ title: "Demonstration" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Demonstration" });
head(s, "DEMONSTRATION", "Both systems: baseline against control, same arrivals");
// The video is recorded from the two interactive demos by scripts/record_demo_video.py.
s.addMedia({
  type: "video", path: `${PRES}/demo.mp4`, x: 0.6, y: 1.45, w: 8.6, h: 4.8375,
  cover: "data:image/png;base64," + fs.readFileSync(`${PRES}/demo_cover.png`).toString("base64"),
});
point(s, 1, 9.5, 1.45, 3.25, "0:00 · Ramp, observed day", "By 06:20 the ramp is full and cars wait on Ventura Blvd. The queue rule sets ALINEA's rate; the freeway looks the same.", 1.2);
point(s, 2, 9.5, 2.75, 3.25, "0:15 · Ramp, demand −10 %", "ALINEA holds vehicles at the meter: 12 → 5 congested minutes.", 1.0);
point(s, 3, 9.5, 3.85, 3.25, "0:25 · Signal, demand shift", "The fixed plan (left) keeps an E/W queue; actuated (right) stretches the E/W green, then gaps out.", 1.2);
point(s, 4, 9.5, 5.15, 3.25, "0:44 · Signal, heavy demand", "Every actuated green runs to its maximum; queues grow under both.", 1.1);
txt(s, "55 s, no sound. Recorded frame by frame from the two interactive demos, same simulation output and seed (scripts/record_demo_video.py). Live versions: uv run python scripts/live_demo.py; docs/final_presentation/signal_demo.html.", { x: 0.6, y: 6.4, w: 12.15, h: 0.45, fontSize: 11, color: C.accent5 });
s.addNotes("~60 s. DEMO VIDEO, 55 s, no sound. Click the video if it does not start, and talk over it. 0:00, ramp on the observed day, no meter on top and ALINEA below: by 06:20 the ramp is full and cars wait on Ventura; the queue rule then pushes ALINEA's rate up, and the freeway detector looks the same under both. 0:15, demand 10 % lower: now ALINEA holds vehicles at the meter and the detector recovers sooner, 12 against 5 congested minutes. 0:25, the signal after demand shifted to E/W: the fixed plan on the left keeps an E/W queue; actuated on the right stretches the E/W green and gaps out. 0:44, heavy demand: every actuated green runs to its maximum and queues grow under both. If the video does not play, open docs/final_presentation/demo.mp4 in a browser.");

// ---------- Conclusion (both) ----------
pres.addSection({ title: "Conclusion" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Conclusion" });
head(s, "CONCLUSIONS AND ADOPTION", "Control helps only where there is capacity to reallocate");
const cols = [
  ["Ramp metering", [
    "At the observed demand no rule changes congestion by 5 min or more: the queue comes from downstream and the ramp stores 25 vehicles",
    "ALINEA helps only below saturation and moves the wait onto the street; its −10 % demand gain repeats on the revised model, new seeds and a second day",
  ]],
  ["Signal control", [
    "Actuated control halves delay after a directional shift (−15.6 s/veh) and beats time-of-day plans",
    "No gain at balanced demand; at saturation max green, not responsiveness, decides",
  ]],
  ["Limits and next steps", [
    "One modeled freeway lane; the full study on one observed day, key cases on two; a synthetic intersection with through traffic only",
    "Next: a dead-detector alarm, demand-scaled max green, more observed days, the Caltrans D7 plan",
  ]],
];
cols.forEach(([h, items], i) => {
  const x = 0.6 + i * 4.1;
  card(s, x, 1.6, 3.85, 3.45, `col ${h}`);
  txt(s, [
    { text: h, options: { bold: true, breakLine: true, fontSize: 17, color: C.accent1 } },
    ...bullets(items, { fontSize: 15, color: C.text1, paraSpaceAfter: 10 }),
  ], { x: x + 0.25, y: 1.8, w: 3.35, h: 3.15 });
});
txt(s, [
  { text: "Adopt: ", options: { bold: true, color: C.accent1 } },
  { text: "ALINEA over the Caltrans plan (never worse, safe fallback), knowing it cannot fix this peak; actuated over fixed time where demand shifts, after adding a dead-detector alarm.", options: { color: C.text1 } },
], { x: 0.6, y: 5.3, w: 12.15, h: 0.8, fontSize: 16 });
txt(s, "Simulated comparisons, not field findings.  Code and data: github.com/manpazito/i405-ventura-ramp-control", { x: 0.6, y: 6.4, w: 12.15, h: 0.35, fontSize: 12, color: C.accent5 });
s.addNotes("~25 s. One lesson across both parts: feedback control helps only where there is capacity to move around. The ramp has none in the peak, because the queue comes from downstream and storage is 25 cars, so no rule matters there. The signal does: when demand shifts, actuation moves green to where the cars are. At saturation both run out of room. Adoption on screen. Thank you.");

// ---------- Appendix ----------
pres.addSection({ title: "Appendix" });
// ---------- 3. Site in the data ----------
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Appendix" });
head(s, "APPENDIX A · RAMP SITE DATA", "PeMS data: in the peak the merge sits inside a queue");
img(s, `${FIG}/pems_day.png`, 0.6, 1.6, 7.5, 4.5, "PeMS speed and flow at the Ventura station and downstream, 11 Oct 2022");
txt(s, "PeMS 5-min data, Tue 11 Oct 2022: stations 717816 (mainline), 764754 (Woodcrest), 716744 (on-ramp)", { x: 0.6, y: 6.2, w: 7.5, h: 0.4, fontSize: 11, color: C.accent5 });
point(s, 1, 8.5, 1.65, 4.25, "06:30–10:00: queued from downstream", "Both downstream stations below 20 m/s on all 8 weekdays; Chen et al. (2004) bottleneck test met on none.", 1.35);
point(s, 2, 8.5, 3.15, 4.25, "Onset is less clear", "Ventura drops first on 6 of 8 days, so a breakdown at this merge at onset is not ruled out.", 1.35);
point(s, 3, 8.5, 4.65, 4.25, "The ramp is not shut out", "680–890 veh/h still enter from 07:00 to 08:55, so the ramp and the mainline take turns at the merge.", 1.35);
s.addNotes("~35 s. Before modeling I checked whether this merge is the bottleneck, using lane-level PeMS on 8 weekdays. In the peak it is not: stations 1.5 and 2.4 km downstream are also jammed, and the Chen-Skabardonis-Varaiya bottleneck test fails every day. At onset Ventura drops first on most days, so a local breakdown is possible. And the ramp keeps getting 700-900 veh/h in. Expectation: little room for a meter.");

// ---------- 7. Experiment design ----------
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Appendix" });
head(s, "APPENDIX B · RAMP EXPERIMENT DESIGN", "1,400 paired runs, changing one thing at a time");
const eq = [["35", "cases"], ["×", ""], ["4", "rules"], ["×", ""], ["10", "seeds"], ["=", ""], ["1,400", "runs of 5 h"]];
let ex = 0.9;
eq.forEach(([n, l]) => {
  const w = l ? (n.length > 2 ? 2.4 : 1.4) : 0.7;
  txt(s, n, { x: ex, y: 1.6, w, h: 0.9, fontSize: 48, bold: true, color: l ? C.accent1 : C.accent5, align: "center", fontFace: THEME.headFontFace });
  if (l) txt(s, l, { x: ex, y: 2.5, w, h: 0.35, fontSize: 13, color: C.accent5, align: "center" });
  ex += w + 0.15;
});
const groups = [
  ["Nominal", "Observed day, Tue 11 Oct 2022, 05:00–10:00", "1 case"],
  ["Changed demand", "Total ±10 %; ramp or through ±25 %; ±50 % waves; free exit; observed shoulder lane", "10 cases"],
  ["Failure", "ALINEA's merge detector silent 06:30–07:30", "1 case"],
  ["Sensitivity", "IDM T, a, b, s₀, v₀, δ; driver spread; each rule's own settings", "23 cases"],
];
groups.forEach(([h, b, n], i) => {
  const x = 0.6 + i * 3.08;
  card(s, x, 3.15, 2.9, 1.75, `group ${h}`);
  txt(s, [
    { text: h, options: { bold: true, breakLine: true, fontSize: 16, color: C.text2 } },
    { text: n, options: { breakLine: true, fontSize: 12, color: C.accent1, bold: true } },
    { text: b, options: { fontSize: 13 } },
  ], { x: x + 0.2, y: 3.3, w: 2.5, h: 1.55 });
});
txt(s, [
  { text: "Metrics: ", options: { bold: true, color: C.text2 } },
  { text: "minutes of persistent congestion (speed < 20 m/s or occupancy > 15.8 % for ≥ 5 min), time in the system per vehicle (street wait included), peak queue on Ventura Blvd.", options: { breakLine: true } },
  { text: "A difference counts ", options: { bold: true, color: C.text2 } },
  { text: "when its 95 % paired t-interval excludes zero and its mean is ≥ 5 min. Eight predictions were written before the run.", options: {} },
], { x: 0.6, y: 5.2, w: 12.15, h: 1.3, fontSize: 15 });
s.addNotes("~25 s. 35 cases, each changing exactly one thing, under four rules and ten seeds, with the same arrivals for every rule within a seed. That covers nominal, changed demand, a detector failure, and sensitivity. A difference counts only if the paired 95 % interval excludes zero and it is at least 5 minutes. Predictions were committed before the run.");

s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Appendix" });
head(s, "APPENDIX C · RAMP PREDICTIONS", "Eight predictions written before the 1,400 runs");
const P = [
  [th("#"), th("Prediction"), th("Outcome"), th("Evidence (congested min, mean [95 % CI])")],
  ["1", "At the baseline no rule makes a counted difference", "Contradicted", "None vs no meter, but fixed < ALINEA by 8.9 [1.0, 16.8] and < plan by 9.6 [2.3, 16.9]"],
  ["2", "ALINEA helps below saturation, and only there", "Supported", "−13.2 (demand −10 %), −6.5 (ramp −25 %), −10.2 (free exit); none of 4 saturated"],
  ["3", "Where ALINEA and the plan differ, ALINEA is better", "Supported", "5 counted differences, all for ALINEA"],
  ["4", "Driving moves outcomes more than rules (T > 20 min; a > 1 min/veh)", "Part", "T: −9.9 [−21.8, +2.0] min but +10.5 min/veh; a: −7.5 min/veh"],
  ["5", "ALINEA insensitive to gain and set value", "Supported", "All four within ±1.2 min, intervals include 0"],
  ["6", "Queue rule / override take the meter out of play", "Part", "ALINEA w/o queue rule −174.3; plan w/o override −4.8"],
  ["7", "Detector missing → ALINEA acts as the fixed rate", "Supported", "Fallback in 118 of 120 intervals; vs fixed +5.2 [−2.5, +13.0]"],
  ["8", "Driver spread does not reorder rules, adds delay", "Supported", "No contrast flips sign; +4.2 [3.4, 5.1] min/veh"],
];
s.addTable(P, { x: 0.6, y: 1.55, w: 12.15, colW: [0.45, 4.2, 1.4, 6.1], fontSize: 12, color: C.text1, valign: "middle", border: { type: "solid", pt: 0.75, color: "D5DCE0" }, rowH: 0.56 });
s.addNotes("Backup for Q&A: the full prediction scorecard from experiments/rule_ablation.md.");

s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Appendix" });
head(s, "APPENDIX D · RAMP TRAJECTORIES", "Where ALINEA counts: the queue at the merge clears sooner");
img(s, `${FIG}/timespace.png`, 0.6, 1.5, 7.6, 5.38, "Freeway-lane trajectories, demand −10 %, seed 4, no meter and ALINEA");
txt(s, [
  { text: "Demand −10 %, seed 4, 06:15–06:45", options: { bold: true, breakLine: true, color: C.text2 } },
  ...bullets([
    "No meter: the queue from the merge covers the lane upstream of the gore until about 06:21",
    "ALINEA: cleared by 06:17",
    "Mean speed upstream of the gore: 10.4 m/s without a meter, 16.0 m/s with ALINEA",
  ], { fontSize: 14 }),
], { x: 8.6, y: 1.6, w: 4.15, h: 4.0, fontSize: 15 });
s.addNotes("Backup: trajectory plot for the case where ALINEA makes a counted difference.");

s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Appendix" });
head(s, "APPENDIX E · THE METER'S RELEASE ON SITE", "The site's release (2 per green, first come) keeps the findings");
const R = [
  [th("Case"), th("Release"), th("Fixed rate"), th("Caltrans plan"), th("ALINEA")],
  ["Observed day", "1 per green, alternating", "−6.3 [−14.3, +1.6]", "+3.2 [−0.5, +7.0]", "+2.5 [−0.7, +5.8]"],
  ["Observed day", "2 per green, first come", "+2.2 [−0.3, +4.7]", "+3.0 [−1.9, +7.9]", "+3.8 [−0.7, +8.4]"],
  ["Demand −10 %", "1 per green, alternating", "−4.6 [−11.4, +2.3]", "−3.4 [−6.7, −0.1]", "−13.2 [−19.1, −7.2]"],
  ["Demand −10 %", "2 per green, first come", "−4.7 [−10.8, +1.5]", "−3.0 [−6.4, +0.3]", "−12.4 [−19.1, −5.7]"],
  ["Free exit", "1 per green, alternating", "−30.0 [−43.6, −16.4]", "−5.3 [−11.7, +1.2]", "−10.2 [−18.7, −1.8]"],
  ["Free exit", "2 per green, first come", "−25.3 [−37.5, −13.1]", "−3.5 [−7.8, +0.7]", "−9.7 [−18.9, −0.4]"],
];
s.addTable(R, { x: 0.6, y: 1.55, w: 12.15, colW: [1.8, 2.55, 2.6, 2.6, 2.6], fontSize: 13, color: C.text1, valign: "middle", border: { type: "solid", pt: 0.75, color: "D5DCE0" }, rowH: 0.42 });
txt(s, "Rule minus no meter, minutes of persistent congestion, mean [95 % CI] over 10 paired seeds; 240 runs, all conserving, no overlaps. Both releases keep the commanded veh/h.", { x: 0.6, y: 4.6, w: 12.15, h: 0.4, fontSize: 11, color: C.accent5 });
point(s, 1, 0.6, 5.15, 4.0, "ALINEA's gains hold", "Demand −10 % and free exit still count.", 1.2);
point(s, 2, 4.65, 5.15, 4.0, "Observed day: no rule differs", "The fixed rate's 9-min lead over ALINEA goes away (+1.6 [−3.4, +6.7]).", 1.2);
point(s, 3, 8.7, 5.15, 4.05, "Limits", "Release from the posted sign and a drive through the meter (author); pair spacing assumed; 3 cases only.", 1.2);
s.addNotes("Backup for Q&A. I read the posted sign at the meter and drove through it: it releases two cars per green, with the green going to whichever lane's car arrived first. The model released one and alternated. I added that release as an option and reran three cases under all four rules, ten seeds each. ALINEA's gains below saturation hold. At the observed day nothing differs any more, not even the fixed rate's small lead, so my first prediction, that no rule makes a counted difference at the observed demand, is supported under the real release.");

// ================= 8. Changed demand =================
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Appendix" });
head(s, "APPENDIX F · REVISED YIELD RULE AND RECALIBRATION", "Yield rule revised, calibration repeated: the fit holds");
txt(s, "Held-out days with the revised rule (old rule), simulated vs PeMS", { x: 0.6, y: 1.5, w: 5.6, h: 0.35, fontSize: 14, bold: true, color: C.text2 });
s.addTable([
  [th("Day"), th("Vehicles"), th("Ramp veh."), th("Congested min")],
  ["3 Oct", "−3.0 % (−2.9)", "−4.9 % (−4.6)", "−9.5 % (−10.3)"],
  ["14 Oct", "−1.6 % (−1.6)", "−1.0 % (−1.0)", "−3.7 % (−3.2)"],
  ["25 Oct", "−2.7 % (−2.7)", "−5.1 % (−5.1)", "−12.6 % (−10.2)"],
], { ...TABLE, fontSize: 12, x: 0.6, y: 1.9, w: 5.6, colW: [1.0, 1.5, 1.5, 1.6], rowH: 0.4 });
txt(s, [
  { text: "Change: ", options: { bold: true, color: C.text2 } },
  { text: "a yielding freeway driver now brakes for both its own leader and the merging car (lower IDM acceleration). Step 2 repeated: a = 2.5 m/s² selected again; GEH ≤ 1.3; 90 runs, no overlaps. a = 2.0 still fits worse (8.4 %). Repeated once more with the posted 2-per-green release as well: a = 2.5, held-out days within 2.9 / 5.1 / 11.8 %.", options: {} },
], { x: 0.6, y: 3.65, w: 5.6, h: 2.2, fontSize: 13 });
txt(s, "Rule minus no meter under the revised rule, congested min [95 % CI]", { x: 6.6, y: 1.5, w: 6.15, h: 0.35, fontSize: 14, bold: true, color: C.text2 });
s.addTable([
  [th("Case"), th("Fixed rate"), th("Caltrans plan"), th("ALINEA")],
  ["Observed day", good("−10.4 [−17.5, −3.3]"), "+0.5 [−4.9, +5.9]", "−0.7 [−4.5, +3.1]"],
  ["Demand −10 %", "−2.1 [−8.5, +4.3]", "−0.7 [−4.9, +3.5]", good("−15.7 [−24.2, −7.1]")],
  ["Free exit", good("−29.4 [−40.7, −18.0]"), "−1.9 [−9.3, +5.5]", "−5.5 [−13.8, +2.8]"],
], { ...TABLE, fontSize: 12, x: 6.6, y: 1.9, w: 6.15, colW: [1.35, 1.65, 1.55, 1.6], rowH: 0.4 });
point(s, 1, 6.6, 3.65, 6.15, "Robust to both model checks", "Responsive rules do not differ from no meter at the observed demand; ALINEA's gain with 10 % less demand, and its lead over the Caltrans plan there.", 1.2);
point(s, 2, 6.6, 5.0, 6.15, "Fragile", "The fixed rate at the observed day (counts here, vanishes with the site release) and ALINEA with a free exit (no longer counts).", 1.2);
txt(s, "240-run rule check. The full study on the revised model followed: Appendix G. Records: experiments/yield_revision.md, final_study.md (D028, D029).", { x: 0.6, y: 6.35, w: 12.15, h: 0.45, fontSize: 11, color: C.accent5 });
s.addNotes("Backup for Q&A on calibration. The mid-report flagged that a yielding driver ignored its own leader. I fixed that and repeated the calibration step that involves the merge: the same acceleration is selected and the held-out days still pass. The fit barely moves, so the yield rule was not what made the model pass slightly fewer vehicles; the remaining merge behavior cannot be calibrated from loop data. Rerunning three key cases: the 10 % less demand result holds; the free-exit and fixed-rate results are sensitive to model details. The full study on the revised model is the next appendix.");

s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Appendix" });
head(s, "APPENDIX G · FINAL STUDY ON THE REVISED MODEL", "Rerun on the revised model: the main result repeats");
txt(s, "ALINEA minus no meter, minutes of persistent congestion, mean [95 % CI] over 10 paired seeds; bold counts", { x: 0.6, y: 1.45, w: 12.15, h: 0.35, fontSize: 14, bold: true, color: C.text2 });
s.addTable([
  [th("Case"), th("Mid-report study"), th("Final study, 11 Oct"), th("New seeds, 11 Oct"), th("New seeds, 14 Oct")],
  ["Observed demand", "+2.5 [−0.7, +5.8]", "−0.2 [−4.5, +4.0]", "−7.7 [−23.8, +8.4]", "−10.2 [−22.6, +2.1]"],
  ["Demand −10 %", good("−13.2 [−19.1, −7.2]"), good("−7.9 [−14.8, −1.0]"), good("−13.1 [−18.1, −8.1]"), good("−13.0 [−17.8, −8.2]")],
  ["Through −25 %", good("−15.7 [−26.2, −5.1]"), good("−8.8 [−14.5, −3.1]"), good("−8.8 [−16.8, −0.7]"), good("−11.5 [−16.8, −6.2]")],
  ["Exit takes +10 %", "not run", good("−10.1 [−17.3, −2.9]"), good("−9.9 [−15.5, −4.4]"), good("−24.7 [−41.6, −7.8]")],
  ["Free exit", good("−10.2 [−18.7, −1.8]"), "−3.6 [−11.3, +4.1]", "−2.5 [−11.3, +6.2]", good("−20.2 [−32.1, −8.3]")],
  ["Ramp −25 %", good("−6.5 [−9.2, −3.8]"), "−4.9 [−8.6, −1.2]", "not run", "not run"],
], { ...TABLE, fontSize: 12, x: 0.6, y: 1.85, w: 12.15, colW: [2.15, 2.5, 2.5, 2.5, 2.5], rowH: 0.36 });
point(s, 1, 0.6, 4.6, 3.85, "Holds", "No rule changes the observed demand, on both days and seed sets. ALINEA's gains with less demand, less through traffic and more exit repeat everywhere.", 1.5);
point(s, 2, 4.75, 4.6, 3.85, "Changed", "The −10 % demand gain is smaller. ALINEA's lead over the Caltrans plan counts in some rows only, never reversed. Free-exit and fixed-rate results do not repeat.", 1.5);
point(s, 3, 8.9, 4.6, 3.85, "Model and evidence", "Posted 2-per-green release, revised yield rule, queue target tied to the loops; calibration repeated. 12 predictions written first: 9 supported, 3 in part.", 1.5);
txt(s, "1,640 runs (41 cases × 4 rules × 10 seeds) and a 400-run replication; every vehicle accounted for, no overlaps. Time per vehicle is lower in none of the counted reductions. Record: experiments/final_study.md (D029).", { x: 0.6, y: 6.35, w: 12.15, h: 0.45, fontSize: 11, color: C.accent5 });
s.addNotes("Backup for Q&A: did the results survive the model changes? Yes for the main ones. This is the full study rerun on the revised model, with a replication on ten new seeds and on a second day, 14 October. At the observed demand ALINEA never makes a counted difference. Its gains with 10 % less demand, 25 % less through traffic and 10 % more room at the exit count in every column. What changed: the gain is smaller than in the mid-report, the free-exit gain counts only on 14 October, and ALINEA's lead over the Caltrans plan is not settled. Twelve predictions were written before the run; nine supported, three contradicted in part, all recorded.");

s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Appendix" });
head(s, "APPENDIX H · SIGNAL PHASE TIMELINE", "After the shift, actuation moves green to E/W within a cycle");
img(s, `${SIG}/shift_timeline.png`, 0.6, 1.45, 7.9, 4.74, "Phase timelines of fixed and actuated control at 30-35 min and queues by phase over the hour, shift scenario, seed 1");
txt(s, "Shift scenario, seed 1. Green, yellow, red = indication. Queues: 1 min moving mean.", { x: 0.6, y: 6.25, w: 7.9, h: 0.4, fontSize: 11, color: C.accent5 });
point(s, 1, 8.85, 1.55, 3.9, "Fixed: 14.5 s each way", "E/W at X ≈ 0.93 after the shift: the E+W queue reaches 30 vehicles (seed 1); N/S runs at X ≈ 0.4.", 1.35);
point(s, 2, 8.85, 3.05, 3.9, "Actuated: E/W 29 s, N/S 15 s", "Mean greens after the shift (seed 1): E/W keeps extending while cars arrive; N/S gaps out early. Mean cycle 56 s.", 1.35);
point(s, 3, 8.85, 4.55, 3.9, "Balanced service", "Phase delay difference 5.1 s vs 27.5 s fixed and 17.2 s time-of-day.", 1.2);
s.addNotes("~40 s. This is the phase timeline the guide asks for. Top, fixed: the same 14.5 s for both streets after E/W demand rises to 700, so the E/W queue climbs to 30. Middle, actuated: after the shift E/W greens average 29 s and N/S gaps out after 15 s on average. Bottom: the E/W queue under actuation stays like the balanced period. Service imbalance falls from 27.5 to 5 s.");

// ================= 10. Ablation and why =================
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Appendix" });
head(s, "APPENDIX I · SIGNAL ABLATION (CEE 281)", "Which setting matters depends on what limits the green");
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

s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Appendix" });
head(s, "APPENDIX J · SIGNAL PREDICTIONS", "Eight predictions written before the 400 runs");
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
head(s, "APPENDIX K · SIGNAL FULL RESULTS", "Signal: means of 10 seeds, by scenario and controller");
const R2 = [
  ["Nominal", "16.6 / 16.6 / 16.9", "1,988 / 1,988 / 1,989", "22 / 22 / 21", "12 / 12 / 13", "0.6 / 0.6 / 0.5"],
  ["Shift", "31.7 / 20.0 / 16.1", "1,974 / 1,995 / 1,998", "42 / 21 / 19", "25 / 14 / 14", "27.5 / 17.2 / 5.1"],
  ["Heavy", "371.6 / 99.7 / 187.2", "2,852 / 3,430 / 3,236", "735 / 157 / 350", "209 / 73 / 124", "46.9 / 34.4 / 53.0"],
  ["Detector missing", "16.6 / 16.6 / 20.1", "1,988 / 1,988 / 1,989", "22 / 22 / 21", "12 / 12 / 15", "0.6 / 0.6 / 6.4"],
  ["Detector dead", "16.6 / 16.6 / 18.1", "1,988 / 1,988 / 1,989", "22 / 22 / 21", "12 / 12 / 16", "0.6 / 0.6 / 6.5"],
];
s.addTable([
  [th("Scenario"), th("Delay s/veh"), th("Throughput veh/h"), th("Residual veh"), th("Max queue veh"), th("Phase imbalance s")],
  ...R2,
], { ...TABLE, fontSize: 13, x: 0.6, y: 1.5, w: 12.15, colW: [1.9, 2.15, 2.4, 1.75, 1.75, 2.2], rowH: 0.5 });
txt(s, "Each cell: fixed / time-of-day / actuated. Volume-density is within 0.6 s/veh of actuated everywhere. Conflicting greens, box conflicts and red runs: 0 in every run. Source: experiments/signal_control.md; docs/final_report/data/signal_study/evaluation.csv.", { x: 0.6, y: 4.75, w: 12.15, h: 0.8, fontSize: 13, color: C.accent5 });
s.addNotes("Backup: the full main table.");

s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Appendix" });
head(s, "APPENDIX L · AI USE, VERIFICATION AND SOURCES", "AI use, verification and main sources");
txt(s, [
  { text: "AI use and verification", options: { bold: true, breakLine: true, color: C.accent1, fontSize: 15 } },
  { text: "I set up the repository, chose the site, the question and the signal pathway, and drew the AutoCAD sketch of the ramp. Claude (Claude Code, Anthropic) wrote most of the code, tests, figures, this deck and the demos, and drafted the study designs and reports from my requests. I checked the methods against the course lectures (Lecture 06 for every signal formula) and the original papers, verified the results, and accepted each set of predictions before its runs. Every study has a record under experiments/, contradicted predictions included.", options: { fontSize: 14 } },
], { x: 0.6, y: 1.5, w: 5.6, h: 5.2 });
txt(s, bullets([
  "Treiber, Hennecke, Helbing (2000), Phys. Rev. E 62: Intelligent Driver Model",
  "Kesting, Treiber, Helbing (2007), TRR 1999: MOBIL",
  "Papageorgiou, Hadj-Salem, Blosseville (1991), TRR 1320: ALINEA; Smaragdis, Papageorgiou (2003), TRR 1856: ALINEA/Q (cited, not obtained)",
  "Caltrans Traffic Operations Manual ch. 215 (2025); Ramp Metering Design Manual (2022)",
  "Dowling et al. (2004), FHWA Traffic Analysis Toolbox III; Chen, Skabardonis, Varaiya (2004), TRR 1867",
  "J. Ma, CEE 181/281 Lectures 05B (ramp metering, ALINEA, spillover rule) and 06 (Webster, HCM delay, actuated control)",
  "Webster (1958), Road Research Technical Paper 39; TRB Highway Capacity Manual, 7th ed. (2022)",
  "Urbanik et al. (2015), NCHRP Report 812: Signal Timing Manual, 2nd ed.; ITE (2020): change and clearance intervals",
  "Caltrans PeMS, District 7, October 2022",
], { fontSize: 12 }), { x: 6.6, y: 1.5, w: 6.15, h: 5.2 });
s.addNotes("Backup: AI-use disclosure and key sources for both parts. The signal formulas were checked against Lecture 06; Webster, HCM, NCHRP 812 and ITE are cited from the lecture.");

// pptxgenjs writes a slide's notes as one run, where a line break is not a paragraph:
// give every line its own paragraph, with the questions in bold.
async function noteParagraphs(file) {
  const JSZip = require(require.resolve("jszip", { paths: [require.resolve("pptxgenjs")] }));
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  const one = /<a:p><a:r><a:rPr lang="en-US" dirty="0"\/><a:t>([^<]*)<\/a:t><\/a:r><a:endParaRPr lang="en-US" dirty="0"\/><\/a:p>/;
  for (const name of Object.keys(zip.files).filter((n) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n))) {
    const xml = await zip.file(name).async("string");
    if (!one.test(xml)) throw new Error(`${name}: notes are not in the form pptxgenjs writes`);
    zip.file(name, xml.replace(one, (_, text) => text.split(/\r?\n/).map((line) =>
      line ? `<a:p><a:r><a:rPr lang="en-US"${/^(Q:|FAQ )/.test(line) ? ' b="1"' : ""} dirty="0"/><a:t>${line}</a:t></a:r></a:p>` : '<a:p><a:endParaRPr lang="en-US" dirty="0"/></a:p>').join("")));
  }
  fs.writeFileSync(file, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}

(async () => {
  if (slideCount !== FAQ.length) throw new Error(`${slideCount} slides but ${FAQ.length} FAQ blocks`);
  await pres.writeFile({ fileName: OUT });
  await noteParagraphs(OUT);
  if (process.env.APPLY_THEME) await require(process.env.APPLY_THEME).applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})();
