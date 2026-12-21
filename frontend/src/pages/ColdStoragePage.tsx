import React, { useMemo, useState } from "react";
import { MapPin, Plus, Snowflake, Thermometer } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ColdStorageFacility } from "../types/domain";
import { CurrencyFormatter } from "../utils/formatters";
import { Badge } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/EmptyState";
import { inputBaseClass } from "../components/ui/FormField";

interface ColdStoragePageProps {
  facilities: ColdStorageFacility[];
  districts: string[];
  onBookFacility: (facility: ColdStorageFacility) => void;
  onCreateFacility: () => void;
  onGoToAuth: () => void;
}

export const ColdStoragePage: React.FC<ColdStoragePageProps> = ({
  facilities,
  districts,
  onBookFacility,
  onCreateFacility,
  onGoToAuth,
}) => {
  const { user } = useAuth();
  const [districtFilter, setDistrictFilter] = useState("");
  const [minCapacity, setMinCapacity] = useState("");

  const filtered = useMemo(
    () =>
      facilities.filter((fac) => {
        if (districtFilter && fac.district !== districtFilter) return false;
        if (minCapacity && fac.available_capacity_kg < Number(minCapacity)) return false;
        return true;
      }),
    [facilities, districtFilter, minCapacity]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Sri Lanka Cold-Storage Network
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Locate temperature-controlled chambers near Economic Centres and reserve capacity per kg/day.
          </p>
        </div>

        {user?.role === "storage_operator" && (
          <button
            type="button"
            onClick={onCreateFacility}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-paddy-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-paddy-700"
          >
            <Plus className="h-4 w-4" />
            Add Cold-Storage Hub
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2">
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
        <input
          type="number"
          min={0}
          value={minCapacity}
          onChange={(e) => setMinCapacity(e.target.value)}
          placeholder="Minimum available capacity (kg)..."
          className={inputBaseClass}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Snowflake className="h-6 w-6" />}
          title="No cold-storage facilities match your criteria"
          description="Adjust district or minimum capacity filters to view available storage hubs."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((fac) => (
            <article
              key={fac.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{fac.name}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {fac.address}, {fac.district}
                    </p>
                  </div>
                  <Badge variant="blue">
                    <Thermometer className="mr-1 h-3 w-3" />
                    {fac.temperature_range_c}
                  </Badge>
                </div>

                {/* Capacity Bar */}
                <div className="mt-5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600">
                      Available Capacity
                    </span>
                    <span className="font-bold text-slate-900">
                      {CurrencyFormatter.formatKg(fac.available_capacity_kg)} /{" "}
                      {CurrencyFormatter.formatKg(fac.total_capacity_kg)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-sky-500 transition-all"
                      style={{ width: `${Math.min(100, fac.utilization_percent)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {fac.utilization_percent}% utilized • Operated by{" "}
                    {fac.operator_name || "Storage Partner"}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <div>
                  <span className="block text-[11px] font-medium text-slate-500">
                    Storage Fee
                  </span>
                  <span className="text-lg font-extrabold text-paddy-700">
                    {CurrencyFormatter.formatLkr(fac.rate_per_kg_day_lkr)}
                    <span className="text-xs font-medium text-slate-500"> /kg/day</span>
                  </span>
                </div>

                {user?.role === "farmer" ? (
                  <button
                    type="button"
                    disabled={fac.available_capacity_kg < 10}
                    onClick={() => onBookFacility(fac)}
                    className="rounded-xl bg-paddy-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-paddy-700 disabled:bg-slate-300"
                  >
                    Reserve Space
                  </button>
                ) : !user ? (
                  <button
                    type="button"
                    onClick={onGoToAuth}
                    className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Sign in as Farmer to Book
                  </button>
                ) : (
                  <span className="text-xs font-medium text-slate-400">
                    Farmer role required
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
