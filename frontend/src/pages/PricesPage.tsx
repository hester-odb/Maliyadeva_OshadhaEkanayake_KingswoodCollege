import React, { useMemo, useState } from "react";
import { Filter } from "lucide-react";
import { SpoilageProfitCalculator } from "../components/market/SpoilageProfitCalculator";
import { Badge } from "../components/ui/Badge";
import { inputBaseClass } from "../components/ui/FormField";
import { EconomicCentre, MarketPrice } from "../types/domain";
import { CurrencyFormatter } from "../utils/formatters";

interface PricesPageProps {
  centres: EconomicCentre[];
  prices: MarketPrice[];
  crops: string[];
  categories: string[];
  onGoToStorage: () => void;
}

export const PricesPage: React.FC<PricesPageProps> = ({
  centres,
  prices,
  crops,
  categories,
  onGoToStorage,
}) => {
  const [selectedCentre, setSelectedCentre] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [searchCrop, setSearchCrop] = useState<string>("");

  const filteredPrices = useMemo(
    () =>
      prices.filter((item) => {
        if (selectedCentre && String(item.centre_id) !== selectedCentre) return false;
        if (selectedCategory && item.category !== selectedCategory) return false;
        if (
          searchCrop.trim() &&
          !item.crop_name.toLowerCase().includes(searchCrop.trim().toLowerCase())
        ) {
          return false;
        }
        return true;
      }),
    [prices, selectedCentre, selectedCategory, searchCrop]
  );

  return (
    <div className="space-y-8">
      <SpoilageProfitCalculator crops={crops} onReserveColdStorage={onGoToStorage} />

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 md:flex-row md:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Daily Dedicated Economic Centre (DEC) Wholesale Board
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Mocked daily wholesale price ranges (LKR/kg) across Sri Lanka&apos;s major produce hubs.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Filter className="h-4 w-4 text-paddy-600" />
            Showing {filteredPrices.length} price quotes
          </div>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="search"
            value={searchCrop}
            onChange={(e) => setSearchCrop(e.target.value)}
            placeholder="Search crop (e.g., Tomato, Carrot)..."
            className={inputBaseClass}
          />
          <select
            value={selectedCentre}
            onChange={(e) => setSelectedCentre(e.target.value)}
            className={inputBaseClass}
          >
            <option value="">All Economic Centres</option>
            {centres.map((centre) => (
              <option key={centre.id} value={centre.id}>
                {centre.name}
              </option>
            ))}
          </select>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className={inputBaseClass}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Crop</th>
                <th className="px-4 py-3 font-semibold">Economic Centre</th>
                <th className="px-4 py-3 font-semibold">Min (LKR/kg)</th>
                <th className="px-4 py-3 font-semibold">Avg (LKR/kg)</th>
                <th className="px-4 py-3 font-semibold">Max (LKR/kg)</th>
                <th className="px-4 py-3 font-semibold">Ambient Loss/Day</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredPrices.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{row.crop_name}</p>
                    <p className="text-xs text-slate-500">{row.category}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{row.centre_name}</p>
                    <p className="text-xs text-slate-500">{row.centre_district}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {CurrencyFormatter.formatLkr(row.min_price_lkr)}
                  </td>
                  <td className="px-4 py-3 font-bold text-paddy-700">
                    {CurrencyFormatter.formatLkr(row.avg_price_lkr)}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {CurrencyFormatter.formatLkr(row.max_price_lkr)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        row.spoilage_rate_per_day >= 0.1
                          ? "red"
                          : row.spoilage_rate_per_day >= 0.05
                            ? "amber"
                            : "green"
                      }
                    >
                      {(row.spoilage_rate_per_day * 100).toFixed(1)}%/day
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
