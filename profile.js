"use strict";

const profileForm = document.querySelector("#profile-form");
const nameInput = document.querySelector("#profile-name");
const emailInput = document.querySelector("#profile-email");
const avatar = document.querySelector("#profile-avatar-large");
const feedback = document.querySelector("#profile-feedback");
const signoutLink = document.querySelector("#profile-signout");
const supabaseClient = window.VoxNote && window.VoxNote.client;
const localSessionKey = "voxnote-local-session";
let currentUser = null;

document.querySelector("#profile-year").textContent = String(
  new Date().getFullYear(),
);

function updateAvatar() {
  const initials = nameInput.value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  avatar.textContent = initials || "VN";
}

nameInput.addEventListener("input", updateAvatar);

profileForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return;

  const saveButton = profileForm.querySelector('button[type="submit"]');
  saveButton.disabled = true;
  feedback.textContent = "Saving your profile…";

  try {
    if (!supabaseClient) {
      const localProfile = {
        id: currentUser.id,
        email: emailInput.value.trim(),
        displayName: nameInput.value.trim(),
      };
      localStorage.setItem(
        `voxnote-local-profile:${localProfile.id}`,
        JSON.stringify(localProfile),
      );
      sessionStorage.setItem(localSessionKey, JSON.stringify(localProfile));
      currentUser = localProfile;
      updateAvatar();
      feedback.textContent =
        "Profile saved in this browser. It is not shared with other devices.";
      return;
    }

    const { error: profileError } = await supabaseClient
      .from("profiles")
      .upsert(
        { id: currentUser.id, display_name: nameInput.value.trim() },
        { onConflict: "id" },
      );
    if (profileError) throw profileError;

    let message = "Your profile has been saved.";
    const updatedEmail = emailInput.value.trim();
    if (updatedEmail !== currentUser.email) {
      const { error: emailError } = await supabaseClient.auth.updateUser({
        email: updatedEmail,
      });
      if (emailError) {
        throw new Error(
          `Your name was saved, but the email could not be updated: ${emailError.message}`,
        );
      }
      message += " Check your inbox to confirm the new email address.";
    }

    updateAvatar();
    feedback.textContent = message;
  } catch (error) {
    feedback.textContent = `Could not save your profile: ${error.message}`;
  } finally {
    saveButton.disabled = false;
  }
});

signoutLink.addEventListener("click", async (event) => {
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
    feedback.textContent = `Could not sign out: ${error.message}`;
  }
});

async function loadProfile() {
  if (!supabaseClient) {
    document.querySelector("#profile-mode-note").textContent =
      "Local demo mode: this profile is saved only in this browser. Supabase is required to share profile details between devices.";
    try {
      currentUser = JSON.parse(sessionStorage.getItem(localSessionKey) || "null");
    } catch {
      currentUser = null;
    }
    if (!currentUser) {
      window.location.replace("index.html");
      return;
    }
    nameInput.value = currentUser.displayName || "";
    emailInput.value = currentUser.email || "";
    updateAvatar();
    return;
  }

  const { data, error } = await supabaseClient.auth.getUser();
  if (error) {
    feedback.textContent = `Could not load your account: ${error.message}`;
    return;
  }
  if (!data.user) {
    window.location.replace("index.html");
    return;
  }

  currentUser = data.user;
  const { data: profile, error: profileError } = await supabaseClient
    .from("profiles")
    .select("display_name")
    .eq("id", currentUser.id)
    .maybeSingle();
  if (profileError) {
    feedback.textContent = `Could not load your profile: ${profileError.message}`;
    return;
  }

  nameInput.value =
    profile?.display_name ||
    currentUser.user_metadata.display_name ||
    (currentUser.email || "").split("@")[0];
  emailInput.value = currentUser.email || "";
  updateAvatar();
}

loadProfile().catch((error) => {
  feedback.textContent = `Could not load your profile: ${error.message}`;
});
