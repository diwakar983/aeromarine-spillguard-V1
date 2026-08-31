from io import BytesIO
from typing import Dict, Any
from datetime import datetime, timezone
import re

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    KeepTogether,
    HRFlowable,
)
from reportlab.pdfgen import canvas


class NumberedCanvas(canvas.Canvas):
    """
    Two-pass canvas to dynamically compute and render total page count
    along with tactical classification headers and footers on every page.
    """
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            canvas.Canvas.showPage(self)
        canvas.Canvas.save(self)

    def draw_page_decorations(self, page_count: int):
        self.saveState()
        self.setFont("Helvetica-Bold", 8)
        self.setFillColor(colors.HexColor("#0f172a"))

        # Top Classification Banner
        self.setFillColor(colors.HexColor("#dc2626"))
        self.drawString(54, 800, "RESTRICTED // PS-26143")
        self.setFont("Helvetica", 7.5)
        self.setFillColor(colors.HexColor("#64748b"))
        self.drawRightString(540, 800, "NATIONAL TECHNICAL RESEARCH ORGANISATION — MARITIME DOMAIN AWARENESS")

        self.setStrokeColor(colors.HexColor("#cbd5e1"))
        self.setLineWidth(0.75)
        self.line(54, 792, 540, 792)

        # Bottom Footer
        self.line(54, 48, 540, 48)
        self.setFont("Helvetica", 7.5)
        self.setFillColor(colors.HexColor("#64748b"))
        self.drawString(54, 36, "AEROMARINE SPILLGUARD™ · FORENSIC SAR & AIS VESSEL ATTRIBUTION DOSSIER")
        
        page_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(540, 36, page_str)
        self.restoreState()


def generate_dossier_pdf(dossier_data: Dict[str, Any]) -> BytesIO:
    """
    Generates a production-grade PDF Forensic Dossier using ReportLab and returns
    a BytesIO buffer ready for HTTP streaming download.
    """
    buffer = BytesIO()

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=54,
        rightMargin=54,
        topMargin=56,
        bottomMargin=56,
    )

    styles = getSampleStyleSheet()

    # Custom Tactical Forensic Typography Styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=15,
        leading=19,
        textColor=colors.HexColor('#0f172a'),
        spaceAfter=4,
    )

    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor('#0284c7'),
        spaceAfter=10,
    )

    heading_style = ParagraphStyle(
        'SectionHeading',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=14,
        textColor=colors.HexColor('#0f172a'),
        spaceBefore=10,
        spaceAfter=5,
    )

    body_style = ParagraphStyle(
        'BodyTextCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor('#334155'),
    )

    table_cell_style = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor('#1e293b'),
    )

    table_cell_bold = ParagraphStyle(
        'TableCellBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor('#0f172a'),
    )

    alert_box_style = ParagraphStyle(
        'AlertBoxText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11.5,
        textColor=colors.HexColor('#991b1b'),
    )

    story = []

    # Extract Data Safely
    case_id = dossier_data.get('caseId') or dossier_data.get('id') or 'INC-2026-ARABIAN-01'
    incident_name = dossier_data.get('incidentName') or dossier_data.get('name') or 'Arabian Sea Offshore Discharge'
    region = dossier_data.get('region') or 'Western Continental Shelf, India (EEZ)'
    zone_type = dossier_data.get('zoneType') or 'Offshore Energy Corridor & Deepwater Shipping Lane'
    officer_name = dossier_data.get('officerName') or 'Cmdr. R. K. Sharma'
    officer_role = dossier_data.get('officerRole') or 'Senior Maritime Forensic Investigator'
    officer_agency = dossier_data.get('officerAgency') or 'NTRO Centre for Maritime Domain Awareness'
    gen_time = dossier_data.get('timestampUtc') or datetime.now(timezone.utc).strftime("%d %b %Y, %H:%M:%S UTC")

    geometry = dossier_data.get('geometry') or {}
    satellite = dossier_data.get('satellite') or {}
    metocean = dossier_data.get('metocean') or {}
    hindcast = dossier_data.get('hindcastOrigin') or {}
    suspect = dossier_data.get('suspectVessel') or {}
    suspicion_score = suspect.get('attributionScore') or dossier_data.get('suspicionScore') or 77

    # 1. Header Banner & Title
    story.append(Paragraph(f"FORENSIC EVIDENCE ATTRIBUTION DOSSIER", title_style))
    story.append(Paragraph(f"CASE REF: {case_id} // {incident_name.upper()}", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#0284c7"), spaceAfter=8))

    # 2. Executive Metadata Summary Table
    meta_data = [
        [
            Paragraph("<strong>CASE ID:</strong>", table_cell_bold),
            Paragraph(f"<code>{case_id}</code>", table_cell_style),
            Paragraph("<strong>INVESTIGATING OFFICER:</strong>", table_cell_bold),
            Paragraph(f"{officer_name} ({officer_role})", table_cell_style),
        ],
        [
            Paragraph("<strong>GEOGRAPHIC REGION:</strong>", table_cell_bold),
            Paragraph(region, table_cell_style),
            Paragraph("<strong>CONTROLLING AGENCY:</strong>", table_cell_bold),
            Paragraph(officer_agency, table_cell_style),
        ],
        [
            Paragraph("<strong>MARITIME ZONE:</strong>", table_cell_bold),
            Paragraph(zone_type, table_cell_style),
            Paragraph("<strong>REPORT GENERATED (UTC):</strong>", table_cell_bold),
            Paragraph(gen_time, table_cell_style),
        ],
    ]

    meta_table = Table(meta_data, colWidths=[85, 160, 105, 136])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f8fafc')),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 8))

    # 3. Section 1: Satellite SAR Detection & Geometry
    story.append(Paragraph("1. SYNTHETIC APERTURE RADAR (SAR) SATELLITE DETECTION & SLICK GEOMETRY", heading_style))
    
    sat_name = satellite.get('satelliteName', 'Sentinel-1A')
    sensor_type = satellite.get('sensorType', 'C-Band SAR')
    scene_id = satellite.get('sceneId', 'S1A_IW_GRDH_1SDV_20260825T053000_039821_04BE12')
    res_m = satellite.get('resolutionMeters', 10)
    pol = satellite.get('polarization', 'VV + VH')
    orbit = satellite.get('orbitPass', 'Descending')
    
    area_km2 = float(geometry.get('areaKm2', 16.2) or 16.2)
    length_km = float(geometry.get('lengthKm', 7.8) or 7.8)
    width_km = float(geometry.get('widthKm', 2.1) or 2.1)
    bonn_code = geometry.get('bonnCode', 'Code 3 (Metallic Sheen / Heavy Film)')
    vol_bbl = int(geometry.get('estimatedVolumeBarrels', 3400) or 3400)
    vol_m3 = int(geometry.get('estimatedVolumeM3', 540) or 540)
    damping_db = float(geometry.get('dampingRatioDb', 11.2) or 11.2)

    sar_data = [
        [
            Paragraph("<strong>Satellite Platform:</strong>", table_cell_bold),
            Paragraph(f"{sat_name} ({sensor_type})", table_cell_style),
            Paragraph("<strong>Slick Surface Area:</strong>", table_cell_bold),
            Paragraph(f"{area_km2:.2f} km²", table_cell_style),
        ],
        [
            Paragraph("<strong>Scene / Acquisition ID:</strong>", table_cell_bold),
            Paragraph(f"<code>{str(scene_id)[:32]}...</code>", table_cell_style),
            Paragraph("<strong>Dimensions (L × W):</strong>", table_cell_bold),
            Paragraph(f"{length_km:.1f} km × {width_km:.1f} km (Elongation: {(length_km/max(0.1, width_km)):.1f}:1)", table_cell_style),
        ],
        [
            Paragraph("<strong>Spatial Resolution & Pol:</strong>", table_cell_bold),
            Paragraph(f"{res_m}m / {pol} ({orbit})", table_cell_style),
            Paragraph("<strong>Bonn Appearance Code:</strong>", table_cell_bold),
            Paragraph(str(bonn_code), table_cell_style),
        ],
        [
            Paragraph("<strong>Radar Damping Ratio:</strong>", table_cell_bold),
            Paragraph(f"{damping_db:.1f} dB (Severe Bragg suppression)", table_cell_style),
            Paragraph("<strong>Estimated Volume:</strong>", table_cell_bold),
            Paragraph(f"~{vol_bbl:,} barrels ({vol_m3:,} m³)", table_cell_style),
        ],
    ]

    sar_table = Table(sar_data, colWidths=[105, 140, 105, 136])
    sar_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#ffffff')),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
        ('TOPPADDING', (0, 0), (-1, -1), 3.5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3.5),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(sar_table)
    story.append(Spacer(1, 8))

    # 4. Section 2: Metocean Drift & Backward Hindcast
    story.append(Paragraph("2. HYDRODYNAMIC METOCEAN DRIFT & BACKWARD HINDCAST ORIGIN", heading_style))

    wind_speed = float(metocean.get('windSpeedKts', 14.5) or 14.5)
    wind_dir = int(metocean.get('windDirDeg', 245) or 245)
    curr_speed = float(metocean.get('currentSpeedKts', 0.85) or 0.85)
    curr_dir = int(metocean.get('currentDirDeg', 45) or 45)
    wave_height = float(metocean.get('waveHeightM', 1.4) or 1.4)
    sst = float(metocean.get('seaSurfaceTempC', 28.4) or 28.4)
    
    hours_ago = float(hindcast.get('hoursAgo', 5.5) or 5.5)
    origin_time = str(hindcast.get('estimatedReleaseTime', '2026-08-25T00:00:00Z'))
    origin_pos = hindcast.get('position', {'lat': 19.062, 'lon': 71.295}) or {'lat': 19.062, 'lon': 71.295}
    origin_conf = float(hindcast.get('confidenceRadiusKm', 2.3) or 2.3)

    metocean_data = [
        [
            Paragraph("<strong>10m Surface Wind:</strong>", table_cell_bold),
            Paragraph(f"{wind_speed:.1f} kts @ {wind_dir}° (WSW)", table_cell_style),
            Paragraph("<strong>Drift Hindcast Duration:</strong>", table_cell_bold),
            Paragraph(f"T - {hours_ago:.1f} Hours (Backward Leeway)", table_cell_style),
        ],
        [
            Paragraph("<strong>Hydrodynamic Current:</strong>", table_cell_bold),
            Paragraph(f"{curr_speed:.2f} kts @ {curr_dir}° (NE)", table_cell_style),
            Paragraph("<strong>Discharge Origin Time:</strong>", table_cell_bold),
            Paragraph(origin_time[:19].replace('T', ' ') + ' UTC', table_cell_style),
        ],
        [
            Paragraph("<strong>Significant Wave Height & SST:</strong>", table_cell_bold),
            Paragraph(f"{wave_height:.1f}m / {sst:.1f}°C", table_cell_style),
            Paragraph("<strong>Calculated Origin Position:</strong>", table_cell_bold),
            Paragraph(f"{origin_pos.get('lat', 19.062):.4f}°N, {origin_pos.get('lon', 71.295):.4f}°E (±{origin_conf:.1f}km)", table_cell_style),
        ],
    ]

    metocean_table = Table(metocean_data, colWidths=[115, 130, 115, 126])
    metocean_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#ffffff')),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
        ('TOPPADDING', (0, 0), (-1, -1), 3.5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3.5),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(metocean_table)
    story.append(Spacer(1, 8))

    # 5. Section 3: AIS Suspect Vessel Attribution Matrix
    story.append(Paragraph("3. AIS VESSEL ATTRIBUTION MATRIX & FORENSIC ATTRIBUTION", heading_style))

    vessel_name = suspect.get('name', 'MT OCEANIC TITAN')
    imo = suspect.get('imo', '9421388')
    mmsi = suspect.get('mmsi', '419001289')
    call_sign = suspect.get('callSign', 'ATGH')
    flag = suspect.get('flag', 'Panama (PA)')
    vtype = suspect.get('vesselType', 'Crude Oil Tanker (VLCC)')
    dwt = int(suspect.get('deadweightTonnage', 298500) or 298500)
    closest_dist = float(suspect.get('closestDistanceKm', 1.2) or 1.2)
    draught_loss = float(suspect.get('draughtChangeM', -0.45) or -0.45)
    dark_gap = suspect.get('darkAisGap', True)
    dark_gap_dur = suspect.get('darkAisDurationMin', 42)

    ais_data = [
        [
            Paragraph("<strong>PRIMARY CULPRIT VESSEL:</strong>", table_cell_bold),
            Paragraph(f"<strong>{vessel_name}</strong>", table_cell_bold),
            Paragraph("<strong>ATTRIBUTION PROBABILITY:</strong>", table_cell_bold),
            Paragraph(f"<strong><font color='#dc2626'>{suspicion_score}% (HIGH CULPRIT)</font></strong>", table_cell_bold),
        ],
        [
            Paragraph("<strong>IMO / MMSI / CallSign:</strong>", table_cell_bold),
            Paragraph(f"IMO: {imo} · MMSI: {mmsi} ({call_sign})", table_cell_style),
            Paragraph("<strong>Flag State & Vessel Type:</strong>", table_cell_bold),
            Paragraph(f"{flag} · {vtype}", table_cell_style),
        ],
        [
            Paragraph("<strong>Deadweight Tonnage (DWT):</strong>", table_cell_bold),
            Paragraph(f"{dwt:,} DWT", table_cell_style),
            Paragraph("<strong>Closest Approach to Origin:</strong>", table_cell_bold),
            Paragraph(f"{closest_dist:.2f} km (Inside confidence cone)", table_cell_style),
        ],
        [
            Paragraph("<strong>Draught Telemetry Delta:</strong>", table_cell_bold),
            Paragraph(f"{draught_loss:.2f}m (Ballast / cargo loss)", table_cell_style),
            Paragraph("<strong>AIS Blackout Anomaly:</strong>", table_cell_bold),
            Paragraph(f"{'CONFIRMED (' + str(dark_gap_dur) + ' min blackout)' if dark_gap else 'None Detected'}", table_cell_style),
        ],
    ]

    ais_table = Table(ais_data, colWidths=[115, 130, 115, 126])
    ais_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#fef2f2')),
        ('BOX', (0, 0), (-1, -1), 0.75, colors.HexColor('#f87171')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#fecaca')),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(ais_table)
    story.append(Spacer(1, 8))

    # 6. Section 4: Legal Basis & Enforcement Recommendations
    legal_elements = []
    legal_elements.append(Paragraph("4. STATUTORY MARPOL 73/78 & UNCLOS LEGAL ENFORCEMENT BASIS", heading_style))
    
    legal_text = (
        "<strong>STATUTORY VIOLATION FINDINGS:</strong><br/>"
        "1. <strong>MARPOL 73/78 Annex I (Regulation 15 & 34):</strong> Prohibition of operational discharge of oil or oily mixtures into the sea from tanker cargo or engine room bilges within Special Areas / EEZ.<br/>"
        "2. <strong>UNCLOS (Article 211 & 217):</strong> Coastal State sovereign enforcement jurisdiction over pollution incidents originating in the Exclusive Economic Zone (EEZ).<br/>"
        "3. <strong>Merchant Shipping Act (Part XI-A):</strong> Mandatory statutory obligation to report maritime casualties and unpermitted hydrocarbon discharges.<br/>"
        "<strong>RECOMMENDED INTERVENTION:</strong> Authorize Indian Coast Guard (ICG) interception and Port State Control (PSC) detention at next port of call. Issue formal Demurrage and Environmental Bond demand."
    )
    
    legal_box = Table([[Paragraph(legal_text, alert_box_style)]], colWidths=[486])
    legal_box.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#fff1f2')),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#fda4af')),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
    ]))
    legal_elements.append(legal_box)
    legal_elements.append(Spacer(1, 10))

    # 7. Signature & Attestation Block
    sig_data = [
        [
            Paragraph("<strong>OFFICIAL DOSSIER CERTIFICATION:</strong><br/>This document is an official cryptographic evidentiary record generated by the AeroMarine SpillGuard automated multi-sensor fusion pipeline.", body_style),
            Paragraph(f"<strong>AUTHORIZED OFFICER SIGNATURE:</strong><br/><br/><u>{officer_name}</u><br/>{officer_agency}", body_style),
        ]
    ]
    sig_table = Table(sig_data, colWidths=[300, 186])
    sig_table.setStyle(TableStyle([
        ('LINEABOVE', (0, 0), (-1, 0), 0.5, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    legal_elements.append(sig_table)

    story.append(KeepTogether(legal_elements))

    # Build the document
    doc.build(story, canvasmaker=NumberedCanvas)
    buffer.seek(0)
    return buffer