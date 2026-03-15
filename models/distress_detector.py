"""
Distress Detection Engine
Analyzes voice features, movement patterns, and location context
to compute a risk score and distress probability.

In production: replace with trained TF Lite / PyTorch models.
This implementation uses rule-based + statistical heuristics
that can be replaced with real ML inference.
"""

import numpy as np
from scipy import stats
import json


# ─── VOICE ANALYSIS ─────────────────────────────────────────────────────────

def analyze_voice(voice_data: dict) -> dict:
    """
    Analyze voice features for distress indicators.
    
    In production: pass MFCCs (Mel Frequency Cepstral Coefficients) through
    a trained CNN/LSTM model trained on distress speech datasets.
    
    voice_data keys:
        - pitch_mean: average pitch (Hz)
        - pitch_std: pitch variation
        - energy_mean: average energy
        - energy_std: energy variation
        - speaking_rate: syllables per second
        - zero_crossing_rate: signal zero-crossings
        - mfcc: list of MFCC coefficients (optional)
    """
    if not voice_data:
        return {"distress": False, "confidence": 0.0, "score": 0}

    score = 0
    indicators = []

    # High pitch variance = panic / distress
    pitch_std = voice_data.get("pitch_std", 0)
    if pitch_std > 30:
        score += 25
        indicators.append("high_pitch_variance")

    # High energy = shouting / screaming
    energy_mean = voice_data.get("energy_mean", 0)
    if energy_mean > 0.7:
        score += 20
        indicators.append("high_energy")

    # Very fast speaking rate = panic
    speaking_rate = voice_data.get("speaking_rate", 0)
    if speaking_rate > 6:
        score += 15
        indicators.append("rapid_speech")

    # High ZCR = sharp/harsh sounds (screaming, crying)
    zcr = voice_data.get("zero_crossing_rate", 0)
    if zcr > 0.15:
        score += 15
        indicators.append("high_zcr")

    # Pitch mean elevated = stress
    pitch_mean = voice_data.get("pitch_mean", 0)
    if pitch_mean > 250:  # Hz, average female ~200, male ~120
        score += 10
        indicators.append("elevated_pitch")

    # Trembling voice (high energy_std)
    energy_std = voice_data.get("energy_std", 0)
    if energy_std > 0.3:
        score += 15
        indicators.append("trembling_voice")

    score = min(100, score)
    confidence = score / 100

    return {
        "distress": score > 50,
        "score": score,
        "confidence": round(confidence, 2),
        "indicators": indicators
    }


# ─── MOVEMENT ANALYSIS ──────────────────────────────────────────────────────

def analyze_movement(movement_data: dict) -> dict:
    """
    Detect anomalous movement patterns.
    
    In production: Use accelerometer/gyroscope time-series data
    with a trained LSTM model for fall detection, running, struggling.
    
    movement_data keys:
        - accelerometer: list of {x, y, z} readings
        - speed_kmh: current GPS speed
        - speed_change: speed delta in last 10s
        - heading_change: direction change degrees
        - is_running: bool from step detector
        - is_falling: bool from fall detector
        - location_jump: unexpected location change (meters)
    """
    if not movement_data:
        return {"anomaly": False, "score": 0, "confidence": 0.0}

    score = 0
    indicators = []

    # Fall detection
    if movement_data.get("is_falling"):
        score += 40
        indicators.append("fall_detected")

    # Sudden rapid movement / running
    if movement_data.get("is_running"):
        score += 15
        indicators.append("running")

    # Abnormal speed change (grabbed into vehicle, or sudden stop)
    speed_change = abs(movement_data.get("speed_change", 0))
    if speed_change > 30:  # km/h change in 10 seconds
        score += 25
        indicators.append("sudden_speed_change")

    # Erratic heading (struggling, being dragged)
    heading_change = abs(movement_data.get("heading_change", 0))
    if heading_change > 90:  # degrees
        score += 15
        indicators.append("erratic_movement")

    # Accelerometer spike analysis
    accel_readings = movement_data.get("accelerometer", [])
    if accel_readings:
        magnitudes = [
            np.sqrt(r.get("x", 0)**2 + r.get("y", 0)**2 + r.get("z", 0)**2)
            for r in accel_readings
        ]
        if magnitudes:
            accel_std = np.std(magnitudes)
            accel_max = max(magnitudes)

            if accel_max > 25:  # m/s² impact (fall/struggle threshold)
                score += 20
                indicators.append("impact_detected")
            if accel_std > 8:
                score += 10
                indicators.append("high_movement_variance")

    # Unexpected location jump (GPS spoofing or vehicle change)
    location_jump = movement_data.get("location_jump", 0)
    if location_jump > 500:  # meters
        score += 15
        indicators.append("location_jump")

    score = min(100, score)
    return {
        "anomaly": score > 40,
        "score": score,
        "confidence": round(score / 100, 2),
        "indicators": indicators
    }


# ─── ROUTE DEVIATION ANALYSIS ───────────────────────────────────────────────

def analyze_route_deviation(route_data: dict) -> dict:
    """
    Detect if user has deviated from expected route.
    
    route_data keys:
        - expected_path: list of {lat, lng} waypoints
        - current_location: {lat, lng}
        - deviation_meters: pre-computed deviation
        - is_in_safe_zone: bool
    """
    if not route_data:
        return {"deviation": False, "score": 0}

    score = 0
    indicators = []

    deviation = route_data.get("deviation_meters", 0)
    if deviation > 200:
        score += 30
        indicators.append("route_deviation_200m")
    if deviation > 500:
        score += 20
        indicators.append("route_deviation_500m")

    if not route_data.get("is_in_safe_zone", True):
        score += 20
        indicators.append("outside_safe_zone")

    score = min(100, score)
    return {"deviation": score > 30, "score": score, "indicators": indicators}


# ─── MASTER RISK SCORER ─────────────────────────────────────────────────────

def compute_risk_score(
    voice_result: dict,
    movement_result: dict,
    route_result: dict,
    area_risk_score: float = 0
) -> dict:
    """
    Combine all signals into a final risk score and recommendation.
    Uses weighted average with thresholds.
    """

    # Weights
    voice_weight = 0.35
    movement_weight = 0.35
    route_weight = 0.15
    area_weight = 0.15

    voice_score = voice_result.get("score", 0)
    movement_score = movement_result.get("score", 0)
    route_score = route_result.get("score", 0)

    weighted_score = (
        voice_score * voice_weight +
        movement_score * movement_weight +
        route_score * route_weight +
        area_risk_score * area_weight
    )

    risk_score = min(100, round(weighted_score))

    # Determine level
    if risk_score >= 80:
        level = "critical"
        recommendation = "auto_sos"
    elif risk_score >= 60:
        level = "high"
        recommendation = "confirm_sos"
    elif risk_score >= 40:
        level = "moderate"
        recommendation = "alert_user"
    else:
        level = "low"
        recommendation = "monitor"

    all_indicators = (
        voice_result.get("indicators", []) +
        movement_result.get("indicators", []) +
        route_result.get("indicators", [])
    )

    return {
        "riskScore": risk_score,
        "level": level,
        "recommendation": recommendation,
        "distressDetected": voice_result.get("distress", False),
        "movementAnomaly": movement_result.get("anomaly", False),
        "voiceDistress": voice_result.get("distress", False),
        "confidence": round((voice_result.get("confidence", 0) + movement_result.get("confidence", 0)) / 2, 2),
        "triggers": all_indicators,
        "breakdown": {
            "voiceScore": voice_score,
            "movementScore": movement_score,
            "routeScore": route_score,
            "areaRisk": area_risk_score
        }
    }
