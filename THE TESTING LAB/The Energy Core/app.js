const PORT_DATA = {
  masc: {
    tag: "MASCULINE SINGULAR (ОН)",
    title: "Masculine Ordinals: -ый vs. Stressed -о́й",
    rule: "Pair masculine singular ordinals with masculine nouns (like эта́ж or ваго́н). Unstressed endings use -ый (пе́рвый, восьмо́й); when stress falls on the ending, use -о́й (второ́й, шесто́й, седьмо́й).",
    examples: [
      { text: "пе́рвый эта́ж (1st floor)", speak: "первый этаж" },
      { text: "восьмо́й эта́ж (8th floor)", speak: "восьмой этаж" },
      { text: "шесто́й / седьмо́й (6th / 7th)", speak: "шестой, седьмой" }
    ],
    extraRule: "3rd-Place Twist: тре́тий (soft sign before -ий).",
    speakSample: "первый этаж, восьмой этаж"
  },
  fem: {
    tag: "FEMININE SINGULAR (ОНА́)",
    title: "Feminine Ordinals: -ая & Soft -ья",
    rule: "Match feminine singular nouns (like дверь or у́лица) with -ая (пе́рвая, втора́я). For '3rd' (тре́тий), use the soft feminine form тре́тья.",
    examples: [
      { text: "втора́я дверь (2nd door)", speak: "вторая дверь" },
      { text: "три́дцать пе́рвая у́лица (31st street)", speak: "тридцать первая улица" },
      { text: "тре́тья у́лица (3rd street)", speak: "третья улица" }
    ],
    extraRule: "Last-Word Rule: in 31st street, три́дцать stays cardinal and пе́рвая takes feminine -ая.",
    speakSample: "вторая дверь, тридцать первая улица"
  },
  neut: {
    tag: "NEUTER SINGULAR (ОНО́)",
    title: "Neuter Ordinals: -ое & Soft -ье",
    rule: "Match neuter singular nouns (often ending in -о or -е, like зада́ние or окно́) with -ое (пе́рвое, второ́е). For '3rd', use тре́тье.",
    examples: [
      { text: "пе́рвое зада́ние (1st task)", speak: "первое задание" },
      { text: "тре́тье окно́ (3rd window)", speak: "третье окно" },
      { text: "второ́е зада́ние (2nd task)", speak: "второе задание" }
    ],
    extraRule: "Tip: зада́ние ends in -е → neuter → пе́рвое зада́ние.",
    speakSample: "первое задание, третье окно"
  },
  plural: {
    tag: "PLURAL AGREEMENT (ОНИ́)",
    title: "Plural Ordinals: -ые & Soft -ьи",
    rule: "When referring to plural items or steps (шаги́ = steps), use the plural ending -ые (пе́рвые шаги́ = 'first steps') or soft plural тре́тьи.",
    examples: [
      { text: "пе́рвые шаги́ (first steps)", speak: "первые шаги" },
      { text: "вторы́е шаги́ (second steps)", speak: "вторые шаги" },
      { text: "тре́тьи (3rd plural)", speak: "третьи" }
    ],
    extraRule: "Singular vs. Plural: пе́рвый шаг (1st step) vs. пе́рвые шаги́ (first steps).",
    speakSample: "первые шаги"
  }
};

const SCAFFOLD_STAGES = {
  1: {
    label: "STAGE 1 • HIGH SUPPORT",
    prompt: "Elevator sign: «восьмо́й эта́ж» (8th floor) • Noun: эта́ж (masculine singular)",
    meta: "Clues active: Stress marks + translation + audio replay + gender cue."
  },
  2: {
    label: "STAGE 2 • MODERATE SUPPORT",
    prompt: "Build '31st street' with у́лица (feminine) • Hint: Last-Word Rule",
    meta: "Clues active: Stem/gender nudge; partial translation."
  },
  3: {
    label: "STAGE 3 • LOW SUPPORT",
    prompt: "Audio & sign check: «пе́рвые шаги́» — Identify number & gender pattern",
    meta: "Clues active: Minimal auto-hints; use Reveal Clue anytime."
  },
  4: {
    label: "STAGE 4 • ZERO-CLUE PROVING",
    prompt: "Unassisted check: Say '2nd door' (дверь = fem.) and '3rd window' (окно́ = neut.)",
    meta: "Clues hidden by default—tap Reveal Clue (Tiers 1–3) whenever needed."
  }
};

const CLUE_TIERS = [
  "Tier 1 (Gentle Nudge): Check the noun's gender (он / она́ / оно́) or whether the noun is plural (они́), and apply the Last-Word Rule.",
  "Tier 2 (Structural Stem): Masculine uses -ый/-о́й, Feminine uses -ая (тре́тья), Neuter uses -ое (тре́тье), Plural uses -ые (тре́тьи).",
  "Tier 3 (Full Example): пе́рвый эта́ж (1st m.), втора́я дверь (2nd f.), пе́рвое зада́ние (1st n.), пе́рвые шаги́ (first steps)."
];

const ROOM_DESCRIPTIONS = {
  "1A Cardinals Bay": "VR Room 1A: 3-question self-check + cargo/quantity counting with fading stress marks.",
  "1B Ordinals Hall": "VR Room 1B: 1st–10th & 20th+ rank practice across masculine, feminine, neuter, and plural nouns.",
  "1C Math Lab": "VR Room 1C: Equations (+, −, ×, ÷, >, <, %) transitioning from guided cues to raw expressions.",
  "1D Conversation Deck": "VR Room 1D: Everyday floors, stops, bill-splitting, and spoken confidence drills.",
  "2A Compound Forge": "Bonus Door 2A: Build multi-word ordinals using the Last-Word Rule (e.g., три́дцать пе́рвая у́лица).",
  "2B Equation Lab": "Bonus Door 2B: Practice spoken math operators and comparisons.",
  "2C Timed Gear Shift": "Bonus Door 2C: Optional timed assembly rounds with zero punitive game-over.",
  "3A Ear-Training Radar": "Bonus Door 3A: Contrast stressed endings and sound pairs like шесто́й vs. седьмо́й.",
  "3B Live Relay": "Bonus Door 3B: Conversational turn-taking and optional timed listening bursts.",
  "3C Foundation Preview": "Bonus Door 3C: Preview how ordinals connect to Russian dates and telling time in your Foundation Project."
};

const state = {
  activePort: "masc",
  calibrated: new Set(),
  clueStage: 1,
  clueTierIndex: 0,
  sessionLength: "Quick 5",
  timerMode: "Relaxed"
};

function speakRussian(text, rate = 0.9) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "ru-RU";
  utter.rate = rate;
  window.speechSynthesis.speak(utter);
}

function renderPort(portKey) {
  state.activePort = portKey;
  const data = PORT_DATA[portKey];

  document.querySelectorAll(".port-hotspot").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.port === portKey);
  });

  document.getElementById("inspTag").textContent = data.tag;
  document.getElementById("inspTitle").textContent = data.title;
  document.getElementById("inspRule").textContent = data.rule;
  document.getElementById("inspExtraRule").textContent = data.extraRule;

  const exContainer = document.getElementById("inspExamples");
  exContainer.innerHTML = "";
  data.examples.forEach((ex) => {
    const chip = document.createElement("span");
    chip.className = "ex-chip";
    chip.textContent = ex.text;
    exContainer.appendChild(chip);
  });

  document.getElementById("inspSpeakBtn").onclick = () => speakRussian(data.speakSample, 0.88);
}

function updateCoreStatus() {
  const count = state.calibrated.size;
  const pct = Math.round((count / 4) * 100);
  document.getElementById("calibrationStatus").textContent = `Core Calibration: ${count} / 4 Ports`;
  document.getElementById("corePowerPct").textContent = `${pct}% PWR`;
}

function updateScaffoldPreview() {
  const stageObj = SCAFFOLD_STAGES[state.clueStage];
  document.getElementById("clueStageBadge").textContent = `Clue Stage: ${state.clueStage}`;
  document.getElementById("clueSliderVal").textContent = `Stage ${state.clueStage}`;
  document.getElementById("scaffoldStageLabel").textContent = stageObj.label;
  document.getElementById("scaffoldSessionLabel").textContent = `Session: ${state.sessionLength} • ${state.timerMode}`;
  document.getElementById("scaffoldPromptText").textContent = stageObj.prompt;
  document.getElementById("scaffoldMetaText").textContent = stageObj.meta;
}

document.querySelectorAll(".port-hotspot").forEach((btn) => {
  btn.addEventListener("click", () => renderPort(btn.dataset.port));
});

document.getElementById("calibratePortBtn").addEventListener("click", () => {
  state.calibrated.add(state.activePort);
  document.querySelector(`.port-hotspot[data-port="${state.activePort}"]`).classList.add("calibrated");
  updateCoreStatus();
});

document.querySelectorAll("#sessionGroup .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#sessionGroup .seg-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.sessionLength = btn.dataset.session;
    updateScaffoldPreview();
  });
});

document.querySelectorAll("#timerGroup .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#timerGroup .seg-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.timerMode = btn.dataset.timer;
    document.getElementById("timerBadge").textContent = `Timer: ${state.timerMode}`;
    updateScaffoldPreview();
  });
});

document.getElementById("clueSlider").addEventListener("input", (e) => {
  state.clueStage = Number(e.target.value);
  updateScaffoldPreview();
});

document.getElementById("revealClueBtn").addEventListener("click", () => {
  const idx = state.clueTierIndex % CLUE_TIERS.length;
  document.getElementById("clueDrawer").innerHTML = `<strong>Clue Drawer:</strong> ${CLUE_TIERS[idx]}`;
  state.clueTierIndex += 1;
  const nextTier = (state.clueTierIndex % CLUE_TIERS.length) + 1;
  document.getElementById("revealClueBtn").textContent = `Reveal Clue (Tier ${nextTier}/3)`;
});

document.querySelectorAll(".audio-btn[data-speak]").forEach((btn) => {
  btn.addEventListener("click", () => {
    speakRussian(btn.dataset.speak, Number(btn.dataset.rate || 0.9));
  });
});

document.querySelectorAll(".choice-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const parentDrill = btn.closest(".mini-drill");
    const fb = parentDrill.querySelector(".feedback-box");
    const isCorrect = btn.dataset.answer === "correct";
    fb.textContent = btn.dataset.feedback;
    fb.className = `feedback-box ${isCorrect ? "ok" : "err"}`;
  });
});

document.getElementById("checkGearBtn").addEventListener("click", () => {
  const tens = document.getElementById("gearTens").value;
  const unit = document.getElementById("gearUnit").value;
  const fb = document.getElementById("fb-s2");
  if (tens === "три́дцать" && unit === "пе́рвая") {
    fb.textContent = "Locked in! три́дцать пе́рвая у́лица follows the Last-Word Rule + feminine -ая agreement.";
    fb.className = "feedback-box ok";
  } else {
    fb.textContent = "Check the Last-Word Rule: keep cardinal три́дцать (30) and use feminine пе́рвая (1st) before у́лица.";
    fb.className = "feedback-box err";
  }
});

document.querySelectorAll(".pill-btn[data-room]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".pill-btn[data-room]").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const info = document.getElementById("roomInfo");
    if (info) {
      info.textContent = ROOM_DESCRIPTIONS[btn.dataset.room] || btn.dataset.room;
    } else {
      document.getElementById("clueDrawer").innerHTML = `<strong>Selected Module (${btn.dataset.room}):</strong> ${ROOM_DESCRIPTIONS[btn.dataset.room]}`;
    }
  });
});

document.getElementById("backToDoorsBtn").addEventListener("click", () => {
  document.getElementById("clueDrawer").innerHTML = "<strong>Navigation:</strong> Returning to Four Doors hub (Door 4: The Energy Core).";
});

renderPort("masc");
updateCoreStatus();
updateScaffoldPreview();
