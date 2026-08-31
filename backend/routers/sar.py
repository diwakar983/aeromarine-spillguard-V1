from typing import Optional, Dict, Any
from fastapi import APIRouter, Depends, Request
from backend.services.forensic_service import generate_sar_inspection
from backend.core.auth import require_investigation_access
from backend.db.models import User

router = APIRouter(prefix="/api/sar", tags=["SAR"])

@router.post("/inspect")
async def inspect_sar_patch(
    request: Request,
    current_user: User = Depends(require_investigation_access),
):
    """
    Protected Investigation API: High-resolution Synthetic Aperture Radar (SAR) patch analysis.
    Supports real image file uploads (.png, .jpg, .jpeg, .tif, .tiff) and JSON telemetry payloads.
    """
    content_type = request.headers.get("content-type", "")
    data: Dict[str, Any] = {}

    if "multipart/form-data" in content_type:
        form = await request.form()
        uploaded_file = form.get("file") or form.get("image")
        if uploaded_file and hasattr(uploaded_file, "filename"):
            file_bytes = await uploaded_file.read()
            data["image_bytes"] = file_bytes
            data["filename"] = uploaded_file.filename
        for key in form:
            if key not in ("file", "image"):
                data[key] = form.get(key)
    else:
        try:
            data = await request.json()
        except Exception:
            data = {}

    result = await generate_sar_inspection(data)
    return result



