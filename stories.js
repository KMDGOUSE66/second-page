"use strict";

const client = window.VoxNote && window.VoxNote.client;
const storyForm = document.querySelector("#story-form");
const titleInput = document.querySelector("#story-title");
const bodyInput = document.querySelector("#story-body");
const imageInput = document.querySelector("#story-image");
const publishButton = document.querySelector("#publish-button");
const storyFeedback = document.querySelector("#story-feedback");
const setupNotice = document.querySelector("#story-setup-notice");
const feedStatus = document.querySelector("#feed-status");
const storyFeed = document.querySelector("#story-feed");
const composeHint = document.querySelector("#story-compose-hint");
const storyCompose = document.querySelector("#story-compose");
const storiesAccessNote = document.querySelector("#stories-access-note");
const storiesProfileLink = document.querySelector("#stories-profile-link");
const storiesSignInLink = document.querySelector("#stories-signout");
const printTitle = document.querySelector("#story-print-title");
const printAuthor = document.querySelector("#story-print-author");
const printDate = document.querySelector("#story-print-date");
const printBody = document.querySelector("#story-print-body");
const printImage = document.querySelector("#story-print-image");
const currentUser = { value: null };
const imageBucket = "story-images";
const localSessionKey = "voxnote-local-session";
const localStoriesKey = "voxnote-local-stories";
const storyDraftKey = "voxnote-story-draft";

document.querySelector("#stories-year").textContent = String(
  new Date().getFullYear(),
);

function setFeedStatus(message) {
  feedStatus.textContent = message;
  feedStatus.hidden = !message;
}

function formatStoryDate(value) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function renderComment(comment, profiles) {
  const row = createElement("div", "story-comment");
  const author = profiles.get(comment.user_id);
  const name = createElement(
    "strong",
    "comment-author",
    author?.display_name || "VoxNote member",
  );
  const body = createElement("p", "comment-body", comment.body);
  const date = createElement("time", "comment-date", formatStoryDate(comment.created_at));
  row.append(name, body, date);
  return row;
}

async function printStory(story, authorName, imageUrl, button) {
  button.disabled = true;
  try {
    printTitle.textContent = story.title;
    printAuthor.textContent = authorName;
    printDate.textContent = formatStoryDate(story.created_at);
    printBody.textContent = story.body;
    printImage.hidden = !imageUrl;
    if (imageUrl) {
      printImage.src = imageUrl;
      try {
        await printImage.decode();
      } catch {
        printImage.hidden = true;
        storyFeedback.textContent =
          "The story image could not be loaded for printing; the story text will still be saved.";
      }
    } else {
      printImage.removeAttribute("src");
    }

    const previousTitle = document.title;
    document.title = `VoxNote-Story-${new Date(story.created_at).toISOString().slice(0, 10)}`;
    window.addEventListener(
      "afterprint",
      () => {
        document.title = previousTitle;
      },
      { once: true },
    );
    window.print();
  } catch (error) {
    storyFeedback.textContent = `Could not prepare the story for PDF: ${error.message}`;
  } finally {
    button.disabled = false;
  }
}

function renderStory(story, profileMap, likes, comments, commentProfiles) {
  const card = createElement("article", "story-card card");
  const header = createElement("header", "story-card-header");
  const authorName =
    profileMap.get(story.user_id)?.display_name || "VoxNote member";
  const author = createElement("strong", "story-author", authorName);
  const date = createElement("time", "story-date", formatStoryDate(story.created_at));
  header.append(author, date);

  const title = createElement("h3", "story-card-title", story.title);
  const body = createElement("p", "story-card-body", story.body);
  body.style.whiteSpace = "pre-wrap";

  card.append(header, title);
  const imageUrl =
    story.image_url ||
    (client && story.image_path
      ? client.storage.from(imageBucket).getPublicUrl(story.image_path).data
          .publicUrl
      : "");
  if (imageUrl) {
    const image = createElement("img", "story-card-image");
    image.src = imageUrl;
    image.alt = `Image shared by ${authorName}`;
    image.loading = "lazy";
    card.append(image);
  }
  card.append(body);

  const storyLikes = likes.filter((like) => like.story_id === story.id);
  const likedByCurrentUser = Boolean(
    currentUser.value &&
      storyLikes.some((like) => like.user_id === currentUser.value.id),
  );
  const actions = createElement("div", "story-card-actions");
  const likeButton = createElement(
    "button",
    `story-like-button${likedByCurrentUser ? " is-liked" : ""}`,
    `${likedByCurrentUser ? "♥ Liked" : "♡ Like"} · ${storyLikes.length}`,
  );
  likeButton.type = "button";
  likeButton.setAttribute(
    "aria-pressed",
    likedByCurrentUser ? "true" : "false",
  );
  likeButton.disabled = !currentUser.value;
  if (currentUser.value) {
    likeButton.addEventListener("click", () =>
      toggleLike(story.id, likedByCurrentUser, likeButton),
    );
  } else {
    likeButton.title = "Sign in to like stories";
  }
  actions.append(likeButton);
  const pdfButton = createElement(
    "button",
    "button button-outline story-pdf-button",
    "Save PDF",
  );
  pdfButton.type = "button";
  pdfButton.title = "Opens the print dialog; choose Save as PDF";
  pdfButton.setAttribute("aria-label", `Save "${story.title}" as PDF`);
  pdfButton.addEventListener("click", () =>
    printStory(story, authorName, imageUrl, pdfButton),
  );
  actions.append(pdfButton);
  if (currentUser.value && story.user_id === currentUser.value.id) {
    const deleteButton = createElement(
      "button",
      "button button-outline story-delete-button",
      "Delete",
    );
    deleteButton.type = "button";
    deleteButton.setAttribute("aria-label", `Delete your story: ${story.title}`);
    deleteButton.addEventListener("click", () =>
      deleteStory(story, deleteButton),
    );
    actions.append(deleteButton);
  }
  card.append(actions);

  const commentsSection = createElement("section", "story-comments");
  commentsSection.setAttribute("aria-label", "Comments");
  const commentsTitle = createElement(
    "h4",
    "story-comments-title",
    `Comments (${comments.length})`,
  );
  const commentsList = createElement("div", "story-comments-list");
  comments.forEach((comment) => {
    commentsList.append(renderComment(comment, commentProfiles));
  });
  if (comments.length === 0) {
    commentsList.append(
      createElement("p", "story-no-comments", "No comments yet. Start the conversation."),
    );
  }

  const commentForm = createElement("form", "story-comment-form");
  const commentInput = createElement("input", "story-comment-input");
  commentInput.type = "text";
  commentInput.name = "comment";
  commentInput.maxLength = 1000;
  commentInput.placeholder = currentUser.value
    ? "Write a comment…"
    : "Sign in to comment";
  commentInput.setAttribute("aria-label", `Comment on ${story.title}`);
  commentInput.required = true;
  commentInput.disabled = !currentUser.value;
  const commentButton = createElement("button", "button button-outline", "Comment");
  commentButton.type = "submit";
  commentButton.disabled = !currentUser.value;
  if (!currentUser.value) commentButton.title = "Sign in to comment";
  commentForm.append(commentInput, commentButton);
  commentForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addComment(story.id, commentInput, commentButton);
  });

  commentsSection.append(commentsTitle, commentsList, commentForm);
  card.append(commentsSection);
  return card;
}

async function loadStories() {
  setFeedStatus("Loading stories…");
  storyFeed.replaceChildren();

  if (!client) {
    const stories = readLocalStories().sort(
      (first, second) =>
        new Date(second.created_at).getTime() -
        new Date(first.created_at).getTime(),
    );
    if (!stories.length) {
      setFeedStatus("No local stories yet. Be the first to share one.");
      return;
    }

    const likes = [];
    const commentsByStory = new Map();
    const profileMap = new Map();
    stories.forEach((story) => {
      profileMap.set(story.user_id, { display_name: story.author_name });
      (story.likes || []).forEach((userId) => {
        likes.push({ story_id: story.id, user_id: userId });
      });
      (story.comments || []).forEach((comment) => {
        profileMap.set(comment.user_id, {
          display_name: comment.author_name,
        });
        const storyComments = commentsByStory.get(story.id) || [];
        storyComments.push(comment);
        commentsByStory.set(story.id, storyComments);
      });
    });

    stories.forEach((story) => {
      storyFeed.append(
        renderStory(
          story,
          profileMap,
          likes,
          commentsByStory.get(story.id) || [],
          profileMap,
        ),
      );
    });
    setFeedStatus("");
    return;
  }

  const { data: stories, error: storyError } = await client
    .from("stories")
    .select("id,user_id,title,body,image_path,created_at")
    .order("created_at", { ascending: false });
  if (storyError) throw storyError;
  if (!stories.length) {
    setFeedStatus("No stories yet. Be the first to share one.");
    return;
  }

  const storyIds = stories.map((story) => story.id);
  const { data: likes, error: likesError } = await client
    .from("story_likes")
    .select("story_id,user_id")
    .in("story_id", storyIds);
  if (likesError) throw likesError;

  const { data: comments, error: commentsError } = await client
    .from("story_comments")
    .select("id,story_id,user_id,body,created_at")
    .in("story_id", storyIds)
    .order("created_at", { ascending: true });
  if (commentsError) throw commentsError;

  const profileIds = [
    ...new Set([
      ...stories.map((story) => story.user_id),
      ...comments.map((comment) => comment.user_id),
    ]),
  ];
  const { data: profiles, error: profilesError } = await client
    .from("profiles")
    .select("id,display_name")
    .in("id", profileIds);
  if (profilesError) throw profilesError;

  const profileMap = new Map(profiles.map((profile) => [profile.id, profile]));
  const commentsByStory = new Map();
  comments.forEach((comment) => {
    const storyComments = commentsByStory.get(comment.story_id) || [];
    storyComments.push(comment);
    commentsByStory.set(comment.story_id, storyComments);
  });

  stories.forEach((story) => {
    storyFeed.append(
      renderStory(
        story,
        profileMap,
        likes,
        commentsByStory.get(story.id) || [],
        profileMap,
      ),
    );
  });
  setFeedStatus("");
}

function readLocalStories() {
  const stories = JSON.parse(localStorage.getItem(localStoriesKey) || "[]");
  if (!Array.isArray(stories)) {
    throw new Error("Local story data is invalid. Clear this site's storage and retry.");
  }
  return stories;
}

function saveLocalStories(stories) {
  localStorage.setItem(localStoriesKey, JSON.stringify(stories));
}

function applyNotesDraft() {
  if (new URLSearchParams(window.location.search).get("source") !== "notes") {
    return;
  }
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${window.location.hash}`,
  );

  let draft;
  try {
    draft = JSON.parse(sessionStorage.getItem(storyDraftKey) || "null");
    sessionStorage.removeItem(storyDraftKey);
  } catch (error) {
    storyFeedback.textContent = `Could not open your notes draft: ${error.message}`;
    return;
  }

  if (!draft || typeof draft.title !== "string" || typeof draft.body !== "string" || !draft.body.trim()) {
    storyFeedback.textContent =
      "Could not find your notes draft. Return to the transcriber and try again.";
    return;
  }

  titleInput.value = draft.title;
  bodyInput.value = draft.body;
  storyFeedback.textContent =
    "Your notes are ready to share. Review or edit them, then publish your story.";
  titleInput.focus({ preventScroll: true });
}

async function deleteStory(story, button) {
  if (!window.confirm(`Delete "${story.title}"? This cannot be undone.`)) {
    return;
  }

  button.disabled = true;
  storyFeedback.textContent = "Deleting your story…";
  try {
    if (!client) {
      const stories = readLocalStories();
      const ownedStory = stories.find((item) => item.id === story.id);
      if (!ownedStory || ownedStory.user_id !== currentUser.value.id) {
        throw new Error("You can only delete your own stories.");
      }
      saveLocalStories(stories.filter((item) => item.id !== story.id));
    } else {
      const { data: deletedStories, error } = await client
        .from("stories")
        .delete()
        .eq("id", story.id)
        .eq("user_id", currentUser.value.id)
        .select("id");
      if (error) throw error;
      if (!deletedStories || deletedStories.length === 0) {
        throw new Error("The story was not deleted. You can only delete your own stories.");
      }

      if (story.image_path) {
        const { error: imageError } = await client.storage
          .from(imageBucket)
          .remove([story.image_path]);
        if (imageError) {
          storyFeedback.textContent =
            `Story deleted, but its image could not be removed: ${imageError.message}`;
          try {
            await loadStories();
          } catch (refreshError) {
            setFeedStatus(
              `The story was deleted, but the feed could not refresh: ${refreshError.message}`,
            );
          }
          return;
        }
      }
    }

    storyFeedback.textContent = "Your story was deleted.";
    try {
      await loadStories();
    } catch (error) {
      setFeedStatus(`Your story was deleted, but the feed could not refresh: ${error.message}`);
    }
  } catch (error) {
    storyFeedback.textContent = `Could not delete your story: ${error.message}`;
  } finally {
    button.disabled = false;
  }
}

async function compressLocalImage(file) {
  const bitmap = await createImageBitmap(file);
  const maxDimension = 1280;
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("This browser could not prepare the image.");
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const imageUrl = canvas.toDataURL("image/jpeg", 0.72);
  if (imageUrl.length > 2_000_000) {
    throw new Error("This image is too large for local demo storage. Choose a smaller image.");
  }
  return imageUrl;
}

async function toggleLike(storyId, liked, button) {
  button.disabled = true;
  try {
    if (!client) {
      const stories = readLocalStories();
      const story = stories.find((item) => item.id === storyId);
      if (!story) throw new Error("This story is no longer available.");
      story.likes = story.likes || [];
      story.likes = liked
        ? story.likes.filter((userId) => userId !== currentUser.value.id)
        : [...new Set([...story.likes, currentUser.value.id])];
      saveLocalStories(stories);
      try {
        await loadStories();
      } catch (error) {
        setFeedStatus(`Your like was saved, but the feed could not refresh: ${error.message}`);
      }
      return;
    }

    const result = liked
      ? await client
          .from("story_likes")
          .delete()
          .eq("story_id", storyId)
          .eq("user_id", currentUser.value.id)
      : await client.from("story_likes").insert({
          story_id: storyId,
          user_id: currentUser.value.id,
        });

    if (result.error) throw result.error;
    storyFeedback.textContent = "";
    try {
      await loadStories();
    } catch (error) {
      setFeedStatus(`Your like was saved, but the feed could not refresh: ${error.message}`);
    }
  } catch (error) {
    storyFeedback.textContent = `Could not update your like: ${error.message}`;
  } finally {
    button.disabled = false;
  }
}

async function addComment(storyId, input, button) {
  const body = input.value.trim();
  if (!body) return;
  button.disabled = true;
  try {
    if (!client) {
      const stories = readLocalStories();
      const story = stories.find((item) => item.id === storyId);
      if (!story) throw new Error("This story is no longer available.");
      story.comments = story.comments || [];
      story.comments.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        story_id: storyId,
        user_id: currentUser.value.id,
        author_name: currentUser.value.displayName,
        body,
        created_at: new Date().toISOString(),
      });
      saveLocalStories(stories);
      input.value = "";
      try {
        await loadStories();
      } catch (error) {
        setFeedStatus(`Your comment was posted, but the feed could not refresh: ${error.message}`);
      }
      return;
    }

    const { error } = await client.from("story_comments").insert({
      story_id: storyId,
      user_id: currentUser.value.id,
      body,
    });
    if (error) throw error;
    storyFeedback.textContent = "";
    try {
      await loadStories();
    } catch (error) {
      setFeedStatus(`Your comment was posted, but the feed could not refresh: ${error.message}`);
    }
  } catch (error) {
    storyFeedback.textContent = `Could not post your comment: ${error.message}`;
  } finally {
    button.disabled = false;
  }
}

storyForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser.value) return;

  const image = imageInput.files[0] || null;
  if (image && !image.type.startsWith("image/")) {
    storyFeedback.textContent = "Choose a valid image file.";
    return;
  }
  if (image && image.size > 5 * 1024 * 1024) {
    storyFeedback.textContent = "The image must be 5 MB or smaller.";
    return;
  }

  publishButton.disabled = true;
  storyFeedback.textContent = "Publishing your story…";
  let uploadedPath = null;
  try {
    if (!client) {
      const imageUrl = image ? await compressLocalImage(image) : null;
      const stories = readLocalStories();
      stories.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        user_id: currentUser.value.id,
        author_name: currentUser.value.displayName || currentUser.value.email,
        title: titleInput.value.trim(),
        body: bodyInput.value.trim(),
        image_path: null,
        image_url: imageUrl,
        likes: [],
        comments: [],
        created_at: new Date().toISOString(),
      });
      saveLocalStories(stories);
      storyForm.reset();
      storyFeedback.textContent = "Story saved in this browser's local feed.";
      try {
        await loadStories();
      } catch (error) {
        setFeedStatus(`Your story was saved, but the feed could not refresh: ${error.message}`);
      }
      return;
    }

    if (image) {
      const safeName = image.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      uploadedPath = `${currentUser.value.id}/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await client.storage
        .from(imageBucket)
        .upload(uploadedPath, image, { contentType: image.type });
      if (uploadError) throw uploadError;
    }

    const { error: insertError } = await client.from("stories").insert({
      user_id: currentUser.value.id,
      title: titleInput.value.trim(),
      body: bodyInput.value.trim(),
      image_path: uploadedPath,
    });
    if (insertError) {
      if (uploadedPath) {
        const { error: cleanupError } = await client.storage
          .from(imageBucket)
          .remove([uploadedPath]);
        if (cleanupError) {
          throw new Error(
            `${insertError.message}; uploaded image cleanup failed: ${cleanupError.message}`,
          );
        }
      }
      throw insertError;
    }

    storyForm.reset();
    storyFeedback.textContent = "Your story has been published.";
    try {
      await loadStories();
    } catch (error) {
      setFeedStatus(
        `Your story was published, but the feed could not refresh: ${error.message}`,
      );
    }
  } catch (error) {
    storyFeedback.textContent = `Could not publish your story: ${error.message}`;
  } finally {
    publishButton.disabled = false;
  }
});

document.querySelector("#refresh-stories").addEventListener("click", () => {
  loadStories().catch((error) => {
    setFeedStatus(`Could not load stories: ${error.message}`);
  });
});

window.addEventListener("storage", (event) => {
  if (!client && event.key === localStoriesKey) {
    loadStories().catch((error) => {
      setFeedStatus(`Could not refresh local stories: ${error.message}`);
    });
  }
});

document
  .querySelector("#stories-signout")
  .addEventListener("click", async (event) => {
    if (!currentUser.value) return;
    event.preventDefault();
    if (client) {
      try {
        const { error } = await client.auth.signOut();
        if (error) throw error;
      } catch (error) {
        storyFeedback.textContent = `Could not sign out: ${error.message}`;
        return;
      }
    } else {
      sessionStorage.removeItem(localSessionKey);
    }
    window.location.assign("index.html");
  });

function updateStoriesAccess() {
  const isSignedIn = Boolean(currentUser.value);
  storyCompose.hidden = !isSignedIn;
  storiesProfileLink.hidden = !isSignedIn;
  storiesSignInLink.textContent = isSignedIn ? "Sign out" : "Sign in";
  storiesAccessNote.hidden = isSignedIn;
  if (!isSignedIn) {
    storiesAccessNote.textContent = client
      ? "Viewing public stories. Sign in to publish, like, or comment."
      : "Viewing stories saved in this browser. Configure Supabase to share stories with other users.";
  }
}

async function initializeStories() {
  updateStoriesAccess();
  if (!client) {
    setupNotice.textContent =
      "Local demo mode: stories, likes, comments, and images are saved only in this browser. Configure Supabase to share them with other devices.";
    setupNotice.hidden = false;
    composeHint.textContent =
      "Local demo mode: your post is saved in this browser only. Configure Supabase to share stories with other users and devices.";
    try {
      currentUser.value = JSON.parse(
        sessionStorage.getItem(localSessionKey) || "null",
      );
    } catch {
      currentUser.value = null;
    }
    updateStoriesAccess();
    if (currentUser.value) applyNotesDraft();
    await loadStories();
    return;
  }

  const { data, error } = await client.auth.getUser();
  if (error) throw error;
  currentUser.value = data.user;
  updateStoriesAccess();
  if (currentUser.value) applyNotesDraft();
  await loadStories();
}

initializeStories().catch((error) => {
  setFeedStatus(`Could not load stories: ${error.message}`);
});
