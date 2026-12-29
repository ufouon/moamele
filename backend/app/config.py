from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_env: str = "development"
    database_url: str = "sqlite:///./moamele_payments.db"
    telegram_bot_token: str = ""
    telegram_auth_max_age_seconds: int = 86400
    bsc_rpc_url: str = "https://bsc-dataseed.binance.org/"
    bsc_chain_id: int = 56
    bsc_usdt_contract: str = "0x55d398326f99059fF775485246999027B3197955"
    payment_receiving_address: str = "0x3C9bc9562E49E50946AC7e5488f48C1612E4AC8b"
    bsc_usdt_decimals: int = 18
    bsc_required_confirmations: int = 15
    rpc_timeout_seconds: float = 12.0
    payment_order_ttl_minutes: int = 60


@lru_cache
def get_settings() -> Settings:
    return Settings()
