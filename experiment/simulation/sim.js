const appCanvas = document.getElementById("apparatusCanvas");
const appCtx = appCanvas.getContext("2d");

const graphCanvas = document.getElementById("graphCanvas");
const gCtx = graphCanvas.getContext("2d");

// State
const Tc = 92; // Critical Temperature in Kelvin
let state = {
  wiresConnected: false,
  dcOn: false,
  magOn: false,
  temp: 300,
  visitedSuper: false,
  fluxPhase: 0
};

// DOM Elements
const connectBtn = document.getElementById("connectBtn");
const resetBtn = document.getElementById("resetBtn");
const dcToggle = document.getElementById("dcToggle");
const magToggle = document.getElementById("magToggle");
const tempSlider = document.getElementById("tempSlider");
const tempDisplay = document.getElementById("tempDisplay");
const coolBtn = document.getElementById("coolBtn");
const heatBtn = document.getElementById("heatBtn");
const voltReadout = document.getElementById("voltReadout");
const resReadout = document.getElementById("resReadout");
const chiReadout = document.getElementById("chiReadout");
const phaseBadge = document.getElementById("phase-badge");

function isSuperconducting() {
  return state.temp <= Tc;
}

// Physics calculation: Normal metal linear resistance above Tc, 0 at/below Tc
function getResistance(T) {
  if (T <= Tc) return 0;
  // Smooth linear metallic slope from ~0.12 ohm just above 92K to 0.45 ohm at 300K
  return 0.12 + ((T - Tc) / (300 - Tc)) * 0.33;
}

function updateUI() {
  tempDisplay.textContent = `${state.temp} K`;
  tempSlider.value = state.temp;

  const superState = isSuperconducting();
  if (superState) state.visitedSuper = true;

  // Phase Badge
  if (superState) {
    phaseBadge.textContent = "SUPERCONDUCTING (T ≤ 92 K)";
    phaseBadge.className = "phase-pill super";
  } else {
    phaseBadge.textContent = "NORMAL STATE (T > 92 K)";
    phaseBadge.className = "phase-pill normal";
  }

  // Readouts
  const R = getResistance(state.temp);
  const I_mA = 10.0;

  if (!state.wiresConnected) {
    voltReadout.textContent = "-- mV";
    resReadout.textContent = "-- Ω";
  } else if (!state.dcOn) {
    voltReadout.textContent = "0.00 mV";
    resReadout.textContent = `${R.toFixed(2)} Ω`;
  } else {
    const V_mV = I_mA * R;
    voltReadout.textContent = `${V_mV.toFixed(2)} mV`;
    resReadout.textContent = `${R.toFixed(2)} Ω`;
  }

  chiReadout.textContent = superState ? "-1.00" : "~ 0.00";

  // Step Highlights
  document.getElementById("step1").className = state.wiresConnected ? "step done" : "step active";
  document.getElementById("step2").className = state.dcOn ? "step done" : (state.wiresConnected ? "step active" : "step");
  document.getElementById("step3").className = state.magOn ? "step done" : (state.dcOn ? "step active" : "step");
  document.getElementById("step4").className = state.visitedSuper ? "step done" : (state.magOn ? "step active" : "step");
  document.getElementById("step5").className = (state.visitedSuper && !superState) ? "step done" : (state.visitedSuper ? "step active" : "step");

  drawGraph();
}

// Helper: Rounded Rectangle
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Draw Realistic 2D Lab Instrument (DC Source & Voltmeter)
function drawInstrument(ctx, opts) {
  const { x, y, w, h, title, model, lcdText, lcdColor, isOn, terminals } = opts;

  // Drop shadow
  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.12)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;

  // Instrument Chassis
  const bodyGrad = ctx.createLinearGradient(x, y, x, y + h);
  bodyGrad.addColorStop(0, "#334155");
  bodyGrad.addColorStop(1, "#1e293b");
  ctx.fillStyle = bodyGrad;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.restore();

  // Front Bezel Border
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 1.5;
  roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 8);
  ctx.stroke();

  // Header Strip
  ctx.fillStyle = "#0f172a";
  roundRect(ctx, x + 8, y + 8, w - 16, 24, 5);
  ctx.fill();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 11.5px Segoe UI, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(title, x + 15, y + 24);

  // Power LED
  ctx.beginPath();
  ctx.arc(x + w - 20, y + 20, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = isOn ? "#22c55e" : "#64748b";
  ctx.fill();
  if (isOn) {
    ctx.shadowColor = "#22c55e";
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Digital LCD Screen
  ctx.fillStyle = isOn ? "#06281e" : "#1e293b";
  roundRect(ctx, x + 12, y + 40, w - 52, 46, 6);
  ctx.fill();
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 1;
  ctx.stroke();

  // LCD Text
  ctx.fillStyle = isOn ? lcdColor : "#64748b";
  ctx.font = "bold 16px Consolas, monospace";
  ctx.textAlign = "right";
  ctx.fillText(lcdText, x + w - 48, y + 68);

  // Model label
  ctx.fillStyle = "#94a3b8";
  ctx.font = "10px Segoe UI, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(model, x + 14, y + 102);

  // Banana Jack Terminals on right edge
  terminals.forEach((t) => {
    // Outer ring
    ctx.beginPath();
    ctx.arc(t.x, t.y, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = t.color;
    ctx.fill();
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner socket hole
    ctx.beginPath();
    ctx.arc(t.x, t.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = "#0f172a";
    ctx.fill();

    // Terminal label
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 10px Segoe UI, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(t.label, t.x - 11, t.y + 3.5);
  });
}

// Draw Smooth Curved Probe Wire
function drawWire(ctx, x1, y1, x2, y2, color) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  const midX = (x1 + x2) / 2;
  ctx.bezierCurveTo(midX + 20, y1, midX - 20, y2, x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.stroke();

  // Plug tip dot
  ctx.beginPath();
  ctx.arc(x2, y2, 4, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

// Draw 2D Apparatus Scene
function drawApparatus() {
  const W = appCanvas.width;
  const H = appCanvas.height;
  appCtx.clearRect(0, 0, W, H);

  // Subtle Grid Background
  appCtx.strokeStyle = "#e2e8f0";
  appCtx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 30) {
    appCtx.beginPath();
    appCtx.moveTo(gx, 0);
    appCtx.lineTo(gx, H);
    appCtx.stroke();
  }
  for (let gy = 0; gy < H; gy += 30) {
    appCtx.beginPath();
    appCtx.moveTo(0, gy);
    appCtx.lineTo(W, gy);
    appCtx.stroke();
  }

  const superState = isSuperconducting();

  // Magnet Poles (Top = North, Bottom = South)
  const poleX = 355;
  const poleW = 170;
  const poleH = 38;

  // North Pole
  const nGrad = appCtx.createLinearGradient(poleX, 24, poleX, 24 + poleH);
  nGrad.addColorStop(0, "#ef4444");
  nGrad.addColorStop(1, "#dc2626");
  appCtx.fillStyle = nGrad;
  roundRect(appCtx, poleX, 24, poleW, poleH, 6);
  appCtx.fill();
  appCtx.fillStyle = "#ffffff";
  appCtx.font = "bold 14px Segoe UI, sans-serif";
  appCtx.textAlign = "center";
  appCtx.fillText("NORTH POLE (N)", poleX + poleW / 2, 48);

  // South Pole
  const sGrad = appCtx.createLinearGradient(poleX, 405, poleX, 405 + poleH);
  sGrad.addColorStop(0, "#3b82f6");
  sGrad.addColorStop(1, "#2563eb");
  appCtx.fillStyle = sGrad;
  roundRect(appCtx, poleX, 405, poleW, poleH, 6);
  appCtx.fill();
  appCtx.fillStyle = "#ffffff";
  appCtx.fillText("SOUTH POLE (S)", poleX + poleW / 2, 429);

  // Cryostat Chamber
  const cryoX = 305;
  const cryoY = 82;
  const cryoW = 270;
  const cryoH = 302;

  appCtx.fillStyle = superState ? "rgba(224, 242, 254, 0.65)" : "rgba(241, 245, 249, 0.85)";
  roundRect(appCtx, cryoX, cryoY, cryoW, cryoH, 12);
  appCtx.fill();

  appCtx.strokeStyle = superState ? "#0284c7" : "#64748b";
  appCtx.lineWidth = 2.5;
  roundRect(appCtx, cryoX, cryoY, cryoW, cryoH, 12);
  appCtx.stroke();

  // Cryostat Header Label
  appCtx.fillStyle = superState ? "#0369a1" : "#334155";
  appCtx.font = "bold 13.5px Segoe UI, sans-serif";
  appCtx.textAlign = "center";
  appCtx.fillText(`Cryostat Chamber (${state.temp} K)`, cryoX + cryoW / 2, cryoY + 24);

  // YBCO Sample Coordinates
  const sampW = 148;
  const sampH = 34;
  const sampX = cryoX + (cryoW - sampW) / 2;
  const sampY = cryoY + (cryoH - sampH) / 2;
  const sampCenterY = sampY + sampH / 2;

  // Magnetic Field Lines (Drawn behind/around sample)
  if (state.magOn) {
    const numLines = 9;
    const startX = poleX + 18;
    const spacing = (poleW - 36) / (numLines - 1);

    for (let i = 0; i < numLines; i++) {
      const lx = startX + i * spacing;
      const distFromCenter = lx - (sampX + sampW / 2);

      appCtx.save();
      appCtx.beginPath();
      appCtx.strokeStyle = "#f97316";
      appCtx.lineWidth = 2.1;

      if (!superState) {
        // Normal State: Straight lines passing straight through YBCO
        appCtx.moveTo(lx, 62);
        appCtx.lineTo(lx, 405);
        appCtx.stroke();

        // Downward arrow
        const arrowY = 140 + ((state.fluxPhase + i * 25) % 210);
        appCtx.fillStyle = "#ea580c";
        appCtx.beginPath();
        appCtx.moveTo(lx, arrowY + 6);
        appCtx.lineTo(lx - 4, arrowY - 3);
        appCtx.lineTo(lx + 4, arrowY - 3);
        appCtx.closePath();
        appCtx.fill();
      } else {
        // Meissner State: Field lines smoothly expelled around the YBCO pellet
        const halfW = sampW / 2 + 16;
        const side = distFromCenter >= 0 ? 1 : -1;
        const offsetFactor = 1 - Math.min(Math.abs(distFromCenter) / halfW, 1);
        const bulgeX = lx + side * (offsetFactor * 42 + (Math.abs(distFromCenter) < halfW ? 12 : 0));

        appCtx.moveTo(lx, 62);
        appCtx.lineTo(lx, sampY - 46);
        appCtx.bezierCurveTo(lx, sampY - 14, bulgeX, sampY - 14, bulgeX, sampCenterY);
        appCtx.bezierCurveTo(bulgeX, sampY + sampH + 14, lx, sampY + sampH + 14, lx, sampY + sampH + 46);
        appCtx.lineTo(lx, 405);
        appCtx.stroke();

        // Downward arrow on upper straight segment
        appCtx.fillStyle = "#ea580c";
        appCtx.beginPath();
        appCtx.moveTo(lx, 128);
        appCtx.lineTo(lx - 4, 119);
        appCtx.lineTo(lx + 4, 119);
        appCtx.closePath();
        appCtx.fill();
      }
      appCtx.restore();
    }
  }

  // Draw YBCO Sample Pellet (Text strictly inside box!)
  appCtx.save();
  if (superState) {
    appCtx.shadowColor = "#06b6d4";
    appCtx.shadowBlur = 14;
  }
  const sampGrad = appCtx.createLinearGradient(sampX, sampY, sampX, sampY + sampH);
  if (superState) {
    sampGrad.addColorStop(0, "#06b6d4");
    sampGrad.addColorStop(1, "#0891b2");
  } else {
    sampGrad.addColorStop(0, "#64748b");
    sampGrad.addColorStop(1, "#475569");
  }
  appCtx.fillStyle = sampGrad;
  roundRect(appCtx, sampX, sampY, sampW, sampH, 7);
  appCtx.fill();
  appCtx.strokeStyle = superState ? "#cffafe" : "#cbd5e1";
  appCtx.lineWidth = 1.5;
  appCtx.stroke();
  appCtx.restore();

  // Sample Label — fits cleanly inside sampW (148px)
  appCtx.fillStyle = "#ffffff";
  appCtx.font = "bold 13px Segoe UI, sans-serif";
  appCtx.textAlign = "center";
  appCtx.fillText("YBCO Sample", sampX + sampW / 2, sampY + 22);

  // Separate State Pill Badge below the sample (never overflows!)
  if (superState) {
    const badgeW = 166;
    const badgeH = 22;
    const badgeX = sampX + (sampW - badgeW) / 2;
    const badgeY = sampY + sampH + 16;

    appCtx.fillStyle = "#ecfeff";
    roundRect(appCtx, badgeX, badgeY, badgeW, badgeH, 11);
    appCtx.fill();
    appCtx.strokeStyle = "#06b6d4";
    appCtx.lineWidth = 1.2;
    appCtx.stroke();

    appCtx.fillStyle = "#0e7490";
    appCtx.font = "bold 11px Segoe UI, sans-serif";
    appCtx.fillText("Superconducting State", sampX + sampW / 2, badgeY + 15);
  }

  // Four-Probe Contact Pads on YBCO Sample
  const pIPlus  = { x: sampX + 16, y: sampY };
  const pIMinus = { x: sampX + sampW - 16, y: sampY };
  const pVPlus  = { x: sampX + 38, y: sampY + sampH };
  const pVMinus = { x: sampX + sampW - 38, y: sampY + sampH };

  [pIPlus, pIMinus, pVPlus, pVMinus].forEach((pt) => {
    appCtx.beginPath();
    appCtx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
    appCtx.fillStyle = "#facc15";
    appCtx.fill();
    appCtx.strokeStyle = "#1e293b";
    appCtx.lineWidth = 1.2;
    appCtx.stroke();
  });

  // Instrument Terminals
  const dcTerms = [
    { label: "I+", x: 205, y: 125, color: "#ef4444" },
    { label: "I-", x: 205, y: 162, color: "#3b82f6" }
  ];
  const vmTerms = [
    { label: "V+", x: 205, y: 295, color: "#10b981" },
    { label: "V-", x: 205, y: 332, color: "#a855f7" }
  ];

  // Draw Wires BEFORE instruments so plugs sit cleanly on jacks
  if (state.wiresConnected) {
    drawWire(appCtx, dcTerms[0].x, dcTerms[0].y, pIPlus.x, pIPlus.y, "#ef4444");
    drawWire(appCtx, dcTerms[1].x, dcTerms[1].y, pIMinus.x, pIMinus.y, "#3b82f6");
    drawWire(appCtx, vmTerms[0].x, vmTerms[0].y, pVPlus.x, pVPlus.y, "#10b981");
    drawWire(appCtx, vmTerms[1].x, vmTerms[1].y, pVMinus.x, pVMinus.y, "#a855f7");
  }

  // Draw DC Current Source
  drawInstrument(appCtx, {
    x: 24,
    y: 82,
    w: 192,
    h: 112,
    title: "DC CURRENT SOURCE",
    model: "Constant Current Supply",
    lcdText: state.dcOn ? "10.00 mA" : "OFF",
    lcdColor: "#4ade80",
    isOn: state.dcOn,
    terminals: dcTerms
  });

  // Draw Digital Voltmeter
  const R = getResistance(state.temp);
  const vmVal = (state.wiresConnected && state.dcOn) ? `${(10 * R).toFixed(2)} mV` : "0.00 mV";

  drawInstrument(appCtx, {
    x: 24,
    y: 252,
    w: 192,
    h: 112,
    title: "DIGITAL VOLTMETER",
    model: "Nanovolt Precision Meter",
    lcdText: vmVal,
    lcdColor: "#38bdf8",
    isOn: state.wiresConnected,
    terminals: vmTerms
  });
}

// Draw Resistance vs. Temperature (R vs. T) Graph
function drawGraph() {
  const W = graphCanvas.width;
  const H = graphCanvas.height;
  gCtx.clearRect(0, 0, W, H);

  const padL = 52;
  const padR = 24;
  const padT = 26;
  const padB = 38;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const minT = 40;
  const maxT = 310;
  const maxR = 0.52;

  const mapX = (T) => padL + ((T - minT) / (maxT - minT)) * plotW;
  const mapY = (R) => padT + plotH - (R / maxR) * plotH;

  // Grid lines
  gCtx.strokeStyle = "#e2e8f0";
  gCtx.lineWidth = 1;
  [100, 150, 200, 250, 300].forEach((tTick) => {
    const gx = mapX(tTick);
    gCtx.beginPath();
    gCtx.moveTo(gx, padT);
    gCtx.lineTo(gx, padT + plotH);
    gCtx.stroke();

    gCtx.fillStyle = "#64748b";
    gCtx.font = "11px Segoe UI, sans-serif";
    gCtx.textAlign = "center";
    gCtx.fillText(`${tTick}`, gx, padT + plotH + 16);
  });

  [0, 0.2, 0.4].forEach((rTick) => {
    const gy = mapY(rTick);
    gCtx.beginPath();
    gCtx.moveTo(padL, gy);
    gCtx.lineTo(padL + plotW, gy);
    gCtx.stroke();

    gCtx.fillStyle = "#64748b";
    gCtx.font = "11px Segoe UI, sans-serif";
    gCtx.textAlign = "right";
    gCtx.fillText(rTick.toFixed(1), padL - 7, gy + 4);
  });

  // Axes
  gCtx.strokeStyle = "#334155";
  gCtx.lineWidth = 1.8;
  gCtx.beginPath();
  gCtx.moveTo(padL, padT);
  gCtx.lineTo(padL, padT + plotH);
  gCtx.lineTo(padL + plotW, padT + plotH);
  gCtx.stroke();

  // Axis Labels
  gCtx.fillStyle = "#1e293b";
  gCtx.font = "bold 12px Segoe UI, sans-serif";
  gCtx.textAlign = "center";
  gCtx.fillText("Temperature T (K)", padL + plotW / 2, H - 6);

  gCtx.save();
  gCtx.translate(15, padT + plotH / 2);
  gCtx.rotate(-Math.PI / 2);
  gCtx.fillText("Resistance R (Ω)", 0, 0);
  gCtx.restore();

  // Vertical Dashed Line at Tc = 92 K
  const tcX = mapX(Tc);
  gCtx.save();
  gCtx.setLineDash([5, 5]);
  gCtx.strokeStyle = "#0284c7";
  gCtx.lineWidth = 1.6;
  gCtx.beginPath();
  gCtx.moveTo(tcX, padT);
  gCtx.lineTo(tcX, padT + plotH);
  gCtx.stroke();
  gCtx.restore();

  // Clean Tc = 92 K Label positioned strictly TO THE RIGHT of the dashed line (no overlap!)
  const labelX = tcX + 8;
  const labelY = padT + 4;
  gCtx.fillStyle = "#e0f2fe";
  roundRect(gCtx, labelX, labelY, 72, 20, 4);
  gCtx.fill();
  gCtx.strokeStyle = "#38bdf8";
  gCtx.lineWidth = 1;
  gCtx.stroke();

  gCtx.fillStyle = "#0369a1";
  gCtx.font = "bold 11.5px Segoe UI, sans-serif";
  gCtx.textAlign = "left";
  gCtx.fillText("Tc = 92 K", labelX + 8, labelY + 14);

  // R(T) Theoretical Curve
  gCtx.strokeStyle = "#f97316";
  gCtx.lineWidth = 2.6;
  gCtx.beginPath();
  // Superconducting flat zero segment (50 K to 92 K)
  gCtx.moveTo(mapX(50), mapY(0));
  gCtx.lineTo(tcX, mapY(0));
  // Sharp vertical jump at Tc
  gCtx.lineTo(tcX, mapY(getResistance(92.1)));
  // Normal metallic linear segment (92 K to 300 K)
  gCtx.lineTo(mapX(300), mapY(getResistance(300)));
  gCtx.stroke();

  // Live Operating Point Marker
  const curX = mapX(state.temp);
  const curY = mapY(getResistance(state.temp));

  gCtx.beginPath();
  gCtx.arc(curX, curY, 6, 0, Math.PI * 2);
  gCtx.fillStyle = isSuperconducting() ? "#06b6d4" : "#ef4444";
  gCtx.fill();
  gCtx.strokeStyle = "#ffffff";
  gCtx.lineWidth = 2;
  gCtx.stroke();
}

// Animation Loop for Flux Arrows
function animate() {
  state.fluxPhase = (state.fluxPhase + 1.5) % 210;
  drawApparatus();
  requestAnimationFrame(animate);
}

// Event Listeners
connectBtn.addEventListener("click", () => {
  state.wiresConnected = !state.wiresConnected;
  connectBtn.textContent = state.wiresConnected ? "Wires Connected ✓" : "Connect Wires";
  connectBtn.classList.toggle("connected", state.wiresConnected);
  updateUI();
});

dcToggle.addEventListener("change", () => {
  state.dcOn = dcToggle.checked;
  updateUI();
});

magToggle.addEventListener("change", () => {
  state.magOn = magToggle.checked;
  updateUI();
});

tempSlider.addEventListener("input", () => {
  state.temp = parseInt(tempSlider.value, 10);
  updateUI();
});

coolBtn.addEventListener("click", () => {
  state.temp = Math.max(50, state.temp - 15);
  updateUI();
});

heatBtn.addEventListener("click", () => {
  state.temp = Math.min(300, state.temp + 15);
  updateUI();
});

resetBtn.addEventListener("click", () => {
  state = {
    wiresConnected: false,
    dcOn: false,
    magOn: false,
    temp: 300,
    visitedSuper: false,
    fluxPhase: 0
  };
  connectBtn.textContent = "Connect Wires";
  connectBtn.classList.remove("connected");
  dcToggle.checked = false;
  magToggle.checked = false;
  updateUI();
});

// Initialize
updateUI();
animate();