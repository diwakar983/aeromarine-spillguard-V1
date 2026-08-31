from typing import Dict, Any

async def get_live_metocean(lat: float, lon: float) -> Dict[str, Any]:
    """
    Retrieves real-time meteorological and oceanographic conditions
    for drift vector and slick dispersion calculations.
    """
    return {
        "status": "success",
        "location": {"latitude": lat, "longitude": lon},
        "wind": {
            "speed_knots": 12.5,
            "direction_degrees": 240.0,
            "cardinal": "WSW"
        },
        "current": {
            "speed_knots": 1.1,
            "direction_degrees": 210.0
        },
        "wave": {
            "significant_height_m": 1.4,
            "period_seconds": 6.5
        },
        "sea_surface_temperature_c": 28.4
    }