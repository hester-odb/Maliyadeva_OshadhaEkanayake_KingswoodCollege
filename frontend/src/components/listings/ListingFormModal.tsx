import React, { useEffect, useState } from "react";
import { ApiError } from "../../api";
import { CropGrade, EconomicCentre, HarvestListing } from "../../types/domain";
import { FieldErrors, FormValidator } from "../../utils/validators";
import { FormField, inputBaseClass } from "../ui/FormField";
import { Modal } from "../ui/Modal";

interface ListingFormModalProps {
  open: boolean;
  initialListing?: HarvestListing | null;
  districts: string[];
  categories: string[];
  centres: EconomicCentre[];
  onClose: () => void;
  onSubmit: (payload: {
    crop_name: string;
    category: string;
    grade: CropGrade;
    quantity_kg: number;
    price_per_kg_lkr: number;
    harvest_date: string;
    shelf_life_days: number;
    district: string;
    centre_id: number | null;
    description: string;
  }) => Promise<void>;
}

export const ListingFormModal: React.FC<ListingFormModalProps> = ({
  open,
  initialListing,
  districts,
  categories,
  centres,
  onClose,
  onSubmit,
}) => {
  const [cropName, setCropName] = useState("");
  const [category, setCategory] = useState("Upcountry Vegetables");
  const [grade, setGrade] = useState<CropGrade>("A");
  const [quantityKg, setQuantityKg] = useState("500");
  const [pricePerKg, setPricePerKg] = useState("190");
  const [harvestDate, setHarvestDate] = useState(new Date().toISOString().slice(0, 10));
  const [shelfLifeDays, setShelfLifeDays] = useState("5");
  const [district, setDistrict] = useState("Matale");
  const [centreId, setCentreId] = useState<string>("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<FieldErrors<string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (initialListing) {
      setCropName(initialListing.crop_name);
      setCategory(initialListing.category);
      setGrade(initialListing.grade);
      setQuantityKg(String(initialListing.quantity_kg));
      setPricePerKg(String(initialListing.price_per_kg_lkr));
      setHarvestDate(initialListing.harvest_date);
      setShelfLifeDays(String(initialListing.shelf_life_days));
      setDistrict(initialListing.district);
      setCentreId(initialListing.centre_id ? String(initialListing.centre_id) : "");
      setDescription(initialListing.description);
    } else {
      setCropName("");
      setCategory(categories[0] || "Upcountry Vegetables");
      setGrade("A");
      setQuantityKg("500");
      setPricePerKg("190");
      setHarvestDate(new Date().toISOString().slice(0, 10));
      setShelfLifeDays("5");
      setDistrict(districts[0] || "Matale");
      setCentreId(centres[0] ? String(centres[0].id) : "");
      setDescription("");
    }
    setErrors({});
    setServerError(null);
  }, [initialListing, open, categories, districts, centres]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = FormValidator.validateListing({
      crop_name: cropName,
      category,
      quantity_kg: quantityKg,
      price_per_kg_lkr: pricePerKg,
      harvest_date: harvestDate,
      shelf_life_days: shelfLifeDays,
      district,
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
        crop_name: cropName.trim(),
        category,
        grade,
        quantity_kg: Number(quantityKg),
        price_per_kg_lkr: Number(pricePerKg),
        harvest_date: harvestDate,
        shelf_life_days: Number(shelfLifeDays),
        district,
        centre_id: centreId ? Number(centreId) : null,
        description: description.trim(),
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.field) {
        setErrors({ [err.field]: err.message });
      } else {
        setServerError(err instanceof Error ? err.message : "Failed to save listing.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialListing ? "Edit Harvest Listing" : "Publish New Harvest Batch"}
      subtitle="All inputs are validated on both client and server before persisting to SQLite."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Crop Name" htmlFor="lst-crop" error={errors.crop_name}>
            <input
              id="lst-crop"
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              placeholder="e.g., Tomato"
              className={inputBaseClass}
            />
          </FormField>

          <FormField label="Category" htmlFor="lst-cat" error={errors.category}>
            <select
              id="lst-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputBaseClass}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField label="Quality Grade" htmlFor="lst-grade">
            <select
              id="lst-grade"
              value={grade}
              onChange={(e) => setGrade(e.target.value as CropGrade)}
              className={inputBaseClass}
            >
              <option value="A">Grade A (Export / Prime)</option>
              <option value="B">Grade B (Wholesale)</option>
              <option value="C">Grade C (Processing)</option>
            </select>
          </FormField>

          <FormField label="Batch Weight (kg)" htmlFor="lst-qty" error={errors.quantity_kg}>
            <input
              id="lst-qty"
              type="number"
              min={5}
              step="0.5"
              value={quantityKg}
              onChange={(e) => setQuantityKg(e.target.value)}
              className={inputBaseClass}
            />
          </FormField>

          <FormField
            label="Price (LKR/kg)"
            htmlFor="lst-price"
            error={errors.price_per_kg_lkr}
          >
            <input
              id="lst-price"
              type="number"
              min={10}
              step="0.5"
              value={pricePerKg}
              onChange={(e) => setPricePerKg(e.target.value)}
              className={inputBaseClass}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Harvest Date" htmlFor="lst-date" error={errors.harvest_date}>
            <input
              id="lst-date"
              type="date"
              disabled={Boolean(initialListing)}
              value={harvestDate}
              onChange={(e) => setHarvestDate(e.target.value)}
              className={inputBaseClass}
            />
          </FormField>

          <FormField
            label="Shelf Life (Days)"
            htmlFor="lst-shelf"
            error={errors.shelf_life_days}
          >
            <input
              id="lst-shelf"
              type="number"
              min={1}
              max={180}
              value={shelfLifeDays}
              onChange={(e) => setShelfLifeDays(e.target.value)}
              className={inputBaseClass}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Source District" htmlFor="lst-dist" error={errors.district}>
            <select
              id="lst-dist"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className={inputBaseClass}
            >
              {districts.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Nearest Economic Centre" htmlFor="lst-dec">
            <select
              id="lst-dec"
              value={centreId}
              onChange={(e) => setCentreId(e.target.value)}
              className={inputBaseClass}
            >
              <option value="">Direct Farm Gate Pickup</option>
              {centres.map((centre) => (
                <option key={centre.id} value={centre.id}>
                  {centre.name}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <FormField label="Batch Notes & Packaging" htmlFor="lst-desc">
          <textarea
            id="lst-desc"
            rows={3}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe crate packaging, sorting, and pickup window..."
            className={inputBaseClass}
          />
        </FormField>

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
            {submitting
              ? "Saving..."
              : initialListing
                ? "Save Changes"
                : "Publish Harvest"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
