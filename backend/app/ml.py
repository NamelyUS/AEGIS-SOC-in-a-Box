import pandas as pd
from sklearn.ensemble import IsolationForest
from sqlmodel import Session, select
from app.models import NetworkFlow
from app.database import engine
from datetime import datetime, timedelta
import joblib
import os

MODEL_PATH = "isolation_forest.joblib"

class TrafficAnalyzer:
    def __init__(self):
        self.model = IsolationForest(contamination=0.05, random_state=42)
        self.is_trained = False
        self._load_model()

    def _load_model(self):
        if os.path.exists(MODEL_PATH):
            try:
                self.model = joblib.load(MODEL_PATH)
                self.is_trained = True
            except Exception as e:
                print(f"Failed to load model: {e}")

    def train(self):
        print("Training Isolation Forest Model...")
        with Session(engine) as session:
            # Fetch last 1000 flows for training
            statement = select(NetworkFlow).order_by(NetworkFlow.timestamp.desc()).limit(2000)
            results = session.exec(statement).all()
        
        if len(results) < 50:
            print("Not enough data to train model.")
            return False

        df = pd.DataFrame([r.model_dump() for r in results])
        
        # Features for anomaly detection
        features = df[['bytes_transferred', 'packets', 'src_port', 'dst_port']]
        
        self.model.fit(features)
        self.is_trained = True
        joblib.dump(self.model, MODEL_PATH)
        print("Model trained and saved.")
        return True

    def predict(self, flow: NetworkFlow) -> float:
        """
        Returns anomaly score. -1 is anomaly, 1 is normal.
        """
        if not self.is_trained:
            return 1.0 # Default to normal if not trained
        
        features = pd.DataFrame([[flow.bytes_transferred, flow.packets, flow.src_port, flow.dst_port]], 
                                columns=['bytes_transferred', 'packets', 'src_port', 'dst_port'])
        
        return self.model.predict(features)[0]

    def get_anomalies(self, limit: int = 50):
        if not self.is_trained:
            return []
            
        with Session(engine) as session:
            # Get recent traffic
            statement = select(NetworkFlow).order_by(NetworkFlow.timestamp.desc()).limit(limit)
            results = session.exec(statement).all()
        
        anomalies = []
        if not results:
            return []

        df = pd.DataFrame([r.model_dump() for r in results])
        features = df[['bytes_transferred', 'packets', 'src_port', 'dst_port']]
        
        predictions = self.model.predict(features)
        
        for i, pred in enumerate(predictions):
            if pred == -1:
                anomalies.append(results[i])
                
        return anomalies

    def analyze_and_create_incident(self, flow: NetworkFlow, session: Session):
        """
        Analyzes a flow and creates a SecurityIncident if it is an anomaly.
        """
        if not self.is_trained:
            return

        score = self.predict(flow)
        
        if score == -1: # Anomaly Detected
            from app.models import SecurityIncident, SeverityLevel, IncidentStatus
            
            # Simple de-duplication: Check if we recently alerted for this source IP
            # For MVP, we'll just create it to ensure visibility.
            
            incident = SecurityIncident(
                title="ML Detection: Traffic Anomaly",
                description=f"Unusual traffic pattern detected (Isolation Forest Score: -1).\nDetails:\nSrc: {flow.src_ip}:{flow.src_port}\nDst: {flow.dst_ip}:{flow.dst_port}\nBytes: {flow.bytes_transferred}\nPackets: {flow.packets}",
                severity=SeverityLevel.MEDIUM,
                status=IncidentStatus.RESOLVED,  # MEDIUM severity defaults to RESOLVED
                confidence_score=85,
                mitre_tactics="Defense Evasion"
            )
            session.add(incident)
            # We don't commit here, we let the caller (TrafficGenerator) commit the transaction
            # to keep it atomic with the flow/log creation if possible, OR caller commits.
            # actually caller commits session. 

    async def start_analysis_loop(self):
        """
        Background task to periodically retrain model or perform batch analysis.
        """
        import asyncio
        print("Starting Traffic Analysis Loop...")
        while True:
            await asyncio.sleep(300) # Retrain every 5 minutes or just keep alive
            try:
                # Optional: self.train()
                pass
            except Exception as e:
                print(f"Analysis Loop Error: {e}")

traffic_analyzer = TrafficAnalyzer()
