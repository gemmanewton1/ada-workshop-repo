"""Vercel entrypoint for the FastAPI application.

The application package lives in ``src/`` so it can be imported by the local
``uvicorn fastapiproject.main:app`` workflow. Vercel looks for an ``app``
variable in a supported entrypoint file, so this shim adds ``src`` to the
import path and re-exports the real application.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "src"))

from fastapiproject.main import app  # noqa: E402,F401
