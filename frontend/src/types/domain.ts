export type UserRole = "farmer" | "buyer" | "storage_operator";
export type CropGrade = "A" | "B" | "C";
export type ListingStatus = "active" | "reserved" | "sold_out" | "archived";
export type OrderStatus = "pending" | "accepted" | "in_transit" | "completed" | "cancelled";
export type BookingStatus = "confirmed" | "completed" | "cancelled";

export interface User {
  id: number;
  full_name: string;
  email?: string;
  role: UserRole;
  district: string;
  phone_mock?: string;
  created_at?: string;
}

export interface AuthPayload {
  token: string;
  user: User;
}

export interface DomainConstants {
  districts: string[];
  categories: string[];
  grades: CropGrade[];
  roles: UserRole[];
}

export interface EconomicCentre {
  id: number;
  name: string;
  district: string;
  province: string;
  operating_hours: string;
  transport_cost_per_kg_base_lkr: number;
}

export interface MarketPrice {
  id: number;
  centre_id: number;
  centre_name: string | null;
  centre_district: string | null;
  crop_name: string;
  category: string;
  unit: string;
  min_price_lkr: number;
  max_price_lkr: number;
  avg_price_lkr: number;
  spoilage_rate_per_day: number;
  recorded_date: string;
}

export interface SimulationComparison {
  centre_id: number;
  centre_name: string;
  district: string;
  avg_price_lkr: number;
  sellable_kg: number;
  spoiled_kg: number;
  spoilage_percent: number;
  saved_kg_vs_ambient: number;
  storage_cost_lkr: number;
  transport_cost_lkr: number;
  gross_revenue_lkr: number;
  net_profit_lkr: number;
}

export interface SimulationReport {
  crop_name: string;
  quantity_kg: number;
  holding_days: number;
  use_cold_storage: boolean;
  production_cost_lkr: number;
  recommended_centre: SimulationComparison | null;
  comparisons: SimulationComparison[];
}

export interface HarvestListing {
  id: number;
  farmer_id: number;
  farmer_name: string | null;
  centre_id: number | null;
  centre_name: string | null;
  crop_name: string;
  category: string;
  grade: CropGrade;
  quantity_kg: number;
  available_kg: number;
  price_per_kg_lkr: number;
  harvest_date: string;
  shelf_life_days: number;
  district: string;
  description: string;
  status: ListingStatus;
  created_at: string;
}

export interface PurchaseOrder {
  id: number;
  listing_id: number;
  crop_name: string | null;
  farmer_id: number | null;
  farmer_name: string | null;
  buyer_id: number;
  buyer_name: string | null;
  quantity_kg: number;
  unit_price_lkr: number;
  total_price_lkr: number;
  delivery_district: string;
  notes: string;
  status: OrderStatus;
  created_at: string;
}

export interface ColdStorageFacility {
  id: number;
  operator_id: number;
  operator_name: string | null;
  name: string;
  district: string;
  address: string;
  temperature_range_c: string;
  total_capacity_kg: number;
  available_capacity_kg: number;
  utilization_percent: number;
  rate_per_kg_day_lkr: number;
  is_active: boolean;
  created_at: string;
}

export interface StorageBooking {
  id: number;
  facility_id: number;
  facility_name: string | null;
  facility_district: string | null;
  operator_id: number | null;
  farmer_id: number;
  farmer_name: string | null;
  crop_name: string;
  quantity_kg: number;
  duration_days: number;
  start_date: string;
  total_cost_lkr: number;
  status: BookingStatus;
  created_at: string;
}

export interface AgentToolCall {
  tool: string;
  args: Record<string, unknown>;
  result_summary: string;
}

export interface AgentAction {
  label: string;
  type: "navigate";
  page: "home" | "marketplace" | "prices" | "storage" | "dashboard" | "auth";
}

export interface AgentChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AgentChatResponse {
  reply: string;
  engine: "local-agent" | "gemini-enhanced" | "offline-agent";
  tool_calls: AgentToolCall[];
  actions: AgentAction[];
  suggestions: string[];
}

export interface AgentCapabilities {
  agent_name: string;
  engine: string;
  tools: string[];
  sample_prompts: string[];
}
