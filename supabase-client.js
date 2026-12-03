"use strict";

(function initializeSupabase() {
  const config = window.VOXNOTE_CONFIG || {};
  const hasConfiguration =
    typeof config.supabaseUrl === "string" &&
    /^https?:\/\//.test(config.supabaseUrl) &&
    !config.supabaseUrl.includes("YOUR_") &&
    typeof config.supabaseAnonKey === "string" &&
    config.supabaseAnonKey.length > 0 &&
    !config.supabaseAnonKey.includes("YOUR_");

  let supabaseClient = null;
  let setupMessage =
    "Add your Supabase project URL and anon public key to supabase-config.js, then run supabase-setup.sql in the Supabase SQL Editor.";

  if (hasConfiguration && window.supabase) {
    try {
      supabaseClient = window.supabase.createClient(
        config.supabaseUrl,
        config.supabaseAnonKey,
      );
      setupMessage = "";
    } catch (error) {
      setupMessage = `Supabase configuration error: ${error.message}`;
    }
  } else if (hasConfiguration) {
    setupMessage =
      "The Supabase client could not load. Check your internet connection and reload.";
  }

  window.VoxNote = {
    client: supabaseClient,
    setupMessage,
    mode: supabaseClient ? "supabase" : "local-demo",
  };
})();
