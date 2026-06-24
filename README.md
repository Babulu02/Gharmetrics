# GharMetrics 🏠

**GharMetrics** is a linear regression model trained on real Indian housing listings, shipped as a responsive website with a **live, fully client-side prediction demo**. Move a slider or flip a toggle and the predicted price — in ₹ — updates instantly, computed in the browser using the actual trained model weights. No backend, no API call, no waiting.

> `Price = ₹2,60,032 + Σ (coefficient × feature)` — 13 terms, fit by ordinary least squares on 545 real listings.

## What's in the demo

- **13 live inputs** across three groups — structural (area, bedrooms, bathrooms, stories, parking), amenities (main road access, guest room, basement, hot water heating, air conditioning, preferred area), and furnishing status (furnished / semi-furnished / unfurnished)
- **Instant price prediction** in Indian Rupees, formatted in lakh/crore
- **Contribution breakdown** showing which inputs are pushing the price up or down, and by how much
- **A hero chart** plotting area vs. price with the fitted regression line
- Fully responsive, from desktop down to mobile

## Project structure

```
gharmetrics/
├── index.html               # the website (markup only)
├── css/
│   └── style.css            # all styling
├── js/
│   └── app.js                # model coefficients + interactive demo logic
├── data/
│   └── Housing.csv           # the dataset the model was trained on
├── model-training/           # offline Python training code (not deployed)
│   ├── train_model.py        # trains the model & reports metrics
│   ├── requirements.txt      # Python dependencies for train_model.py
│   └── evaluation_plot.png   # actual vs. predicted scatter plot
├── vercel.json                # static deployment config for Vercel
├── package.json               # lets Vercel auto-detect the project correctly
├── .gitignore
└── README.md
```

`model-training/` is deliberately kept out of the project root. Vercel scans the root for files like `requirements.txt` to decide whether a project is a Python app — keeping the training script in its own subfolder means the root only contains static-site files, so Vercel deploys this as a plain static site instead of trying to run it as a serverless Python function.

## Running it locally

No build step, no install required. Either open `index.html` directly in a browser, or serve it locally:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## How the model was built

The coefficients hardcoded at the top of `js/app.js` came from `model-training/train_model.py`, which:

1. Loads `data/Housing.csv` (545 listings, 13 features)
2. Encodes the yes/no columns as 1/0 and the furnishing status as two dummy variables (baseline = "furnished")
3. Splits 80/20 into train/test sets
4. Fits a scikit-learn `LinearRegression`
5. Reports the intercept, all 13 coefficients, R², and RMSE, and saves a plot of actual vs. predicted prices

**Current performance:** R² ≈ 0.65, RMSE ≈ ₹13.2 lakh on the held-out test set.


## Model details

| | |
|---|---|
| Algorithm | Ordinary Least Squares (scikit-learn `LinearRegression`) |
| Dataset | 545 housing listings, 13 features |
| Performance | R² ≈ 0.65 · RMSE ≈ ₹13.2 lakh (20% held-out test split) |
| Currency | Indian Rupees (₹), formatted in lakh / crore |

## Tech stack

Python · scikit-learn · pandas · NumPy · Matplotlib for training — plain HTML, CSS, and JavaScript for the site (no frameworks, no build tools).
