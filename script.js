const BOARD_SIZE = 24;
const audioExtensions = [".mp3", ".wav", ".ogg", ".m4a", ".flac", ".aac"];
const videoExtensions = [".mp4", ".webm", ".mov", ".m4v"];
const imageExtensions = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif"];

const state = {
  position: 0,
  eventCount: 0,
  rolling: false,
  assets: {
    audio: [],
    video: [],
    image: [],
  },
};

const els = {
  board: document.querySelector("#board"),
  dice: document.querySelector("#dice"),
  rollButton: document.querySelector("#roll-button"),
  resetButton: document.querySelector("#reset-button"),
  positionLabel: document.querySelector("#position-label"),
  diceLabel: document.querySelector("#dice-label"),
  eventCount: document.querySelector("#event-count"),
  folderInput: document.querySelector("#folder-input"),
  audioCount: document.querySelector("#audio-count"),
  videoCount: document.querySelector("#video-count"),
  imageCount: document.querySelector("#image-count"),
  eventLog: document.querySelector("#event-log"),
  modal: document.querySelector("#event-modal"),
  eventType: document.querySelector("#event-type"),
  eventTitle: document.querySelector("#event-title"),
  eventStage: document.querySelector("#event-stage"),
  closeEvent: document.querySelector("#close-event"),
};

function extensionOf(name) {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot).toLowerCase();
}

function cleanName(name) {
  return name
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function detectType(name) {
  const extension = extensionOf(name);
  if (audioExtensions.includes(extension)) return "audio";
  if (videoExtensions.includes(extension)) return "video";
  if (imageExtensions.includes(extension)) return "image";
  return "";
}

function typeLabel(type) {
  return {
    audio: "音乐事件",
    video: "视频事件",
    image: "图片事件",
    fallback: "空格事件",
  }[type];
}

function typeIcon(type) {
  return {
    audio: "♪",
    video: "▶",
    image: "▧",
    fallback: "?",
  }[type];
}

function buildBoard() {
  els.board.innerHTML = "";

  for (let index = 0; index < BOARD_SIZE; index += 1) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.dataset.index = index.toString();
    cell.innerHTML = `
      <span class="cell-number">${String(index + 1).padStart(2, "0")}</span>
      <span class="cell-event">${typeIcon(["audio", "video", "image"][index % 3])}</span>
    `;
    els.board.append(cell);
  }
}

function renderBoard() {
  document.querySelectorAll(".cell").forEach((cell) => {
    const isActive = Number(cell.dataset.index) === state.position;
    cell.classList.toggle("active", isActive);
    const existingPiece = cell.querySelector(".piece");
    if (existingPiece) existingPiece.remove();
    if (isActive) {
      const piece = document.createElement("span");
      piece.className = "piece";
      piece.setAttribute("aria-label", "当前位置");
      cell.append(piece);
    }
  });

  els.positionLabel.textContent = (state.position + 1).toString();
  els.eventCount.textContent = state.eventCount.toString();
}

function updateAssetCounts() {
  els.audioCount.textContent = state.assets.audio.length.toString();
  els.videoCount.textContent = state.assets.video.length.toString();
  els.imageCount.textContent = state.assets.image.length.toString();
}

function setAssets(nextAssets) {
  state.assets = {
    audio: nextAssets.audio || [],
    video: nextAssets.video || [],
    image: nextAssets.image || [],
  };
  updateAssetCounts();
}

async function loadManifest() {
  try {
    const response = await fetch("./media.json", { cache: "no-store" });
    if (!response.ok) throw new Error("media.json not found");
    const manifest = await response.json();
    setAssets({
      audio: (manifest.audio || []).map((item) => ({
        title: item.title || cleanName(item.file),
        url: item.url || `./Music/${encodeURIComponent(item.file)}`,
      })),
      video: (manifest.video || []).map((item) => ({
        title: item.title || cleanName(item.file),
        url: item.url || `./Videos/${encodeURIComponent(item.file)}`,
      })),
      image: (manifest.image || []).map((item) => ({
        title: item.title || cleanName(item.file),
        url: item.url || `./Images/${encodeURIComponent(item.file)}`,
      })),
    });
  } catch {
    setAssets({ audio: [], video: [], image: [] });
  }
}

function loadFolder(files) {
  const nextAssets = { audio: [], video: [], image: [] };

  Array.from(files).forEach((file) => {
    const type = detectType(file.name);
    if (!type) return;
    nextAssets[type].push({
      title: cleanName(file.name),
      url: URL.createObjectURL(file),
    });
  });

  Object.keys(nextAssets).forEach((type) => {
    nextAssets[type].sort((a, b) => a.title.localeCompare(b.title, "zh-CN"));
  });

  setAssets(nextAssets);
}

function availableTypes() {
  return ["audio", "video", "image"].filter((type) => state.assets[type].length > 0);
}

function pickEvent() {
  const types = availableTypes();
  if (!types.length) return { type: "fallback", asset: null };

  const cellBias = ["audio", "video", "image"][state.position % 3];
  const type = state.assets[cellBias].length && Math.random() < 0.55 ? cellBias : randomItem(types);
  return { type, asset: randomItem(state.assets[type]) };
}

function stopCurrentMedia() {
  els.eventStage.querySelectorAll("audio, video").forEach((media) => {
    media.pause();
    media.removeAttribute("src");
    media.load();
  });
}

function openEvent(event) {
  stopCurrentMedia();
  els.eventStage.innerHTML = "";
  els.eventType.textContent = typeLabel(event.type);

  if (!event.asset) {
    els.eventTitle.textContent = `第 ${state.position + 1} 格`;
    els.eventStage.innerHTML = `
      <div class="fallback-event">
        <div>
          <strong>空格</strong>
          <span>素材库还没有可播放内容。把音乐放到 Music，视频放到 Videos，图片放到 Images，再更新 media.json。</span>
        </div>
      </div>
    `;
  } else {
    els.eventTitle.textContent = event.asset.title;
    if (event.type === "audio") {
      const audio = document.createElement("audio");
      audio.controls = true;
      audio.autoplay = true;
      audio.src = event.asset.url;
      els.eventStage.append(audio);
    }

    if (event.type === "video") {
      const video = document.createElement("video");
      video.controls = true;
      video.autoplay = true;
      video.src = event.asset.url;
      els.eventStage.append(video);
    }

    if (event.type === "image") {
      const image = document.createElement("img");
      image.src = event.asset.url;
      image.alt = event.asset.title;
      els.eventStage.append(image);
    }
  }

  els.modal.hidden = false;
}

function logEvent(diceValue, event) {
  state.eventCount += 1;
  const item = document.createElement("li");
  const title = event.asset ? event.asset.title : "没有可用素材";
  item.textContent = `掷出 ${diceValue}，到达第 ${state.position + 1} 格：${typeLabel(event.type)} - ${title}`;
  els.eventLog.prepend(item);

  while (els.eventLog.children.length > 8) {
    els.eventLog.lastElementChild.remove();
  }
}

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function rollDice() {
  if (state.rolling) return;
  state.rolling = true;
  els.rollButton.disabled = true;
  els.dice.classList.add("rolling");

  for (let index = 0; index < 8; index += 1) {
    els.dice.textContent = (Math.floor(Math.random() * 6) + 1).toString();
    await wait(55);
  }

  const diceValue = Math.floor(Math.random() * 6) + 1;
  els.dice.textContent = diceValue.toString();
  els.diceLabel.textContent = diceValue.toString();
  els.dice.classList.remove("rolling");

  for (let step = 0; step < diceValue; step += 1) {
    state.position = (state.position + 1) % BOARD_SIZE;
    renderBoard();
    await wait(170);
  }

  const event = pickEvent();
  logEvent(diceValue, event);
  renderBoard();
  await wait(180);
  openEvent(event);

  state.rolling = false;
  els.rollButton.disabled = false;
}

function resetGame() {
  stopCurrentMedia();
  state.position = 0;
  state.eventCount = 0;
  els.dice.textContent = "?";
  els.diceLabel.textContent = "-";
  els.eventLog.innerHTML = "";
  els.modal.hidden = true;
  renderBoard();
}

els.rollButton.addEventListener("click", rollDice);
els.resetButton.addEventListener("click", resetGame);
els.folderInput.addEventListener("change", (event) => loadFolder(event.target.files));
els.closeEvent.addEventListener("click", () => {
  stopCurrentMedia();
  els.modal.hidden = true;
});
els.modal.addEventListener("click", (event) => {
  if (event.target === els.modal) {
    stopCurrentMedia();
    els.modal.hidden = true;
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !els.modal.hidden) {
    stopCurrentMedia();
    els.modal.hidden = true;
  }
  if (event.code === "Space" && els.modal.hidden) {
    event.preventDefault();
    rollDice();
  }
});

buildBoard();
renderBoard();
loadManifest();
