from sqlmodel import Session, select
from app.database import engine
from app.models import User, PermissionRole
from app.auth import get_password_hash
import sys
import os

# Add backend directory to path so we can import app modules
script_dir = os.path.dirname(os.path.abspath(__file__))
backend_dir = os.path.join(script_dir, '../backend')
sys.path.insert(0, backend_dir)

print(f"Added to path: {backend_dir}")

def reset_admin():
    with Session(engine) as session:
        user = session.exec(select(User).where(User.username == "admin")).first()
        
        password = "admin123"
        hashed = get_password_hash(password)
        
        if user:
            print(f"Found existing admin user. ID: {user.id}")
            print("Updating password...")
            user.password_hash = hashed
            user.role = PermissionRole.ADMIN
            user.organization_id = "default_org"
            session.add(user)
            session.commit()
            print("Admin password reset to 'admin123'.")
        else:
            print("Admin user not found. Creating...")
            new_user = User(
                username="admin",
                password_hash=hashed,
                role=PermissionRole.ADMIN,
                organization_id="default_org"
            )
            session.add(new_user)
            session.commit()
            print("Admin user created with password 'admin123'.")

if __name__ == "__main__":
    try:
        reset_admin()
    except Exception as e:
        print(f"Error: {e}")
