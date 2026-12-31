"""Dependency injection container encapsulating repository & service wiring."""

from __future__ import annotations

from dataclasses import dataclass

from app.config import AppConfig
from app.repositories import (
    ColdStorageRepository,
    EconomicCentreRepository,
    ListingRepository,
    MarketPriceRepository,
    OrderRepository,
    StorageBookingRepository,
    UserRepository,
)
from app.services import (
    AgriAgentService,
    AuthService,
    ListingService,
    MarketService,
    OrderService,
    StorageService,
    TokenManager,
)


@dataclass(frozen=True)
class ServiceContainer:
    """Provides encapsulated access to application services."""

    auth: AuthService
    market: MarketService
    listings: ListingService
    orders: OrderService
    storage: StorageService
    agent: AgriAgentService

    @classmethod
    def build(cls, config: AppConfig) -> ServiceContainer:
        user_repo = UserRepository()
        centre_repo = EconomicCentreRepository()
        price_repo = MarketPriceRepository()
        listing_repo = ListingRepository()
        facility_repo = ColdStorageRepository()
        booking_repo = StorageBookingRepository()
        order_repo = OrderRepository()

        token_manager = TokenManager(
            secret_key=config.SECRET_KEY,
            max_age_seconds=config.TOKEN_MAX_AGE_SECONDS,
        )

        auth_service = AuthService(user_repo=user_repo, token_manager=token_manager)
        market_service = MarketService(centre_repo=centre_repo, price_repo=price_repo)
        listing_service = ListingService(listing_repo=listing_repo, centre_repo=centre_repo)
        order_service = OrderService(order_repo=order_repo, listing_repo=listing_repo)
        storage_service = StorageService(
            facility_repo=facility_repo, booking_repo=booking_repo
        )
        agent_service = AgriAgentService(
            market_service=market_service,
            listing_service=listing_service,
            storage_service=storage_service,
            order_service=order_service,
            gemini_api_key=config.GEMINI_API_KEY,
            gemini_model=config.GEMINI_MODEL,
        )

        return cls(
            auth=auth_service,
            market=market_service,
            listings=listing_service,
            orders=order_service,
            storage=storage_service,
            agent=agent_service,
        )
