from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

PACKAGE_ROOT = Path(__file__).resolve().parent
DEFAULT_DATA_DIR = PACKAGE_ROOT.parent.parent / "data"


class Settings(BaseSettings):
    """
    Runtime settings of the ML service.

    Environment variables use the `ML_` prefix. Unknown variables are ignored.
    """

    model_config = SettingsConfigDict(env_prefix="ML_", env_file=".env", extra="ignore")

    host: str = "127.0.0.1"
    port: int = Field(default=8000, ge=1, le=65535)
    data_dir: Path = DEFAULT_DATA_DIR
    random_seed: int = 42
    approval_threshold: float = Field(default=0.5, ge=0, le=1)
    showcase_min_items: int = Field(default=4, ge=1, le=6)
    showcase_max_items: int = Field(default=6, ge=1, le=6)
