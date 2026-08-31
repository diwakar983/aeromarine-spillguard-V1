import os
import glob
import cv2
import numpy as np
import torch
import matplotlib.pyplot as plt
from src.model import get_oil_spill_model

MODEL_PATH = "models/best_oil_spill_model.pth"
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
OUTPUT_DIR = "outputs"
os.makedirs(OUTPUT_DIR, exist_ok=True)


def predict(image_path, threshold=0.5):
    # 1. Model Load
    model = get_oil_spill_model()
    model.load_state_dict(torch.load(MODEL_PATH, map_location=DEVICE))
    model.to(DEVICE)
    model.eval()

    # 2. Image Preprocessing
    orig_img = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    if orig_img is None:
        raise FileNotFoundError(f"Image nahi mili: {image_path}")

    h, w = orig_img.shape
    resized = cv2.resize(orig_img, (256, 256))
    norm_img = resized.astype(np.float32) / 255.0
    tensor_img = torch.tensor(norm_img, dtype=torch.float32).unsqueeze(0).unsqueeze(0).to(DEVICE)

    # 3. Model Inference
    with torch.no_grad():
        output = model(tensor_img)
        pred_mask = torch.sigmoid(output).squeeze().cpu().numpy()

    # 4. Post-processing & Thresholding
    binary_mask = (pred_mask > threshold).astype(np.uint8)
    binary_mask_resized = cv2.resize(binary_mask, (w, h), interpolation=cv2.INTER_NEAREST)

    # Spill Area Calculation (pixels count)
    spill_pixels = np.sum(binary_mask_resized)
    spill_detected = spill_pixels > 50

    # 5. Result Plot Save
    plt.figure(figsize=(10, 5))
    
    plt.subplot(1, 2, 1)
    plt.imshow(orig_img, cmap="gray")
    plt.title("Input SAR Image")
    plt.axis("off")

    plt.subplot(1, 2, 2)
    plt.imshow(orig_img, cmap="gray")
    plt.imshow(binary_mask_resized, cmap="autumn", alpha=0.5)
    plt.title(f"Spill Detected: {spill_detected} ({spill_pixels} px)")
    plt.axis("off")

    out_path = os.path.join(OUTPUT_DIR, f"result_{os.path.basename(image_path)}")
    plt.tight_layout()
    plt.savefig(out_path)
    plt.close()

    print(f"✅ Prediction saved: {out_path} | Spill Detected: {spill_detected}")


if __name__ == "__main__":
    # Test on any image from validation/test folder
    sample_images = glob.glob("datasets/images/**/*.png", recursive=True)
    if sample_images:
        predict(sample_images[0])
    else:
        print("Test image nahi mili.")