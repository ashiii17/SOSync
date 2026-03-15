from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
from risk_engine import RiskEngine

app = Flask(__name__)
CORS(app)
engine = RiskEngine()

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'AI service running'})

@app.route('/analyze', methods=['POST'])
def analyze():
    """
    Main risk analysis endpoint.
    Input: { lat, lng, triggerMethod, audioFeatures (optional), movementData (optional) }
    Output: { riskScore (0-100), riskLevel, factors }
    """
    data = request.get_json()
    result = engine.analyze(data)
    return jsonify(result)

@app.route('/safe-routes', methods=['POST'])
def safe_routes():
    """
    Given origin and destination, score alternative routes by safety.
    Input: { origin: {lat,lng}, destination: {lat,lng}, routes: [{points}] }
    Output: { rankedRoutes: [{ route, safetyScore, reason }] }
    """
    data = request.get_json()
    result = engine.rank_routes(data)
    return jsonify(result)

@app.route('/predict-risk', methods=['POST'])
def predict_risk():
    """
    Predict risk score for a given location and time.
    Input: { lat, lng, hour, dayOfWeek }
    Output: { riskScore, hotspots }
    """
    data = request.get_json()
    result = engine.predict_location_risk(data)
    return jsonify(result)

if __name__ == '__main__':
    app.run(port=5002, debug=True)
