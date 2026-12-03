"use strict";

const supabaseClient = window.VoxNote && window.VoxNote.client;
const localSessionKey = "voxnote-local-session";
const storyDraftKey = "voxnote-story-draft";
let localUser = null;
if (!supabaseClient) {
  try {
    localUser = JSON.parse(sessionStorage.getItem(localSessionKey) || "null");
  } catch {
    localUser = null;
  }
  if (!localUser) window.location.replace("index.html");
}

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

const elements = {
  startButton: document.querySelector("#start-button"),
  pauseButton: document.querySelector("#pause-button"),
  stopButton: document.querySelector("#stop-button"),
  languageSelect: document.querySelector("#language-select"),
  notesEditor: document.querySelector("#notes-editor"),
  wordCount: document.querySelector("#word-count"),
  characterCount: document.querySelector("#character-count"),
  statusPill: document.querySelector("#status-pill"),
  statusLabel: document.querySelector("#status-label"),
  recordPrompt: document.querySelector("#record-prompt"),
  recordHint: document.querySelector("#record-hint"),
  timer: document.querySelector("#timer"),
  micOrbit: document.querySelector("#mic-orbit"),
  liveBadge: document.querySelector("#live-badge"),
  profileAvatar: document.querySelector("#profile-avatar"),
  signoutLink: document.querySelector("#signout-link"),
  copyButton: document.querySelector("#copy-button"),
  clearButton: document.querySelector("#clear-button"),
  shareNotesButton: document.querySelector("#share-notes-button"),
  pdfButton: document.querySelector("#pdf-button"),
  printDate: document.querySelector("#print-date"),
  printNotes: document.querySelector("#print-notes"),
  compatibilityNotice: document.querySelector("#compatibility-notice"),
  compatibilityMessage: document.querySelector("#compatibility-message"),
  toast: document.querySelector("#toast"),
  footerYear: document.querySelector("#footer-year"),
};

let recognition = null;
let finalizedText = "";
let interimText = "";
let hasRecorded = false;
let shouldRecord = false;
let isPaused = false;
let isRecognitionStopping = false;
let isListening = false;
let elapsedBeforeSegment = 0;
let segmentStartedAt = 0;
let timerInterval = null;
let toastTimeout = null;

elements.footerYear.textContent = String(new Date().getFullYear());

function getProfileInitials(name) {
  return (
    (name || "VoxNote")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "VN"
  );
}

if (supabaseClient) {
  supabaseClient.auth
    .getUser()
    .then(async ({ data, error }) => {
      if (error) {
        setNotice(`Could not verify your account: ${error.message}`);
        return;
      }
      if (!data.user) {
        window.location.replace("index.html");
        return;
      }

      const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("display_name")
        .eq("id", data.user.id)
        .maybeSingle();
      if (profileError) {
        setNotice(`Could not load your profile: ${profileError.message}`);
      }
      elements.profileAvatar.textContent = getProfileInitials(
        profile?.display_name || data.user.user_metadata.display_name,
      );
    })
    .catch((error) => {
      setNotice(`Could not verify your account: ${error.message}`);
    });
} else if (localUser) {
  elements.profileAvatar.textContent = getProfileInitials(
    localUser.displayName,
  );
  setNotice(
    "Local demo mode: posts are saved only in this browser. Configure Supabase to share stories with other devices.",
  );
}

elements.signoutLink.addEventListener("click", async (event) => {
  event.preventDefault();
  if (!supabaseClient) {
    sessionStorage.removeItem(localSessionKey);
    window.location.assign("index.html");
    return;
  }
  try {
    const { error } = await supabaseClient.auth.signOut();
    if (error) throw error;
    window.location.assign("index.html");
  } catch (error) {
    showToast(`Could not sign out: ${error.message}`);
  }
});

function showToast(message) {
  window.clearTimeout(toastTimeout);
  elements.toast.textContent = message;
  elements.toast.classList.add("is-visible");
  toastTimeout = window.setTimeout(() => {
    elements.toast.classList.remove("is-visible");
  }, 2600);
}

function setNotice(message) {
  elements.compatibilityMessage.textContent = message;
  elements.compatibilityNotice.hidden = false;
}

function clearNotice() {
  elements.compatibilityNotice.hidden = true;
  elements.compatibilityMessage.textContent = "";
}

function setStatus(state, label, prompt, hint) {
  elements.statusPill.dataset.state = state;
  elements.statusLabel.textContent = label;
  elements.recordPrompt.textContent = prompt;
  elements.recordHint.textContent = hint;
  elements.micOrbit.classList.toggle("is-recording", state === "recording");
  elements.liveBadge.hidden = state !== "recording";
}

function formatDuration(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

function updateTimer() {
  const currentSegment = isListening
    ? Math.floor((Date.now() - segmentStartedAt) / 1000)
    : 0;
  elements.timer.textContent = formatDuration(
    elapsedBeforeSegment + currentSegment,
  );
}

function startTimerSegment() {
  if (!isListening) {
    isListening = true;
    segmentStartedAt = Date.now();
  }
  window.clearInterval(timerInterval);
  timerInterval = window.setInterval(updateTimer, 250);
  updateTimer();
}

function stopTimerSegment() {
  if (isListening) {
    elapsedBeforeSegment += Math.floor((Date.now() - segmentStartedAt) / 1000);
    isListening = false;
  }
  window.clearInterval(timerInterval);
  timerInterval = null;
  updateTimer();
}

function appendWithSpacing(existing, addition) {
  const cleanAddition = addition.trim();
  if (!cleanAddition) return existing;
  if (!existing) return cleanAddition;
  const separator = /\s$/.test(existing) ? "" : " ";
  return `${existing}${separator}${cleanAddition}`;
}

function updateCounts() {
  const text = elements.notesEditor.value;
  const trimmed = text.trim();
  elements.wordCount.textContent = trimmed
    ? String(trimmed.split(/\s+/).length)
    : "0";
  elements.characterCount.textContent = String(text.length);
}

function renderTranscript() {
  elements.notesEditor.value = appendWithSpacing(finalizedText, interimText);
  updateCounts();
  elements.notesEditor.scrollTop = elements.notesEditor.scrollHeight;
}

function resetControls() {
  elements.startButton.disabled = shouldRecord || isRecognitionStopping;
  elements.startButton.querySelector("span").textContent = hasRecorded
    ? "Record again"
    : "Start recording";
  elements.pauseButton.disabled = !shouldRecord || isRecognitionStopping;
  elements.stopButton.disabled = !shouldRecord || isRecognitionStopping;
  elements.pauseButton.querySelector("span").textContent = isPaused
    ? "Resume"
    : "Pause";
  elements.pauseButton.querySelector("svg").innerHTML = isPaused
    ? '<path d="M9 5v14l11-7-11-7Z" fill="currentColor"/>'
    : '<path d="M9 5v14m6-14v14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>';
}

function startRecognition() {
  if (!recognition || !shouldRecord || isPaused || isRecognitionStopping) return;

  recognition.lang = elements.languageSelect.value;
  try {
    recognition.start();
  } catch (error) {
    if (error.name === "InvalidStateError") {
      shouldRecord = false;
      isPaused = false;
      isRecognitionStopping = false;
      elements.languageSelect.disabled = false;
      stopTimerSegment();
      initializeRecognition();
      resetControls();
      setStatus(
        "idle",
        "Ready to record",
        "Please try recording again",
        "The browser was still using the previous microphone session.",
      );
      setNotice("Speech recognition was still finishing. Please try recording again.");
      return;
    }
    shouldRecord = false;
    isPaused = false;
    elements.languageSelect.disabled = false;
    stopTimerSegment();
    resetControls();
    setStatus(
      "idle",
      "Could not start",
      "Unable to start recording",
      "Check your microphone permission and try again.",
    );
    setNotice(`Speech recognition could not start: ${error.message}`);
  }
}

function initializeRecognition() {
  if (!SpeechRecognition) {
    elements.startButton.disabled = true;
    elements.pauseButton.disabled = true;
    elements.stopButton.disabled = true;
    setNotice(
      "Speech recognition is not supported in this browser. Try the latest Google Chrome or Microsoft Edge, and use localhost or a secure connection.",
    );
    return;
  }

  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = elements.languageSelect.value;

  recognition.onstart = () => {
    if (!shouldRecord || isPaused) {
      isRecognitionStopping = true;
      recognition.stop();
      return;
    }
    isRecognitionStopping = false;
    hasRecorded = true;
    clearNotice();
    startTimerSegment();
    resetControls();
    setStatus(
      "recording",
      "Recording",
      "Listening to your voice…",
      "Speak naturally — your words will appear in the notes as you talk.",
    );
  };

  recognition.onresult = (event) => {
    let newlyFinalizedText = "";
    let currentInterimText = "";

    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      const transcript = result[0].transcript;
      if (result.isFinal) {
        newlyFinalizedText = appendWithSpacing(
          newlyFinalizedText,
          transcript,
        );
      } else {
        currentInterimText = appendWithSpacing(currentInterimText, transcript);
      }
    }

    finalizedText = appendWithSpacing(finalizedText, newlyFinalizedText);
    interimText = currentInterimText;
    renderTranscript();
  };

  recognition.onerror = (event) => {
    const messages = {
      "not-allowed":
        "Microphone access was denied. Allow microphone access in your browser settings, then try again.",
      "service-not-allowed":
        "The browser blocked its speech recognition service. Check browser permissions or try another supported browser.",
      "audio-capture":
        "No microphone was found. Connect a microphone and try again.",
      "no-speech":
        "No speech was detected. Check your microphone and speak a little closer to it.",
      network:
        "Speech recognition needs a network connection in this browser. Check your connection and try again.",
      "language-not-supported":
        "This browser does not support the selected recognition language. Choose another language.",
      "bad-grammar":
        "The browser could not process the speech recognition settings.",
    };
    const message =
      messages[event.error] ||
      `Speech recognition encountered an error (${event.error}). Please try again.`;
    setNotice(message);

    if (
      event.error === "not-allowed" ||
      event.error === "service-not-allowed" ||
      event.error === "audio-capture" ||
      event.error === "language-not-supported"
    ) {
      shouldRecord = false;
      isPaused = false;
      isRecognitionStopping = true;
      interimText = "";
      elements.languageSelect.disabled = false;
      stopTimerSegment();
      resetControls();
      setStatus("idle", "Microphone unavailable", "Recording stopped", message);
      renderTranscript();
    }
  };

  recognition.onend = () => {
    isRecognitionStopping = false;
    stopTimerSegment();

    if (shouldRecord && !isPaused) {
      initializeRecognition();
      window.setTimeout(startRecognition, 150);
      return;
    }

    interimText = "";
    renderTranscript();
    if (isPaused) {
      setStatus(
        "paused",
        "Paused",
        "Recording paused",
        "Resume when you are ready to continue.",
      );
    } else {
      setStatus(
        "idle",
        "Ready to record",
        "Session complete",
        "Your notes are ready to edit, copy, download, or record again.",
      );
    }
    elements.languageSelect.disabled = shouldRecord;
    initializeRecognition();
    resetControls();
  };
}

elements.startButton.addEventListener("click", () => {
  if (!recognition || shouldRecord || isRecognitionStopping) return;
  if (hasRecorded) {
    elapsedBeforeSegment = 0;
    updateTimer();
  }
  clearNotice();
  shouldRecord = true;
  isPaused = false;
  elements.languageSelect.disabled = true;
  resetControls();
  setStatus(
    "recording",
    "Connecting…",
    "Connecting to your microphone…",
    "Your browser may ask for microphone permission.",
  );
  startRecognition();
});

elements.pauseButton.addEventListener("click", () => {
  if (!shouldRecord || !recognition || isRecognitionStopping) return;

  if (isPaused) {
    isPaused = false;
    resetControls();
    setStatus(
      "recording",
      "Connecting…",
      "Resuming your session…",
      "Continue speaking when the microphone reconnects.",
    );
    startRecognition();
    return;
  }

  isPaused = true;
  isRecognitionStopping = true;
  interimText = "";
  stopTimerSegment();
  resetControls();
  setStatus(
    "paused",
    "Pausing…",
    "Pausing your session…",
    "Your finalized notes are safely preserved.",
  );
  renderTranscript();
  recognition.stop();
});

elements.stopButton.addEventListener("click", () => {
  if (!shouldRecord || !recognition || isRecognitionStopping) return;
  shouldRecord = false;
  isPaused = false;
  isRecognitionStopping = true;
  interimText = "";
  stopTimerSegment();
  resetControls();
  setStatus(
    "idle",
    "Finishing…",
    "Finishing your session…",
    "Saving the last recognized words.",
  );
  renderTranscript();
  recognition.stop();
});

elements.languageSelect.addEventListener("change", () => {
  if (shouldRecord || isRecognitionStopping) return;
  const selectedLanguage =
    elements.languageSelect.options[elements.languageSelect.selectedIndex]
      .textContent;
  clearNotice();
  initializeRecognition();
  showToast(`The next recording will use ${selectedLanguage}. Existing notes will not change.`);
});

elements.notesEditor.addEventListener("input", () => {
  finalizedText = elements.notesEditor.value;
  interimText = "";
  updateCounts();
});

elements.copyButton.addEventListener("click", async () => {
  const text = elements.notesEditor.value;
  if (!text.trim()) {
    showToast("There are no notes to copy yet.");
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    showToast("Notes copied to your clipboard.");
  } catch (error) {
    elements.notesEditor.focus();
    elements.notesEditor.select();
    const copied = document.execCommand("copy");
    elements.notesEditor.setSelectionRange(text.length, text.length);
    if (copied) {
      showToast("Notes copied to your clipboard.");
    } else {
      showToast("Copy was blocked. Select the notes and copy them manually.");
    }
  }
});

elements.clearButton.addEventListener("click", () => {
  if (!elements.notesEditor.value) {
    showToast("Your notes are already empty.");
    return;
  }
  if (!window.confirm("Clear all notes? This cannot be undone.")) return;

  finalizedText = "";
  interimText = "";
  elements.notesEditor.value = "";
  updateCounts();
  showToast("All notes have been cleared.");
});

elements.shareNotesButton.addEventListener("click", () => {
  const notes = elements.notesEditor.value;
  if (!notes.trim()) {
    showToast("Add or record some notes before sharing them as a story.");
    return;
  }
  if (notes.trim().length > 10000) {
    showToast("Stories support up to 10,000 characters. Shorten your notes before sharing.");
    return;
  }
  if (shouldRecord) {
    showToast("Stop recording before adding your notes to Stories.");
    return;
  }

  const date = new Date().toLocaleDateString();
  try {
    sessionStorage.setItem(
      storyDraftKey,
      JSON.stringify({
        title: `Lecture Notes - ${date}`,
        body: notes,
      }),
    );
    window.location.assign("stories.html?source=notes");
  } catch (error) {
    showToast(`Could not prepare your story: ${error.message}`);
  }
});

elements.pdfButton.addEventListener("click", () => {
  const notes = elements.notesEditor.value.trim();
  if (!notes) {
    showToast("Add or record some notes before saving a PDF.");
    return;
  }

  const now = new Date();
  const dateLabel = now.toLocaleString();
  const dateForTitle = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
  elements.printDate.textContent = dateLabel;
  elements.printNotes.textContent = notes;

  const previousTitle = document.title;
  document.title = `VoxNote-by-Gouse-${dateForTitle}`;
  window.addEventListener(
    "afterprint",
    () => {
      document.title = previousTitle;
    },
    { once: true },
  );
  window.print();
  showToast("Choose “Save as PDF” in the print dialog to export your notes.");
});

function checkMicrophonePermission() {
  if (!navigator.permissions || !navigator.permissions.query) return;
  navigator.permissions
    .query({ name: "microphone" })
    .then((permission) => {
      if (permission.state === "denied") {
        setNotice(
          "Microphone access is currently blocked. Allow it in your browser's site settings before recording.",
        );
      }
      permission.addEventListener("change", () => {
        if (permission.state === "denied" && !shouldRecord) {
          setNotice(
            "Microphone access is blocked. Allow it in your browser's site settings before recording.",
          );
        }
      });
    })
    .catch(() => {
      if (!elements.compatibilityNotice.hidden) return;
      setNotice(
        "Your browser will ask for microphone permission when you start recording.",
      );
    });
}

if (
  !window.isSecureContext &&
  location.hostname !== "localhost" &&
  location.hostname !== "127.0.0.1"
) {
  setNotice(
    "Microphone access usually requires a secure connection. Open this page through localhost (such as VS Code Live Server) or HTTPS.",
  );
}

initializeRecognition();
checkMicrophonePermission();
updateCounts();
resetControls();
