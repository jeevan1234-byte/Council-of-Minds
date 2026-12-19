"""FastAPI application factory and ASGI entry point."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import debate, health, sessions
from app.core.config import Settings, get_settings, load_env_file
from app.core.errors import register_exception_handlers
from app.core.logging import configure_logging
from app.core.middleware import RateLimitMiddleware, RequestIDMiddleware
from app.repositories import build_repository
from app.services.council import CouncilService


def create_app(
    settings: Settings | None = None,
    council_service: CouncilService | None = None,
) -> FastAPI:
    """Build the application.

    Dependencies can be injected for tests without touching the module-level
    ``app`` instance.
    """

    settings = settings or get_settings()
    env_file = settings.model_config.get("env_file", ".env")
    if isinstance(env_file, (list, tuple)):
        env_file = env_file[0] if env_file else ".env"
    load_env_file(env_file)
    configure_logging(settings.log_level)

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Multi-agent decision API. Five specialised agents analyse a decision, "
            "debate it and return a validated final verdict."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        openapi_tags=[
            {"name": "health", "description": "Service liveness."},
            {"name": "debate", "description": "Run the Council of Minds."},
            {"name": "sessions", "description": "Retrieve persisted sessions."},
        ],
    )

    # Middleware order matters: Starlette wraps the app in reverse registration
    # order, so the last middleware added is the outermost. CORS must stay
    # outermost so browser clients can read every response, including 429s.
    app.add_middleware(RateLimitMiddleware, settings=settings)
    app.add_middleware(RequestIDMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=settings.cors_allow_credentials,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=[
            "X-Request-ID",
            "X-RateLimit-Limit",
            "X-RateLimit-Remaining",
            "Retry-After",
        ],
    )

    register_exception_handlers(app)

    if council_service is None:
        repository = build_repository(settings)
        council_service = CouncilService(settings=settings, repository=repository)

    app.state.settings = settings
    app.state.council_service = council_service

    app.include_router(health.router, prefix=settings.api_prefix)
    app.include_router(debate.router, prefix=settings.api_prefix)
    app.include_router(sessions.router, prefix=settings.api_prefix)

    @app.get("/", include_in_schema=False)
    async def root() -> dict[str, str]:
        return {
            "name": settings.app_name,
            "version": settings.app_version,
            "docs": "/docs",
            "health": f"{settings.api_prefix}/health",
        }

    return app


app = create_app()
