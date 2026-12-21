import { OrderStatus, PurchaseOrder } from "../types/domain";
import { HttpClient, httpClient } from "./httpClient";

export interface CreateOrderRequest {
  listing_id: number;
  quantity_kg: number;
  delivery_district: string;
  notes: string;
}

export class OrdersApi {
  constructor(private readonly client: HttpClient) {}

  public listMine(): Promise<PurchaseOrder[]> {
    return this.client.get<PurchaseOrder[]>("/orders");
  }

  public create(payload: CreateOrderRequest): Promise<PurchaseOrder> {
    return this.client.post<PurchaseOrder>("/orders", payload);
  }

  public updateStatus(orderId: number, status: OrderStatus): Promise<PurchaseOrder> {
    return this.client.patch<PurchaseOrder>(`/orders/${orderId}/status`, { status });
  }
}

export const ordersApi = new OrdersApi(httpClient);
