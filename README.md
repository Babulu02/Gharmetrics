# GharMetrics 🏠

A linear regression model trained on a real India housing dataset, presented as a responsive website with a **live, fully client-side prediction demo** — move the sliders and toggles, and the predicted price (in ₹) updates instantly using the actual trained model weights, no server required.

**[Live equation in plain English]**
`Price = ₹2,60,032 + Σ (coefficient × feature)` — 13 terms, fit by ordinary least squares.

---

## Project structure

```
gharmetrics/
├── index.html             # the website (structure/content only)
├── css/
│   └── style.css          # all styling
├── js/
│   └── app.js              # the regression weights + interactive demo logic
├── data/
│   └── Housing.csv         # the dataset the model was trained on
├── model-training/         # offline Python training code (not deployed)
│   ├── train_model.py      # trains the model & reports metrics
│   ├── requirements.txt    # Python dependencies for train_model.py
│   └── evaluation_plot.png # actual vs. predicted scatter plot
├── vercel.json              # tells Vercel to serve this as a static site
├── package.json             # lets Vercel auto-detect the project correctly
└── README.md
```

`model-training/` is kept separate from the site root on purpose — Vercel scans the project root for files like `requirements.txt` to decide whether to deploy something as a Python app. Keeping the Python script in its own subfolder means the root only contains static-site files, so Vercel deploys it as a plain static site instead.

## Viewing the website

No build step, no server needed. Just open `index.html` directly in a browser, or use a simple local server:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Retraining the model

The coefficients hardcoded in `js/app.js` were produced by `model-training/train_model.py`. To retrain (e.g. after updating `data/Housing.csv`):

```bash
cd model-training
pip install -r requirements.txt
python3 train_model.py
```

This prints the intercept, all 13 coefficients, R², and RMSE, and saves `evaluation_plot.png` (actual vs. predicted scatter plot) inside `model-training/`. If you change the data and want the live demo to reflect the new model, copy the printed coefficients into the `NUMERIC_FEATURES`, `TOGGLE_FEATURES`, `COEF_FURN_SEMI`, and `COEF_FURN_UNF` values at the top of `js/app.js`.

## Deploying to Vercel

This is a static site (plain HTML/CSS/JS) — no build step, no backend. Two things keep Vercel from misdetecting it as a Python project:

1. **`model-training/` is a subfolder.** Vercel's auto-detection scans the *project root* for signal files like `requirements.txt`. With the Python script and its requirements moved into `model-training/`, the root only has static-site files, so Vercel won't try to run it as a Python serverless function.
2. **`vercel.json` explicitly sets `"framework": null`** with a no-op build command, as a second safeguard.

**Option A — via the Vercel website:**
1. Push this folder to a GitHub repo (see below).
2. Go to [vercel.com](https://vercel.com) → **Add New... → Project** → import the repo.
3. Framework Preset: choose **Other**. Build Command: leave empty. Output Directory: leave empty (or `.`).
4. Click **Deploy**.

**Option B — via the Vercel CLI:**
```bash
npm install -g vercel
cd gharmetrics
vercel
```
Answer the prompts (link to your Vercel account, accept the defaults), and it'll give you a live URL in under a minute.

**If a previous failed deploy is cached:** in the Vercel dashboard, go to the project → **Settings → General**, and double check Framework Preset is set to **Other** (not auto-detected). Then redeploy from the **Deployments** tab with "Redeploy" rather than relying on the cache.

## Model details

- **Algorithm:** Ordinary Least Squares (scikit-learn `LinearRegression`)
- **Dataset:** 545 housing listings, 13 features (area, bedrooms, bathrooms, stories, parking, main road access, guest room, basement, hot water heating, air conditioning, preferred area, furnishing status)
- **Performance:** R² ≈ 0.65, RMSE ≈ ₹13.2 lakh on a held-out 20% test split
- **Currency:** Indian Rupees (₹), formatted in lakh/crore where appropriate

## Tech stack

Python · scikit-learn · pandas · NumPy · Matplotlib · HTML/CSS/JavaScript (no frameworks, no build tools)
