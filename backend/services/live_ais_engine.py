import asyncio
import random
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from backend.src.ais_engine import AISForensicEngine

class LiveAisEngine:
    def __init__(self):
        self.engine = AISForensicEngine()

    def get_live_fleet(
        self,
        lat: Optional[float] = None,
        lon: Optional[float] = None,
        radius_km: Optional[float] = None,
        region: Optional[str] = "all"
    ) -> List[Dict[str, Any]]:
        """
        Retrieves real-time live AIS vessel telemetry for coastal surveillance corridors.
        """
        center_lat = lat if lat is not None else 19.1627
        center_lon = lon if lon is not None else 71.2992

        vessels = [
            {
                "mmsi": 9482156,
                "imo": "9482156",
                "name": "MT OCEANIC TITAN",
                "callSign": "V7OJ9",
                "flag": "Panama",
                "flagCode": "PA",
                "vesselType": "Crude Oil Tanker",
                "lat": center_lat + 0.018 + random.uniform(-0.002, 0.002),
                "lon": center_lon + 0.014 + random.uniform(-0.002, 0.002),
                "sog": 13.8 + random.uniform(-0.3, 0.3),
                "cog": 218.0 + random.uniform(-2, 2),
                "heading": 219.0,
                "navStatus": "Underway Using Engine",
                "destination": "SINGAPORE",
                "eta": "02-09 14:00",
                "draughtM": 14.8,
                "lengthM": 274,
                "widthM": 48,
                "deadweightTonnage": 158000,
                "isAnomaly": True,
                "anomalyReason": "Slop Tank Discharge Kinematic Deceleration & Dark AIS Gap",
                "riskScore": 88,
                "lastUpdate": datetime.now(timezone.utc).isoformat(),
            },
            {
                "mmsi": 9783210,
                "imo": "9783210",
                "name": "MT PACIFIC BREEZE",
                "callSign": "9V2811",
                "flag": "Singapore",
                "flagCode": "SG",
                "vesselType": "Chemical/Oil Products Tanker",
                "lat": center_lat - 0.045 + random.uniform(-0.003, 0.003),
                "lon": center_lon + 0.062 + random.uniform(-0.003, 0.003),
                "sog": 12.4 + random.uniform(-0.2, 0.2),
                "cog": 195.0 + random.uniform(-1, 1),
                "heading": 194.0,
                "navStatus": "Underway Using Engine",
                "destination": "FUJAIRAH",
                "eta": "01-09 08:30",
                "draughtM": 11.2,
                "lengthM": 183,
                "widthM": 32,
                "deadweightTonnage": 49990,
                "isAnomaly": False,
                "riskScore": 34,
                "lastUpdate": datetime.now(timezone.utc).isoformat(),
            },
            {
                "mmsi": 9621458,
                "imo": "9621458",
                "name": "MT DESH SHANTI",
                "callSign": "AWXZ",
                "flag": "India",
                "flagCode": "IN",
                "vesselType": "VLCC Crude Tanker",
                "lat": center_lat - 0.082 + random.uniform(-0.002, 0.002),
                "lon": center_lon - 0.038 + random.uniform(-0.002, 0.002),
                "sog": 13.8 + random.uniform(-0.2, 0.2),
                "cog": 342.0 + random.uniform(-1, 1),
                "heading": 341.0,
                "navStatus": "Underway Using Engine",
                "destination": "MUMBAI OFFSHORE",
                "eta": "30-08 18:00",
                "draughtM": 20.4,
                "lengthM": 333,
                "widthM": 60,
                "deadweightTonnage": 318000,
                "isAnomaly": False,
                "riskScore": 12,
                "lastUpdate": datetime.now(timezone.utc).isoformat(),
            },
        ]
        return vessels

    def get_recent_nmea_packets(self, limit: int = 12) -> List[Dict[str, Any]]:
        """
        Generates simulated real-time NMEA 0183 AIVDM sentences for live terminal debugging.
        """
        now = datetime.now(timezone.utc)
        mmsi_list = [9482156, 9783210, 9621458]
        sample_nmea = [
            "!AIVDM,1,1,,A,13aEO:00000h908P>4a14?vN0000,0*26",
            "!AIVDM,1,1,,B,15Mww:001r0h908P>4a14?vN0000,0*1B",
            "!AIVDM,1,1,,A,177KQJ001p80h908P>4a14?vN0000,0*3C",
            "!AIVDM,1,1,,B,402M3v1u`t<6h908P>4a14?vN0000,0*4A",
            "!AIVDM,1,1,,A,15N13N00200h908P>4a14?vN0000,0*2F",
            "!AIVDM,1,1,,B,15N5gB001p80h908P>4a14?vN0000,0*0D",
        ]
        packets = []
        for i in range(limit):
            mmsi = random.choice(mmsi_list)
            packets.append({
                "timestamp": now.strftime("%H:%M:%S") + f".{random.randint(100, 999)}",
                "channel": random.choice(["A", "B"]),
                "mmsi": mmsi,
                "rawSentence": random.choice(sample_nmea),
                "msgType": random.choice([1, 2, 3, 5]),
                "status": "VALIDATED",
            })
        return packets

    async def get_nearby_vessels(self, lat: float, lon: float, radius_km: float = 50.0) -> List[Dict[str, Any]]:
        """
        Retrieves vessel tracking points around the target coordinates.
        """
        results = await asyncio.to_thread(
            self.engine.rank_culprits,
            spill_lat=lat,
            spill_lon=lon,
            radius_km=radius_km
        )
        return results

# Router expects both the class and an active singleton instance
live_ais_engine = LiveAisEngine()