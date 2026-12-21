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

        return cls(
            auth=AuthService(user_repo=user_repo, token_manager=token_manager),
            market=MarketService(centre_repo=centre_repo, price_repo=price_repo),
            listings=ListingService(listing_repo=listing_repo, centre_repo=centre_repo),
            orders=OrderService(order_repo=order_repo, listing_repo=listing_repo),
            storage=StorageService(
                facility_repo=facility_repo, booking_repo=booking_repo
            ),
        )
