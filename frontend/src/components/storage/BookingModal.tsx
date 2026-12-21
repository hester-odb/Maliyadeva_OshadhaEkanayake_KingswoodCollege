import React, { useEffect, useState } from "react";
import { ApiError } from "../../api";
import { ColdStorageFacility } from "../../types/domain";
import { CurrencyFormatter } from "../../utils/formatters";
import { FieldErrors, FormValidator } from "../../utils/validators";
import { FormField, inputBaseClass } from "../ui/FormField";
import { Modal } from "../ui/Modal";

interface BookingModalProps {
  open: boolean;
  facility: ColdStorageFacility | null;
  onClose: () => void;
  onSubmit: (payload: {
    facility_id: number;
    crop_name: string;
    quantity_kg: number;
    duration_days: number;
    start_date: string;
  }) => Promise<void>;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  open,
  facility,
  onClose,
  onSubmit,
}) => {
  const [cropName, setCropName] = useState("Tomato");
  const [quantityKg, setQuantityKg] = useState("500");
  const [durationDays, setDurationDays] = useState("4");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [errors, setErrors] = useState<FieldErrors<string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (facility) {
      setCropName("Tomato");
      setQuantityKg(String(Math.min(500, facility.available_capacity_kg)));
      setDurationDays("4");
      setStartDate(new Date().toISOString().slice(0, 10));
      setErrors({});
      setServerError(null);
    }
  }, [facility, open]);

  if (!facility) return null;

  const estimatedCost =
    Math.max(0, Number(quantityKg) || 0) *
    Math.max(0, Number(durationDays) || 0) *
    facility.rate_per_kg_day_lkr;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = FormValidator.validateBooking(
      {
        crop_name: cropName,
        quantity_kg: quantityKg,
        duration_days: durationDays,
        start_date: startDate,
      },
      facility.available_capacity_kg
    );
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setErrors({});
    setServerError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        facility_id: facility.id,
        crop_name: cropName.trim(),
        quantity_kg: Number(quantityKg),
        duration_days: Number(durationDays),
        start_date: startDate,
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.field) {
        setErrors({ [err.field]: err.message });
      } else {
        setServerError(err instanceof Error ? err.message : "Failed to reserve storage.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Reserve Cold Storage — ${facility.name}`}
      subtitle={`${facility.district} • ${facility.temperature_range_c} • Available: ${CurrencyFormatter.formatKg(facility.available_capacity_kg)}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Crop to Store" htmlFor="bk-crop" error={errors.crop_name}>
          <input
            id="bk-crop"
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            placeholder="e.g., Carrot"
            className={inputBaseClass}
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label={`Quantity (kg, max ${facility.available_capacity_kg})`}
            htmlFor="bk-qty"
            error={errors.quantity_kg}
          >
            <input
              id="bk-qty"
              type="number"
              min={10}
              max={facility.available_capacity_kg}
              value={quantityKg}
              onChange={(e) => setQuantityKg(e.target.value)}
              className={inputBaseClass}
            />
          </FormField>

          <FormField
            label="Duration (Days)"
            htmlFor="bk-days"
            error={errors.duration_days}
          >
            <input
              id="bk-days"
              type="number"
              min={1}
              max={180}
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
              className={inputBaseClass}
            />
          </FormField>
        </div>

        <FormField label="Check-in Date" htmlFor="bk-date" error={errors.start_date}>
          <input
            id="bk-date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className={inputBaseClass}
          />
        </FormField>

        <div className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50 px-4 py-3">
          <span className="text-sm font-medium text-sky-900">
            Estimated Fee ({CurrencyFormatter.formatLkr(facility.rate_per_kg_day_lkr)}/kg/day)
          </span>
          <span className="text-lg font-extrabold text-sky-800">
            {CurrencyFormatter.formatLkr(estimatedCost)}
          </span>
        </div>

        {serverError && (
          <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {serverError}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-1">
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
            {submitting ? "Reserving..." : "Confirm Storage Booking"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
