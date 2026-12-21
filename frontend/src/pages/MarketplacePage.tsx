import React, { useMemo, useState } from "react";
import { Calendar, MapPin, PackageCheck, Plus, Search, ShoppingBag } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { HarvestListing } from "../types/domain";
import { CurrencyFormatter } from "../utils/formatters";
import { Badge } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/EmptyState";
import { inputBaseClass } from "../components/ui/FormField";

interface MarketplacePageProps {
  listings: HarvestListing[];
  districts: string[];
  categories: string[];
  onOrderClick: (listing: HarvestListing) => void;
  onCreateClick: () => void;
  onGoToAuth: () => void;
}

export const MarketplacePage: React.FC<MarketplacePageProps> = ({
  listings,
  districts,
  categories,
  onOrderClick,
  onCreateClick,
  onGoToAuth,
}) => {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [gradeFilter, setGradeFilter] = useState("");

  const filtered = useMemo(
    () =>
      listings.filter((item) => {
        if (item.status === "archived") return false;
        if (
          search.trim() &&
          !item.crop_name.toLowerCase().includes(search.trim().toLowerCase()) &&
          !item.description.toLowerCase().includes(search.trim().toLowerCase())
        ) {
          return false;
        }
        if (districtFilter && item.district !== districtFilter) return false;
        if (categoryFilter && item.category !== categoryFilter) return false;
        if (gradeFilter && item.grade !== gradeFilter) return false;
        return true;
      }),
    [listings, search, districtFilter, categoryFilter, gradeFilter]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Direct Harvest Marketplace
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse fresh, graded batches listed directly by Sri Lankan farmers.
          </p>
        </div>

        {user?.role === "farmer" ? (
          <button
            type="button"
            onClick={onCreateClick}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-paddy-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-paddy-700"
          >
            <Plus className="h-4 w-4" />
            Post Harvest Batch
          </button>
        ) : !user ? (
          <button
            type="button"
            onClick={onGoToAuth}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-paddy-200 bg-paddy-50 px-4 py-2.5 text-sm font-semibold text-paddy-700 hover:bg-paddy-100"
          >
            Sign in as Buyer or Farmer
          </button>
        ) : null}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search crop or notes..."
            className={`${inputBaseClass} pl-9`}
          />
        </div>
        <select
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className={inputBaseClass}
        >
          <option value="">All Districts</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className={inputBaseClass}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          className={inputBaseClass}
        >
          <option value="">All Grades</option>
          <option value="A">Grade A</option>
          <option value="B">Grade B</option>
          <option value="C">Grade C</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title="No matching harvest batches"
          description="Try clearing your district or category filters to view all active Sri Lankan produce listings."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const isSoldOut = item.status === "sold_out" || item.available_kg <= 0;
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-paddy-700">
                        {item.category}
                      </span>
                      <h3 className="text-lg font-bold text-slate-900">
                        {item.crop_name}
                      </h3>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge variant={item.grade === "A" ? "green" : "amber"}>
                        Grade {item.grade}
                      </Badge>
                      <Badge variant={isSoldOut ? "red" : "blue"}>
                        {item.status.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>

                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                    {item.description || "Fresh direct-farm harvest batch ready for dispatch."}
                  </p>

                  <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {item.district}
                      </span>
                      <span className="font-semibold text-slate-800">
                        {item.farmer_name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        Harvested {item.harvest_date}
                      </span>
                      <span>Shelf life: {item.shelf_life_days}d</span>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                      <span className="flex items-center gap-1.5">
                        <PackageCheck className="h-3.5 w-3.5 text-paddy-600" />
                        Available Stock
                      </span>
                      <span className="font-bold text-slate-900">
                        {CurrencyFormatter.formatKg(item.available_kg)} /{" "}
                        {CurrencyFormatter.formatKg(item.quantity_kg)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div>
                    <span className="block text-[11px] font-medium text-slate-500">
                      Asking Price
                    </span>
                    <span className="text-lg font-extrabold text-paddy-700">
                      {CurrencyFormatter.formatLkr(item.price_per_kg_lkr)}
                      <span className="text-xs font-medium text-slate-500">/kg</span>
                    </span>
                  </div>

                  {user?.role === "buyer" ? (
                    <button
                      type="button"
                      disabled={isSoldOut}
                      onClick={() => onOrderClick(item)}
                      className="rounded-xl bg-paddy-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-paddy-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      {isSoldOut ? "Sold Out" : "Place Order"}
                    </button>
                  ) : !user ? (
                    <button
                      type="button"
                      onClick={onGoToAuth}
                      className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Sign in to Order
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-slate-400">
                      Buyer role required
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
