import sys
from pathlib import Path

ML = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ML))
RAW_READY = (ML / "data" / "raw").exists() and any((ML / "data" / "raw").glob("rain_*.json"))
