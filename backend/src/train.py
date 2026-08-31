import os
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from tqdm import tqdm

from src.preprocess import SAROilSpillDataset, get_transforms
from src.model import get_oil_spill_model
from src.metrics import compute_iou, compute_dice

# Configurations
BATCH_SIZE = 8
EPOCHS = 10
LR = 1e-3
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

DATASET_ROOT = "datasets"
IMAGES_DIR = os.path.join(DATASET_ROOT, "images")
MASKS_DIR = os.path.join(DATASET_ROOT, "masks")

os.makedirs("models", exist_ok=True)
os.makedirs("outputs", exist_ok=True)


def train():
    print(f"Using device: {DEVICE}")
    train_tf, val_tf = get_transforms(img_size=256)

    dataset = SAROilSpillDataset(IMAGES_DIR, MASKS_DIR, transform=train_tf)
    print(f"Total training samples: {len(dataset)}")

    if len(dataset) == 0:
        print("❌ Dataset empty hai! Check karein ki 'datasets/images' mein images hain ya nahi.")
        return

    loader = DataLoader(dataset, batch_size=BATCH_SIZE, shuffle=True, drop_last=True)

    model = get_oil_spill_model().to(DEVICE)
    optimizer = torch.optim.AdamW(model.parameters(), lr=LR)
    criterion = nn.BCEWithLogitsLoss()

    best_loss = float("inf")

    for epoch in range(1, EPOCHS + 1):
        model.train()
        running_loss = 0.0
        running_iou = 0.0

        pbar = tqdm(loader, desc=f"Epoch {epoch}/{EPOCHS}")
        for images, masks in pbar:
            images = images.to(DEVICE)
            masks = masks.to(DEVICE)

            optimizer.zero_grad()
            outputs = model(images)
            loss = criterion(outputs, masks)
            loss.backward()
            optimizer.step()

            running_loss += loss.item()
            preds = torch.sigmoid(outputs)
            running_iou += compute_iou(preds, masks)

            pbar.set_postfix({"Loss": f"{loss.item():.4f}"})

        avg_loss = running_loss / len(loader)
        avg_iou = running_iou / len(loader)
        print(f"Epoch [{epoch}/{EPOCHS}] -> Loss: {avg_loss:.4f} | IoU: {avg_iou:.4f}")

        # Save Best Model
        if avg_loss < best_loss:
            best_loss = avg_loss
            torch.save(model.state_dict(), "models/best_oil_spill_model.pth")
            print("  --> Best model weights saved!")

    print("\n✅ Training Complete! Model saved at 'models/best_oil_spill_model.pth'")


if __name__ == "__main__":
    train()