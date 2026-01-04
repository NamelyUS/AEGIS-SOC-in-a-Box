from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, Depends, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlmodel import Session, select
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from app.database import create_db_and_tables, get_session
from app.api import ingest, incidents, logs, dashboard, network, ml, websockets, threat_intel, rules, visuals
import asyncio
from app.network import traffic_generator
from app.ml import traffic_analyzer
from app.auth import create_access_token, get_password_hash
from app.models import User, PermissionRole

limiter = Limiter(key_func=get_remote_address)

@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    
    # Create default admin user if not exists
    from app.database import engine
    from sqlmodel import Session
    with Session(engine) as session:
        user = session.exec(select(User).where(User.username == "admin")).first()
        if not user:
            print("Creating default admin user...")
            admin_user = User(
                username="admin", 
                password_hash=get_password_hash("admin123"), 
                role=PermissionRole.ADMIN,
                organization_id="default_org"
            )
            session.add(admin_user)
            session.commit()

    # Start background tasks
    asyncio.create_task(traffic_generator.start())
    asyncio.create_task(traffic_analyzer.start_analysis_loop())
    
    # Phase 11: Real Syslog Server AND Data Retention
    from app.syslog_listener import start_syslog_server
    from app.retention import purge_old_logs
    
    # Start Syslog
    try:
        await start_syslog_server()
    except Exception as e:
        print(f"Failed to start Syslog Server: {e}")

    # Start Retention Policy (Scheduling to run once at startup for Quick Win)
    # In prod, use APScheduler or similar
    asyncio.create_task(purge_old_logs())
    
    yield
    # Cleanup

app = FastAPI(title="SOC-in-a-Box API", lifespan=lifespan)

@app.post("/auth/login")
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), session: Session = Depends(get_session)):
    from app.auth import verify_password
    user = session.exec(select(User).where(User.username == form_data.username)).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=400,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = 60 * 24 # 24 hours
    access_token = create_access_token(
        data={"sub": user.username, "role": user.role, "org_id": user.organization_id}
    )
    return {"access_token": access_token, "token_type": "bearer", "role": user.role, "org_id": user.organization_id}
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# SECURITY: Restrict CORS to frontend origin only
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"], # Restrict methods
    allow_headers=["*"],
)

# SECURITY: Prevent Host Header Injection
app.add_middleware(
    TrustedHostMiddleware, 
    allowed_hosts=["localhost", "127.0.0.1"]
)

# SECURITY: Security Headers Middleware
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    return response

app.include_router(ingest.router, prefix="/api/v1", tags=["ingestion"])
app.include_router(incidents.router, prefix="/api/v1", tags=["incidents"])
app.include_router(logs.router, prefix="/api/v1", tags=["logs"])
app.include_router(dashboard.router, prefix="/api/v1", tags=["dashboard"])
app.include_router(network.router, prefix="/api/v1", tags=["network"])
app.include_router(network.router, prefix="/api/v1", tags=["network"])
app.include_router(ml.router, prefix="/api/v1", tags=["ml"])
app.include_router(websockets.router)
app.include_router(threat_intel.router, prefix="/api/v1", tags=["threat_intel"])
app.include_router(rules.router, prefix="/api/v1", tags=["rules"])

@app.get("/")
def read_root():
    return {"message": "Welcome to AegisSOC"}

@app.get("/health")
def health_check():
    return {"status": "ok"}
