"""
Diagnostic script — run this ONCE to inspect the model before integrating it.
Usage:  python inspect_model.py
"""
import numpy as np
import tensorflow as tf
import json

MODEL_PATH = "Models/cnn_mish_bilstm_model.keras"

print("=" * 60)
print("  ECG MODEL INSPECTION REPORT")
print("=" * 60)

model = tf.keras.models.load_model(MODEL_PATH)

# ── 1. Summary ────────────────────────────────────────────────
print("\n[1] MODEL SUMMARY")
model.summary()

# ── 2. Input / Output shapes ──────────────────────────────────
print("\n[2] INPUT / OUTPUT SHAPES")
for inp in model.inputs:
    print(f"  Input  : name={inp.name}  shape={inp.shape}  dtype={inp.dtype}")
for out in model.outputs:
    print(f"  Output : name={out.name}  shape={out.shape}  dtype={out.dtype}")

NUM_CLASSES   = model.output_shape[-1]
INPUT_SHAPE   = model.input_shape          # e.g. (None, 2500, 12)
INPUT_SAMPLES = INPUT_SHAPE[1] if len(INPUT_SHAPE) > 1 else None
INPUT_LEADS   = INPUT_SHAPE[2] if len(INPUT_SHAPE) > 2 else None

print(f"\n  ➜  Number of output classes : {NUM_CLASSES}")
print(f"  ➜  Expected samples (time)  : {INPUT_SAMPLES}")
print(f"  ➜  Expected leads           : {INPUT_LEADS}")

# ── 3. Last layer activation ─────────────────────────────────
print("\n[3] LAST LAYER")
last = model.layers[-1]
print(f"  Layer name : {last.name}")
print(f"  Layer type : {last.__class__.__name__}")
cfg = last.get_config()
print(f"  Activation : {cfg.get('activation', 'N/A')}")

# ── 4. Test with random input ─────────────────────────────────
print("\n[4] SANITY CHECK — random input")
if INPUT_SAMPLES and INPUT_LEADS:
    dummy = np.random.randn(1, INPUT_SAMPLES, INPUT_LEADS).astype(np.float32)
    out   = model.predict(dummy, verbose=0)[0]
    print(f"  Raw output (random input): {out}")
    print(f"  Sum of outputs           : {out.sum():.4f}  (should be ~1.0 if softmax)")
    print(f"  Predicted class index    : {int(np.argmax(out))}")

    # ── 5. Test with ZEROS (signal-less) ──────────────────────
    print("\n[5] SANITY CHECK — all-zero input (flat line)")
    zeros = np.zeros((1, INPUT_SAMPLES, INPUT_LEADS), dtype=np.float32)
    out_z = model.predict(zeros, verbose=0)[0]
    print(f"  Raw output (zeros): {out_z}")
    print(f"  Predicted class   : {int(np.argmax(out_z))}")

    # ── 6. Test with ONES (constant signal) ───────────────────
    print("\n[6] SANITY CHECK — all-ones input")
    ones  = np.ones((1, INPUT_SAMPLES, INPUT_LEADS), dtype=np.float32)
    out_o = model.predict(ones, verbose=0)[0]
    print(f"  Raw output (ones): {out_o}")
    print(f"  Predicted class  : {int(np.argmax(out_o))}")
else:
    print("  Could not determine input shape — skipping.")

# ── 7. Save summary to JSON ───────────────────────────────────
summary = {
    "model_path":     MODEL_PATH,
    "input_shape":    list(model.input_shape),
    "output_shape":   list(model.output_shape),
    "num_classes":    int(NUM_CLASSES),
    "input_samples":  int(INPUT_SAMPLES) if INPUT_SAMPLES else None,
    "input_leads":    int(INPUT_LEADS) if INPUT_LEADS else None,
    "last_activation": cfg.get("activation", "unknown"),
}
with open("model_info.json", "w") as f:
    json.dump(summary, f, indent=2)

print("\n[7] Saved model_info.json")
print("=" * 60)
print("DONE. Share the output above to determine correct CLASS_LABELS.")
print("=" * 60)
