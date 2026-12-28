# centralised application configuration
# keeps credentials outside source code
# writing database URLs, API keys, and other settings in multiple files, we manage them centrally.
# use like :- "from config import SUPABASE_URL, SUPABASE_KEY"

# allow python to access environment variable
import os  
from dotenv import load_dotenv

#load env
load_dotenv()

# retrieve the value of env 
SUPABASE_URL = os.environ["SUPABASE_URL"]
SUPABASE_PUBLISHABLE_KEY = os.environ["SUPABASE_PUBLISHABLE_KEY"]
SUPABASE_SECRET_KEY = os.environ["SUPABASE_SECRET_KEY"]
FRONTEND_URL = os.environ["FRONTEND_URL"]