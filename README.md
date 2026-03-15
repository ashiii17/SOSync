# 🛡️ SafeGuard — AI-Powered Smart Community SOS App

A full-stack mobile safety application combining AI distress detection, community incident reporting, and real-time location sharing.

## 📁 Project Structure

```
sos-app/
├── mobile/          ← Expo React Native App
├── backend/         ← Node.js + Express + MongoDB API
└── ai-service/      ← Python Flask + AI Risk Engine
```

## 🚀 Quick Start

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env   # Fill in your MongoDB URI and secrets
npm run dev            # Runs on http://localhost:5000
```

### 2. AI Service
```bash
cd ai-service
pip install -r requirements.txt
python app.py          # Runs on http://localhost:5001
```

### 3. Mobile App
```bash
cd mobile
npm install
# Edit src/services/api.js — change BASE_URL to your backend IP
npx expo start         # Scan QR with Expo Go app on your phone
```

## 📱 App Features (MVP)

| Feature | Status |
|---|---|
| User Registration & Login | ✅ |
| One-Tap SOS Button | ✅ |
| 3-Second Countdown Cancel | ✅ |
| Real-time Location Sharing | ✅ |
| Trusted Contacts Management | ✅ |
| Community Incident Reporting | ✅ |
| Danger Heatmap | ✅ |
| Dark Map with Incident Markers | ✅ |
| AI Risk Scoring | ✅ |
| Socket.io Real-time Alerts | ✅ |

## 🔗 API Endpoints

### Auth
- `POST /api/auth/register` — Create account
- `POST /api/auth/login` — Login
- `GET /api/auth/me` — Get current user
- `PUT /api/auth/settings` — Update SOS phrase, settings

### SOS
- `POST /api/sos/trigger` — Trigger SOS alert
- `PUT /api/sos/:id/resolve` — Resolve alert
- `GET /api/sos/history` — Alert history
- `GET /api/sos/active` — Active alerts from contacts

### Incidents
- `POST /api/incidents` — Report incident
- `GET /api/incidents/nearby` — Nearby incidents
- `GET /api/incidents/heatmap` — Heatmap data

### Tracking
- `POST /api/tracking/start` — Start location session
- `POST /api/tracking/:sessionId/update` — Push location update
- `PUT /api/tracking/:sessionId/stop` — End session

## 🤖 AI Service Endpoints

- `POST /analyze` — Analyze risk from trigger + location + audio
- `POST /safe-routes` — Rank routes by safety score
- `POST /predict-risk` — Predict risk for location + time

## 🔒 Security
- JWT authentication on all protected routes
- bcrypt password hashing
- Rate limiting (100 req/15min)
- Helmet.js security headers
- AES-256 encryption ready (via crypto-js)
