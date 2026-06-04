"""
PostgreSQL Database Configuration
Handles connection to the support_agent PostgreSQL database.

Requirements:
    pip install psycopg2-binary

Setup (run once in psql):
    CREATE DATABASE support_agent;
    CREATE USER support_user WITH PASSWORD 'yourpassword';
    GRANT ALL PRIVILEGES ON DATABASE support_agent TO support_user;
"""
import psycopg2
from psycopg2.extras import RealDictCursor
import logging

logger = logging.getLogger(__name__)

# ── PostgreSQL connection settings ──────────────────────────────
PSQL_CONFIG = {
    "host":     "localhost",
    "port":     5432,
    "dbname":   "support_agent",
    "user":     "support_user",
    "password": "support123",
    "connect_timeout": 10,
}


def get_mysql_connection():
    """
    Return a psycopg2 connection.
    The function is intentionally named get_mysql_connection so that
    database.py requires zero changes — it's a drop-in replacement.
    """
    try:
        conn = psycopg2.connect(**PSQL_CONFIG)
        conn.autocommit = True
        logger.info("✅ Connected to PostgreSQL")
        return conn
    except psycopg2.Error as e:
        logger.error(f"❌ PostgreSQL connection error: {e}")
        raise


def test_connection() -> bool:
    """Test the PostgreSQL connection and print server version."""
    try:
        conn = get_mysql_connection()
        with conn.cursor() as cur:
            cur.execute("SELECT version();")
            version = cur.fetchone()[0]
        conn.close()
        logger.info(f"✅ Connection OK — {version}")
        return True
    except Exception as e:
        logger.error(f"❌ Connection test failed: {e}")
        return False


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    test_connection()
