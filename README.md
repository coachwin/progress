# Client Progress Tracker

One link for all your clients. Each client signs in with their email and sees only their own:
- **Daily weight**: one big box to type in each morning, then "This week's average vs last week" right below it. There's also a full trend chart, weekly averages, total change (kg and %), and progress toward a goal weight.
- **Weekly measurements**: waist, hip, chest, arm and thigh (cm), with the change since week 1
- **Progress photos (view only)**: you upload them for Day 1 and Day 21 of each month, counted from the client's start date. The client sees their start photos and latest photos side by side.

You sign in with your coach email and see every client on one dashboard: this week's average vs last week, who hasn't weighed in today, whose measurements are due, and whose photos you still need to upload. Click a client to see their full progress, upload photos, or change their start date and goal weight.

**Uploading photos:** open the client → Progress photos → **Upload** next to the right day, and pick the photos they sent you (several at once is fine). Photos are shrunk to about 150–300 KB each before upload, and hidden location data is removed. They're stored privately: only that client and you can open them.

**Try it now (demo mode):** while `config.js` has no Supabase URL, the site runs with dummy clients saved in your browser only.

---

## Going live (about 20 minutes, one time only)

### 1. Supabase (the private database and sign-in)
1. Sign up at **supabase.com** → **New project**. Pick the region closest to your clients (e.g. Singapore) and save the database password somewhere safe.
2. Left menu **SQL Editor** → **New query** → paste everything in `supabase/schema.sql` → **Run**.
3. In a new query, add yourself as coach (use the email you will sign in with), then **Run**:
   ```sql
   insert into public.coaches (email) values ('you@example.com');
   ```
4. **Project Settings → API**: copy the **Project URL** and the **anon public** key into `config.js`:
   ```js
   SUPABASE_URL: "https://xxxx.supabase.co",
   SUPABASE_ANON_KEY: "eyJ...",
   ```
   The anon key is meant to be public. The privacy rules in the database protect the data, not the key.
   **Never** put the `service_role` key in this file.

### 2. Email sending (needed, or sign-in links won't reach clients)
Supabase's built-in email sender only delivers to your own team's addresses, and only a few emails an hour. So connect your own sender:
**Authentication → Emails → SMTP Settings → Enable custom SMTP**. The easiest choice is a Gmail account:
- Host `smtp.gmail.com`, port `587`, username = your Gmail address
- Password = a Gmail **App Password** (Google Account → Security → 2-Step Verification → App passwords)
- Sender email = the same Gmail address, sender name = your coaching brand

(Resend or Brevo are good free alternatives if you'd rather not use Gmail.)

### 3. GitHub Pages (the website link)
1. Create a new **GitHub** repository (it can be public; there's no client data in the code), e.g. `progress`.
2. Upload every file in this folder (`index.html`, `app.js`, `style.css`, `config.js`, and the `supabase` folder).
3. Repository **Settings → Pages → Build and deployment → Deploy from a branch → main / (root)** → Save.
4. After about 1 minute your link is `https://<your-github-name>.github.io/progress/`.

### 4. Tell Supabase your link
**Authentication → URL Configuration**:
- **Site URL**: `https://<your-github-name>.github.io/progress/`
- **Redirect URLs**: add the same link

### 5. Test, then send the link to clients
Sign in with your coach email; you should see the Clients dashboard. Sign in from another email (e.g. a second Gmail) to try the client side.

---

## Good to know
- **Who can sign up:** anyone with the link can create an account, but they only ever see their own data. To allow invited clients only, turn off **Authentication → Sign In / Providers → Allow new users to sign up**, then add each client in **Authentication → Users → Invite user**.
- **Clients should open the email link on the same phone or computer** they will use.
- **Start date:** clients set it on first sign-in. You can change it, and their goal weight, on their page under "Client details".
- **Removing a client:** first delete their photos on their page (× on each photo). Then go to Supabase → **Authentication → Users** and delete the user. Their weights and measurements are deleted with them.
- **Photo storage:** the free plan includes 1 GB, which is roughly 4,000–6,000 photos. That's 6 photos a month for 50 clients for over a year. Supabase → **Storage** shows how much you've used.
- **Photos from iPhone:** photos sent through WhatsApp are already JPG and upload fine. If an upload says it "can't read" a photo (iPhone HEIC format), upload it from Safari, or save it as JPG first.
- **Free plan:** Supabase pauses a free project after 7 days with no activity. Daily logging keeps it awake. If it ever pauses, click **Restore** in Supabase.
- **Brand name:** `BRAND` in `config.js`.
- **Different measurements:** these need a matching database change, so ask Claude to do it rather than editing `app.js` alone.
