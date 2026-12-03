/* ==========================================================================
   TAJEMSTVÍ KOUZELNÉ MÝTINY - Herní logika (Vyjmenovaná slova po M)
   ========================================================================== */

// Volitelná URL pro Google Apps Script (tabulka výsledků) - nech prázdné, dokud nenapojíš
const GOOGLE_SHEET_URL = "";

// Tajný kód brány (5 číslic za 5 stanovišť)
const SECRET_CODE = ["4", "8", "2", "7", "5"];

// Stav hry
const state = {
  playerName: "",
  classCode: "",
  soundEnabled: true,
  completed: [false, false, false, false, false],
  mistakes: [],
};

// Jednoduchý zvukový syntezátor (funguje bez externích mp3 souborů)
const AudioEngine = {
  ctx: null,
  play(type) {
    if (!state.soundEnabled) return;
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    const now = this.ctx.currentTime;
    if (type === "ok") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.1); // E5
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === "err") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(180, now + 0.15);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === "win") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.12);
      osc.frequency.setValueAtTime(783.99, now + 0.24);
      osc.frequency.setValueAtTime(1046.5, now + 0.36);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.start(now);
      osc.stop(now + 0.6);
    }
  },
};

// Pomocná funkce pro záznam chyby
function logMistake(stationName, detail) {
  const entry = `${stationName}: ${detail}`;
  if (!state.mistakes.includes(entry)) {
    state.mistakes.push(entry);
  }
}

// Nastavení textu průvodce mývala Míši
function setGuide(text) {
  document.getElementById("guide-text").textContent = text;
}

// Přepínání pohledů
function showView(viewId) {
  document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
  document.getElementById(viewId).classList.remove("hidden");

  const backBtn = document.getElementById("btn-back-map");
  if (viewId === "view-map" || viewId === "view-diploma") {
    backBtn.classList.add("hidden");
  } else {
    backBtn.classList.remove("hidden");
  }
}

// Dokončení stanoviště a odemčení číslice
function completeStation(index) {
  state.completed[index] = true;
  AudioEngine.play("win");

  // Aktualizace horního kódu
  const slot = document.getElementById(`slot-${index + 1}`);
  slot.textContent = SECRET_CODE[index];
  slot.classList.add("unlocked");

  // Aktualizace karty na mapě
  const card = document.getElementById(`card-station-${index + 1}`);
  card.classList.add("completed");
  document.getElementById(`status-${index + 1}`).textContent =
    `Splněno • Číslice: ${SECRET_CODE[index]}`;

  setGuide(
    `Skvělá práce! Získal jsi ${index + 1}. číslici tajného kódu: ${SECRET_CODE[index]}. Vrať se na mapu.`,
  );
  setTimeout(() => showView("view-map"), 1600);
}

/* ==========================================================================
   DATA PRO JEDNOTLIVÁ STANOVIŠTĚ
   ========================================================================== */

// 1. Mýtná brána u potoka (výběr ze dvou slov)
const station1Data = [
  {
    sentence: "Před jídlem si musíme pořádně ___ ruce mýdlem.",
    options: ["mýt", "mít"],
    correct: "mýt",
    hint: "Mýt vodou = vyjmenované slovo s tvrdým Y.",
  },
  {
    sentence: "Chtěl bych ___ doma malého křečka.",
    options: ["mýt", "mít"],
    correct: "mít",
    hint: "Mít = vlastnit, píšeme měkké I.",
  },
  {
    sentence: "U potoka si oplachoval tlapky pruhovaný ___.",
    options: ["mýval", "míval"],
    correct: "mýval",
    hint: "Mýval je zvíře (vyjmenované slovo).",
  },
  {
    sentence: "Dědeček ___ na zahradě velký dřevěný stůl.",
    options: ["mýval", "míval"],
    correct: "míval",
    hint: "Míval = dříve měl, vlastníval.",
  },
  {
    sentence: "___ všichni půjdeme v sobotu na výlet do lesa.",
    options: ["My", "Mi"],
    correct: "My",
    hint: "My = všichni dohromady (tvrdé Y).",
  },
  {
    sentence: "Podej ___ prosím ten košík na houby.",
    options: ["my", "mi"],
    correct: "mi",
    hint: "Mi = mně (jedné osobě), píšeme měkké I.",
  },
  {
    sentence: "Náš nový spolužák je moc ___ kluk.",
    options: ["mýlí", "milý"],
    correct: "milý",
    hint: "Milý = hodný, příjemný (měkké I).",
  },
  {
    sentence: "Každý člověk se občas v něčem ___.",
    options: ["mýlí", "milý"],
    correct: "mýlí",
    hint: "Mýlit se = dělat chybu (vyjmenované slovo).",
  },
];
let s1Index = 0;

function initStation1() {
  s1Index = 0;
  setGuide(
    "Pozorně si přečti větu a vyber správné slovo. Nápověda ti napoví význam!",
  );
  renderStation1();
}

function renderStation1() {
  const item = station1Data[s1Index];
  document.getElementById("s1-progress").textContent =
    `${s1Index + 1} / ${station1Data.length}`;
  document.getElementById("s1-sentence").textContent = item.sentence;
  document.getElementById("s1-feedback").textContent = "";
  setGuide(item.hint);

  const box = document.getElementById("s1-choices");
  box.innerHTML = "";
  item.options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.className = "choice-btn";
    btn.textContent = opt;
    btn.onclick = () => checkStation1(opt);
    box.appendChild(btn);
  });
}

function checkStation1(selected) {
  const item = station1Data[s1Index];
  const fb = document.getElementById("s1-feedback");
  if (selected === item.correct) {
    AudioEngine.play("ok");
    fb.className = "feedback-msg feedback-ok";
    fb.textContent = "Výborně! Správná volba.";
    s1Index++;
    if (s1Index < station1Data.length) {
      setTimeout(renderStation1, 800);
    } else {
      completeStation(0);
    }
  } else {
    AudioEngine.play("err");
    fb.className = "feedback-msg feedback-err";
    fb.textContent = "To není ono. Zkus se znovu zamyslet nad významem věty!";
    logMistake(
      "1. Mýtná brána",
      `ve větě „${item.sentence}“ patří slovo „${item.correct}“`,
    );
  }
}

// 2. Mývalova komůrka (5 truhliček - příbuzná slova)
const station2Data = [
  {
    root: "MYŠ",
    related: ["myška", "myšák", "myšina"],
    distractors: ["miska", "mísa", "místo"],
  },
  {
    root: "MÝDLO",
    related: ["mydlinky", "mýdlový", "namydlit"],
    distractors: ["míchat", "míček", "mince"],
  },
  {
    root: "ZAMYKAT",
    related: ["zámek", "odemykat", "výmyk"],
    distractors: ["mikat", "komín", "malina"],
  },
  {
    root: "HMYZ",
    related: ["hmyzí", "hmyzožravec", "odhmizení"],
    distractors: ["hmota", "mlha", "míza"],
  },
  {
    root: "SMYK",
    related: ["smyčka", "průsmyk", "smyčec"],
    distractors: ["smích", "smíšek", "mír"],
  },
];
// Poznámka: u HMYZ použijeme běžná slova pro 3. třídu:
station2Data[3] = {
  root: "HMYZ",
  related: ["hmyzí", "hmyzožravý", "hmyzák"],
  distractors: ["míza", "místní", "malíř"],
};

let s2Index = 0;
let s2FoundCount = 0;

function initStation2() {
  s2Index = 0;
  setGuide(
    "Do truhličky patří jen slova příbuzná – tedy ta, která mají stejný kořen a souvisí významem.",
  );
  renderStation2();
}

function renderStation2() {
  const item = station2Data[s2Index];
  s2FoundCount = 0;
  document.getElementById("s2-progress").textContent =
    `${s2Index + 1} / ${station2Data.length}`;
  document.getElementById("s2-root-word").textContent = item.root;
  document.getElementById("s2-chest-count").textContent =
    `Nalezeno: 0 / ${item.related.length}`;
  document.getElementById("s2-feedback").textContent = "";

  const allWords = [...item.related, ...item.distractors].sort(
    () => Math.random() - 0.5,
  );
  const pool = document.getElementById("s2-words");
  pool.innerHTML = "";

  allWords.forEach((word) => {
    const chip = document.createElement("button");
    chip.className = "word-chip";
    chip.textContent = word;
    chip.onclick = () => checkStation2(chip, word);
    pool.appendChild(chip);
  });
}

function checkStation2(chip, word) {
  if (chip.classList.contains("found")) return;
  const item = station2Data[s2Index];
  const fb = document.getElementById("s2-feedback");

  if (item.related.includes(word)) {
    AudioEngine.play("ok");
    chip.classList.add("found");
    s2FoundCount++;
    document.getElementById("s2-chest-count").textContent =
      `Nalezeno: ${s2FoundCount} / ${item.related.length}`;
    fb.className = "feedback-msg feedback-ok";
    fb.textContent = `Správně! Slovo „${word}“ patří do truhličky ${item.root}.`;

    if (s2FoundCount === item.related.length) {
      s2Index++;
      if (s2Index < station2Data.length) {
        setTimeout(renderStation2, 900);
      } else {
        completeStation(1);
      }
    }
  } else {
    AudioEngine.play("err");
    fb.className = "feedback-msg feedback-err";
    fb.textContent = `Pozor! Slovo „${word}“ není příbuzné ke slovu ${item.root}.`;
    logMistake(
      "2. Mývalova komůrka",
      `slovo „${word}“ nepatří ke slovu ${item.root}`,
    );
  }
}

// 3. Stezka přes lesní mýtinu (Bludiště - 8 kroků)
const station3Data = [
  { display: "lesní m_tina", answer: "ý", full: "lesní mýtina" },
  { display: "hluboká m_ska", answer: "i", full: "hluboká miska" },
  { display: "vysoký kom_n", answer: "í", full: "vysoký komín" },
  { display: "voňavé m_dlo", answer: "ý", full: "voňavé mýdlo" },
  { display: "sladké mal_ny", answer: "i", full: "sladké maliny" },
  { display: "drobný hm_z", answer: "y", full: "drobný hmyz" },
  { display: "tajné m_sto", answer: "í", full: "tajné místo" },
  { display: "zam_kat dveře", answer: "y", full: "zamykat dveře" },
];
let s3Step = 0;

function initStation3() {
  s3Step = 0;
  setGuide("Dávej pozor i na délku samohlásky (krátké i/y nebo dlouhé í/ý)!");
  renderStation3();
}

function renderStation3() {
  document.getElementById("s3-progress").textContent =
    `Krok ${s3Step + 1} / ${station3Data.length}`;
  document.getElementById("s3-word-box").textContent =
    station3Data[s3Step].display;
  document.getElementById("s3-feedback").textContent = "";

  const track = document.getElementById("s3-track");
  track.innerHTML = "";
  for (let i = 0; i < station3Data.length; i++) {
    const div = document.createElement("div");
    div.className = "maze-step";
    if (i < s3Step) {
      div.classList.add("done");
      div.textContent = "✓";
    } else if (i === s3Step) {
      div.classList.add("current");
      div.textContent = "🦝";
    } else {
      div.textContent = i + 1;
    }
    track.appendChild(div);
  }
}

function checkStation3(letter) {
  const current = station3Data[s3Step];
  const fb = document.getElementById("s3-feedback");

  if (letter === current.answer) {
    AudioEngine.play("ok");
    fb.className = "feedback-msg feedback-ok";
    fb.textContent = `Správně: ${current.full}!`;
    s3Step++;
    if (s3Step < station3Data.length) {
      setTimeout(renderStation3, 700);
    } else {
      completeStation(2);
    }
  } else {
    AudioEngine.play("err");
    logMistake("3. Stezka přes mýtinu", `správně je „${current.full}“`);
    if (s3Step > 0) {
      s3Step--;
      fb.className = "feedback-msg feedback-err";
      fb.textContent = "Chyba! Mýval uklouzl o jeden kámen zpět.";
    } else {
      fb.className = "feedback-msg feedback-err";
      fb.textContent = "Chyba! Zkus jiné písmenko.";
    }
    setTimeout(renderStation3, 900);
  }
}

// 4. Zápisník lesního strážce (Detektivní lupa - 4 chyby v textu)
const station4Words = [
  { text: "Dnes", wrong: false },
  { text: "ráno", wrong: false },
  { text: "jsem", wrong: false },
  { text: "musel", wrong: false },
  { text: "zamikat", wrong: true, fix: "zamykat" },
  { text: "bránu", wrong: false },
  { text: "u", wrong: false },
  { text: "potoka.", wrong: false },
  { text: "Mislim,", wrong: true, fix: "Myslím," },
  { text: "že", wrong: false },
  { text: "tam", wrong: false },
  { text: "bzučel", wrong: false },
  { text: "nějaký", wrong: false },
  { text: "hmiz.", wrong: true, fix: "hmyz." },
  { text: "Ve", wrong: false },
  { text: "větru", wrong: false },
  { text: "létalo", wrong: false },
  { text: "bílé", wrong: false },
  { text: "chmíří", wrong: true, fix: "chmýří" },
  { text: "z", wrong: false },
  { text: "pampelišek.", wrong: false },
];

function initStation4() {
  setGuide(
    "Přečti si hlášení potichu slovo po slově. Kliknutím označ 4 chybná slova.",
  );
  document.getElementById("s4-feedback").textContent = "";
  const container = document.getElementById("s4-text");
  container.innerHTML = "";

  station4Words.forEach((item, idx) => {
    const span = document.createElement("span");
    span.className = "clickable-word";
    span.textContent = item.text;
    span.dataset.index = idx;
    span.onclick = () => {
      span.classList.toggle("selected");
      updateS4Count();
    };
    container.appendChild(span);
    container.appendChild(document.createTextNode(" "));
  });
  updateS4Count();
}

function updateS4Count() {
  const selectedCount = document.querySelectorAll("#s4-text .selected").length;
  document.getElementById("s4-progress").textContent =
    `Označeno: ${selectedCount} / 4`;
}

function checkStation4() {
  const spans = document.querySelectorAll("#s4-text .clickable-word");
  const fb = document.getElementById("s4-feedback");
  let selectedIndices = [];

  spans.forEach((s) => {
    if (s.classList.contains("selected")) {
      selectedIndices.push(Number(s.dataset.index));
    }
  });

  if (selectedIndices.length !== 4) {
    AudioEngine.play("err");
    fb.className = "feedback-msg feedback-err";
    fb.textContent = "Musíš označit přesně 4 slova!";
    return;
  }

  const allCorrect = selectedIndices.every((idx) => station4Words[idx].wrong);
  if (allCorrect) {
    selectedIndices.forEach((idx) => {
      spans[idx].classList.remove("selected");
      spans[idx].classList.add("corrected");
      spans[idx].textContent = station4Words[idx].fix;
    });
    fb.className = "feedback-msg feedback-ok";
    fb.textContent = "Skvěle! Všechny 4 chyby v zápisníku jsou opraveny.";
    completeStation(3);
  } else {
    AudioEngine.play("err");
    fb.className = "feedback-msg feedback-err";
    fb.textContent =
      "Některé označené slovo bylo napsáno správně. Zkontroluj výběr znovu!";
    logMistake(
      "4. Zápisník strážce",
      "chybná slova v textu byla: zamykat, myslím, hmyz, chmýří",
    );
  }
}

// 5. Lesní hádanky u starého pařezu (význam slov ze 3 možností)
const station5Data = [
  {
    riddle:
      "Jemné, lehounké peříčko nebo bílé chomáčky pampelišky, které snadno odfoukne vítr.",
    options: ["chmýří", "mýto", "smyk"],
    correct: "chmýří",
  },
  {
    riddle:
      "Poplatek, který se dříve platil za průjezd přes most, silnici nebo bránu.",
    options: ["mýdlo", "mýto", "hmyz"],
    correct: "mýto",
  },
  {
    riddle: "Kácet stromy v lese, aby vzniklo volné místo.",
    options: ["mýtit", "zamykat", "mýt"],
    correct: "mýtit",
  },
  {
    riddle: "Náhoda, když se někdo nečekaně objeví na nějakém místě.",
    options: ["nachomýtnout se", "umýt se", "mýlit se"],
    correct: "nachomýtnout se",
  },
  {
    riddle: "Nebezpečné uklouznutí kol auta nebo saní na kluzké cestě.",
    options: ["mýval", "smyk", "zamykat"],
    correct: "smyk",
  },
];
let s5Index = 0;

function initStation5() {
  s5Index = 0;
  setGuide("U starého pařezu najdeš význam méně známých vyjmenovaných slov.");
  renderStation5();
}

function renderStation5() {
  const item = station5Data[s5Index];
  document.getElementById("s5-progress").textContent =
    `${s5Index + 1} / ${station5Data.length}`;
  document.getElementById("s5-riddle").textContent = item.riddle;
  document.getElementById("s5-feedback").textContent = "";

  const box = document.getElementById("s5-choices");
  box.innerHTML = "";
  item.options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.className = "choice-btn";
    btn.textContent = opt;
    btn.onclick = () => checkStation5(opt);
    box.appendChild(btn);
  });
}

function checkStation5(selected) {
  const item = station5Data[s5Index];
  const fb = document.getElementById("s5-feedback");
  if (selected === item.correct) {
    AudioEngine.play("ok");
    fb.className = "feedback-msg feedback-ok";
    fb.textContent = `Správně! Je to slovo „${item.correct}“.`;
    s5Index++;
    if (s5Index < station5Data.length) {
      setTimeout(renderStation5, 800);
    } else {
      completeStation(4);
    }
  } else {
    AudioEngine.play("err");
    fb.className = "feedback-msg feedback-err";
    fb.textContent = "To není správný význam. Zkus jinou možnost!";
    logMistake(
      "5. Hádanky u pařezu",
      `význam „${item.riddle}“ označuje slovo „${item.correct}“`,
    );
  }
}

/* ==========================================================================
   FINÁLE, DIPLOM A ODESLÁNÍ VÝSLEDKŮ
   ========================================================================== */

function checkFinalGate() {
  const entered = [
    document.getElementById("pin-1").value.trim(),
    document.getElementById("pin-2").value.trim(),
    document.getElementById("pin-3").value.trim(),
    document.getElementById("pin-4").value.trim(),
    document.getElementById("pin-5").value.trim(),
  ];

  const fb = document.getElementById("final-feedback");
  if (entered.join("") === SECRET_CODE.join("")) {
    AudioEngine.play("win");
    showDiploma();
  } else {
    AudioEngine.play("err");
    fb.className = "feedback-msg feedback-err";
    fb.textContent =
      "Kód nesouhlasí! Zkontroluj si číslice v horní liště (nebo splň zbývající stanoviště).";
  }
}

function showDiploma() {
  showView("view-diploma");
  setGuide(
    "Dokázal jsi to! Brána kouzelné mýtiny je otevřená a skřítek Popleta utekl!",
  );

  document.getElementById("diploma-player-name").textContent = state.playerName;
  document.getElementById("diploma-date").textContent =
    new Date().toLocaleDateString("cs-CZ");

  const mistakeCount = state.mistakes.length;
  document.getElementById("diploma-stats").textContent =
    mistakeCount === 0
      ? "Výsledek: Bez jediné chybičky! Mistře pravopisu!"
      : `Výsledek: Úspěšně dokončeno (počet opravených zaváhání: ${mistakeCount})`;

  if (mistakeCount > 0) {
    const reviewBox = document.getElementById("mistakes-review");
    const list = document.getElementById("mistakes-list");
    reviewBox.classList.remove("hidden");
    list.innerHTML = "";
    state.mistakes.forEach((m) => {
      const li = document.createElement("li");
      li.textContent = m;
      list.appendChild(li);
    });
  }

  sendResultsToGoogleSheet();
}

function sendResultsToGoogleSheet() {
  if (!GOOGLE_SHEET_URL) return;
  fetch(GOOGLE_SHEET_URL, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      date: new Date().toISOString(),
      name: state.playerName,
      classCode: state.classCode,
      mistakesCount: state.mistakes.length,
      mistakes: state.mistakes.join(" | "),
    }),
  }).catch(() => {});
}

/* ==========================================================================
   INICIALIZACE A UDÁLOSTI
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  // Přihlášení do hry
  document.getElementById("start-btn").addEventListener("click", () => {
    const nameInput = document.getElementById("player-name").value.trim();
    if (!nameInput) {
      alert("Zadej prosím své jméno nebo přezdívku!");
      return;
    }
    state.playerName = nameInput;
    state.classCode =
      document.getElementById("class-code").value.trim() || "Volná hra";

    document.getElementById("player-badge").textContent =
      `${state.playerName} (${state.classCode})`;
    document.getElementById("login-screen").classList.remove("active");
    document.getElementById("login-screen").classList.add("hidden");
    document.getElementById("game-wrapper").classList.remove("hidden");
    AudioEngine.play("ok");
  });

  // Zpět na mapu
  document.getElementById("btn-back-map").addEventListener("click", () => {
    setGuide("Vyber si další stanoviště na mapě kouzelné mýtiny.");
    showView("view-map");
  });

  // Přepínač zvuku
  document.getElementById("btn-sound").addEventListener("click", (e) => {
    state.soundEnabled = !state.soundEnabled;
    e.target.textContent = state.soundEnabled ? "🔊 Zvuk" : "🔇 Ztlumeno";
  });

  // Kliknutí na stanoviště na mapě
  document.querySelectorAll(".station-card").forEach((card) => {
    card.addEventListener("click", () => {
      const st = card.dataset.station;
      if (st === "1") {
        showView("view-station-1");
        initStation1();
      }
      if (st === "2") {
        showView("view-station-2");
        initStation2();
      }
      if (st === "3") {
        showView("view-station-3");
        initStation3();
      }
      if (st === "4") {
        showView("view-station-4");
        initStation4();
      }
      if (st === "5") {
        showView("view-station-5");
        initStation5();
      }
      if (st === "final") {
        showView("view-final");
        setGuide(
          "Zadej všech 5 získaných číslic z horní lišty a odemkni bránu!",
        );
      }
    });
  });

  // Tlačítka písmen ve 3. stanovišti
  document.querySelectorAll("#s3-letters .btn-letter").forEach((btn) => {
    btn.addEventListener("click", () => checkStation3(btn.dataset.letter));
  });

  // Kontrola 4. stanoviště
  document
    .getElementById("s4-check-btn")
    .addEventListener("click", checkStation4);

  // Finální PIN – automatický přesun kurzoru na další políčko
  const pinBoxes = document.querySelectorAll(".pin-box");
  pinBoxes.forEach((box, i) => {
    box.addEventListener("input", () => {
      if (box.value.length === 1 && i < pinBoxes.length - 1) {
        pinBoxes[i + 1].focus();
      }
    });
  });

  document
    .getElementById("btn-unlock-gate")
    .addEventListener("click", checkFinalGate);

  // Tisk a restart
  document
    .getElementById("btn-print")
    .addEventListener("click", () => window.print());
  document
    .getElementById("btn-restart")
    .addEventListener("click", () => location.reload());
});
