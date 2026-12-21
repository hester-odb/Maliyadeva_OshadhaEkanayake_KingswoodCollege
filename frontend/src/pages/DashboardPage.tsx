import React from "react";
import { Edit3, Package, Plus, Snowflake, Trash2 } from "lucide-react";
import { Badge } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/EmptyState";
import { useAuth } from "../context/AuthContext";
import {
  BookingStatus,
  ColdStorageFacility,
  HarvestListing,
  OrderStatus,
  PurchaseOrder,
  StorageBooking,
} from "../types/domain";
import { CurrencyFormatter } from "../utils/formatters";

interface DashboardPageProps {
  listings: HarvestListing[];
  orders: PurchaseOrder[];
  facilities: ColdStorageFacility[];
  bookings: StorageBooking[];
  onCreateListing: () => void;
  onEditListing: (listing: HarvestListing) => void;
  onDeleteListing: (listingId: number) => void;
  onUpdateOrderStatus: (orderId: number, status: OrderStatus) => void;
  onCreateFacility: () => void;
  onEditFacility: (facility: ColdStorageFacility) => void;
  onDeleteFacility: (facilityId: number) => void;
  onUpdateBookingStatus: (bookingId: number, status: BookingStatus) => void;
}

const ORDER_STATUS_BADGE: Record<OrderStatus, "amber" | "blue" | "green" | "red" | "slate"> =
  {
    pending: "amber",
    accepted: "blue",
    in_transit: "blue",
    completed: "green",
    cancelled: "red",
  };

export const DashboardPage: React.FC<DashboardPageProps> = ({
  listings,
  orders,
  facilities,
  bookings,
  onCreateListing,
  onEditListing,
  onDeleteListing,
  onUpdateOrderStatus,
  onCreateFacility,
  onEditFacility,
  onDeleteFacility,
  onUpdateBookingStatus,
}) => {
  const { user } = useAuth();
  if (!user) return null;

  const myListings = listings.filter((item) => item.farmer_id === user.id);
  const myFacilities = facilities.filter((fac) => fac.operator_id === user.id);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <Badge variant="green">{user.role.replace("_", " ").toUpperCase()}</Badge>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
            {user.full_name}
          </h1>
          <p className="text-sm text-slate-500">
            {user.district} District • {user.email}
          </p>
        </div>

        {user.role === "farmer" && (
          <button
            type="button"
            onClick={onCreateListing}
            className="inline-flex items-center gap-2 rounded-xl bg-paddy-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-paddy-700"
          >
            <Plus className="h-4 w-4" />
            New Harvest Listing
          </button>
        )}

        {user.role === "storage_operator" && (
          <button
            type="button"
            onClick={onCreateFacility}
            className="inline-flex items-center gap-2 rounded-xl bg-paddy-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-paddy-700"
          >
            <Plus className="h-4 w-4" />
            New Storage Facility
          </button>
        )}
      </div>

      {/* FARMER: My Listings */}
      {user.role === "farmer" && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            My Harvest Batches ({myListings.length})
          </h2>
          {myListings.length === 0 ? (
            <EmptyState
              icon={<Package className="h-6 w-6" />}
              title="No harvest listings published yet"
              description="Publish your first crop batch to receive direct offers from Sri Lankan buyers."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {myListings.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          {item.crop_name} (Grade {item.grade})
                        </h3>
                        <p className="text-xs text-slate-500">
                          {item.district} • Harvested {item.harvest_date}
                        </p>
                      </div>
                      <Badge variant={item.status === "active" ? "green" : "amber"}>
                        {item.status}
                      </Badge>
                    </div>
                    <p className="mt-3 text-sm font-semibold text-paddy-700">
                      {CurrencyFormatter.formatLkr(item.price_per_kg_lkr)}/kg •{" "}
                      <span className="text-slate-700">
                        {CurrencyFormatter.formatKg(item.available_kg)} left of{" "}
                        {CurrencyFormatter.formatKg(item.quantity_kg)}
                      </span>
                    </p>
                  </div>
                  <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => onEditListing(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteListing(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* STORAGE OPERATOR: My Facilities */}
      {user.role === "storage_operator" && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            Managed Cold-Storage Hubs ({myFacilities.length})
          </h2>
          {myFacilities.length === 0 ? (
            <EmptyState
              icon={<Snowflake className="h-6 w-6" />}
              title="No storage hubs registered"
              description="Register your cold-storage chambers so farmers can reserve space."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {myFacilities.map((fac) => (
                <div
                  key={fac.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{fac.name}</h3>
                      <p className="text-xs text-slate-500">
                        {fac.district} • {fac.temperature_range_c}
                      </p>
                    </div>
                    <Badge variant="blue">{fac.utilization_percent}% used</Badge>
                  </div>
                  <p className="mt-3 text-sm text-slate-700">
                    Available:{" "}
                    <strong>{CurrencyFormatter.formatKg(fac.available_capacity_kg)}</strong>{" "}
                    / {CurrencyFormatter.formatKg(fac.total_capacity_kg)} •{" "}
                    {CurrencyFormatter.formatLkr(fac.rate_per_kg_day_lkr)}/kg/day
                  </p>
                  <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => onEditFacility(fac)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteFacility(fac.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* PURCHASE ORDERS (Farmer & Buyer) */}
      {(user.role === "farmer" || user.role === "buyer") && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            {user.role === "farmer" ? "Incoming Purchase Orders" : "My Purchase Orders"} (
            {orders.length})
          </h2>
          {orders.length === 0 ? (
            <EmptyState
              icon={<Package className="h-6 w-6" />}
              title="No purchase orders yet"
              description="Orders placed through the Harvest Marketplace appear here."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Crop & Batch</th>
                    <th className="px-4 py-3 font-semibold">Counterparty</th>
                    <th className="px-4 py-3 font-semibold">Quantity</th>
                    <th className="px-4 py-3 font-semibold">Total LKR</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{order.crop_name}</p>
                        <p className="text-xs text-slate-500">
                          To {order.delivery_district}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {user.role === "farmer" ? order.buyer_name : order.farmer_name}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {CurrencyFormatter.formatKg(order.quantity_kg)}
                      </td>
                      <td className="px-4 py-3 font-bold text-paddy-700">
                        {CurrencyFormatter.formatLkr(order.total_price_lkr)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={ORDER_STATUS_BADGE[order.status]}>
                          {order.status.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {user.role === "farmer" && order.status === "pending" && (
                            <>
                              <button
                                type="button"
                                onClick={() => onUpdateOrderStatus(order.id, "accepted")}
                                className="rounded-lg bg-paddy-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-paddy-700"
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdateOrderStatus(order.id, "cancelled")}
                                className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                Decline
                              </button>
                            </>
                          )}
                          {user.role === "farmer" && order.status === "accepted" && (
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(order.id, "in_transit")}
                              className="rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-700"
                            >
                              Dispatch
                            </button>
                          )}
                          {user.role === "farmer" && order.status === "in_transit" && (
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(order.id, "completed")}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              Mark Delivered
                            </button>
                          )}
                          {user.role === "buyer" && order.status === "pending" && (
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(order.id, "cancelled")}
                              className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* COLD STORAGE BOOKINGS (Farmer & Storage Operator) */}
      {(user.role === "farmer" || user.role === "storage_operator") && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            Cold-Storage Reservations ({bookings.length})
          </h2>
          {bookings.length === 0 ? (
            <EmptyState
              icon={<Snowflake className="h-6 w-6" />}
              title="No storage bookings yet"
              description="Cold-storage capacity reservations appear here."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Facility</th>
                    <th className="px-4 py-3 font-semibold">Crop & Weight</th>
                    <th className="px-4 py-3 font-semibold">Duration</th>
                    <th className="px-4 py-3 font-semibold">Fee</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((bk) => (
                    <tr key={bk.id}>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{bk.facility_name}</p>
                        <p className="text-xs text-slate-500">
                          {bk.facility_district} • {bk.farmer_name}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{bk.crop_name}</p>
                        <p className="text-xs text-slate-500">
                          {CurrencyFormatter.formatKg(bk.quantity_kg)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {bk.duration_days} days from {bk.start_date}
                      </td>
                      <td className="px-4 py-3 font-bold text-sky-700">
                        {CurrencyFormatter.formatLkr(bk.total_cost_lkr)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            bk.status === "confirmed"
                              ? "blue"
                              : bk.status === "completed"
                                ? "green"
                                : "red"
                          }
                        >
                          {bk.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {bk.status === "confirmed" && (
                          <div className="flex gap-1.5">
                            {user.role === "storage_operator" && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateBookingStatus(bk.id, "completed")
                                }
                                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                Complete
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onUpdateBookingStatus(bk.id, "cancelled")}
                              className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
