const WORKER_URL = "https://SEU-WORKER.workers.dev";
const MUSIC_SRC = "./assets/audio/bg-music.mp3";
const FALLBACK_AVATAR = "./assets/img/loading-roblox.png";
const FALLBACK_CHARACTER = "./assets/img/bg-roblox-old.jpg";

const loadingOverlay = document.getElementById("loadingOverlay");
const lookupForm = document.getElementById("lookupForm");
const usernameInput = document.getElementById("usernameInput");
const lookupBtn = document.getElementById("lookupBtn");

const resultWindow = document.getElementById("resultWindow");
const resultTitle = document.getElementById("resultTitle");
const loadingState = document.getElementById("loadingState");
const profileContent = document.getElementById("profileContent");

const avatarImg = document.getElementById("avatarImg");
const characterImg = document.getElementById("characterImg");
const displayNameEl = document.getElementById("displayName");
const usernameEl = document.getElementById("username");
const userIdEl = document.getElementById("userId");

const audioToggleBtn = document.getElementById("audioToggleBtn");
const bgMusic = new Audio(MUSIC_SRC);
bgMusic.loop = true;
bgMusic.preload = "none";

let isAudioPlaying = false;

function hideInitialLoading() {
  if (!loadingOverlay) return;
  loadingOverlay.classList.add("is-hidden");
  setTimeout(() => {
    loadingOverlay.style.display = "none";
  }, 350);
}

window.addEventListener("load", () => {
  setTimeout(hideInitialLoading, 450);
});

function updateAudioButton() {
  if (!audioToggleBtn) return;
  audioToggleBtn.textContent = isAudioPlaying ? "Som: ON" : "Som: OFF";
}

async function toggleMusic() {
  try {
    if (!isAudioPlaying) {
      await bgMusic.play();
      isAudioPlaying = true;
    } else {
      bgMusic.pause();
      isAudioPlaying = false;
    }
  } catch (err) {
    console.warn("Não foi possível tocar o áudio:", err);
    isAudioPlaying = false;
  }
  updateAudioButton();
}

if (audioToggleBtn) {
  audioToggleBtn.addEventListener("click", toggleMusic);
}
updateAudioButton();

function attachImageFallback(imgEl, fallbackSrc) {
  if (!imgEl) return;
  imgEl.onerror = () => {
    if (imgEl.dataset.fallbackApplied) return;
    imgEl.dataset.fallbackApplied = "1";
    imgEl.src = fallbackSrc;
  };
}

attachImageFallback(avatarImg, FALLBACK_AVATAR);
attachImageFallback(characterImg, FALLBACK_CHARACTER);

function setResultLoading(active, titleText = "RbxDesk - Resultado") {
  if (!resultWindow) return;
  resultWindow.classList.remove("is-hidden");
  if (resultTitle) resultTitle.textContent = titleText;
  if (loadingState) loadingState.style.display = active ? "flex" : "none";
  if (profileContent) profileContent.style.display = active ? "none" : "grid";
}

async function fetchProfile(query) {
  const endpoint = `${WORKER_URL.replace(/\/+$/, "")}/lookup?q=${encodeURIComponent(query)}`;
  const response = await fetch(endpoint, { method: "GET" });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return response.json();
}

function renderProfile(data) {
  const user = data.user || data;
  const displayName = user.displayName || user.name || "Sem nome";
  const username = user.name || user.username || "-";
  const id = user.id ?? "-";

  const avatarUrl = data.avatarUrl || data.headshotUrl || FALLBACK_AVATAR;
  const characterUrl = data.characterUrl || data.bodyshotUrl || avatarUrl || FALLBACK_CHARACTER;

  if (resultTitle) resultTitle.textContent = `RbxDesk - ${username}`;
  if (displayNameEl) displayNameEl.textContent = displayName;
  if (usernameEl) usernameEl.textContent = `@${username}`;
  if (userIdEl) userIdEl.textContent = String(id);

  if (avatarImg) {
    delete avatarImg.dataset.fallbackApplied;
    avatarImg.src = avatarUrl;
  }

  if (characterImg) {
    delete characterImg.dataset.fallbackApplied;
    characterImg.src = characterUrl;
  }

  setResultLoading(false, `RbxDesk - ${username}`);
}

function renderError(message) {
  if (displayNameEl) displayNameEl.textContent = "Erro na consulta";
  if (usernameEl) usernameEl.textContent = message;
  if (userIdEl) userIdEl.textContent = "-";
  if (avatarImg) avatarImg.src = FALLBACK_AVATAR;
  if (characterImg) characterImg.src = FALLBACK_CHARACTER;
  setResultLoading(false, "RbxDesk - Erro");
}

if (lookupForm) {
  lookupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const query = (usernameInput?.value || "").trim();
    if (!query) return;

    if (!isAudioPlaying && bgMusic.readyState === 0) {
      bgMusic.load();
    }

    if (lookupBtn) lookupBtn.disabled = true;
    setResultLoading(true, `RbxDesk - Buscando ${query}...`);

    try {
      const data = await fetchProfile(query);
      renderProfile(data);
    } catch (err) {
      console.error(err);
      renderError("Falha ao buscar perfil no Worker.");
    } finally {
      if (lookupBtn) lookupBtn.disabled = false;
    }
  });
}

