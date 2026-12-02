const countdown = document.querySelector("[data-countdown]");
const countdownEnded = document.querySelector("[data-countdown-ended]");

if (countdown && countdownEnded) {
  const eventTime = Date.parse("2026-12-06T11:00:00-06:00");
  const daysOutput = countdown.querySelector("[data-days]");
  const hoursOutput = countdown.querySelector("[data-hours]");
  const minutesOutput = countdown.querySelector("[data-minutes]");
  const secondsOutput = countdown.querySelector("[data-seconds]");

  function updateCountdown() {
    const remaining = eventTime - Date.now();

    if (remaining <= 0) {
      countdown.hidden = true;
      countdownEnded.hidden = false;
      countdownEnded.textContent = "¡La celebración ha comenzado!";
      return;
    }

    const seconds = Math.floor(remaining / 1000);
    daysOutput.textContent = String(Math.floor(seconds / 86400)).padStart(2, "0");
    hoursOutput.textContent = String(Math.floor((seconds % 86400) / 3600)).padStart(2, "0");
    minutesOutput.textContent = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
    secondsOutput.textContent = String(seconds % 60).padStart(2, "0");
  }

  updateCountdown();
  window.setInterval(updateCountdown, 1000);
}

const reel = document.querySelector("[data-reel]");
const reelPrev = document.querySelector("[data-reel-prev]");
const reelNext = document.querySelector("[data-reel-next]");
const reelDotsContainer = document.querySelector("[data-reel-dots]");

if (reel && reelPrev && reelNext && reelDotsContainer) {
  const reelShell = reel.closest(".photo-reel-shell");
  const frames = Array.from(reel.querySelectorAll(".photo-reel__frame"));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let activeIndex = 0;
  let autoTimer = null;
  let userInteracted = false;
  let reelInView = false;

  const dots = frames.map((_, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "reel-dot";
    dot.setAttribute("aria-label", `Ir a la foto ${index + 1} de ${frames.length}`);
    dot.addEventListener("click", () => {
      stopAuto(true);
      scrollToFrame(index);
    });
    reelDotsContainer.appendChild(dot);
    return dot;
  });

  function setActive(index) {
    activeIndex = index;
    frames.forEach((frame, i) => {
      frame.classList.toggle("is-active", i === index);
    });
    dots.forEach((dot, i) => {
      if (i === index) {
        dot.setAttribute("aria-current", "true");
      } else {
        dot.removeAttribute("aria-current");
      }
    });
  }

  function scrollToFrame(index) {
    const frame = frames[(index + frames.length) % frames.length];
    const left = frame.offsetLeft - (reel.clientWidth - frame.offsetWidth) / 2;
    reel.scrollTo({ left, behavior: reducedMotion.matches ? "auto" : "smooth" });
  }

  function syncActiveFromScroll() {
    const center = reel.scrollLeft + reel.clientWidth / 2;
    let closest = 0;
    let minDistance = Infinity;

    frames.forEach((frame, index) => {
      const distance = Math.abs(frame.offsetLeft + frame.offsetWidth / 2 - center);
      if (distance < minDistance) {
        minDistance = distance;
        closest = index;
      }
    });

    if (closest !== activeIndex) {
      setActive(closest);
    }
  }

  function stopAuto(permanent) {
    if (permanent) {
      userInteracted = true;
    }
    if (autoTimer) {
      window.clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  function reelIsStatic() {
    return reel.scrollWidth <= reel.clientWidth + 4;
  }

  function updateStaticState() {
    const isStatic = reelIsStatic();
    reelShell.classList.toggle("is-static", isStatic);
    if (isStatic) {
      stopAuto(false);
    } else {
      startAuto();
    }
  }

  function startAuto() {
    if (autoTimer || userInteracted || !reelInView || reducedMotion.matches || reelIsStatic()) {
      return;
    }
    autoTimer = window.setInterval(() => {
      scrollToFrame((activeIndex + 1) % frames.length);
    }, 4500);
  }

  let scrollFrame = 0;
  reel.addEventListener(
    "scroll",
    () => {
      window.cancelAnimationFrame(scrollFrame);
      scrollFrame = window.requestAnimationFrame(syncActiveFromScroll);
    },
    { passive: true }
  );

  reelPrev.addEventListener("click", () => {
    stopAuto(true);
    scrollToFrame((activeIndex - 1 + frames.length) % frames.length);
  });

  reelNext.addEventListener("click", () => {
    stopAuto(true);
    scrollToFrame((activeIndex + 1) % frames.length);
  });

  ["pointerdown", "wheel", "keydown"].forEach((eventName) => {
    reel.addEventListener(eventName, () => stopAuto(true), { passive: true });
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          reelInView = entry.isIntersecting;
          if (entry.isIntersecting) {
            startAuto();
          } else {
            stopAuto(false);
          }
        });
      },
      { threshold: 0.4 }
    );
    observer.observe(reel);
  } else {
    reelInView = true;
    startAuto();
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopAuto(false);
    } else {
      startAuto();
    }
  });

  window.addEventListener("resize", updateStaticState);

  setActive(0);
  updateStaticState();
}

const music = document.querySelector("[data-background-music]");
const musicButtons = document.querySelectorAll("[data-music-toggle]");
const musicLabels = document.querySelectorAll("[data-music-label]");
const musicNotes = document.querySelectorAll("[data-music-note]");
const musicStatus = document.querySelector("[data-music-status]");
const openInvitationLink = document.querySelector("[data-open-invitation]");

if (music && musicButtons.length && musicLabels.length && musicNotes.length && musicStatus) {
  function setMusicState(isPlaying, message) {
    musicButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(isPlaying));
      button.disabled = false;
    });
    musicLabels.forEach((label) => {
      label.textContent = isPlaying ? "Pausar música" : "Escuchar música";
    });
    musicNotes.forEach((note) => {
      note.textContent = message;
    });
    musicStatus.textContent = message;
  }

  function startMusic() {
    let playback;

    try {
      playback = music.play();
    } catch (error) {
      console.error("No se pudo iniciar la música de la invitación:", error);
      setMusicState(false, "No se pudo reproducir la música. Toca de nuevo el sobre o abre la invitación.");
      return;
    }

    musicButtons.forEach((button) => {
      button.disabled = true;
    });
    musicNotes.forEach((note) => {
      note.textContent = "Iniciando música…";
    });
    musicStatus.textContent = "Iniciando música.";

    Promise.resolve(playback)
      .then(() => {
        setMusicState(true, "La música está sonando.");
      })
      .catch((error) => {
        console.error("No se pudo iniciar la música de la invitación:", error);
        setMusicState(false, "No se pudo reproducir la música. Toca de nuevo el sobre o abre la invitación.");
      });
  }

  function toggleMusic() {
    if (music.paused) {
      startMusic();
      return;
    }

    music.pause();
    setMusicState(false, "La música está pausada.");
  }

  if (openInvitationLink) {
    openInvitationLink.addEventListener("click", () => {
      if (music.paused) {
        startMusic();
      }
    });
  }

  musicButtons.forEach((button) => {
    button.addEventListener("click", toggleMusic);
  });

  music.addEventListener("ended", () => {
    setMusicState(false, "La música terminó.");
  });

  music.addEventListener("error", () => {
    console.error("No se pudo cargar la pista de música:", music.error);
    setMusicState(false, "No se pudo cargar la música de la invitación.");
  });
}
