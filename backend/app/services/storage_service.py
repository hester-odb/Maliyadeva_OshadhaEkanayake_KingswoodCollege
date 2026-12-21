"""Cold-Storage facility & booking service encapsulating capacity invariants."""

from __future__ import annotations

from typing import Any

from app.domain_constants import BookingStatus, UserRole
from app.exceptions import AuthorizationError, ConflictError
from app.models.storage import ColdStorageFacility, StorageBooking
from app.models.user import User
from app.repositories.storage_repo import ColdStorageRepository, StorageBookingRepository


class StorageService:
    """Encapsulates cold-storage facility CRUD and farmer capacity reservations."""

    def __init__(
        self,
        facility_repo: ColdStorageRepository,
        booking_repo: StorageBookingRepository,
    ) -> None:
        self._facilities = facility_repo
        self._bookings = booking_repo

    def list_facilities(
        self,
        *,
        district: str | None = None,
        min_available_kg: float | None = None,
        operator_id: int | None = None,
        only_active: bool = True,
    ) -> list[dict[str, Any]]:
        facilities = self._facilities.list_filtered(
            district=district,
            min_available_kg=min_available_kg,
            operator_id=operator_id,
            only_active=only_active,
        )
        return [facility.to_dict() for facility in facilities]

    def create_facility(self, actor: User, data: dict[str, Any]) -> dict[str, Any]:
        if actor.role != UserRole.STORAGE_OPERATOR.value:
            raise AuthorizationError(
                "Only cold-storage operators can register storage facilities."
            )

        facility = ColdStorageFacility(
            operator_id=actor.id,
            name=data["name"],
            district=data["district"],
            address=data["address"],
            temperature_range_c=data["temperature_range_c"],
            total_capacity_kg=data["total_capacity_kg"],
            available_capacity_kg=data["total_capacity_kg"],
            rate_per_kg_day_lkr=data["rate_per_kg_day_lkr"],
            is_active=True,
        )
        self._facilities.add(facility)
        self._facilities.commit()
        return facility.to_dict()

    def update_facility(
        self, actor: User, facility_id: int, updates: dict[str, Any]
    ) -> dict[str, Any]:
        facility = self._facilities.get_or_404(facility_id, label="Cold-storage facility")
        if facility.operator_id != actor.id:
            raise AuthorizationError("You can only manage your own cold-storage facilities.")

        if "total_capacity_kg" in updates:
            used_kg = round(
                facility.total_capacity_kg - facility.available_capacity_kg, 2
            )
            new_total = updates["total_capacity_kg"]
            if new_total < used_kg:
                raise ConflictError(
                    f"Total capacity cannot be less than currently booked space ({used_kg:.1f} kg)."
                )
            facility.total_capacity_kg = new_total
            facility.available_capacity_kg = round(new_total - used_kg, 2)

        for field in (
            "name",
            "district",
            "address",
            "temperature_range_c",
            "rate_per_kg_day_lkr",
            "is_active",
        ):
            if field in updates:
                setattr(facility, field, updates[field])

        self._facilities.commit()
        return facility.to_dict()

    def delete_facility(self, actor: User, facility_id: int) -> None:
        facility = self._facilities.get_or_404(facility_id, label="Cold-storage facility")
        if facility.operator_id != actor.id:
            raise AuthorizationError("You can only delete your own cold-storage facilities.")
        if any(booking.status == BookingStatus.CONFIRMED.value for booking in facility.bookings):
            raise ConflictError(
                "Cannot delete a facility with active confirmed bookings."
            )
        self._facilities.delete(facility)
        self._facilities.commit()

    def list_bookings_for_actor(self, actor: User) -> list[dict[str, Any]]:
        if actor.role == UserRole.FARMER.value:
            bookings = self._bookings.list_for_farmer(actor.id)
        elif actor.role == UserRole.STORAGE_OPERATOR.value:
            bookings = self._bookings.list_for_operator(actor.id)
        else:
            bookings = []
        return [booking.to_dict() for booking in bookings]

    def create_booking(self, actor: User, data: dict[str, Any]) -> dict[str, Any]:
        if actor.role != UserRole.FARMER.value:
            raise AuthorizationError("Only farmers can reserve cold-storage capacity.")

        facility = self._facilities.get_or_404(
            data["facility_id"], label="Cold-storage facility"
        )
        qty_kg = data["quantity_kg"]
        duration_days = data["duration_days"]

        facility.reserve_capacity(qty_kg)
        total_cost = round(qty_kg * facility.rate_per_kg_day_lkr * duration_days, 2)

        booking = StorageBooking(
            facility_id=facility.id,
            farmer_id=actor.id,
            crop_name=data["crop_name"],
            quantity_kg=qty_kg,
            duration_days=duration_days,
            start_date=data["start_date"],
            total_cost_lkr=total_cost,
            status=BookingStatus.CONFIRMED.value,
        )
        self._bookings.add(booking)
        self._bookings.commit()
        return booking.to_dict()

    def update_booking_status(
        self, actor: User, booking_id: int, target_status: str
    ) -> dict[str, Any]:
        booking = self._bookings.get_or_404(booking_id, label="Storage booking")
        facility = booking.facility
        is_farmer = booking.farmer_id == actor.id
        is_operator = facility is not None and facility.operator_id == actor.id

        if not is_farmer and not is_operator:
            raise AuthorizationError("You are not authorized to modify this booking.")

        if is_farmer and not is_operator and target_status != BookingStatus.CANCELLED.value:
            raise AuthorizationError("Farmers can only cancel their storage bookings.")

        booking.transition_to(target_status)

        if target_status in {
            BookingStatus.CANCELLED.value,
            BookingStatus.COMPLETED.value,
        } and facility is not None:
            facility.release_capacity(booking.quantity_kg)

        self._bookings.commit()
        return booking.to_dict()
