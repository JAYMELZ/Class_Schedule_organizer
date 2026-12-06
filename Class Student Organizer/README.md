# ClassFlow — Class Schedule Organizer

A responsive class schedule organizer built with HTML, CSS, JavaScript, and Supabase. Schedule records are stored in a Supabase cloud database. This project does **not** use browser localStorage.

## Features (7)
1. Add a class with subject, day, room, time, and instructor.
2. View all saved classes in a weekly planner.
3. Edit an existing class.
4. Delete a class.
5. Search by subject, room, instructor, or day.
6. Filter the planner by day.
7. Detect overlapping class times on the same day before saving.

The dashboard also displays total classes, class days, and rooms used.

## Project files
- `index.html` — page structure and modal form
- `style.css` — responsive desktop, tablet, and mobile design
- `app.js` — application logic and Supabase CRUD operations
- `config.js` — Supabase project URL and anon/public key
- `supabase-setup.sql` — database table, constraints, and demo Row Level Security policies

## Setup instructions

### 1. Create the Supabase table
1. Sign in at https://supabase.com and open your project.
2. Open **SQL Editor** → **New query**.
3. Open `supabase-setup.sql`, copy all its contents, paste them into the SQL Editor, and click **Run**.
4. Open **Table Editor** and check that `class_schedules` exists.

If you already created the `class_schedules` table and policies from an earlier setup, check that its columns match this project. Do not create a second table.

### 2. Connect this website to Supabase
1. In Supabase, open **Project Settings** → **API** (or **API Keys**).
2. Copy the **Project URL**.
3. Copy the **anon / publishable public key**. Do not use the `service_role` or secret key.
4. Open `config.js` in VS Code.
5. Replace the two placeholder values:
   - `PASTE_YOUR_SUPABASE_PROJECT_URL_HERE`
   - `PASTE_YOUR_SUPABASE_ANON_PUBLIC_KEY_HERE`
6. Save the file.

Example format only (not real credentials):
```js
window.SUPABASE_CONFIG = {
  url: "https://your-project-id.supabase.co",
  anonKey: "your-anon-public-key"
};
```

### 3. Run the project
- Recommended: use the VS Code **Live Server** extension and open `index.html` with Live Server.
- You can also use another local web server.
- Internet access is required because the Supabase JavaScript library is loaded from a CDN and the database is online.
- Do not open the project by double-clicking `index.html` if your browser blocks requests from local files.

### 4. Test it
1. Click **Add class** and enter a subject, day, room, start/end time, and instructor.
2. Save. Confirm the class appears in the planner.
3. Refresh the page. The class should still appear because it is stored in Supabase.
4. Edit a class and save the change.
5. Delete a class.
6. Try adding two classes whose times overlap on the same day; the app should show a conflict message.
7. Try the search field and day filters.

## Responsive design testing
In Google Chrome, press `F12` or right-click → **Inspect**. Click the device toolbar icon (phone/tablet) and test a desktop, tablet, and mobile viewport. Capture screenshots of each view for your project documentation.

## Basic architecture

```text
Student / User
      |
      v
Web browser (desktop / tablet / mobile)
      |
      v
HTML + CSS + JavaScript (ClassFlow UI and app logic)
      |
      | Supabase JavaScript client + HTTPS
      v
Supabase Cloud Database
      |
      v
public.class_schedules table
```

## Technologies
- HTML5 — page structure and form
- CSS3 — visual design and responsive layout
- JavaScript — interactions, validation, search, filters, and CRUD
- Supabase — cloud PostgreSQL database and Row Level Security
- Supabase JavaScript client v2 — browser-to-cloud communication

## Important security note
The included SQL policies are intentionally open to the `anon` role so a beginner classroom demo can perform CRUD without a login system. Anyone who obtains the website URL and public anon key can read, add, change, or delete records while these policies are enabled. The anon key is designed to be public, but it is **not** a replacement for access control. Do not use these open policies for private or production data. For a real deployment, implement Supabase Authentication and user-specific policies. Never expose the `service_role` key in frontend code.

## Troubleshooting
- **“Setup needed”** — check that both values in `config.js` were replaced and saved.
- **Failed to fetch / network error** — check internet connection and the Project URL.
- **permission denied / row-level security** — check that the SQL policies ran and target the `anon` role.
- **relation does not exist** — check that the table is named exactly `class_schedules` in the `public` schema.
- **No data after refresh** — open Supabase Table Editor and check whether rows were inserted.
