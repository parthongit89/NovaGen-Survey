"""Train and export the NovaGen XGBClassifier model and verify test metrics."""

import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import train_test_split
from xgboost import XGBClassifier

DATASET_PATH = Path(r"C:\Users\Abhijeet Manohar\Downloads\Nova_Gen_Model\F0_clean_novagen_dataset.csv")
OUTPUT_DIR = Path(__file__).resolve().parent
MODEL_PATH = OUTPUT_DIR / "novagen_xgb_model.pkl"
META_PATH = OUTPUT_DIR / "model_metadata.json"


def train_and_export(dataset_path: Path = DATASET_PATH) -> None:
    df = pd.read_csv(dataset_path)
    feature_names = [col for col in df.columns if col != "Target"]
    X = df[feature_names]
    y = df["Target"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    model = XGBClassifier(
        n_estimators=200,
        max_depth=7,
        learning_rate=0.1,
        subsample=0.8,
        random_state=42,
    )
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    acc = float(accuracy_score(y_test, y_pred))
    report = classification_report(y_test, y_pred, output_dict=True)

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, MODEL_PATH)

    medians = {col: float(X[col].median()) for col in feature_names}
    metadata = {
        "algorithm": "XGBClassifier",
        "n_estimators": 200,
        "max_depth": 7,
        "learning_rate": 0.1,
        "subsample": 0.8,
        "random_state": 42,
        "total_records": int(len(df)),
        "train_records": int(len(X_train)),
        "test_records": int(len(X_test)),
        "test_accuracy": round(acc, 4),
        "classification_report": report,
        "feature_names": feature_names,
        "feature_medians": medians,
    }
    META_PATH.write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    print(f"Saved model to {MODEL_PATH}")
    print(f"Test accuracy ({len(X_test)} samples): {acc:.4f}")
    print(classification_report(y_test, y_pred))


if __name__ == "__main__":
    train_and_export()
