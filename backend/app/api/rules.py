from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from app.database import get_session
from app.models import DetectionRule, ResponseAction, ActionType, User
from app.detection_engine import rule_engine
from typing import List, Optional
from app.auth import get_current_user

router = APIRouter()

# Response Actions CRUD

@router.get("/rules/actions", response_model=List[ResponseAction])
def list_actions(session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    return session.exec(select(ResponseAction).where(ResponseAction.organization_id == current_user.organization_id)).all()

@router.post("/rules/actions", response_model=ResponseAction)
def create_action(action: ResponseAction, session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    action.organization_id = current_user.organization_id
    session.add(action)
    session.commit()
    session.refresh(action)
    return action

@router.delete("/rules/actions/{action_id}")
def delete_action(action_id: int, session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    action = session.get(ResponseAction, action_id)
    if not action or action.organization_id != current_user.organization_id:
        raise HTTPException(status_code=404, detail="Action not found")
    session.delete(action)
    session.commit()
    return {"status": "deleted"}

# Detection Rules CRUD

@router.get("/rules", response_model=List[DetectionRule])
def list_rules(session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    return session.exec(select(DetectionRule).where(DetectionRule.organization_id == current_user.organization_id)).all()

@router.post("/rules", response_model=DetectionRule)
def create_rule(rule: DetectionRule, session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    rule.organization_id = current_user.organization_id
    session.add(rule)
    session.commit()
    session.refresh(rule)
    return rule

@router.patch("/rules/{rule_id}", response_model=DetectionRule)
def update_rule(rule_id: int, updates: dict, session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    rule = session.get(DetectionRule, rule_id)
    if not rule or rule.organization_id != current_user.organization_id:
        raise HTTPException(status_code=404, detail="Rule not found")
    
    for key, value in updates.items():
        if hasattr(rule, key):
            setattr(rule, key, value)
            
    session.add(rule)
    session.commit()
    session.refresh(rule)
    return rule

@router.delete("/rules/{rule_id}")
def delete_rule(rule_id: int, session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    rule = session.get(DetectionRule, rule_id)
    if not rule or rule.organization_id != current_user.organization_id:
        raise HTTPException(status_code=404, detail="Rule not found")
    session.delete(rule)
    session.commit()
    return {"status": "deleted"}

@router.post("/rules/test")
def test_rule(logic: dict, session: Session = Depends(get_session)):
    """
    Test a rule logic against the last 1000 logs.
    """
    # Create a temporary rule object
    temp_rule = DetectionRule(
        name="Test",
        severity="INFO",
        logic=str(logic).replace("'", '"'), # Simplistic
        enabled=True
    )
    # Better: json.dumps
    import json
    temp_rule.logic = json.dumps(logic)

    # Fetch recent logs
    from app.models import LogEntry
    logs = session.exec(select(LogEntry).order_by(LogEntry.timestamp.desc()).limit(1000)).all()
    
    matches = []
    for log in logs:
        if rule_engine._check_rule(temp_rule, log):
            matches.append({
                "id": log.id,
                "timestamp": log.timestamp,
                "message": log.message,
                "host": log.host
            })
            
    return {"matches_count": len(matches), "matches": matches[:50]} # Limit return
