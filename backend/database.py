# connect your Python backend to your Supabase project

from supabase import create_client
from config import SUPABASE_URL, SUPABASE_SECRET_KEY

db = create_client(
    SUPABASE_URL,
    SUPABASE_SECRET_KEY
)