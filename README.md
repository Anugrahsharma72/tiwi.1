# Tiwi — anonymous letters for IIIT Allahabad

White, minimal, credible. Anonymous to the receiver, accountable to the system.

## Rules built in
- Sign-in only with `@iiita.ac.in` college email (magic link)
- Public directory of signed-up names, with public **letters received** and **lovely letters** counts
- Leaderboard ranked **only by Lovely letters**
- Max 3 recipients per day, 1 letter per person per day (day resets at
  midnight IST)
- Receiver can block the anonymous sender forever
- Ratings: Vulgar, Unsettling, Poor, Decent, Warm, Lovely (anyone can rate/flag)
- More than 3 Vulgar flags = automatic ban
- Admin sees who sent to whom (content shown only for Vulgar-flagged letters, so flags can be verified) and can restore banned users
- You must set your public name before you can send letters; banned accounts cannot send, rate or rename

## Run locally (demo mode, no accounts needed)
```bash
npm install
npm run dev
```
Without Supabase keys the app runs with demo people/letters so you can see the UI.

## Go live free
1. Create a free project at supabase.com.
2. In Supabase SQL Editor, run `supabase/schema.sql`.
   If you already ran an earlier schema, do NOT run it again: run
   `supabase/migration-2026-12-12.sql` once instead.
3. In Supabase Auth settings, enable Email sign-in. Add redirect URLs:
   `http://localhost:3000/auth/callback` and, after deploying,
   `https://YOUR-SITE.vercel.app/auth/callback`.
4. Copy `.env.example` to `.env.local` and fill in the Supabase URL + anon key
   (Project Settings → API).
5. Sign in once with your college email. You will be sent to set your public
   display name first (your email prefix is never shown). Then run the
   commented SQL at the bottom of `schema.sql` with your email to make
   yourself admin.
6. Deploy free on Vercel: import this repo, add the same env variables, deploy.
   Add the Vercel URL to Supabase Auth redirect URLs too.

## Anonymity model
Sender ids exist only in protected tables. Receivers query a view with no
sender column, and sending/rating/blocking happen through server-side
functions, so a receiver's browser never receives sender identity.
Admins can see sender → receiver for safety; the site states this openly.
