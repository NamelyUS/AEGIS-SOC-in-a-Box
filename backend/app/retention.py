from sqlmodel import Session, select, func
from app.database import engine
from app.models import LogEntry
from datetime import datetime, timedelta
import logging

logger = logging.getLogger(__name__)

DAYS_TO_KEEP = 30

async def purge_old_logs():
    """
    Deletes logs older than retention period.
    This should be scheduled to run periodically.
    """
    logger.info("Running Data Retention Policy...")
    cutoff_date = datetime.utcnow() - timedelta(days=DAYS_TO_KEEP)
    
    with Session(engine) as session:
        # Check count of logs to delete
        # Note: SQLModel doesn't support bulk delete well in all versions efficiently, key loop or raw SQL
        # For now, we utilize a raw delete or select+delete loop.
        # Raw execution is safest for bulk delete performance.
        
        try:
            # We construct a delete query. 
            # In SQLAlchemy 2.0+ / SQLModel:
            statement = select(LogEntry).where(LogEntry.timestamp < cutoff_date)
            results = session.exec(statement).all()
            
            count = len(results)
            if count > 0:
                for log in results:
                    session.delete(log)
                session.commit()
                logger.info(f"Data Retention: Deleted {count} logs older than {cutoff_date}")
            else:
                logger.info("Data Retention: No logs to purge.")
                
        except Exception as e:
            logger.error(f"Error purging logs: {e}")
