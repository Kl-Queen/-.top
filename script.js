const titlePool = ["叶致富音MAD馆", "音MAD致富叶馆"];
const audioExtensions = [".mp3", ".wav", ".ogg", ".m4a", ".flac", ".aac"];

const state = {
  tracks: [],
  current: -1,
  isSeeking: false,
};

const els = {
  body: document.body,
  title: document.querySelector("#site-title"),
  shuffleTitle: document.querySelector("#shuffle-title"),
  folderInput: document.querySelector("#folder-input"),
  reloadList: document.querySelector("#reload-list"),
  playlist: document.querySelector("#playlist"),
  trackCount: document.querySelector("#track-count"),
  emptyState: document.querySelector("#empty-state"),
  audio: document.querySelector("#audio"),
  playToggle: document.querySelector("#play-toggle"),
  mainPlay: document.querySelector("#main-play"),
  prev: document.querySelector("#prev"),
  next: document.querySelector("#next"),
  shuffle: document.querySelector("#shuffle"),
  seek: document.querySelector("#seek"),
  currentTime: document.querySelector("#current-time"),
  duration: document.querySelector("#duration"),
  volume: document.querySelector("#volume"),
  autoplayNext: document.querySelector("#autoplay-next"),
  trackTitle: document.querySelector("#track-title"),
  trackSubtitle: document.querySelector("#track-subtitle"),
  recordMark: document.querySelector("#record-mark"),
};

function pickTitle() {
  const next = titlePool[Math.floor(Math.random() * titlePool.length)];
  els.title.textContent = next;
  document.title = next;
}

function cleanName(name) {
  return name
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isAudioFile(name) {
  const lower = name.toLowerCase();
  return audioExtensions.some((extension) => lower.endsWith(extension));
}

function formatTime(value) {
  if (!Number.isFinite(value)) return "0:00";
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function renderPlaylist() {
  els.playlist.innerHTML = "";
  els.trackCount.textContent = state.tracks.length.toString();
  els.emptyState.hidden = state.tracks.length > 0;

  state.tracks.forEach((track, index) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.className = `track${index === state.current ? " active" : ""}`;
    button.type = "button";
    button.innerHTML = `<strong>${track.title}</strong><span>${track.sourceLabel}</span>`;
    button.addEventListener("click", () => loadTrack(index, true));
    item.append(button);
    els.playlist.append(item);
  });
}

function loadTrack(index, shouldPlay = false) {
  if (!state.tracks[index]) return;
  state.current = index;
  const track = state.tracks[index];
  els.audio.src = track.url;
  els.trackTitle.textContent = track.title;
  els.trackSubtitle.textContent = track.sourceLabel;
  els.seek.value = "0";
  renderPlaylist();

  if (shouldPlay) {
    els.audio.play().catch(() => {
      els.trackSubtitle.textContent = "浏览器需要你再点一次播放。";
    });
  }
}

function setTracks(tracks) {
  state.tracks = tracks;
  state.current = tracks.length ? 0 : -1;
  renderPlaylist();
  if (tracks.length) {
    loadTrack(0, false);
  } else {
    els.audio.removeAttribute("src");
    els.trackTitle.textContent = "等待载入歌曲";
    els.trackSubtitle.textContent = "支持 mp3、wav、ogg、m4a、flac、aac。";
  }
}

async function loadManifest() {
  try {
    const response = await fetch("./Music/playlist.json", { cache: "no-store" });
    if (!response.ok) throw new Error("playlist not found");
    const list = await response.json();
    const tracks = list
      .filter((entry) => entry && entry.file && isAudioFile(entry.file))
      .map((entry) => ({
        title: entry.title || cleanName(entry.file),
        sourceLabel: "Music/" + entry.file,
        url: "./Music/" + encodeURIComponent(entry.file),
      }));
    setTracks(tracks);
  } catch {
    setTracks([]);
  }
}

function loadFolder(files) {
  const tracks = Array.from(files)
    .filter((file) => isAudioFile(file.name))
    .sort((a, b) => a.name.localeCompare(b.name, "zh-CN"))
    .map((file) => ({
      title: cleanName(file.name),
      sourceLabel: file.webkitRelativePath || file.name,
      url: URL.createObjectURL(file),
    }));
  setTracks(tracks);
}

function playCurrent() {
  if (state.current === -1 && state.tracks.length) {
    loadTrack(0);
  }
  els.audio.play();
}

function togglePlayback() {
  if (els.audio.paused) {
    playCurrent();
  } else {
    els.audio.pause();
  }
}

function moveTrack(step, shouldPlay = true) {
  if (!state.tracks.length) return;
  const nextIndex = (state.current + step + state.tracks.length) % state.tracks.length;
  loadTrack(nextIndex, shouldPlay);
}

function shuffleTrack() {
  if (state.tracks.length < 2) return;
  let nextIndex = state.current;
  while (nextIndex === state.current) {
    nextIndex = Math.floor(Math.random() * state.tracks.length);
  }
  loadTrack(nextIndex, true);
}

els.shuffleTitle.addEventListener("click", pickTitle);
els.reloadList.addEventListener("click", loadManifest);
els.folderInput.addEventListener("change", (event) => loadFolder(event.target.files));
els.playToggle.addEventListener("click", togglePlayback);
els.mainPlay.addEventListener("click", togglePlayback);
els.prev.addEventListener("click", () => moveTrack(-1));
els.next.addEventListener("click", () => moveTrack(1));
els.shuffle.addEventListener("click", shuffleTrack);

els.volume.addEventListener("input", () => {
  els.audio.volume = Number(els.volume.value);
});

els.seek.addEventListener("input", () => {
  state.isSeeking = true;
});

els.seek.addEventListener("change", () => {
  if (Number.isFinite(els.audio.duration)) {
    els.audio.currentTime = (Number(els.seek.value) / 1000) * els.audio.duration;
  }
  state.isSeeking = false;
});

els.audio.addEventListener("play", () => {
  els.body.classList.add("playing");
  els.mainPlay.textContent = "⏸";
  els.mainPlay.title = "暂停";
  els.recordMark.textContent = "ON";
});

els.audio.addEventListener("pause", () => {
  els.body.classList.remove("playing");
  els.mainPlay.textContent = "▶";
  els.mainPlay.title = "播放";
  els.recordMark.textContent = "PLAY";
});

els.audio.addEventListener("loadedmetadata", () => {
  els.duration.textContent = formatTime(els.audio.duration);
});

els.audio.addEventListener("timeupdate", () => {
  els.currentTime.textContent = formatTime(els.audio.currentTime);
  if (!state.isSeeking && Number.isFinite(els.audio.duration) && els.audio.duration > 0) {
    els.seek.value = Math.round((els.audio.currentTime / els.audio.duration) * 1000).toString();
  }
});

els.audio.addEventListener("ended", () => {
  if (els.autoplayNext.checked) {
    moveTrack(1, true);
  }
});

document.querySelectorAll(".visualizer span").forEach((bar, index) => {
  bar.style.setProperty("--lift", `${18 + ((index * 17) % 64)}%`);
});

els.audio.volume = Number(els.volume.value);
pickTitle();
loadManifest();
