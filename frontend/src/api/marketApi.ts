import {
  DomainConstants,
  EconomicCentre,
  MarketPrice,
  SimulationReport,
} from "../types/domain";
import { HttpClient, httpClient } from "./httpClient";

export interface SimulationRequest {
  crop_name: string;
  quantity_kg: number;
  holding_days: number;
  use_cold_storage: boolean;
  storage_rate_per_kg_day_lkr: number;
  farm_gate_cost_per_kg_lkr: number;
}

export class MarketApi {
  constructor(private readonly client: HttpClient) {}

  public getConstants(): Promise<DomainConstants> {
    return this.client.get<DomainConstants>("/meta/constants");
  }

  public getCentres(): Promise<EconomicCentre[]> {
    return this.client.get<EconomicCentre[]>("/market/centres");
  }

  public getCrops(): Promise<string[]> {
    return this.client.get<string[]>("/market/crops");
  }

  public getPrices(filters?: {
    crop?: string;
    centre_id?: number;
    category?: string;
  }): Promise<MarketPrice[]> {
    return this.client.get<MarketPrice[]>("/market/prices", filters);
  }

  public simulateProfit(payload: SimulationRequest): Promise<SimulationReport> {
    return this.client.post<SimulationReport>("/market/simulate-profit", payload);
  }
}

export const marketApi = new MarketApi(httpClient);
