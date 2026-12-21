import { CropGrade, HarvestListing, ListingStatus } from "../types/domain";
import { HttpClient, httpClient } from "./httpClient";

export interface CreateListingRequest {
  crop_name: string;
  category: string;
  grade: CropGrade;
  quantity_kg: number;
  price_per_kg_lkr: number;
  harvest_date: string;
  shelf_life_days: number;
  district: string;
  centre_id?: number | null;
  description: string;
}

export interface UpdateListingRequest {
  crop_name?: string;
  category?: string;
  grade?: CropGrade;
  quantity_kg?: number;
  price_per_kg_lkr?: number;
  shelf_life_days?: number;
  district?: string;
  centre_id?: number | null;
  description?: string;
  status?: ListingStatus;
}

export class ListingsApi {
  constructor(private readonly client: HttpClient) {}

  public list(filters?: {
    crop?: string;
    district?: string;
    category?: string;
    grade?: string;
    status?: string;
    farmer_id?: number;
  }): Promise<HarvestListing[]> {
    return this.client.get<HarvestListing[]>("/listings", filters);
  }

  public create(payload: CreateListingRequest): Promise<HarvestListing> {
    return this.client.post<HarvestListing>("/listings", payload);
  }

  public update(id: number, payload: UpdateListingRequest): Promise<HarvestListing> {
    return this.client.put<HarvestListing>(`/listings/${id}`, payload);
  }

  public remove(id: number): Promise<{ deleted: boolean; id: number }> {
    return this.client.delete<{ deleted: boolean; id: number }>(`/listings/${id}`);
  }
}

export const listingsApi = new ListingsApi(httpClient);
