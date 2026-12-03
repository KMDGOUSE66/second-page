# VoxNote Supabase setup

The community feed, accounts, profile names, likes, comments, and story images use Supabase when configured. Without Supabase settings, the app provides a local demo mode so you can test the pages and interactions in the current browser.

Local demo mode does not verify passwords or share posts between browsers or devices. It never saves the password. Configure Supabase for real accounts and shared stories.

## 1. Create the Supabase project

Create a project at [supabase.com](https://supabase.com), then open **Project Settings → API** and copy the **Project URL** and **anon/public key**. Do not put a service-role key in this frontend.

## 2. Create the database and image bucket

Open the project's **SQL Editor**, paste the contents of `supabase-setup.sql`, and run it. The script creates the profile, story, like, and comment tables, row-level security policies, and a public `story-images` bucket with a 5 MB image limit.

Stories, display names, comments, likes, and uploaded images are public to anyone who can reach the project. Visitors can browse stories without signing in; users must sign in to publish, like, comment, or delete their own stories. Deleting a story also removes its associated image when storage cleanup succeeds. Do not post private or sensitive information.

## 3. Add the public client settings

Edit `supabase-config.js` and replace the placeholders:

```js
window.VOXNOTE_CONFIG = {
  supabaseUrl: "https://YOUR_PROJECT_ID.supabase.co",
  supabaseAnonKey: "YOUR_SUPABASE_ANON_PUBLIC_KEY",
};
```

Only the anon/public key belongs in this file. Database access is restricted by the row-level security policies created by the SQL setup.

## 4. Configure authentication URLs

In Supabase **Authentication → URL Configuration**, set the local site URL to:

```text
http://127.0.0.1:8765
```

Add your deployed site URL there before deploying. Email confirmation can remain enabled; after signing up, users confirm their email and then sign in.

## 5. Run and try it

Open the folder in VS Code and run **Launch VoxNote (Login to Home)**. Create two accounts (for example, in separate browsers) to confirm that stories, images, likes, and comments are shared in `stories.html`.
