import React, { useEffect, useState } from "react";
import { Calculator, ShieldCheck, TrendingUp, AlertTriangle } from "lucide-react";
import { marketApi } from "../../api";
import { SimulationReport } from "../../types/domain";
import { CurrencyFormatter } from "../../utils/formatters";
import { Badge } from "../ui/Badge";
import { FormField, inputBaseClass } from "../ui/FormField";

interface SpoilageProfitCalculatorProps {
  crops: string[];
  onReserveColdStorage?: () => void;
}

export const SpoilageProfitCalculator: React.FC<SpoilageProfitCalculatorProps> = ({
  crops,
  onReserveColdStorage,
}) => {
  const [cropName, setCropName] = useState("Tomato");
  const [quantityKg, setQuantityKg] = useState("1000");
  const [holdingDays, setHoldingDays] = useState("4");
  const [farmCostPerKg, setFarmCostPerKg] = useState("95");
  const [useColdStorage, setUseColdStorage] = useState(true);
  const [storageRate, setStorageRate] = useState("3.20");
  const [report, setReport] = useState<SimulationReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (crops.length > 0 && !crops.includes(cropName)) {
      setCropName(crops[0]);
    }
  }, [crops, cropName]);

  const runSimulation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const qty = Number(quantityKg);
    const days = Number(holdingDays);
    const farmCost = Number(farmCostPerKg);
    const rate = Number(storageRate);

    if (!Number.isFinite(qty) || qty < 10) {
      setError("Quantity must be at least 10 kg.");
      return;
    }
    if (!Number.isInteger(days) || days < 0 || days > 30) {
      setError("Holding days must be a whole number from 0 to 30.");
      return;
    }
    if (!Number.isFinite(farmCost) || farmCost < 1) {
      setError("Farm gate cost must be greater than LKR 1/kg.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const data = await marketApi.simulateProfit({
        crop_name: cropName,
        quantity_kg: qty,
        holding_days: days,
        use_cold_storage: useColdStorage,
        storage_rate_per_kg_day_lkr: useColdStorage ? Math.max(0.5, rate || 3.0) : 0,
        farm_gate_cost_per_kg_lkr: farmCost,
      });
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulation failed.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (crops.length > 0) {
      void runSimulation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cropName, useColdStorage]);

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-harvest-100 text-harvest-600">
            <Calculator className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Post-Harvest Spoilage & Net Profit Optimizer
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Compare estimated net LKR profit across Sri Lankan Economic Centres with or without cold-storage protection.
            </p>
          </div>
        </div>
        <Badge variant={useColdStorage ? "green" : "amber"}>
          {useColdStorage ? "Cold-Chain Enabled (-82% Spoilage)" : "Ambient Transport Only"}
        </Badge>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Controls */}
        <form onSubmit={runSimulation} className="space-y-4 lg:col-span-5">
          <FormField label="Select Crop" htmlFor="sim-crop">
            <select
              id="sim-crop"
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              className={inputBaseClass}
            >
              {(crops.length > 0 ? crops : ["Tomato", "Carrot", "Potato"]).map((crop) => (
                <option key={crop} value={crop}>
                  {crop}
                </option>
              ))}
            </select>
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Harvest Batch (kg)" htmlFor="sim-qty">
              <input
                id="sim-qty"
                type="number"
                min={10}
                max={250000}
                value={quantityKg}
                onChange={(e) => setQuantityKg(e.target.value)}
                className={inputBaseClass}
              />
            </FormField>
            <FormField label="Farm Cost (LKR/kg)" htmlFor="sim-cost">
              <input
                id="sim-cost"
                type="number"
                min={1}
                step="0.5"
                value={farmCostPerKg}
                onChange={(e) => setFarmCostPerKg(e.target.value)}
                className={inputBaseClass}
              />
            </FormField>
          </div>

          <FormField
            label={`Storage / Transit Delay: ${holdingDays} day(s)`}
            htmlFor="sim-days"
            hint="Slide to model delays between harvest and wholesale auction."
          >
            <input
              id="sim-days"
              type="range"
              min={0}
              max={14}
              value={holdingDays}
              onChange={(e) => setHoldingDays(e.target.value)}
              className="w-full accent-paddy-600"
            />
          </FormField>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div>
                <span className="block text-sm font-semibold text-slate-900">
                  Use Cold-Storage Pre-Cooling
                </span>
                <span className="block text-xs text-slate-500">
                  Reduces tropical spoilage loss during holding days
                </span>
              </div>
              <input
                type="checkbox"
                checked={useColdStorage}
                onChange={(e) => setUseColdStorage(e.target.checked)}
                className="h-5 w-5 rounded accent-paddy-600"
              />
            </label>

            {useColdStorage && (
              <div className="mt-3">
                <FormField label="Cold-Storage Rate (LKR/kg/day)" htmlFor="sim-rate">
                  <input
                    id="sim-rate"
                    type="number"
                    min={0.5}
                    max={100}
                    step="0.1"
                    value={storageRate}
                    onChange={(e) => setStorageRate(e.target.value)}
                    className={inputBaseClass}
                  />
                </FormField>
              </div>
            )}
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-paddy-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-paddy-700 disabled:opacity-60"
          >
            {loading ? "Calculating DEC Scenarios..." : "Recalculate Net Profit"}
          </button>
        </form>

        {/* Results */}
        <div className="space-y-4 lg:col-span-7">
          {report?.recommended_centre && (
            <div className="rounded-2xl border border-paddy-200 bg-paddy-50/70 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-paddy-700">
                  <TrendingUp className="h-5 w-5" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Best Net Return Target
                  </span>
                </div>
                <Badge variant="green">{report.recommended_centre.district}</Badge>
              </div>
              <div className="mt-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {report.recommended_centre.centre_name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Sellable:{" "}
                    <strong>
                      {CurrencyFormatter.formatKg(report.recommended_centre.sellable_kg)}
                    </strong>{" "}
                    ({report.recommended_centre.spoilage_percent}% loss) • Wholesale Avg:{" "}
                    <strong>
                      {CurrencyFormatter.formatLkr(report.recommended_centre.avg_price_lkr)}/kg
                    </strong>
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="block text-xs font-medium text-slate-500">
                    Estimated Net Profit
                  </span>
                  <span className="text-2xl font-extrabold text-paddy-700">
                    {CurrencyFormatter.formatLkr(report.recommended_centre.net_profit_lkr)}
                  </span>
                </div>
              </div>
              {report.recommended_centre.saved_kg_vs_ambient > 0 ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/90 px-3.5 py-2 text-xs text-emerald-800">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Cold storage saves{" "}
                    {CurrencyFormatter.formatKg(report.recommended_centre.saved_kg_vs_ambient)}{" "}
                    from tropical spoilage!
                  </span>
                  {onReserveColdStorage && (
                    <button
                      type="button"
                      onClick={onReserveColdStorage}
                      className="font-bold text-paddy-700 underline hover:text-paddy-900"
                    >
                      Book Cold Hub →
                    </button>
                  )}
                </div>
              ) : (
                !useColdStorage &&
                Number(holdingDays) >= 2 && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-amber-100/80 px-3.5 py-2 text-xs font-semibold text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-700" />
                    High ambient loss ({report.recommended_centre.spoilage_percent}%). Enable cold storage above to compare saved yield.
                  </div>
                )
              )}
            </div>
          )}

          {report && (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Economic Centre</th>
                    <th className="px-4 py-3 font-semibold">Avg LKR/kg</th>
                    <th className="px-4 py-3 font-semibold">Sellable</th>
                    <th className="px-4 py-3 font-semibold">Costs (Trans + Cold)</th>
                    <th className="px-4 py-3 font-semibold">Net Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {report.comparisons.map((row) => (
                    <tr key={row.centre_id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{row.centre_name}</p>
                        <p className="text-[11px] text-slate-500">{row.district}</p>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {row.avg_price_lkr.toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-slate-800">
                          {row.sellable_kg.toFixed(0)} kg
                        </span>
                        <span className="block text-[11px] text-rose-600">
                          -{row.spoilage_percent}% lost
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {(row.transport_cost_lkr + row.storage_cost_lkr).toLocaleString("en-LK")}
                      </td>
                      <td
                        className={`px-4 py-3 font-bold ${
                          row.net_profit_lkr >= 0 ? "text-paddy-700" : "text-rose-600"
                        }`}
                      >
                        {CurrencyFormatter.formatLkr(row.net_profit_lkr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
