# Routers package
from app.routers.tickets import router as tickets_router
from app.routers.health import router as health_router

__all__ = ["tickets_router", "health_router"]
