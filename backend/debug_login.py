from sqlmodel import Session, select
from app.database import engine
from app.models import User
from app.auth import verify_password, get_password_hash

def test_login():
    with Session(engine) as session:
        print("--- DEBUG LOGIN START ---")
        user = session.exec(select(User).where(User.username == "admin")).first()
        
        if not user:
            print("ERROR: User 'admin' not found in DB!")
            return

        print(f"User found: {user.username}")
        print(f"Stored Hash: {user.password_hash}")
        
        password = "admin123"
        print(f"Testing password: '{password}'")
        
        try:
            is_valid = verify_password(password, user.password_hash)
            print(f"verify_password result: {is_valid}")
            
            if is_valid:
                print("SUCCESS: Password verified correctly.")
            else:
                print("FAILURE: Password verification failed.")
                
                # Attempt to generate new hash and retry
                print("Attempting to fix hash...")
                new_hash = get_password_hash(password)
                print(f"New Hash: {new_hash}")
                is_valid_new = verify_password(password, new_hash)
                print(f"verify_password (new hash): {is_valid_new}")
                
                if is_valid_new:
                    user.password_hash = new_hash
                    session.add(user)
                    session.commit()
                    print("UPDATED: User password hash updated in DB.")
                
        except Exception as e:
            print(f"EXCEPTION during verification: {e}")
            import traceback
            traceback.print_exc()

if __name__ == "__main__":
    test_login()
