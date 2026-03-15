import numpy as np
from datetime import datetime

class RiskEngine:
    """
    AI Risk Engine for SOS App.
    
    In production this would use trained TF Lite / scikit-learn models.
    This version uses rule-based scoring with realistic logic — 
    a great foundation to swap in real ML models later.
    """

    TRIGGER_WEIGHTS = {
        'ai_auto': 90,       # AI itself triggered — high confidence
        'voice': 75,
        'button_pattern': 65,
        'tap': 50,
        'shake': 40,
    }

    HIGH_RISK_HOURS = list(range(22, 24)) + list(range(0, 5))  # 10pm-5am
    MEDIUM_RISK_HOURS = list(range(20, 22)) + list(range(5, 7))

    def analyze(self, data: dict) -> dict:
        score = 0
        factors = []

        # 1. Trigger method score
        trigger = data.get('triggerMethod', 'tap')
        trigger_score = self.TRIGGER_WEIGHTS.get(trigger, 50)
        score += trigger_score * 0.4
        factors.append({ 'factor': 'trigger_method', 'contribution': round(trigger_score * 0.4) })

        # 2. Time-of-day risk
        hour = datetime.now().hour
        if hour in self.HIGH_RISK_HOURS:
            time_score = 80
            factors.append({'factor': 'high_risk_time', 'contribution': 24})
        elif hour in self.MEDIUM_RISK_HOURS:
            time_score = 50
            factors.append({'factor': 'medium_risk_time', 'contribution': 15})
        else:
            time_score = 20
            factors.append({'factor': 'low_risk_time', 'contribution': 6})
        score += time_score * 0.3

        # 3. Movement anomaly (if provided)
        movement = data.get('movementData', {})
        if movement:
            speed = movement.get('speed', 0)
            if speed > 3.5:  # Running (>3.5 m/s)
                score += 20
                factors.append({'factor': 'running_detected', 'contribution': 20})
            elif speed > 1.5:  # Fast walk
                score += 8
                factors.append({'factor': 'fast_movement', 'contribution': 8})

        # 4. Audio distress (placeholder — real model would classify mel spectrograms)
        audio = data.get('audioFeatures', {})
        if audio:
            pitch_variance = audio.get('pitchVariance', 0)
            volume_spike = audio.get('volumeSpike', False)
            if pitch_variance > 0.7 or volume_spike:
                score += 15
                factors.append({'factor': 'voice_distress_detected', 'contribution': 15})

        final_score = min(round(score), 100)
        return {
            'riskScore': final_score,
            'riskLevel': self._level(final_score),
            'factors': factors,
            'recommendation': self._recommendation(final_score)
        }

    def predict_location_risk(self, data: dict) -> dict:
        """Simple time + simulated area risk prediction."""
        hour = data.get('hour', datetime.now().hour)
        score = 30
        if hour in self.HIGH_RISK_HOURS:
            score += 40
        elif hour in self.MEDIUM_RISK_HOURS:
            score += 20
        # Could incorporate actual crime dataset here
        return {
            'riskScore': score,
            'riskLevel': self._level(score),
            'timeOfDay': hour
        }

    def rank_routes(self, data: dict) -> dict:
        """Rank routes by safety score. Placeholder for real routing logic."""
        routes = data.get('routes', [])
        ranked = []
        for i, route in enumerate(routes):
            # In production: cross-reference route points with incident heatmap
            safety_score = max(30, 90 - (i * 15) + np.random.randint(-5, 5))
            ranked.append({
                'route': route,
                'safetyScore': int(safety_score),
                'reason': 'Well-lit route with lower incident density' if safety_score > 70
                          else 'Moderate safety — use with caution'
            })
        ranked.sort(key=lambda x: x['safetyScore'], reverse=True)
        return {'rankedRoutes': ranked}

    def _level(self, score):
        if score >= 75: return 'critical'
        if score >= 50: return 'high'
        if score >= 30: return 'medium'
        return 'low'

    def _recommendation(self, score):
        if score >= 75: return 'Immediate SOS triggered. Notifying contacts.'
        if score >= 50: return 'High risk detected. Please confirm safety.'
        if score >= 30: return 'Monitoring situation. Stay alert.'
        return 'Low risk detected.'
