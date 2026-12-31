import React from "react";
import {
  ArrowRight,
  BarChart3,
  ShieldCheck,
  Snowflake,
  Sprout,
  Store,
  Truck,
} from "lucide-react";
import { AppPage } from "../components/layout/Navbar";
import { Badge } from "../components/ui/Badge";
import { ColdStorageFacility, EconomicCentre, HarvestListing } from "../types/domain";
import { CurrencyFormatter } from "../utils/formatters";

interface HomePageProps {
  centres: EconomicCentre[];
  listings: HarvestListing[];
  facilities: ColdStorageFacility[];
  onNavigate: (page: AppPage) => void;
  onOpenAgent: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  centres,
  listings,
  facilities,
  onNavigate,
  onOpenAgent,
}) => {
  const totalAvailableHarvestKg = listings.reduce(
    (sum, item) => sum + item.available_kg,
    0
  );
  const totalColdCapacityKg = facilities.reduce(
    (sum, fac) => sum + fac.available_capacity_kg,
    0
  );

  return (
    <div className="space-y-12">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-paddy-900 via-paddy-700 to-paddy-600 px-6 py-12 text-white shadow-xl sm:px-10 sm:py-16">
        <div className="max-w-3xl space-y-5">
          <Badge variant="amber" className="bg-harvest-100 text-harvest-600">
            Sri Lanka Agricultural Supply-Chain Solution
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
            Connecting Sri Lankan Farmers Directly to Economic Centres & Cold Storage
          </h1>
          <p className="text-base leading-relaxed text-paddy-100 sm:text-lg">
            GoviLink reduces the 30–40% post-harvest loss of fresh produce across Dambulla,
            Nuwara Eliya, Keppetipola, and Peliyagoda by combining transparent daily DEC
            wholesale pricing, direct farm-to-buyer trading, and on-demand cold-storage
            reservations.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate("prices")}
              className="inline-flex items-center gap-2 rounded-xl bg-harvest-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-harvest-500"
            >
              Open Spoilage & Profit Optimizer
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("marketplace")}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
            >
              Browse Live Harvests
            </button>
            <button
              type="button"
              onClick={onOpenAgent}
              className="inline-flex items-center gap-2 rounded-xl border border-harvest-400/50 bg-paddy-900/50 px-5 py-3 text-sm font-semibold text-harvest-100 backdrop-blur transition hover:bg-paddy-900/80"
            >
              Ask GoviMind AI Agent
            </button>
          </div>
        </div>
      </section>

      {/* Live Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Economic Centres
            </span>
            <BarChart3 className="h-5 w-5 text-paddy-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{centres.length}</p>
          <p className="mt-1 text-xs text-slate-500">Tracked Sri Lankan DECs</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Produce
            </span>
            <Store className="h-5 w-5 text-harvest-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {CurrencyFormatter.formatKg(totalAvailableHarvestKg)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across {listings.length} verified farm batches
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Cold-Chain Space
            </span>
            <Snowflake className="h-5 w-5 text-sky-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {CurrencyFormatter.formatKg(totalColdCapacityKg)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Available across {facilities.length} district hubs
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Local Persistence
            </span>
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">SQLite + Flask</p>
          <p className="mt-1 text-xs text-slate-500">Full CRUD with atomic stock locks</p>
        </div>
      </section>

      {/* Three Pillar Cards */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="mb-4 inline-flex rounded-xl bg-paddy-50 p-3 text-paddy-600">
              <Sprout className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              1. Fair DEC Price Discovery
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Farmers compare daily min, average, and max wholesale LKR/kg rates across
              Dambulla, Peliyagoda, Keppetipola, and Thambuttegama before dispatching trucks.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("prices")}
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-paddy-700 hover:text-paddy-900"
          >
            Compare DEC Prices <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="mb-4 inline-flex rounded-xl bg-harvest-50 p-3 text-harvest-600">
              <Truck className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              2. Direct Farm-to-Buyer Orders
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Wholesale buyers and supermarkets order graded produce directly from farmers
              with transparent LKR pricing and real-time order status tracking.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("marketplace")}
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-paddy-700 hover:text-paddy-900"
          >
            Explore Marketplace <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="mb-4 inline-flex rounded-xl bg-sky-50 p-3 text-sky-600">
              <Snowflake className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              3. On-Demand Cold Storage
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Avoid distress-selling during market gluts by reserving chilled warehouse
              capacity near major agricultural hubs and cutting tropical spoilage by up to 82%.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("storage")}
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-paddy-700 hover:text-paddy-900"
          >
            Find Cold Storage <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
