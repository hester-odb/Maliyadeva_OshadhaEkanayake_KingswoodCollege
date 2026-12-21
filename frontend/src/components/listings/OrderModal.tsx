import React, { useEffect, useState } from "react";
import { ApiError } from "../../api";
import { HarvestListing } from "../../types/domain";
import { CurrencyFormatter } from "../../utils/formatters";
import { FieldErrors, FormValidator } from "../../utils/validators";
import { FormField, inputBaseClass } from "../ui/FormField";
import { Modal } from "../ui/Modal";

interface OrderModalProps {
  open: boolean;
  listing: HarvestListing | null;
  districts: string[];
  onClose: () => void;
  onSubmit: (payload: {
    listing_id: number;
    quantity_kg: number;
    delivery_district: string;
    notes: string;
  }) => Promise<void>;
}

export const OrderModal: React.FC<OrderModalProps> = ({
  open,
  listing,
  districts,
  onClose,
  onSubmit,
}) => {
  const [quantityKg, setQuantityKg] = useState("100");
  const [deliveryDistrict, setDeliveryDistrict] = useState("Colombo");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<FieldErrors<"quantity_kg" | "delivery_district">>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (listing) {
      setQuantityKg(String(Math.min(100, listing.available_kg)));
      setDeliveryDistrict("Colombo");
      setNotes("");
      setErrors({});
      setServerError(null);
    }
  }, [listing, open]);

  if (!listing) return null;

  const estimatedTotal = Math.max(0, Number(quantityKg) || 0) * listing.price_per_kg_lkr;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = FormValidator.validateOrder(
      { quantity_kg: quantityKg, delivery_district: deliveryDistrict },
      listing.available_kg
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
        listing_id: listing.id,
        quantity_kg: Number(quantityKg),
        delivery_district: deliveryDistrict,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.field) {
        setErrors({ [err.field]: err.message });
      } else {
        setServerError(err instanceof Error ? err.message : "Unable to place order.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Order ${listing.crop_name} (Grade ${listing.grade})`}
      subtitle={`Farmer: ${listing.farmer_name || "Verified Farmer"} • Available: ${CurrencyFormatter.formatKg(listing.available_kg)}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
          Unit Price:{" "}
          <strong className="text-slate-900">
            {CurrencyFormatter.formatLkr(listing.price_per_kg_lkr)}/kg
          </strong>{" "}
          • Source: <strong className="text-slate-900">{listing.district}</strong>
        </div>

        <FormField
          label={`Order Quantity (kg, max ${listing.available_kg})`}
          htmlFor="ord-qty"
          error={errors.quantity_kg}
        >
          <input
            id="ord-qty"
            type="number"
            min={5}
            max={listing.available_kg}
            step="0.5"
            value={quantityKg}
            onChange={(e) => setQuantityKg(e.target.value)}
            className={inputBaseClass}
          />
        </FormField>

        <FormField
          label="Delivery District"
          htmlFor="ord-dist"
          error={errors.delivery_district}
        >
          <select
            id="ord-dist"
            value={deliveryDistrict}
            onChange={(e) => setDeliveryDistrict(e.target.value)}
            className={inputBaseClass}
          >
            {districts.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Logistics / Crate Instructions" htmlFor="ord-notes">
          <textarea
            id="ord-notes"
            rows={2}
            maxLength={300}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional delivery schedule or packaging notes..."
            className={inputBaseClass}
          />
        </FormField>

        <div className="flex items-center justify-between rounded-xl border border-paddy-200 bg-paddy-50 px-4 py-3">
          <span className="text-sm font-medium text-paddy-900">Order Total</span>
          <span className="text-lg font-extrabold text-paddy-700">
            {CurrencyFormatter.formatLkr(estimatedTotal)}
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
            {submitting ? "Placing Order..." : "Confirm Purchase Order"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
