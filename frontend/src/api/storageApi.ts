import { BookingStatus, ColdStorageFacility, StorageBooking } from "../types/domain";
import { HttpClient, httpClient } from "./httpClient";

export interface CreateFacilityRequest {
  name: string;
  district: string;
  address: string;
  temperature_range_c: string;
  total_capacity_kg: number;
  rate_per_kg_day_lkr: number;
}

export interface UpdateFacilityRequest {
  name?: string;
  district?: string;
  address?: string;
  temperature_range_c?: string;
  total_capacity_kg?: number;
  rate_per_kg_day_lkr?: number;
  is_active?: boolean;
}

export interface CreateBookingRequest {
  facility_id: number;
  crop_name: string;
  quantity_kg: number;
  duration_days: number;
  start_date: string;
}

export class StorageApi {
  constructor(private readonly client: HttpClient) {}

  public listFacilities(filters?: {
    district?: string;
    min_available_kg?: number;
    operator_id?: number;
    include_inactive?: number;
  }): Promise<ColdStorageFacility[]> {
    return this.client.get<ColdStorageFacility[]>("/storage/facilities", filters);
  }

  public createFacility(payload: CreateFacilityRequest): Promise<ColdStorageFacility> {
    return this.client.post<ColdStorageFacility>("/storage/facilities", payload);
  }

  public updateFacility(
    facilityId: number,
    payload: UpdateFacilityRequest
  ): Promise<ColdStorageFacility> {
    return this.client.put<ColdStorageFacility>(
      `/storage/facilities/${facilityId}`,
      payload
    );
  }

  public deleteFacility(facilityId: number): Promise<{ deleted: boolean; id: number }> {
    return this.client.delete<{ deleted: boolean; id: number }>(
      `/storage/facilities/${facilityId}`
    );
  }

  public listBookings(): Promise<StorageBooking[]> {
    return this.client.get<StorageBooking[]>("/storage/bookings");
  }

  public createBooking(payload: CreateBookingRequest): Promise<StorageBooking> {
    return this.client.post<StorageBooking>("/storage/bookings", payload);
  }

  public updateBookingStatus(
    bookingId: number,
    status: BookingStatus
  ): Promise<StorageBooking> {
    return this.client.patch<StorageBooking>(`/storage/bookings/${bookingId}/status`, {
      status,
    });
  }
}

export const storageApi = new StorageApi(httpClient);
