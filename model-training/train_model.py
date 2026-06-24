"""
train_model.py

Trains the linear regression model used by this site's live demo
(index.html / js/app.js), on the India housing dataset in ../data/Housing.csv.

Run this if you want to retrain on updated data, verify the published
coefficients, or regenerate the evaluation chart.

This script lives in its own model-training/ folder (separate from the
deployed website) so that Vercel's static-site detection isn't confused
by the presence of requirements.txt at the project root.

Usage:
    cd model-training
    pip install -r requirements.txt
    python train_model.py
"""

import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import r2_score, mean_squared_error
import matplotlib.pyplot as plt


def load_data(path="../data/Housing.csv"):
    df = pd.read_csv(path)

    # Encode binary yes/no columns as 1/0
    binary_cols = [
        "mainroad", "guestroom", "basement",
        "hotwaterheating", "airconditioning", "prefarea",
    ]
    for col in binary_cols:
        df[col] = df[col].map({"yes": 1, "no": 0})

    # Encode furnishing status as two dummy columns,
    # using "furnished" as the baseline category (dropped).
    df["furn_semi"] = (df["furnishingstatus"] == "semi-furnished").astype(int)
    df["furn_unfurnished"] = (df["furnishingstatus"] == "unfurnished").astype(int)
    df = df.drop(columns=["furnishingstatus"])

    return df


def train(df):
    X = df.drop(columns=["price"])
    y = df["price"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    model = LinearRegression()
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    r2 = r2_score(y_test, y_pred)
    rmse = np.sqrt(mean_squared_error(y_test, y_pred))

    return model, X, X_test, y_test, y_pred, r2, rmse


def print_report(model, X, r2, rmse):
    print(f"R^2 (test set):   {r2:.4f}")
    print(f"RMSE (test set):  Rs. {rmse:,.0f}")
    print(f"Intercept:        Rs. {model.intercept_:,.2f}")
    print("\nCoefficients:")
    for col, coef in zip(X.columns, model.coef_):
        sign = "+" if coef >= 0 else "-"
        print(f"  {col:<20s} {sign} Rs. {abs(coef):,.4f}")


def plot_actual_vs_predicted(y_test, y_pred, out_path="evaluation_plot.png"):
    plt.figure(figsize=(7, 6))
    plt.scatter(y_test, y_pred, alpha=0.6, edgecolor="k", linewidth=0.3)
    lims = [min(y_test.min(), y_pred.min()), max(y_test.max(), y_pred.max())]
    plt.plot(lims, lims, "r--", linewidth=1.5, label="Perfect prediction")
    plt.xlabel("Actual price (Rs.)")
    plt.ylabel("Predicted price (Rs.)")
    plt.title("Actual vs. Predicted House Prices")
    plt.legend()
    plt.tight_layout()
    plt.savefig(out_path, dpi=150)
    print(f"\nSaved evaluation plot to {out_path}")


if __name__ == "__main__":
    data = load_data()
    model, X, X_test, y_test, y_pred, r2, rmse = train(data)
    print_report(model, X, r2, rmse)
    plot_actual_vs_predicted(y_test, y_pred)
