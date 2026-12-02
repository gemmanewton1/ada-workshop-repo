from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv

# Load environment variables from .env file if present
load_dotenv()

# Get MongoDB credentials and connection info from environment variables.
# A full URI (for example, a MongoDB Atlas mongodb+srv:// URI) takes precedence
# over the individual local Docker settings.
MONGODB_USERNAME = os.getenv("MONGODB_USERNAME")
MONGODB_PASSWORD = os.getenv("MONGODB_PASSWORD")
MONGODB_HOST = os.getenv("MONGODB_HOST", "localhost")
MONGODB_PORT = os.getenv("MONGODB_PORT", "27017")
# DB_NAME is the MongoDB *database* name, not the Atlas *cluster* name.
DB_NAME = (os.getenv("DB_NAME", "hackathon") or "hackathon").strip()

MONGODB_URI = os.getenv("MONGODB_URI")
if MONGODB_URI:
    MONGODB_URI = MONGODB_URI.strip()
if not MONGODB_URI:
    if MONGODB_USERNAME and MONGODB_PASSWORD:
        MONGODB_URI = f"mongodb://{MONGODB_USERNAME}:{MONGODB_PASSWORD}@{MONGODB_HOST}:{MONGODB_PORT}/{DB_NAME}?authSource=admin"
    else:
        MONGODB_URI = f"mongodb://{MONGODB_HOST}:{MONGODB_PORT}/{DB_NAME}?authSource=admin"

# Create a global MongoDB client. Serverless functions reuse warm instances, so
# keep the pool small to stay well within Atlas free-tier connection limits.
client = AsyncIOMotorClient(
    MONGODB_URI,
    maxPoolSize=int(os.getenv("MONGODB_MAX_POOL_SIZE", "5")),
    serverSelectionTimeoutMS=5000,
)

def get_database(db_name: str = None):
    """
    Returns a reference to the specified MongoDB database.
    Uses DB_NAME from environment if not provided.
    """
    name = (db_name or DB_NAME).strip() or DB_NAME
    return client[name]


async def ensure_indexes(db):
    """Create uniqueness protection for registration/login."""
    await db["users"].create_index("usernameLower", unique=True, name="uniq_usernameLower")
