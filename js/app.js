const CONFIG = {
  // Coloque aqui a URL real do seu Cloudflare Worker (ou deixe vazio para modo local)
  WORKER_URL: "",
  IMAGE_CANDIDATES: [
    "./assets/img/loading-roblox.png",
    "./assets/img/bg-roblox-old.jpg"
  ],
  AUDIO_CANDIDATES: [
    "./assets/audio/bg-music.mp3",
    "./assets/audio/musica.mp3"
  ]
};

const state = {
  menuOpened: false,
  audio: null,
  audioReady: false,
  musicPlaying: false
};

function setStatus(msg) {
  const el = document.getElementById("loading-status");
  if (el) el.textContent = msg;
}

function openMenu(reason = "ready") {
  if (state.menuOpened) return;
  state.menuOpened = true;

  const loader = document.getElementById("loading-screen");
  const menu = document.getElementById("app-menu");

  if (loader) loader.classList.add("hidden");
  if (menu) menu.classList.remove("hidden");

  const resultBox = document.getElementById("result-box");
  if (resultBox && reason !== "ready") {
    resultBox.textContent = `Aviso: menu aberto via fallback (${reason}).`;
  }
}

function setupImageFallback() {
  const img = document.getElementById("loading-img");
  if (!img) return;

  let index = 0;
  img.addEventListener("error", () => {
    index += 1;
    if (index < CONFIG.IMAGE_CANDIDATES.length) {
      img.src = CONFIG.IMAGE_CANDIDATES[index];
    } else {
      img.classList.add("hidden");
      setStatus("Imagem indisponível — abrindo menu...");
      openMenu("image-fallback");
    }
  });
}

function setupAudioFallback() {
  const btn = document.getElementById("toggle-music-btn");
  if (!btn) return;

  const audio = new Audio();
  audio.loop = true;
  audio.preload = "none"; // não trava o carregamento inicial do site
  state.audio = audio;

  let idx = 0;
  const trySource = () => {
    if (idx >= CONFIG.AUDIO_CANDIDATES.length) {
      btn.textContent = "Música: indisponível";
      btn.disabled = true;
      return;
    }
    audio.src = CONFIG.AUDIO_CANDIDATES[idx];
  };

  audio.addEventListener("error", () => {
    idx += 1;
    trySource();
  });

  audio.addEventListener("canplay", () => {
    state.audioReady = true;
  });

  trySource();

  btn.addEventListener("click", async () => {
    try {
      if (!state.musicPlaying) {
        await audio.play();
        state.musicPlaying = true;
        btn.textContent = "Música: ON";
      } else {
        audio.pause();
        state.musicPlaying = false;
        btn.textContent = "Música: OFF";
      }
    } catch {
      btn.textContent = "Erro ao tocar";
    }
  });
}

function setupSearch() {
  const btn = document.getElementById("search-btn");
  const input = document.getElementById("username-input");
  const box = document.getElementById("result-box");
  if (!btn || !input || !box) return;

  btn.addEventListener("click", async () => {
    const user = input.value.trim();
    if (!user) {
      box.textContent = "Digite um usuário primeiro.";
      return;
    }

    if (!CONFIG.WORKER_URL) {
      box.textContent = `Modo local ativo para "${user}". Configure CONFIG.WORKER_URL para consultar a API.`;
      return;
    }

    box.textContent = "Consultando...";
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const url = `${CONFIG.WORKER_URL.replace(/\/$/, "")}?username=${encodeURIComponent(user)}`;
      const res = await fetch(url, { signal: controller.signal });
      const text = await res.text();
      box.textContent = text;
    } catch (err) {
      box.textContent = `Falha na consulta (CORS/rede/timeout): ${err.message}`;
    } finally {
      clearTimeout(timer);
    }
  });
}

window.addEventListener("error", (event) => {
  console.warn("Erro capturado:", event.message);
  openMenu("window-error");
});

window.addEventListener("unhandledrejection", () => {
  openMenu("promise-rejection");
});

document.addEventListener("DOMContentLoaded", () => {
  setupImageFallback();
  setupAudioFallback();
  setupSearch();

  const skipBtn = document.getElementById("skip-loading-btn");
  if (skipBtn) {
    skipBtn.addEventListener("click", () => openMenu("manual-skip"));
  }

  // Destrava automático mesmo se algo demorar
  setTimeout(() => openMenu("timeout"), 1800);
});

window.addEventListener("load", () => {
  setTimeout(() => openMenu("load"), 400);
});
