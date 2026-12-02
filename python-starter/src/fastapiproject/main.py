import os

# Import necessary modules from FastAPI
from fastapi import FastAPI
from .routers.customer_router import router as customer_router  # Import the customer router
from .routers.product_router import router as product_router  # Import the product router
from fastapi.middleware.cors import CORSMiddleware


# Create a FastAPI app instance. The /api prefix lets Vercel route API requests
# to this service while keeping all other paths on the React frontend.
app = FastAPI(
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

# CORS is not needed for the same-origin Vercel Services setup, but keeping it
# configurable preserves the option to host the frontend separately.
origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include the customer and product routers
app.include_router(customer_router, prefix="/api")
app.include_router(product_router, prefix="/api")
