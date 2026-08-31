import os
import glob
import sys
import numpy as np
import cv2
import matplotlib.pyplot as plt

# Dataset ka root path (VS Code ke hisab se set karein)
DATASET_DIR = "datasets"


def find_files(directory):
    extensions = ["*.png", "*.PNG", "*.tif", "*.tiff", "*.jpg", "*.jpeg"]
    image_files = []

    for ext in extensions:
        image_files.extend(
            glob.glob(
                os.path.join(directory, "**", ext),
                recursive=True
            )
        )

    # Masks folder ki files ko exclude karke sirf images filter karein
    valid_images = [f for f in image_files if "mask" not in f.lower()]
    return sorted(set(valid_images))


files = find_files(DATASET_DIR)

print("=" * 36)
print("SAR DATASET CHECK")
print("=" * 36)
print(f"Dataset folder: {DATASET_DIR}")
print(f"Images found:   {len(files)}")

if not files:
    print("\n❌ No image files found.")
    print("Folder path check karein ya zip extract hua hai ya nahi dekhein.")
    sys.exit()

print("\nFirst 5 files:")
for file in files[:5]:
    print(file)

# First image inspect
file_path = files[0]

print("\n" + "=" * 36)
print("READING SAMPLE IMAGE")
print("=" * 36)

# Load image (OpenCV se grayscale SAR read karein)
image = cv2.imread(file_path, cv2.IMREAD_UNCHANGED)
if image is None:
    raise FileNotFoundError(f"Could not read image: {file_path}")

image = np.squeeze(image)

print(f"File:      {file_path}")
print(f"Shape:     {image.shape}")
print(f"Data type: {image.dtype}")
print(f"Min:       {np.nanmin(image):.2f}")
print(f"Max:       {np.nanmax(image):.2f}")

# Channel formatting
if image.ndim == 2:
    display_img = image
elif image.ndim == 3:
    display_img = image[:, :, 0] if image.shape[-1] <= 4 else image[0]

# SAR Dynamic Range Stretch (2nd to 98th Percentile)
p2, p98 = np.percentile(display_img, (2, 98))

# Display Plot
plt.figure(figsize=(8, 6))
plt.imshow(display_img, cmap="gray", vmin=p2, vmax=p98)
plt.title(f"SAR Preview: {os.path.basename(file_path)}")
plt.axis("off")
plt.tight_layout()
plt.show()