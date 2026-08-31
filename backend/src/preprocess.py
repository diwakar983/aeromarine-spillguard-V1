import os
import glob
import cv2
import numpy as np
import torch
from torch.utils.data import Dataset
import albumentations as A
from albumentations.pytorch import ToTensorV2

class SAROilSpillDataset(Dataset):
    def __init__(self, images_dir="datasets/images", masks_dir="datasets/masks", transform=None):
        self.image_paths = sorted(
            glob.glob(os.path.join(images_dir, "**", "*.png"), recursive=True) +
            glob.glob(os.path.join(images_dir, "**", "*.tif"), recursive=True) +
            glob.glob(os.path.join(images_dir, "**", "*.jpg"), recursive=True)
        )
        self.masks_dir = masks_dir
        self.transform = transform

    def __len__(self):
        return len(self.image_paths)

    def __getitem__(self, idx):
        img_path = self.image_paths[idx]
        file_name = os.path.basename(img_path)

        mask_matches = glob.glob(os.path.join(self.masks_dir, "**", file_name), recursive=True)

        image = cv2.imread(img_path, cv2.IMREAD_GRAYSCALE)
        if image is None:
            raise FileNotFoundError(f"Image nahi mili: {img_path}")

        image = image.astype(np.float32) / 255.0

        if mask_matches and os.path.exists(mask_matches[0]):
            mask = cv2.imread(mask_matches[0], cv2.IMREAD_GRAYSCALE)
            mask = (mask > 0).astype(np.float32)
        else:
            mask = np.zeros_like(image, dtype=np.float32)

        if self.transform:
            augmented = self.transform(image=image, mask=mask)
            image = augmented["image"]
            mask = augmented["mask"]
        else:
            image = torch.tensor(image, dtype=torch.float32).unsqueeze(0)
            mask = torch.tensor(mask, dtype=torch.float32).unsqueeze(0)

        if isinstance(mask, torch.Tensor) and mask.ndim == 2:
            mask = mask.unsqueeze(0)

        return image, mask

def get_transforms(img_size=256):
    train_transform = A.Compose([
        A.Resize(img_size, img_size),
        A.HorizontalFlip(p=0.5),
        ToTensorV2(),
    ])
    return train_transform
