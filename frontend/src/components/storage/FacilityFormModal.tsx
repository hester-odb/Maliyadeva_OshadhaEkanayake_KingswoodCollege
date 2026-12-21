import React, { useEffect, useState } from "react";
import { ApiError } from "../../api";
import { ColdStorageFacility } from "../../types/domain";
import { FieldErrors, FormValidator } from "../../utils/validators";
import { FormField, inputBaseClass } from "../ui/FormField";
import { Modal } from "../ui/Modal";

interface FacilityFormModalProps {
  open: boolean;
  initialFacility?: ColdStorageFacility | null;
  districts: string[];
  onClose: () => void;
  onSubmit: (payload: {
    name: string;
    district: string;
    address: string;
    temperature_range_c: string;
    total_capacity_kg: number;
    rate_per_kg_day_lkr: number;
  }) => Promise<void>;
}

export const FacilityFormModal: React.FC<FacilityFormModalProps> = ({
  open,
  initialFacility,
  districts,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState("");
  const [district, setDistrict] = useState("Matale");
  const [address, setAddress] = useState("");
  const [temperature, setTemperature] = useState("2°C - 6°C");
  const [capacity, setCapacity] = useState("15000");
  const [rate, setRate] = useState("3.00");
  const [errors, setErrors] = useState<FieldErrors<string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialFacility) {
      setName(initialFacility.name);
      setDistrict(initialFacility.district);
      setAddress(initialFacility.address);
      setTemperature(initialFacility.temperature_range_c);
      setCapacity(String(initialFacility.total_capacity_kg));
      setRate(String(initialFacility.rate_per_kg_day_lkr));
    } else {
      setName("");
      setDistrict(districts[0] || "Matale");
      setAddress("");
      setTemperature("2°C - 6°C");
      setCapacity("15000");
      setRate("3.00");
    }
    setErrors({});
    setServerError(null);
  }, [initialFacility, open, districts]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = FormValidator.validateFacility({
      name,
      district,
      address,
      temperature_range_c: temperature,
      total_capacity_kg: capacity,
      rate_per_kg_day_lkr: rate,
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setErrors({});
    setServerError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        district,
        address: address.trim(),
        temperature_range_c: temperature.trim(),
        total_capacity_kg: Number(capacity),
        rate_per_kg_day_lkr: Number(rate),
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.field) {
        setErrors({ [err.field]: err.message });
      } else {
        setServerError(err instanceof Error ? err.message : "Failed to save facility.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialFacility ? "Edit Cold-Storage Facility" : "Register Cold-Storage Hub"}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Facility Name" htmlFor="fac-name" error={errors.name}>
          <input
            id="fac-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Kandy Highland Agro Chiller"
            className={inputBaseClass}
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="District" htmlFor="fac-dist" error={errors.district}>
            <select
              id="fac-dist"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className={inputBaseClass}
            >
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="Temperature Zone"
            htmlFor="fac-temp"
            error={errors.temperature_range_c}
          >
            <input
              id="fac-temp"
              value={temperature}
              onChange={(e) => setTemperature(e.target.value)}
              placeholder="2°C - 6°C"
              className={inputBaseClass}
            />
          </FormField>
        </div>

        <FormField label="Street / DEC Access Address" htmlFor="fac-addr" error={errors.address}>
          <input
            id="fac-addr"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Near Economic Centre Main Entrance"
            className={inputBaseClass}
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="Total Capacity (kg)"
            htmlFor="fac-cap"
            error={errors.total_capacity_kg}
          >
            <input
              id="fac-cap"
              type="number"
              min={100}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className={inputBaseClass}
            />
          </FormField>

          <FormField
            label="Rate (LKR / kg / day)"
            htmlFor="fac-rate"
            error={errors.rate_per_kg_day_lkr}
          >
            <input
              id="fac-rate"
              type="number"
              min={0.5}
              step="0.1"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              className={inputBaseClass}
            />
          </FormField>
        </div>

        {serverError && (
          <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {serverError}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-paddy-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-paddy-700 disabled:opacity-60"
          >
            {submitting ? "Saving..." : initialFacility ? "Update Facility" : "Create Facility"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
