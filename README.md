# AEGIS SOC-in-a-Box

## Project Overview
**AEGIS SOC-in-a-Box** is a modern, cyber-security-focused Security Operations Center (SOC) dashboard. It integrates Log Management, Incident Response, Threat Intelligence, and Network visualization into a single "Single Pane of Glass" application. 

It is designed to be:
*   **Modular**: Easily extensible.
*   **AI-Enhanced**: Uses LLMs for log analysis and incident summarization.
*   **Secure**: JWT-based Authentication, Role-Based Access Control (RBAC), and Multi-Tenancy.
*   **Visual**: High-fidelity maps, topology graphs, and kill chain visualizations.

## Technology Stack

### Backend
*   **Language**: Python 3.10+
*   **Framework**: FastAPI (High performance async AIP)
*   **Database**: SQLModel (SQLAlchemy + Pydantic)
    *   *Default*: SQLite (for ease of setup)
    *   *Production*: PostgreSQL (supported via `DATABASE_URL`)
*   **Real-time**: WebSockets (using FastAPI)
*   **Forensics**: Scapy (PCAP analysis)
*   **Threat Intel**: GeoIP (Integration with external APIs)

### Frontend
*   **Library**: React 18
*   **Build Tool**: Vite
*   **Language**: TypeScript
*   **Styling**: Tailwind CSS, Lucide Icons, Cyber-themed custom CSS
*   **Visualizations**: Recharts, React-Leaflet, D3-like topologies

## File Structure

### `/backend`
*   `app/main.py`: Entry point. Configures FastAPI, Routes, and Startup tasks.
*   `app/auth.py`: JWT Authentication, Password Hashing (`bcrypt`), User Dependencies.
*   `app/models.py`: Database Schema (User, LogEntry, SecurityIncident, Campaign, etc.).
*   `app/database.py`: DB Connection (SQLite/Postgres) and session management.
*   `app/syslog_listener.py`: Async UDP Server (Port 5514) for ingesting real logs.
*   `app/retention.py`: Background job for data retention (auto-delete old logs).
*   `app/pcap_analysis.py`: Logic for parsing uploaded PCAP files.
*   `app/api/`: directory containing REST endpoints for:
    *   `incidents.py`: Incident Management
    *   `logs.py`: Log Search & Filtering
    *   `rules.py`: Detection Rule Builder (SIGMA-like)
    *   `threat_intel.py`: IOC Management & Scanning
    *   `visuals.py`: Map & PCAP endpoints

### `/frontend`
*   `src/components/Layout.tsx`: Main Sidebar/Header layout with Auth disconnection.
*   `src/pages/`:
    *   `Login.tsx`: User Authentication.
    *   `Dashboard.tsx`: High-level metrics.
    *   `Incidents.tsx`: Incident triage & AI enrichment.
    *   `ThreatIntel.tsx`: IOC Database, Attack Map (Leaflet).
    *   `Forensics.tsx`: PCAP Viewer (Hex Dump).
    *   `Campaigns.tsx`: Kill Chain Visualization.
    *   `Rules.tsx`: Detection Rule builder.

## Running the Project (Ubuntu)

### Prerequisites
*   Python 3.10+
*   Node.js 16+ & npm
*   (Optional) PostgreSQL

### 1. Setup Backend
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
# Run the server
uvicorn app.main:app --reload --port 8000 --host 0.0.0.0
```
*The backend will initialize the database (`soc_database.db`) and create a default admin user.*
*   **Username**: `admin`
*   **Password**: `admin123`

### 2. Setup Frontend
Open a new terminal:
```bash
cd frontend
npm install
npm run dev
```
Access the UI at `http://localhost:5173`.

### 3. Production Build (Deployment)
To run on another computer/server:

**A. Backend Service**
1.  Copy the `backend` folder.
2.  Install system dependencies: `sudo apt install python3-pip python3-venv libpq-dev`.
3.  Install deps: `pip install -r requirements.txt`.
4.  Run with Gunicorn (production server):
    ```bash
    pip install gunicorn uvloop
    gunicorn -k uvicorn.workers.UvicornWorker app.main:app --bind 0.0.0.0:8000
    ```

**B. Frontend Build**
1.  Copy `frontend` folder.
2.  Build static assets:
    ```bash
    npm install
    npm run build
    ```
3.  Serve the `dist/` folder using Nginx or Apache.

## Features & Possibilities
*   **Feed Real Logs**: Point your routers/firewalls to send Syslog to this server's IP on **UDP 5514**. They will appear in the "Log Explorer" and trigger alerts.
*   **Multi-Tenancy**: Create new users with different `organization_id` in the database to isolate data for different clients.
*   **AI Integration**: Configure `GROQ_API_KEY` in `backend/app/ai.py` to enable real-time incident summarization.

## Troubleshooting
*   **Login Failed?**: Ensure the backend generated the `soc_database.db`. If not, delete the file and restart the backend to re-seed the admin user.
*   **Map not showing?**: Ensure you have internet access to load OpenStreetMap tiles.
