# Family Calorie Tracker

A calorie and nutrition tracker for the whole family, built with **Next.js 16 (App Router) + TypeScript + MongoDB (Mongoose)** and plain CSS.

- **Sign-in with a one-time code:** each person signs in with their email or mobile number and a 6-digit code (OTP). The first sign-in creates their profile: gender, date of birth, height, weight, activity level and goal.
- **Dashboard:** your own card at the top (today's calories ring and macros, log food, history, edit profile), with the rest of the family below.
- **View-only for others:** you can open anyone's food log and history, but you can only add, edit or delete your own entries and profile. The server enforces this, not just the UI.
- **Daily targets:** calories from the Mifflin-St Jeor formula × activity level ± goal, plus protein, carbs, fat and fiber targets, and reference intakes for 14 micronutrients and limits (sugar, saturated fat, sodium and others).
- **Daily food log:** breakfast, lunch, dinner and snacks, with a date picker to view or edit any day.
- **Adding food:**
  - **Search** 120+ built-in foods (Indian staples, fruit, dairy, snacks and more), your saved foods, and **Open Food Facts** for packaged products (search by name or barcode).
  - **Scan label:** photograph a nutrition facts table. The app reads it with free OCR (Tesseract.js in the browser) or with **Claude**, if you add an API key. You check the values, save the product to *My foods*, then enter how much you used (in g/ml, servings or the whole pack). The photo stays attached to the log entry.
  - **Manual:** type in values from any label (per 100 g or per serving).
  - **Describe it** (needs Claude): enter text like "2 aloo parathas with curd" and get an estimate.
- **History:** a calories-per-day chart against the target, daily averages and a table covering 7, 14 or 30 days.

## Setup

Requires Node.js 20+.

```bash
npm install
```

### 1. Set up MongoDB Atlas (free tier)

1. Create a free cluster at <https://cloud.mongodb.com>.
2. **Database Access** → add a database user with a password.
3. **Network Access** → add your IP address. Use `0.0.0.0/0` only if you understand the risk.
4. **Connect → Drivers** → copy the connection string.
5. Copy `.env.example` to `.env.local` and paste the string into `MONGODB_URI`, replacing `<password>`.

### 2. Sign-in codes (email and/or SMS)

- **Email (easiest):** works with any SMTP server. With Gmail, turn on 2-step verification, create an [App Password](https://myaccount.google.com/apppasswords), then set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=you@gmail.com`, `SMTP_PASS=<app password>`.
- **SMS:** set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and `TWILIO_FROM`. Sending SMS to Indian numbers requires DLT registration with any provider, so start with email if you can.
- **Development:** if the matching provider isn't configured, the code is shown on the sign-in screen so you can try the app straight away. In production (`npm run build && npm start`) the code is only ever sent, never shown.
- Set `AUTH_SECRET` to a long random string (required in production). It signs the 30-day login cookie.
- Optional `SIGNUP_CODE`: a family password that new people must enter when creating their profile. Use it if the app is reachable from the internet.

Codes expire after 10 minutes. You get 5 attempts per code and can resend after 45 seconds.

### 3. Optional: Claude for label reading and meal estimates

Add `ANTHROPIC_API_KEY=...` to `.env.local` (get a key at <https://console.anthropic.com>). These features use `claude-opus-5-5` at low effort, with Anthropic's server-side refusal fallback turned on. Without a key, label scanning uses free OCR. It works, but it often misreads digits, so always check the values.

### 4. Run

```bash
npm run dev
```

Open <http://localhost:3000>. Because the server listens on `0.0.0.0`, family members on the same Wi-Fi can open `http://<this-PC's-IP>:3000` on their phones (find the IP with `ipconfig`). Windows may ask you to allow Node.js through the firewall.

**Trying it without Atlas:** `npm run dev:demo` starts the app with a temporary in-memory MongoDB. Data is lost when you stop it, and the first run downloads a MongoDB binary of about 800 MB.

For a faster production build: `npm run build && npm start`.

## How the numbers work

- All foods are stored **per 100 g (or 100 ml)**. Each log entry stores the grams eaten and a snapshot of the food's values, so editing or deleting a saved food never changes past days.
- If a food has no data for a nutrient (common for vitamins), the daily total is shown with **≥**, meaning the real value is probably higher.
- Built-in values come from USDA FoodData Central and the Indian Food Composition Tables. Home-cooked dishes use typical recipes, so they are estimates. Your own recipes, especially the amount of oil or ghee, can differ a lot.
- Targets for children under 18 use adult formulas and are only a rough guide. You can set a calorie target by hand in the profile.

Everyone who signs in can *view* every family member's log; only the owner can change it. Without `SIGNUP_CODE`, anyone who can reach the app can create a profile, so set it before exposing the app to the internet, and serve it over HTTPS.

## Project layout

```
src/
  app/
    page.tsx                    Dashboard (my card + family)
    login/page.tsx              Email/phone + one-time code sign-in
    users/[id]/page.tsx         Daily food log
    users/[id]/history/         Charts and averages
    users/[id]/profile/         Edit or delete a person
    foods/page.tsx              My foods (saved labels)
    api/                        Route handlers (auth, users, entries, foods, images, ai)
  components/                   AddFoodModal, LabelScanner, FoodEditor, PortionPicker, NutritionSummary, ...
  lib/
    nutrients.ts                Nutrient list, target formulas, scaling and summing
    foods.ts                    Built-in food database
    models.ts                   Mongoose models (User, Food, Entry, LabelImage)
    openfoodfacts.ts            Open Food Facts search and barcode lookup
    ai.ts                       Claude label reading and meal estimates
    labelParser.ts              Turns OCR text into nutrient values
    auth.ts                     Signed session cookie, OTP hashing, ownership checks
    otpSender.ts                Sends codes by SMTP email or Twilio SMS
```
