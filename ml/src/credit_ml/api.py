"""HTTP API consumed by the Go backend."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, Request

from credit_ml.approval import ApprovalModel
from credit_ml.config import Settings
from credit_ml.recommender import ShowcaseRecommender
from credit_ml.schemas import (
    AssessmentRequest,
    AssessmentResponse,
    RecommendationRequest,
    RecommendationResponse,
)


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app.state.settings = settings
        app.state.approval = ApprovalModel.from_data_dir(settings.data_dir)
        app.state.recommender = ShowcaseRecommender.from_data_dir(settings.data_dir)
        yield

    app = FastAPI(title="Alfa Smart Credit ML", version="0.1.0", lifespan=lifespan)

    @app.get("/health")
    async def health(request: Request) -> dict[str, object]:
        approval: ApprovalModel = request.app.state.approval
        return {
            "status": "ok",
            "approval_model": {"rows": approval.metrics.rows, "cv_auc": approval.metrics.cv_auc},
            "showcase_model": {"train_accuracy": request.app.state.recommender.train_accuracy},
        }

    @app.post("/v1/assessments", response_model=AssessmentResponse)
    async def assessments(request: Request, body: AssessmentRequest) -> AssessmentResponse:
        return request.app.state.approval.assess(body)

    @app.post("/v1/recommendations", response_model=RecommendationResponse)
    async def recommendations(
        request: Request, body: RecommendationRequest
    ) -> RecommendationResponse:
        s: Settings = request.app.state.settings
        return request.app.state.recommender.build(
            body,
            request.app.state.approval,
            threshold=s.approval_threshold,
            min_items=s.showcase_min_items,
            max_items=s.showcase_max_items,
        )

    return app


app = create_app()


def main() -> None:
    settings = Settings()
    uvicorn.run("credit_ml.api:app", host=settings.host, port=settings.port)
