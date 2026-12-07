/* ==========================================================================
   TAJEMSTVÍ KOUZELNÉ MÝTINY – Herní logika (Vyjmenovaná slova po M)
   ========================================================================== */

// Volitelná URL pro Google Apps Script (tabulka výsledků)
const GOOGLE_SHEET_URL = "";

/* === KÓDY STANOVIŠŤ === */
const stationCodes = { 1: "4", 2: "8", 3: "2", 4: "7", 5: "5" };
const FINAL_CODE = "48275";

/* === STAV HRY === */
const state = {
  playerName: "Strážce mýtiny",
  classCode: "",
  completed: { 1: false, 2: false, 3: false, 4: false, 5: false },
  currentStation: 0,
  currentHint:
    "Klikni na kterékoliv ze 5 stanovišť na mapě mýtiny a získej všechny číslice kódu k bráně!",
  soundOn: true,
  mistakes: 0,
  mistakeDetails: [],
};

/* === ZVUKOVÉ EFEKTY (Web Audio API) === */
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playTone(freq, type = "sine", duration = 0.18) {
  if (!state.soundOn) return;
  if (audioCtx.state === "suspended") audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    audioCtx.currentTime + duration,
  );
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function playSuccess() {
  playTone(523.25, "triangle", 0.14);
  setTimeout(() => playTone(659.25, "triangle", 0.14), 120);
  setTimeout(() => playTone(783.99, "triangle", 0.25), 240);
}

function playError() {
  playTone(210, "sawtooth", 0.25);
}

function toggleSound() {
  state.soundOn = !state.soundOn;
  const btn = document.getElementById("btn-sound");
  if (btn) btn.textContent = state.soundOn ? "🔊" : "🔇";
}

function recordMistake(stationName, detail) {
  state.mistakes++;
  const entry = `${stationName}: ${detail}`;
  if (!state.mistakeDetails.includes(entry)) {
    state.mistakeDetails.push(entry);
  }
}

/* === NAVIGACE MEZI OBRAZOVKAMI === */
function startGame() {
  const input = document.getElementById("player-name").value.trim();
  const codeEl = document.getElementById("class-code");
  const code = codeEl ? codeEl.value.trim().toUpperCase() : "";

  if (input) state.playerName = input;
  if (code) state.classCode = code;

  const badge = document.getElementById("player-badge");
  if (badge) {
    badge.textContent = state.classCode
      ? `${state.playerName} (${state.classCode})`
      : state.playerName;
  }

  document.getElementById("screen-intro").classList.add("hidden");
  document.getElementById("top-bar").classList.remove("hidden");
  showMap();
  playSuccess();
}

function showMap() {
  state.currentStation = 0;
  state.currentHint =
    "Klikni na kterékoliv ze 5 stanovišť na mapě mýtiny. Za každé splněné stanoviště se ti nahoře odemkne jedna číslice kódu k bráně!";
  document.getElementById("screen-station").classList.add("hidden");
  document.getElementById("screen-victory").classList.add("hidden");
  document.getElementById("screen-map").classList.remove("hidden");

  const backBtn = document.getElementById("btn-back-map");
  const guideWidget = document.getElementById("guide-widget");
  if (guideWidget) guideWidget.classList.remove("hidden");

  const bubble = document.getElementById("guide-bubble");
  if (bubble) bubble.classList.add("hidden");
  if (backBtn) backBtn.classList.add("invisible-slot");

  let count = 0;
  for (let i = 1; i <= 5; i++) {
    const pin = document.getElementById(`pin-${i}`);
    const digitEl = document.getElementById(`digit-${i}`);
    if (state.completed[i]) {
      count++;
      if (pin) {
        pin.classList.add("done");
        const chk = pin.querySelector(".pin-check");
        if (chk) chk.classList.remove("hidden");
      }
      if (digitEl) {
        digitEl.textContent = stationCodes[i];
        digitEl.classList.add("unlocked");
      }
    }
  }

  const chestPin = document.getElementById("pin-chest");
  const chestLabel = document.getElementById("chest-label");
  const hintEl = document.getElementById("guide-hint");

  if (count === 5) {
    if (chestPin) {
      chestPin.classList.remove("locked");
      chestPin.classList.add("ready");
    }
    if (chestLabel) chestLabel.textContent = "🔓 Odemknout bránu! (5/5)";
    if (hintEl)
      hintEl.textContent =
        "Hurá! Máš všech 5 číslic kódu (4-8-2-7-5). Klikni na bránu kouzelné mýtiny a odemkni ji!";
  } else {
    if (chestLabel) chestLabel.textContent = `🔒 Brána mýtiny (${count}/5)`;
  }
}

function completeStation(id) {
  state.completed[id] = true;
  const digitEl = document.getElementById(`digit-${id}`);
  if (digitEl) {
    digitEl.textContent = stationCodes[id];
    digitEl.classList.add("unlocked");
  }
  playSuccess();

  const box = document.getElementById("station-feedback");
  if (box) {
    box.innerHTML = `
      <div>🎉 Výborně! Získal jsi číslici <strong>${stationCodes[id]}</strong> do kódu k bráně!</div>
      <button class="btn-primary" style="margin-top: 12px;" onclick="showMap()">Pokračovat na mapu mýtiny ➡</button>
    `;
    box.className = "feedback-box ok";
    box.classList.remove("hidden");
  }
}

function showFeedback(text, isOk) {
  const box = document.getElementById("station-feedback");
  if (!box) return;
  box.textContent = text;
  box.className = "feedback-box " + (isOk ? "ok" : "err");
  box.classList.remove("hidden");
}

/* === OTEVŘENÍ JEDNOTLIVÝCH STANOVIŠŤ === */
const stationConfigs = {
  1: {
    title: "1. Mýtná brána u potoka",
    desc: "Klikni na kouzelný kámen se slovem, které významem správně patří do věty.",
    bg: "images/stanoviste-1.jpg",
  },
  2: {
    title: "2. Mývalova komůrka s truhličkami",
    desc: "Přetáhni každou kartičku se slovem myší (nebo prstem) do správné truhličky!",
    bg: "images/stanoviste-2.jpg",
  },
  3: {
    title: "3. Stezka přes lesní mýtinu",
    desc: "Vyber pravopisně správnou větu na rozcestníku a převeď mývala přes mýtinu!",
    bg: "images/stanoviste-3.jpg",
  },
  4: {
    title: "4. Zápisník lesního strážce",
    desc: "V zápisu jsou 4 pravopisné chyby. Klikni přímo na chybně napsaná slova a oprav je!",
    bg: "images/stanoviste-4.jpg",
  },
  5: {
    title: "5. Lesní hádanky u starého pařezu",
    desc: "Vyvaž lesní váhu správným pytlíkem podle hádanky.",
    bg: "images/stanoviste-5.jpg",
  },
};

function openStation(id) {
  const backBtn = document.getElementById("btn-back-map");
  const guideWidget = document.getElementById("guide-widget");
  if (guideWidget) guideWidget.classList.remove("hidden");

  const bubble = document.getElementById("guide-bubble");
  if (bubble) bubble.classList.add("hidden");

  if (backBtn) backBtn.classList.remove("invisible-slot");
  state.currentStation = id;
  const cfg = stationConfigs[id];
  if (!cfg) return;

  document.getElementById("screen-map").classList.add("hidden");
  document.getElementById("screen-station").classList.remove("hidden");
  document.getElementById("station-feedback").classList.add("hidden");

  document.getElementById("station-title").textContent = cfg.title;
  document.getElementById("station-desc").textContent = cfg.desc;
  document.getElementById("station-bg").style.backgroundImage =
    `url('${cfg.bg}')`;

  const body = document.getElementById("station-body");
  body.innerHTML = "";

  if (id === 1) renderStones(body);
  if (id === 2) renderChests(body);
  if (id === 3) renderMaze(body);
  if (id === 4) renderBook(body);
  if (id === 5) renderScale(body);
}

/* === MINIHRA 1: MÝTNÁ BRÁNA U POTOKA (10 VĚT - VÝZNAMOVÉ DVOJICE) === */
function renderStones(container) {
  const questions = [
    {
      sentence: "Před jídlem si musíme pořádně ___ ruce mýdlem.",
      options: ["mýt", "mít"],
      correct: "mýt",
      hint: "„Mýt“ vodou a mýdlem je vyjmenované slovo po M → píšeme tvrdé Ý.",
    },
    {
      sentence: "Chtěl bych ___ doma malého křečka nebo koťátko.",
      options: ["mýt", "mít"],
      correct: "mít",
      hint: "„Mít“ znamená vlastnit (např. mít hračku) → není to vyjmenované slovo, píšeme měkké Í.",
    },
    {
      sentence: "U potoka si oplachoval tlapky pruhovaný ___.",
      options: ["mýval", "míval"],
      correct: "mýval",
      hint: "„Mýval“ je lesní zvíře (vyjmenované slovo po M) → píšeme tvrdé Ý.",
    },
    {
      sentence: "Dědeček ___ na zahradě velký dřevěný stůl.",
      options: ["mýval", "míval"],
      correct: "míval",
      hint: "„Míval“ znamená dříve měl / vlastníval → píšeme měkké Í.",
    },
    {
      sentence: "___ všichni půjdeme v sobotu na výlet do lesa.",
      options: ["My", "Mi"],
      correct: "My",
      hint: "„My“ jako celá skupina (všichni dohromady) se píše s tvrdým Y.",
    },
    {
      sentence: "Podej ___ prosím ten proutěný košík na houby.",
      options: ["my", "mi"],
      correct: "mi",
      hint: "„Mi“ znamená mně (jedné osobě) → píšeme měkké I.",
    },
    {
      sentence: "Náš nový spolužák je moc hodný a ___ kluk.",
      options: ["mýlí", "milý"],
      correct: "milý",
      hint: "„Milý“ (hodný, příjemný) není vyjmenované slovo → píšeme měkké I.",
    },
    {
      sentence: "Každý člověk se občas v něčem ___.",
      options: ["mýlí", "milý"],
      correct: "mýlí",
      hint: "„Mýlit se“ (dělat chybu, omyl) je vyjmenované slovo po M → píšeme tvrdé Ý.",
    },
    {
      sentence: "Malá šedá ___ rychle proběhla podél starého pařezu.",
      options: ["myš", "míš"],
      correct: "myš",
      hint: "Zvířátko „myš“ je hned první vyjmenované slovo po M → píšeme tvrdé Y.",
    },
    {
      sentence: "V kuchyni stojí hluboká porcelánová ___ na polévku.",
      options: ["mýsa", "mísa"],
      correct: "mísa",
      hint: "„Mísa“ (nádoba, miska) není vyjmenované slovo po M → píšeme měkké Í.",
    },
  ];
  let idx = 0;

  function draw() {
    const q = questions[idx];
    state.currentHint = q.hint;
    container.innerHTML = `
      <div class="mirror-sentence-box">
        <div class="step-counter">Věta ${idx + 1} z ${questions.length}</div>
        <div>${q.sentence}</div>
      </div>
      <div class="mirrors-row">
        ${q.options.map((opt) => `<button class="oval-mirror" data-val="${opt}">${opt}</button>`).join("")}
      </div>
    `;
    container.querySelectorAll(".oval-mirror").forEach((btn) => {
      btn.onclick = () => {
        if (btn.dataset.val === q.correct) {
          playSuccess();
          idx++;
          if (idx < questions.length) {
            document.getElementById("station-feedback").classList.add("hidden");
            draw();
          } else {
            completeStation(1);
          }
        } else {
          recordMistake(
            "1. Mýtná brána",
            `ve větě „${q.sentence}“ patří slovo „${q.correct}“`,
          );
          playError();
          showFeedback(
            "Tenhle kámen klouže! Zkus druhý kámen (nebo klikni na mývala Míšu vpravo dole).",
            false,
          );
        }
      };
    });
  }
  draw();
}

/* === MINIHRA 2: DVĚ KOLA PO 5 TRUHLIČKÁCH + KOŠ NA CHYTÁKY === */
function renderChests(container) {
  const rounds = [
    {
      title: "1. část: První pětice vyjmenovaných slov po M",
      chests: [
        { id: "MYS", title: "1. MYŠ", items: [] },
        { id: "MYDLO", title: "2. MÝDLO", items: [] },
        { id: "ZAMYKAT", title: "3. ZAMYKAT", items: [] },
        { id: "HMYZ", title: "4. HMYZ", items: [] },
        { id: "SMYK", title: "5. SMYK", items: [] },
      ],
      words: [
        {
          text: "myška",
          target: "MYS",
          hint: "„myška“ je malá myš → patří do truhličky MYŠ.",
        },
        {
          text: "myšák",
          target: "MYS",
          hint: "„myšák“ souvisí se slovem myš → patří do truhličky MYŠ.",
        },
        {
          text: "mydlinky",
          target: "MYDLO",
          hint: "„mydlinky“ jsou bubliny z mýdla → patří do truhličky MÝDLO.",
        },
        {
          text: "namydlit",
          target: "MYDLO",
          hint: "„namydlit“ (potřít mýdlem) patří do truhličky MÝDLO.",
        },
        {
          text: "odemykat",
          target: "ZAMYKAT",
          hint: "„odemykat“ je opak slova zamykat → patří do truhličky ZAMYKAT.",
        },
        {
          text: "zámek",
          target: "ZAMYKAT",
          hint: "„zámek“ se zamyká klíčem → patří do truhličky ZAMYKAT.",
        },
        {
          text: "hmyzí",
          target: "HMYZ",
          hint: "„hmyzí“ (např. hmyzí domeček) patří do truhličky HMYZ.",
        },
        {
          text: "hmyzožravý",
          target: "HMYZ",
          hint: "„hmyzožravý“ (žeroucí hmyz) patří do truhličky HMYZ.",
        },
        {
          text: "smyčka",
          target: "SMYK",
          hint: "„smyčka“ souvisí se slovem smyk → patří do truhličky SMYK.",
        },
        {
          text: "průsmyk",
          target: "SMYK",
          hint: "„průsmyk“ (úzký průchod horami) patří do truhličky SMYK.",
        },
        {
          text: "miska",
          target: "TRAP",
          hint: "Chyták! Nádoba „miska“ (měkké I) nesouvisí s myší → patří do koše!",
        },
        {
          text: "míchat",
          target: "TRAP",
          hint: "Chyták! „míchat“ polévku (měkké Í) nesouvisí s mýdlem → patří do koše!",
        },
        {
          text: "míza",
          target: "TRAP",
          hint: "Chyták! Stromová „míza“ (měkké Í) nesouvisí s hmyzem → patří do koše!",
        },
        {
          text: "smích",
          target: "TRAP",
          hint: "Chyták! Veselý „smích“ (měkké Í) nesouvisí se smykem → patří do koše!",
        },
      ],
    },
    {
      title: "2. část: Druhá pětice slov po M",
      chests: [
        { id: "CHMYRI", title: "1. CHMÝŘÍ", items: [] },
        { id: "MYTO", title: "2. MÝTO", items: [] },
        { id: "MYTIT", title: "3. MÝTIT", items: [] },
        { id: "NACHOMYTNOUT", title: "4. NACHOMÝTNOUT SE", items: [] },
        { id: "MYLIT", title: "5. MÝLIT SE", items: [] },
      ],
      words: [
        {
          text: "chmýříčko",
          target: "CHMYRI",
          hint: "„chmýříčko“ je jemné chmýří → patří do truhličky CHMÝŘÍ.",
        },
        {
          text: "ochmýřený",
          target: "CHMYRI",
          hint: "„ochmýřený“ (pokrytý jemným chmýřím) patří do truhličky CHMÝŘÍ.",
        },
        {
          text: "mýtné",
          target: "MYTO",
          hint: "„mýtné“ (poplatek za průjezd) patří do truhličky MÝTO.",
        },
        {
          text: "mýtná brána",
          target: "MYTO",
          hint: "„mýtná brána“ souvisí se slovem mýto → patří do truhličky MÝTO.",
        },
        {
          text: "mýtina",
          target: "MYTIT",
          hint: "„mýtina“ vznikne vykácením (mýcením) lesa → patří do truhličky MÝTIT.",
        },
        {
          text: "vymýtit",
          target: "MYTIT",
          hint: "„vymýtit“ (vykácet stromy) patří do truhličky MÝTIT.",
        },
        {
          text: "nachomýtl se",
          target: "NACHOMYTNOUT",
          hint: "„nachomýtl se“ (náhodou se objevil) patří do truhličky NACHOMÝTNOUT SE.",
        },
        {
          text: "přichomýtnout se",
          target: "NACHOMYTNOUT",
          hint: "„přichomýtnout se“ patří do truhličky NACHOMÝTNOUT SE.",
        },
        {
          text: "omyl",
          target: "MYLIT",
          hint: "„omyl“ je chyba, když se někdo mýlí → patří do truhličky MÝLIT SE.",
        },
        {
          text: "neomylný",
          target: "MYLIT",
          hint: "„neomylný“ (kdo se nemýlí) patří do truhličky MÝLIT SE.",
        },
        {
          text: "místo",
          target: "TRAP",
          hint: "Chyták! „místo“ (měkké Í) nesouvisí s mýtem → patří do koše!",
        },
        {
          text: "malina",
          target: "TRAP",
          hint: "Chyták! Sladká „malina“ (měkké I) není vyjmenované slovo → patří do koše!",
        },
        {
          text: "milovat",
          target: "TRAP",
          hint: "Chyták! „milovat“ (měkké I) nesouvisí se slovem mýlit se → patří do koše!",
        },
        {
          text: "komín",
          target: "TRAP",
          hint: "Chyták! „komín“ (měkké Í) nepatří do žádné z truhliček → hoď ho do koše!",
        },
      ],
    },
  ];

  rounds.forEach((r) => r.words.sort(() => Math.random() - 0.5));

  let roundIdx = 0;
  let trapItems = [];
  let selectedWordIdx = null;

  function updateHint() {
    const r = rounds[roundIdx];
    const nextWord = r.words.find((w) => !w.done);
    if (nextWord) {
      state.currentHint = `Kartička „${nextWord.text}“: ${nextWord.hint}`;
    }
  }

  function handlePlace(wordIdx, targetId) {
    const r = rounds[roundIdx];
    const word = r.words[wordIdx];
    if (!word || word.done) return;

    if (word.target === targetId) {
      word.done = true;
      selectedWordIdx = null;
      if (targetId === "TRAP") {
        trapItems.push(word.text);
      } else {
        const chest = r.chests.find((c) => c.id === targetId);
        if (chest) chest.items.push(word.text);
      }
      document.getElementById("station-feedback").classList.add("hidden");
      playSuccess();

      if (r.words.every((w) => w.done)) {
        roundIdx++;
        if (roundIdx < rounds.length) {
          trapItems = [];
          draw();
          showFeedback(
            "Skvěle! První pětice truhliček je hotová. Teď druhá pětice slov po M!",
            true,
          );
        } else {
          drawFinished();
          completeStation(2);
        }
      } else {
        draw();
      }
    } else {
      recordMistake(
        "2. Mývalova komůrka",
        `slovo „${word.text}“ nepatří do zvolené truhličky`,
      );
      playError();
      if (word.target === "TRAP") {
        showFeedback(
          `Pozor! Slovo „${word.text}“ je chyták a nepatří do žádné z 5 truhliček. Hoď ho do koše na chytáky!`,
          false,
        );
      } else {
        showFeedback(
          `Slovo „${word.text}“ do této truhličky nepatří! Zkus jinou truhličku.`,
          false,
        );
      }
    }
  }

  function drawFinished() {
    container.innerHTML = `
      <div class="mirror-sentence-box" style="margin-bottom: 0;">
        <div class="step-counter">Hotovo: 2 / 2 pětice truhliček</div>
        <div>Výborně! Roztřídil jsi všechny kartičky do obou pětic truhliček!</div>
      </div>
    `;
  }

  function draw() {
    const r = rounds[roundIdx];
    updateHint();
    const remaining = r.words.filter((w) => !w.done).length;

    container.innerHTML = `
      <div style="text-align: center; margin-bottom: 8px;">
        <span class="step-counter">Kolo ${roundIdx + 1} / ${rounds.length} (${r.title}) • Zbývá kartiček: ${remaining}</span>
      </div>

      <div class="drag-words-pool" id="words-pool">
        ${r.words
          .map((w, i) =>
            w.done
              ? ""
              : `
          <div class="drag-card ${selectedWordIdx === i ? "selected-card" : ""}" draggable="true" data-i="${i}">
            🍃 ${w.text}
          </div>
        `,
          )
          .join("")}
      </div>

      <div class="five-chests-row">
        ${r.chests
          .map(
            (c) => `
          <div class="chest-dropzone chest-mini" data-target="${c.id}">
            <div class="chest-emoji-icon">🧰</div>
            <h4>${c.title}</h4>
            <div class="chest-items">
              ${c.items.map((t) => `<span class="sorted-badge">${t}</span>`).join("")}
            </div>
          </div>
        `,
          )
          .join("")}
      </div>

      <div class="chest-dropzone trap-zone" data-target="TRAP">
        <div class="trap-header">🗑️ <strong>Koš na chytáky (nepříbuzná slova)</strong> – sem odlož slova, která nepatří ani do jedné truhličky</div>
        <div class="chest-items">
          ${trapItems.map((t) => `<span class="trap-badge">${t}</span>`).join("")}
        </div>
      </div>
    `;

    container.querySelectorAll(".drag-card").forEach((card) => {
      const idx = Number(card.dataset.i);

      card.addEventListener("click", () => {
        selectedWordIdx = selectedWordIdx === idx ? null : idx;
        draw();
      });

      card.addEventListener("dragstart", (e) => {
        e.dataTransfer.setData("text/plain", String(idx));
        card.classList.add("dragging");
      });
      card.addEventListener("dragend", () => card.classList.remove("dragging"));

      let activeTouch = false;
      card.addEventListener(
        "touchstart",
        () => {
          activeTouch = true;
          card.classList.add("dragging");
        },
        { passive: true },
      );
      card.addEventListener("touchend", (e) => {
        if (!activeTouch) return;
        activeTouch = false;
        card.classList.remove("dragging");
        const touch = e.changedTouches[0];
        const targetEl = document.elementFromPoint(
          touch.clientX,
          touch.clientY,
        );
        const zone = targetEl ? targetEl.closest(".chest-dropzone") : null;
        if (zone) handlePlace(idx, zone.dataset.target);
      });
    });

    container.querySelectorAll(".chest-dropzone").forEach((zone) => {
      zone.addEventListener("click", () => {
        if (selectedWordIdx !== null) {
          handlePlace(selectedWordIdx, zone.dataset.target);
        }
      });
      zone.addEventListener("dragover", (e) => {
        e.preventDefault();
        zone.classList.add("drag-over");
      });
      zone.addEventListener("dragleave", () =>
        zone.classList.remove("drag-over"),
      );
      zone.addEventListener("drop", (e) => {
        e.preventDefault();
        zone.classList.remove("drag-over");
        const idx = Number(e.dataTransfer.getData("text/plain"));
        handlePlace(idx, zone.dataset.target);
      });
    });
  }

  draw();
}

/* === MINIHRA 3: BLUDIŠTĚ PŘES LESNÍ MÝTINU (10 KROKŮ, PAVUČINA + KROK ZPĚT) === */
function renderMaze(container) {
  const pathCoords = [
    [0, 0], // 0: Start
    [1, 0], // 1
    [2, 0], // 2
    [2, 1], // 3
    [2, 2], // 4
    [1, 2], // 5
    [0, 2], // 6
    [0, 3], // 7
    [1, 3], // 8
    [2, 3], // 9
    [3, 3], // 10: Cíl 🏆
  ];

  const steps = [
    {
      prompt: "1. Vyber pravopisně správnou větu:",
      good: {
        label: "Uprostřed lesa se rozprostírá slunná mýtina.",
        hint: "„mýtina“ je příbuzné ke slovu MÝTIT → píšeme tvrdé Ý.",
      },
      bad: {
        label: "Na konci stezky je malá lesní mítina.",
        hint: "Chyba! Slovo „mýtina“ (od MÝTIT) se píše s tvrdým Ý.",
      },
    },
    {
      prompt: "2. Která věta je napsaná bez chyby?",
      good: {
        label: "Na keři v lese dozrály sladké červené maliny.",
        hint: "„maliny“ není vyjmenované slovo po M → píšeme měkké I.",
      },
      bad: {
        label: "Do košíku jsme nasbírali čerstvé malýny.",
        hint: "Chyba! Slovo „maliny“ není vyjmenované slovo, správně je měkké I.",
      },
    },
    {
      prompt: "3. Kudy vede správná cesta dál?",
      good: {
        label: "Kolem lesní studánky bzučel drobný hmyz.",
        hint: "„hmyz“ je vyjmenované slovo po M → tvrdé Y.",
      },
      bad: {
        label: "Nad loukou poletoval všelijaký hmiz.",
        hint: "Chyba! „hmyz“ je vyjmenované slovo po M, píšeme tvrdé Y.",
      },
    },
    {
      prompt: "4. Pozor na pravopis! Která věta je správně?",
      good: {
        label: "Ze střechy hájenky stoupá bílý kouř z komína.",
        hint: "„komína“ není vyjmenované slovo po M → měkké Í.",
      },
      bad: {
        label: "Vlaštovka usedla na vysoký cihlový komýn.",
        hint: "Chyba! Slovo „komín“ není vyjmenované slovo, píšeme měkké Í.",
      },
    },
    {
      prompt: "5. Jsi v polovině cesty. Vyber správnou větu:",
      good: {
        label: "Po umytí rukou zůstaly v umyvadle bílé mydlinky.",
        hint: "„umytí“ (od MÝT) i „mydlinky“ (od MÝDLO) mají tvrdé Y.",
      },
      bad: {
        label: "Na dlani se mi vytvořily voňavé midlinky.",
        hint: "Chyba! „mydlinky“ jsou od vyjmenovaného slova MÝDLO, píšeme tvrdé Y.",
      },
    },
    {
      prompt: "6. Dávej pozor na i/y. Která věta platí?",
      good: {
        label: "Našli jsme tajné místo pod starým dubem.",
        hint: "„místo“ není vyjmenované slovo po M → měkké Í.",
      },
      bad: {
        label: "Tohle je naše nejoblíbenější mýsto v lese.",
        hint: "Chyba! Slovo „místo“ není vyjmenované slovo po M, píšeme měkké Í.",
      },
    },
    {
      prompt: "7. Který nápis na rozcestníku je správně?",
      good: {
        label: "Auto dostalo na namrzlé silnici nebezpečný smyk.",
        hint: "„smyk“ je vyjmenované slovo po M → tvrdé Y.",
      },
      bad: {
        label: "Sáně dostaly v zatáčce prudký smik.",
        hint: "Chyba! „smyk“ je vyjmenované slovo po M, píšeme tvrdé Y.",
      },
    },
    {
      prompt: "8. Zbývají poslední tři kroky! Vyber správnou větu:",
      good: {
        label: "Z poraněné kůry smrku vytékala lepkavá míza.",
        hint: "„míza“ není vyjmenované slovo po M → měkké Í.",
      },
      bad: {
        label: "Na kmeni stromu se leskla pryskyřičná mýza.",
        hint: "Chyba! Stromová „míza“ není vyjmenované slovo, píšeme měkké Í.",
      },
    },
    {
      prompt: "9. Předposlední krok! Která věta je bez chyby?",
      good: {
        label: "Nezapomeň večer pečlivě zamykat zahradní branku.",
        hint: "„zamykat“ je vyjmenované slovo po M → tvrdé Y.",
      },
      bad: {
        label: "Hajný začal těžkým klíčem zamikat dveře.",
        hint: "Chyba! „zamykat“ je vyjmenované slovo po M, píšeme tvrdé Y.",
      },
    },
    {
      prompt: "10. Poslední krok k bráně! Otevři správnou větu:",
      good: {
        label: "Vítr rozfoukal po louce bílé chmýří pampelišek.",
        hint: "„chmýří“ je vyjmenované slovo po M → tvrdé Ý.",
      },
      bad: {
        label: "Ptáčata v hnízdě mají ještě jemné chmíří.",
        hint: "Chyba! „chmýří“ je vyjmenované slovo po M, píšeme tvrdé Ý.",
      },
    },
  ];

  let stepIdx = 0;
  let hasWeb = false;
  let swapOrder = false;

  function renderSvgMaze(currentStep, showWeb) {
    const cols = 4;
    const rows = 4;
    const cell = 68;
    const pad = 16;
    const w = cols * cell + pad * 2;
    const h = rows * cell + pad * 2;

    const isPath = (c, r) =>
      pathCoords.some(([pc, pr]) => pc === c && pr === r);
    const isVisited = (c, r) =>
      pathCoords
        .slice(0, currentStep + 1)
        .some(([pc, pr]) => pc === c && pr === r);

    let cellsSvg = "";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = pad + c * cell;
        const y = pad + r * cell;
        if (!isPath(c, r)) {
          cellsSvg += `
            <rect x="${x + 2}" y="${y + 2}" width="${cell - 4}" height="${cell - 4}" rx="12"
                  fill="url(#forestWall)" stroke="#1b4332" stroke-width="2.5" />
          `;
        } else {
          const visited = isVisited(c, r);
          cellsSvg += `
            <rect x="${x + 2}" y="${y + 2}" width="${cell - 4}" height="${cell - 4}" rx="12"
                  fill="${visited ? "rgba(254, 243, 199, 0.96)" : "rgba(255, 251, 235, 0.78)"}"
                  stroke="${visited ? "#f59e0b" : "rgba(82, 183, 136, 0.55)"}" stroke-width="${visited ? "2.5" : "1.5"}" />
          `;
        }
      }
    }

    const goalCoord = pathCoords[pathCoords.length - 1];
    const goalX = pad + goalCoord[0] * cell + cell / 2;
    const goalY = pad + goalCoord[1] * cell + cell / 2;

    const curCoord = pathCoords[currentStep];
    const playerX = pad + curCoord[0] * cell + cell / 2;
    const playerY = pad + curCoord[1] * cell + cell / 2;

    return `
      <svg viewBox="0 0 ${w} ${h}" class="maze-svg-board" aria-label="Stezka přes lesní mýtinu">
        <defs>
          <linearGradient id="forestWall" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#2d6a4f" />
            <stop offset="100%" stop-color="#1b4332" />
          </linearGradient>
          <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="#000" flood-opacity="0.35"/>
          </filter>
        </defs>

        <rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="20"
              fill="rgba(19, 34, 23, 0.85)" stroke="#52b788" stroke-width="4" />

        ${cellsSvg}

        <text x="${pad + cell / 2}" y="${pad + 14}" text-anchor="middle" font-size="10" font-weight="800" fill="#1b4332">START</text>

        <g transform="translate(${goalX}, ${goalY})">
          <circle r="22" fill="#fef08a" opacity="0.9" />
          <text y="8" text-anchor="middle" font-size="26">🏆</text>
        </g>

        <g transform="translate(${playerX}, ${playerY})" filter="url(#softShadow)">
          <circle r="23" fill="${showWeb ? "#fee2e2" : "#fffbeb"}" stroke="${showWeb ? "#dc2626" : "#d97706"}" stroke-width="3" />
          <text y="8" text-anchor="middle" font-size="25">${showWeb ? "🕸️" : "🦝"}</text>
        </g>
      </svg>
    `;
  }

  function choose(isGood) {
    const s = steps[stepIdx];
    if (isGood) {
      hasWeb = false;
      document.getElementById("station-feedback").classList.add("hidden");
      playSuccess();
      stepIdx++;
      swapOrder = Math.random() > 0.5;

      if (stepIdx >= steps.length) {
        container.innerHTML = `
          <div class="maze-layout">
            ${renderSvgMaze(steps.length, false)}
            <div class="maze-controls-card">
              <div class="step-counter">Cíl dosažen! 10 / 10 kroků</div>
              <p class="maze-prompt">🦝 Mýval Míša úspěšně přešel celou stezku přes mýtinu!</p>
            </div>
          </div>
        `;
        completeStation(3);
      } else {
        draw();
      }
    } else {
      recordMistake("3. Stezka přes mýtinu", s.bad.hint);
      playError();
      hasWeb = true;
      if (stepIdx > 0) {
        stepIdx--;
      }
      swapOrder = Math.random() > 0.5;
      draw();
      showFeedback(`${s.bad.hint} Mýval se vrací o kámen zpět!`, false);
    }
  }

  function draw() {
    const s = steps[stepIdx];
    state.currentHint = s.good.hint;

    const btnGood = `<button class="maze-sign-btn" onclick="window._mazePick(true)">🪧 ${s.good.label}</button>`;
    const btnBad = `<button class="maze-sign-btn" onclick="window._mazePick(false)">🪧 ${s.bad.label}</button>`;

    container.innerHTML = `
      <div class="maze-layout">
        ${renderSvgMaze(stepIdx, hasWeb)}

        <div class="maze-controls-card">
          <div class="step-counter">Krok ${stepIdx + 1} z ${steps.length}</div>
          <p class="maze-prompt">${s.prompt}</p>
          <div class="maze-signs-col">
            ${swapOrder ? btnBad + btnGood : btnGood + btnBad}
          </div>
        </div>
      </div>
    `;
  }

  window._mazePick = choose;
  draw();
}

/* === MINIHRA 4: ZÁPISNÍK LESNÍHO STRÁŽCE (3 HLÁŠENÍ, OZNAČ 4 CHYBY + ODESLÁNÍ) === */
function renderBook(container) {
  const letters = [
    {
      title: "1. hlášení: Zápis z ranní pochůzky kolem potoka",
      hint: "V 1. zápisu hledej 4 chyby ve vyjmenovaných slovech: zamykat, myslím, hmyz a chmýří (slova mírný, komín a maliny jsou správně!).",
      tokens: [
        { t: "Dnes", err: false },
        { t: "ráno", err: false },
        { t: "jsem", err: false },
        { t: "musel", err: false },
        { t: "zamikat", err: true, fix: "zamykat" },
        { t: "bránu", err: false },
        { t: "u", err: false },
        { t: "potoka.", err: false },
        { t: "Mislim,", err: true, fix: "Myslím," },
        { t: "že", err: false },
        { t: "nad", err: false },
        { t: "vodou", err: false },
        { t: "bzučel", err: false },
        { t: "nějaký", err: false },
        { t: "hmiz.", err: true, fix: "hmyz." },
        { t: "Vál", err: false },
        { t: "mírný", err: false },
        { t: "vítr", err: false },
        { t: "a", err: false },
        { t: "létalo", err: false },
        { t: "bílé", err: false },
        { t: "chmíří", err: true, fix: "chmýří" },
        { t: "z", err: false },
        { t: "pampelišek.", err: false },
      ],
    },
    {
      title: "2. hlášení: Vzkaz od mývala Míši",
      hint: "Ve 2. vzkazu jsou 4 chyby: umýt, mýdlem, myška a mýval (slova miska, míchat a milý jsou napsaná správně!).",
      tokens: [
        { t: "Milý", err: false },
        { t: "kamaráde,", err: false },
        { t: "před", err: false },
        { t: "svačinou", err: false },
        { t: "si", err: false },
        { t: "běž", err: false },
        { t: "umít", err: true, fix: "umýt" },
        { t: "tlapky", err: false },
        { t: "voňavým", err: false },
        { t: "mídlem.", err: true, fix: "mýdlem." },
        { t: "Na", err: false },
        { t: "stole", err: false },
        { t: "stojí", err: false },
        { t: "velká", err: false },
        { t: "miska", err: false },
        { t: "a", err: false },
        { t: "malá", err: false },
        { t: "miška", err: true, fix: "myška" },
        { t: "ti", err: false },
        { t: "pomůže", err: false },
        { t: "míchat", err: false },
        { t: "kaši.", err: false },
        { t: "Tvůj", err: false },
        { t: "míval", err: true, fix: "mýval" },
        { t: "Míša.", err: false },
      ],
    },
    {
      title: "3. hlášení: Zpráva od staré mýtné brány",
      hint: "Ve 3. zprávě najdi 4 chyby: mýtina, mýto, smyk a nemýlí (slova místo, míza a smích jsou správně!).",
      tokens: [
        { t: "Za", err: false },
        { t: "kopcem", err: false },
        { t: "začíná", err: false },
        { t: "široká", err: false },
        { t: "lesní", err: false },
        { t: "mítina.", err: true, fix: "mýtina." },
        { t: "Na", err: false },
        { t: "tomto", err: false },
        { t: "místě", err: false },
        { t: "se", err: false },
        { t: "dříve", err: false },
        { t: "platilo", err: false },
        { t: "míto.", err: true, fix: "mýto." },
        { t: "Na", err: false },
        { t: "cestě", err: false },
        { t: "pokryté", err: false },
        { t: "mízou", err: false },
        { t: "dostal", err: false },
        { t: "vozík", err: false },
        { t: "smik,", err: true, fix: "smyk," },
        { t: "ale", err: false },
        { t: "vše", err: false },
        { t: "skončilo", err: false },
        { t: "smíchem.", err: false },
        { t: "Hajný", err: false },
        { t: "se", err: false },
        { t: "nikdy", err: false },
        { t: "nemílí.", err: true, fix: "nemýlí." },
      ],
    },
  ];

  let letterIdx = 0;
  let selected = new Set();
  let evaluated = false;

  function toggleWord(idx) {
    if (evaluated) return;
    document.getElementById("station-feedback").classList.add("hidden");

    if (selected.has(idx)) {
      selected.delete(idx);
    } else {
      if (selected.size >= 4) {
        showFeedback(
          "Už máš označená 4 slova! Pokud chceš vybrat jiné, nejprve jedno z nich odklikni.",
          false,
        );
        return;
      }
      selected.add(idx);
    }
    draw();
  }

  function submitLetter() {
    if (evaluated) return;
    if (selected.size < 4) {
      showFeedback(
        `Označil jsi zatím jen ${selected.size} ze 4 slov. Najdi všechna 4 chybná slova!`,
        false,
      );
      return;
    }

    const cur = letters[letterIdx];
    let correctCount = 0;
    selected.forEach((idx) => {
      if (cur.tokens[idx].err) correctCount++;
    });

    if (correctCount === 4) {
      evaluated = true;
      playSuccess();
      draw();
      if (letterIdx < letters.length - 1) {
        showFeedback(
          "Výborně! Našel a opravil jsi všechny 4 chyby v zápisníku!",
          true,
        );
      } else {
        completeStation(4);
      }
    } else {
      recordMistake(
        "4. Zápisník strážce",
        `v textu „${cur.title}“ se nepodařilo napoprvé označit všechny 4 chyby`,
      );
      playError();
      evaluated = true;
      draw();
      showFeedback(
        `Správně jsi našel ${correctCount} ze 4 chyb (červeně jsou označené omyly). Zkus si zápis opravit znovu!`,
        false,
      );
    }
  }

  function retryLetter() {
    selected.clear();
    evaluated = false;
    document.getElementById("station-feedback").classList.add("hidden");
    draw();
  }

  function nextLetter() {
    letterIdx++;
    selected.clear();
    evaluated = false;
    document.getElementById("station-feedback").classList.add("hidden");
    draw();
  }

  function draw() {
    const cur = letters[letterIdx];
    state.currentHint = cur.hint;

    const allCorrect =
      evaluated &&
      [...selected].every((idx) => cur.tokens[idx].err) &&
      selected.size === 4;

    const wordsHtml = cur.tokens
      .map((tok, idx) => {
        const isSel = selected.has(idx);
        let cls = "book-word";
        let displayText = tok.t;

        if (!evaluated) {
          if (isSel) cls += " book-word-selected";
        } else {
          if (isSel && tok.err) {
            cls += " found-error";
            displayText = tok.fix;
          } else if (isSel && !tok.err) {
            cls += " book-word-wrong";
          }
        }

        return `<span class="${cls}" onclick="window._bookToggle(${idx})">${displayText}</span>`;
      })
      .join(" ");

    let actionBtnHtml = "";
    if (!evaluated) {
      actionBtnHtml = `
        <button class="btn-primary" onclick="window._bookSubmit()">
          ✉️ Odeslat a zkontrolovat zápis (${selected.size}/4)
        </button>
      `;
    } else if (allCorrect && letterIdx < letters.length - 1) {
      actionBtnHtml = `
        <button class="btn-primary" onclick="window._bookNext()">
          Další zápis (${letterIdx + 2}/${letters.length}) ➡
        </button>
      `;
    } else if (!allCorrect) {
      actionBtnHtml = `
        <button class="btn-primary" onclick="window._bookRetry()">
          🔄 Opravit výběr v tomto zápisu
        </button>
      `;
    }

    container.innerHTML = `
      <div style="text-align: center; margin-bottom: 10px;">
        <span class="step-counter">Zápis ${letterIdx + 1} z ${letters.length}: ${cur.title} • Označeno: ${selected.size} / 4 slov</span>
      </div>

      <div class="book-page">
        ${wordsHtml}
      </div>

      <div style="text-align: center; margin-top: 14px;">
        ${actionBtnHtml}
      </div>
    `;
  }

  window._bookToggle = toggleWord;
  window._bookSubmit = submitLetter;
  window._bookRetry = retryLetter;
  window._bookNext = nextLetter;
  draw();
}

/* === MINIHRA 5: LESNÍ HÁDANKY U STARÉHO PAŘEZU (ROVNORAMENNÁ VÁHA) === */
function renderScale(container) {
  const riddles = [
    {
      question:
        "1. hádanka: Jak se říká jemnému, lehounkému peříčku nebo bílým chomáčkům pampelišky?",
      options: [
        {
          text: "chmýří",
          ok: true,
          explain:
            "Správně! „chmýří“ je vyjmenované slovo po M, proto píšeme tvrdé Ý.",
        },
        {
          text: "chmíří",
          ok: false,
          hint: "Pozor! Slovo „chmýří“ patří mezi vyjmenovaná slova po M → patří tam tvrdé Ý.",
        },
        {
          text: "míza",
          ok: false,
          hint: "„míza“ je šťáva uvnitř stromu, ne lehké chomáčky pampelišky.",
        },
      ],
    },
    {
      question:
        "2. hádanka: Jak se nazýval poplatek, který se dříve platil za průjezd přes most nebo bránu?",
      options: [
        {
          text: "mýto",
          ok: true,
          explain:
            "Výborně! „mýto“ je vyjmenované slovo po M, píšeme v něm tvrdé Ý.",
        },
        {
          text: "míto",
          ok: false,
          hint: "„mýto“ patří mezi vyjmenovaná slova po M → píšeme tvrdé Ý.",
        },
        {
          text: "místo",
          ok: false,
          hint: "„místo“ označuje polohu nebo prostor, ne poplatek za průjezd.",
        },
      ],
    },
    {
      question:
        "3. hádanka: Jakým slovem označíme kácení stromů v lese, po kterém vznikne volná mýtina?",
      options: [
        {
          text: "mýtit",
          ok: true,
          explain:
            "Skvěle! „mýtit“ (kácet les) je vyjmenované slovo po M → píšeme tvrdé Ý.",
        },
        {
          text: "mítit",
          ok: false,
          hint: "Slovo „mýtit“ je vyjmenované slovo po M → patří tam tvrdé Ý.",
        },
        {
          text: "míchat",
          ok: false,
          hint: "„míchat“ znamená promíchávat, ne kácet stromy.",
        },
      ],
    },
    {
      question:
        "4. hádanka: Jak řekneme, když se někdo náhodou a nečekaně objeví na nějakém místě?",
      options: [
        {
          text: "nachomýtnout se",
          ok: true,
          explain:
            "Přesně tak! „nachomýtnout se“ je vyjmenované slovo po M → píšeme tvrdé Ý.",
        },
        {
          text: "nachomítnout se",
          ok: false,
          hint: "Slovo „nachomýtnout se“ patří mezi vyjmenovaná slova po M → píšeme tvrdé Ý.",
        },
        {
          text: "namydlit se",
          ok: false,
          hint: "„namydlit se“ znamená umýt se mýdlem, ne náhodou se někde objevit.",
        },
      ],
    },
    {
      question:
        "5. hádanka: Jak jedním slovem nazveme nebezpečné uklouznutí kol auta nebo saní na ledu?",
      options: [
        {
          text: "smyk",
          ok: true,
          explain:
            "Paráda! „smyk“ je vyjmenované slovo po M → píšeme v něm tvrdé Y.",
        },
        {
          text: "smik",
          ok: false,
          hint: "Slovo „smyk“ je vyjmenované slovo po M → patří tam tvrdé Y.",
        },
        {
          text: "smích",
          ok: false,
          hint: "„smích“ je projev radosti, ne uklouznutí na cestě.",
        },
      ],
    },
  ];

  riddles.forEach((r) => r.options.sort(() => Math.random() - 0.5));

  let idx = 0;
  let balanced = false;
  let tiltAngle = -12;
  let pickedWord = "???";
  let lastExplanation = "";

  function renderSvgScale(angle, isBalanced, leftWord, rightWord) {
    return `
      <svg viewBox="0 0 560 250" class="modern-scale-svg" aria-label="Rovnoramenná lesní váha">
        <defs>
          <linearGradient id="brassGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fde68a" />
            <stop offset="45%" stop-color="#d97706" />
            <stop offset="100%" stop-color="#78350f" />
          </linearGradient>
          <linearGradient id="woodBase" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2d6a4f" />
            <stop offset="100%" stop-color="#1b4332" />
          </linearGradient>
          <radialGradient id="flourSack" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="70%" stop-color="#fef3c7" />
            <stop offset="100%" stop-color="#e7d3a8" />
          </radialGradient>
          <filter id="scaleShadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000" flood-opacity="0.35"/>
          </filter>
        </defs>

        <!-- Podstavec váhy -->
        <rect x="165" y="214" width="230" height="22" rx="11" fill="url(#woodBase)" stroke="#fbbf24" stroke-width="2" filter="url(#scaleShadow)" />
        <rect x="200" y="202" width="160" height="14" rx="7" fill="url(#brassGrad)" />

        <!-- Středový sloup -->
        <rect x="271" y="54" width="18" height="150" rx="8" fill="url(#brassGrad)" stroke="#78350f" stroke-width="1.5" />
        <circle cx="280" cy="46" r="14" fill="url(#brassGrad)" stroke="#fef3c7" stroke-width="2" />

        <!-- Ukazatel rovnováhy -->
        <polygon points="280,22 273,34 287,34" fill="${isBalanced ? "#22c55e" : "#f59e0b"}" />

        <!-- Otočné rameno váhy -->
        <g transform="translate(280, 68) rotate(${angle})" style="transition: transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1);">
          <rect x="-185" y="-6" width="370" height="12" rx="6" fill="url(#brassGrad)" stroke="#78350f" stroke-width="1.5" />
          <circle cx="0" cy="0" r="11" fill="#fef3c7" stroke="#b45309" stroke-width="3" />

          <!-- LEVÁ MISKA -->
          <g transform="translate(-165, 0) rotate(${-angle})" style="transition: transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1);">
            <line x1="0" y1="0" x2="-48" y2="78" stroke="#d97706" stroke-width="2.5" />
            <line x1="0" y1="0" x2="48" y2="78" stroke="#d97706" stroke-width="2.5" />
            <line x1="0" y1="0" x2="0" y2="78" stroke="#f59e0b" stroke-width="2" stroke-dasharray="3 3" />

            <path d="M-36,76 C-44,44 -26,24 -12,24 L12,24 C26,24 44,44 36,76 Z" fill="url(#flourSack)" stroke="#b45309" stroke-width="2" filter="url(#scaleShadow)" />
            <path d="M-14,24 L-20,13 L0,18 L20,13 L14,24 Z" fill="#fef3c7" stroke="#b45309" stroke-width="1.5" />
            <rect x="-15" y="22" width="30" height="5" rx="2.5" fill="#dc2626" />
            <text y="53" text-anchor="middle" font-size="13" font-weight="900" fill="#78350f">${leftWord}</text>

            <path d="M-56,78 Q0,96 56,78 Z" fill="url(#brassGrad)" stroke="#78350f" stroke-width="1.5" />
          </g>

          <!-- PRAVÁ MISKA -->
          <g transform="translate(165, 0) rotate(${-angle})" style="transition: transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1);">
            <line x1="0" y1="0" x2="-48" y2="78" stroke="#d97706" stroke-width="2.5" />
            <line x1="0" y1="0" x2="48" y2="78" stroke="#d97706" stroke-width="2.5" />
            <line x1="0" y1="0" x2="0" y2="78" stroke="#f59e0b" stroke-width="2" stroke-dasharray="3 3" />

            ${
              rightWord !== "???"
                ? `
              <path d="M-46,76 C-54,44 -34,24 -14,24 L14,24 C34,24 54,44 46,76 Z" fill="url(#flourSack)" stroke="${isBalanced ? "#16a34a" : "#dc2626"}" stroke-width="2.5" filter="url(#scaleShadow)" />
              <path d="M-14,24 L-20,13 L0,18 L20,13 L14,24 Z" fill="#fef3c7" stroke="#b45309" stroke-width="1.5" />
              <rect x="-15" y="22" width="30" height="5" rx="2.5" fill="${isBalanced ? "#16a34a" : "#dc2626"}" />
              <text y="53" text-anchor="middle" font-size="11.5" font-weight="900" fill="${isBalanced ? "#14532d" : "#7f1d1d"}">${rightWord}</text>
            `
                : `
              <text y="64" text-anchor="middle" font-size="14" font-weight="800" fill="rgba(254,243,199,0.85)">Prázdná miska</text>
            `
            }

            <path d="M-56,78 Q0,96 56,78 Z" fill="url(#brassGrad)" stroke="#78350f" stroke-width="1.5" />
          </g>
        </g>
      </svg>
    `;
  }

  function pickSack(optIdx) {
    if (balanced) return;
    const r = riddles[idx];
    const opt = r.options[optIdx];
    pickedWord = opt.text;

    if (opt.ok) {
      tiltAngle = 0;
      balanced = true;
      lastExplanation = opt.explain;
      document.getElementById("station-feedback").classList.add("hidden");
      playSuccess();
      draw();

      if (idx === riddles.length - 1) {
        completeStation(5);
      }
    } else {
      tiltAngle = 11;
      recordMistake("5. Hádanky u pařezu", opt.hint);
      playError();
      draw();
      showFeedback(opt.hint, false);
    }
  }

  function nextRiddle() {
    idx++;
    balanced = false;
    tiltAngle = -12;
    pickedWord = "???";
    lastExplanation = "";
    document.getElementById("station-feedback").classList.add("hidden");
    draw();
  }

  function draw() {
    const r = riddles[idx];
    state.currentHint = `Nápověda k ${idx + 1}. hádance: ${r.options.find((o) => o.ok).explain}`;

    container.innerHTML = `
      <div class="scale-arena">
        <div class="scale-riddle-card">
          <div class="step-counter">Hádanka ${idx + 1} z ${riddles.length} ${balanced ? "• ⚖️ VYVÁŽENO!" : ""}</div>
          <p class="scale-riddle-text">${r.question}</p>
        </div>

        ${renderSvgScale(tiltAngle, balanced, `Hádanka ${idx + 1}`, pickedWord)}

        ${
          balanced
            ? `
          <div class="scale-answer-panel">
            <div class="scale-answer-msg">✅ ${lastExplanation}</div>
            ${
              idx < riddles.length - 1
                ? `
              <button class="btn-primary" onclick="window._scaleNext()">
                Další hádanka (${idx + 2}/${riddles.length}) ➡
              </button>
            `
                : ""
            }
          </div>
        `
            : `
          <div class="scale-sacks-row">
            ${r.options
              .map(
                (o, i) => `
              <button class="flour-sack-btn" onclick="window._scalePick(${i})">
                <span class="sack-icon">🌰</span>
                <span class="sack-label">${o.text}</span>
              </button>
            `,
              )
              .join("")}
          </div>
        `
        }
      </div>
    `;
  }

  window._scalePick = pickSack;
  window._scaleNext = nextRiddle;
  draw();
}

/* === FINÁLNÍ BRÁNA SE ZÁMKEM === */
function openChestModal() {
 /* const doneCount = Object.values(state.completed).filter(Boolean).length;
  if (doneCount < 5) {
    playError();
    state.currentHint = `Brána je ještě zamčená! Splň nejdříve všech 5 stanovišť (máš ${doneCount} z 5).`;
    const hintEl = document.getElementById("guide-hint");
    const bubble = document.getElementById("guide-bubble");
    if (hintEl) hintEl.textContent = state.currentHint;
    if (bubble) bubble.classList.remove("hidden");
    return;
  } 
    */

  const errEl = document.getElementById("chest-error");
  const inputEl = document.getElementById("final-code-input");
  const modalEl = document.getElementById("modal-chest");

  if (errEl) errEl.classList.add("hidden");
  if (inputEl) {
    inputEl.value = "";
    setTimeout(() => inputEl.focus(), 100);
  }
  if (modalEl) modalEl.classList.remove("hidden");
}

function closeChestModal() {
  document.getElementById("modal-chest").classList.add("hidden");
}

function checkChestCode() {
  const val = document.getElementById("final-code-input").value.trim();
  if (val === FINAL_CODE) {
    closeChestModal();
    showVictory();
  } else {
    state.mistakes++;
    playError();
    document.getElementById("chest-error").classList.remove("hidden");
  }
}

document
  .getElementById("final-code-input")
  ?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") checkChestCode();
  });

/* === VÍTĚZSTVÍ A ODESLÁNÍ VÝSLEDKŮ === */
function sendResultsToGoogleSheet() {
  if (!GOOGLE_SHEET_URL) return;
  fetch(GOOGLE_SHEET_URL, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      date: new Date().toISOString(),
      name: state.playerName,
      classCode: state.classCode || "Volná hra",
      mistakesCount: state.mistakes,
      mistakes: state.mistakeDetails.join(" | "),
    }),
  }).catch(() => {});
}

function showVictory() {
  const guideWidget = document.getElementById("guide-widget");
  if (guideWidget) guideWidget.classList.add("hidden");
  document.getElementById("screen-map").classList.add("hidden");
  document.getElementById("top-bar").classList.add("hidden");
  document.getElementById("screen-victory").classList.remove("hidden");
  document.getElementById("diploma-name").textContent = state.playerName;
  document.getElementById("diploma-stats").textContent =
    state.mistakes === 0
      ? "🌟 Perfektní výkon bez jediné chyby!"
      : `Celkem opravených zádrhelů po cestě: ${state.mistakes}`;
  playSuccess();
  sendResultsToGoogleSheet();
}

function toggleGuideHint() {
  const bubble = document.getElementById("guide-bubble");
  const hintEl = document.getElementById("guide-hint");
  if (!bubble) return;
  if (hintEl && state && state.currentHint) {
    hintEl.textContent = state.currentHint;
  }
  bubble.classList.toggle("hidden");
}

/* === ZAVŘENÍ BUBLINY PRŮVODCE KLIKNUTÍM MIMO === */
document.addEventListener("click", (e) => {
  const widget = document.getElementById("guide-widget");
  const bubble = document.getElementById("guide-bubble");
  if (!widget || !bubble || bubble.classList.contains("hidden")) return;

  if (!widget.contains(e.target)) {
    bubble.classList.add("hidden");
  }
});