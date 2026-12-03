"use strict";

const loginForm = document.querySelector("#login-form");
const loginSubmit = document.querySelector("#login-submit");
const loginFeedback = document.querySelector("#login-feedback");
const authYear = document.querySelector("#auth-year");
const displayNameGroup = document.querySelector("#display-name-group");
const displayNameInput = document.querySelector("#display-name");
const authTitle = document.querySelector("#auth-title");
const authModePrompt = document.querySelector("#auth-mode-prompt");
const authModeToggle = document.querySelector("#auth-mode-toggle");
const setupNotice = document.querySelector("#auth-setup-notice");
const setupMessage = document.querySelector("#auth-setup-message");
const accountDisclaimer = document.querySelector(".demo-disclaimer p");
const supabaseClient = window.VoxNote && window.VoxNote.client;
const localSessionKey = "voxnote-local-session";
let createAccount = false;

authYear.textContent = String(new Date().getFullYear());

function setMode(isCreateAccount) {
  createAccount = isCreateAccount;
  displayNameGroup.hidden = !createAccount;
  displayNameInput.required = createAccount;
  authTitle.textContent = createAccount
    ? "Create your account"
    : "Sign in to continue";
  loginSubmit.querySelector("span").textContent = createAccount
    ? "Create account"
    : "Continue to workspace";
  authModePrompt.textContent = createAccount
    ? "Already have an account?"
    : "New to VoxNote?";
  authModeToggle.textContent = createAccount ? "Sign in" : "Create account";
  loginFeedback.textContent = "";
}

authModeToggle.addEventListener("click", () => {
  setMode(!createAccount);
});

if (!supabaseClient) {
  setupMessage.textContent = window.VoxNote
    ? "Local demo mode is active. Stories stay in this browser and are not shared with other devices. Configure Supabase for real accounts and shared stories."
    : "Supabase failed to initialize. Check your internet connection and reload.";
  setupNotice.hidden = false;
  loginSubmit.disabled = false;
  authModeToggle.disabled = false;
  accountDisclaimer.textContent =
    "Local demo sign-in: passwords are not checked or stored. Configure Supabase for secure accounts and shared stories.";
  try {
    const savedSession = JSON.parse(
      sessionStorage.getItem(localSessionKey) || "null",
    );
    if (savedSession && savedSession.id && savedSession.email) {
      window.location.replace("home.html");
    } else {
      sessionStorage.removeItem(localSessionKey);
    }
  } catch (error) {
    loginFeedback.textContent = `Browser session storage is unavailable: ${error.message}`;
    loginSubmit.disabled = true;
  }
} else {
  loginSubmit.disabled = false;
  supabaseClient.auth
    .getSession()
    .then(({ data, error }) => {
      if (error) throw error;
      if (data.session) window.location.replace("home.html");
    })
    .catch((error) => {
      loginFeedback.textContent = `Unable to check your sign-in: ${error.message}`;
    });
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();

  loginSubmit.disabled = true;
  const email = loginForm.elements.email.value.trim();
  const password = loginForm.elements.password.value;

  if (!supabaseClient) {
    const profileKey = `voxnote-local-profile:${email.toLowerCase()}`;
    let savedProfile = null;
    try {
      savedProfile = JSON.parse(localStorage.getItem(profileKey) || "null");
    } catch (error) {
      loginFeedback.textContent = `Could not read the local profile: ${error.message}`;
      loginSubmit.disabled = false;
      return;
    }
    const localName =
      createAccount && displayNameInput.value.trim()
        ? displayNameInput.value.trim()
        : savedProfile?.displayName ||
          email.split("@")[0].replace(/[._-]+/g, " ");
    const localUser = {
      id: email.toLowerCase(),
      email,
      displayName: localName,
    };
    try {
      localStorage.setItem(
        `voxnote-local-profile:${localUser.id}`,
        JSON.stringify(localUser),
      );
      sessionStorage.setItem(localSessionKey, JSON.stringify(localUser));
      window.location.assign("home.html");
    } catch (error) {
      loginFeedback.textContent = `Could not start local demo mode: ${error.message}`;
      loginSubmit.disabled = false;
    }
    return;
  }

  loginFeedback.textContent = createAccount
    ? "Creating your account…"
    : "Signing in…";

  const authRequest = createAccount
    ? supabaseClient.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: displayNameInput.value.trim() },
        },
      })
    : supabaseClient.auth.signInWithPassword({ email, password });

  authRequest
    .then(({ data, error }) => {
      if (error) throw error;
      if (data.session) {
        window.location.assign("home.html");
        return;
      }
      setMode(false);
      loginFeedback.textContent =
        "Check your email to confirm your account, then sign in.";
      loginSubmit.disabled = false;
    })
    .catch((error) => {
      loginFeedback.textContent = error.message;
      loginSubmit.disabled = false;
    });
});
