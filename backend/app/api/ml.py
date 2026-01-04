from fastapi import APIRouter, HTTPException, BackgroundTasks
from app.ml import traffic_analyzer
from typing import List

router = APIRouter()

@router.post("/ml/train")
def train_model(background_tasks: BackgroundTasks):
    background_tasks.add_task(traffic_analyzer.train)
    return {"message": "Model training started in background."}

@router.get("/ml/anomalies")
def get_anomalies():
    if not traffic_analyzer.is_trained:
        raise HTTPException(status_code=400, detail="Model not trained yet. Call /ml/train first.")
    
    anomalies = traffic_analyzer.get_anomalies(limit=200)
    return {
        "count": len(anomalies),
        "anomalies": anomalies
    }

@router.get("/ml/status")
def get_model_status():
    return {"is_trained": traffic_analyzer.is_trained}
