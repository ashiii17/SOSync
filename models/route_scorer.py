"""
Safe Route Engine
Scores route segments based on incident density, time-of-day,
and generates safer path recommendations.
"""

import math
from datetime import datetime


def haversine_distance(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Calculate distance between two GPS coords in meters."""
    R = 6371000  # Earth radius in meters
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lng2 - lng1)
    a = math.sin(dphi / 2)**2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2)**2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def score_route_segment(
    waypoints: list,
    incidents: list,
    hour: int = None
) -> dict:
    """
    Score a route based on nearby incidents.
    
    Args:
        waypoints: list of {lat, lng}
        incidents: list of {lat, lng, severity, category, timestamp}
        hour: hour of day (0-23), defaults to current
    
    Returns:
        dict with safety_score (0-100), risk_level, warnings
    """
    if hour is None:
        hour = datetime.now().hour

    # Night-time multiplier (higher risk 10pm–5am)
    night_multiplier = 1.5 if (hour >= 22 or hour <= 5) else 1.0

    severity_weights = {"low": 1, "medium": 2, "high": 4, "critical": 8}

    total_risk = 0
    warnings = []
    category_counts = {}

    for point in waypoints:
        point_risk = 0

        for incident in incidents:
            dist = haversine_distance(
                point["lat"], point["lng"],
                incident["lat"], incident["lng"]
            )

            # Only consider incidents within 300m of waypoint
            if dist <= 300:
                weight = severity_weights.get(incident.get("severity", "medium"), 2)

                # Recency decay: 30-day half-life
                days_old = incident.get("days_old", 0)
                recency_factor = max(0.2, 1 - (days_old / 60))

                # Distance decay: closer = more dangerous
                dist_factor = max(0.1, 1 - (dist / 300))

                risk_contribution = weight * recency_factor * dist_factor * night_multiplier
                point_risk += risk_contribution

                cat = incident.get("category", "other")
                category_counts[cat] = category_counts.get(cat, 0) + 1

                if dist <= 100 and weight >= 4:
                    warnings.append({
                        "type": cat,
                        "distance": round(dist),
                        "severity": incident.get("severity")
                    })

        total_risk += point_risk

    avg_risk = total_risk / max(len(waypoints), 1)

    # Convert to 0-100 safety score (inverse of risk)
    # Risk 0 = Safety 100, Risk 10+ = Safety 0
    safety_score = max(0, min(100, round(100 - (avg_risk * 5))))

    risk_level = (
        "low" if safety_score >= 75 else
        "moderate" if safety_score >= 50 else
        "high" if safety_score >= 25 else
        "critical"
    )

    # De-duplicate warnings
    seen = set()
    unique_warnings = []
    for w in warnings:
        key = f"{w['type']}_{w['distance']}"
        if key not in seen:
            seen.add(key)
            unique_warnings.append(w)

    return {
        "safetyScore": safety_score,
        "riskLevel": risk_level,
        "warnings": unique_warnings[:5],  # top 5
        "incidentBreakdown": category_counts,
        "nightMultiplierApplied": night_multiplier > 1,
        "message": _generate_route_message(safety_score, night_multiplier > 1)
    }


def compare_routes(routes: list, incidents: list, hour: int = None) -> list:
    """
    Compare multiple route options and rank by safety.
    
    Args:
        routes: list of route objects, each with {id, waypoints, distance_m, duration_s}
        incidents: incident data
    
    Returns:
        Routes sorted safest-first with scores
    """
    scored = []
    for route in routes:
        score_result = score_route_segment(
            route.get("waypoints", []),
            incidents,
            hour
        )
        scored.append({
            **route,
            "safety": score_result,
            "combinedScore": _combined_score(
                score_result["safetyScore"],
                route.get("distance_m", 0),
                route.get("duration_s", 0)
            )
        })

    # Sort: safest first, with mild preference for shorter routes
    scored.sort(key=lambda r: r["combinedScore"], reverse=True)

    # Tag the recommended route
    if scored:
        scored[0]["recommended"] = True
        scored[0]["recommendedReason"] = "Safest available route"

    return scored


def _combined_score(safety_score: float, distance_m: float, duration_s: float) -> float:
    """Blend safety score with convenience (shorter = better)."""
    # Normalize distance (assume max reasonable detour = 5km)
    dist_penalty = min(1.0, distance_m / 5000) * 15
    return safety_score - dist_penalty


def _generate_route_message(safety_score: float, is_night: bool) -> str:
    """Human-readable safety message for the route."""
    time_ctx = "at night" if is_night else "at this time"

    if safety_score >= 80:
        return f"This route is safe {time_ctx}. No significant incidents reported nearby."
    elif safety_score >= 60:
        return f"This route is moderately safe {time_ctx}. Stay aware of your surroundings."
    elif safety_score >= 40:
        return f"Caution advised on this route {time_ctx}. Some incidents reported in the area."
    else:
        return f"High risk route {time_ctx}. Consider an alternative path or travel with company."
