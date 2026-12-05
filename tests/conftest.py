import os
import tempfile

# Must be set before the app is imported.
os.environ["DATABASE_PATH"] = os.path.join(tempfile.mkdtemp(), "test.db")
os.environ["SEED_DEMO"] = "0"
os.environ["GROQ_API_KEY"] = ""
