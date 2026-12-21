export type FieldErrors<T extends string> = Partial<Record<T, string>>;

const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PHONE_REGEX = /^0\d{2}-?\d{7}$/;

/**
 * Encapsulated client-side form validators mirroring backend validation invariants.
 */
export class FormValidator {
  public static validateRegister(values: {
    full_name: string;
    email: string;
    password: string;
    district: string;
    phone_mock: string;
  }): FieldErrors<"full_name" | "email" | "password" | "district" | "phone_mock"> {
    const errors: FieldErrors<
      "full_name" | "email" | "password" | "district" | "phone_mock"
    > = {};

    if (values.full_name.trim().length < 2) {
      errors.full_name = "Full name must be at least 2 characters.";
    }
    if (!EMAIL_REGEX.test(values.email.trim())) {
      errors.email = "Enter a valid email address.";
    }
    if (values.password.length < 8) {
      errors.password = "Password must be at least 8 characters.";
    }
    if (!values.district) {
      errors.district = "Select your Sri Lankan district.";
    }
    if (values.phone_mock.trim() && !PHONE_REGEX.test(values.phone_mock.trim())) {
      errors.phone_mock = "Use Sri Lankan format (e.g., 070-0001101).";
    }
    return errors;
  }

  public static validateListing(values: {
    crop_name: string;
    category: string;
    quantity_kg: string;
    price_per_kg_lkr: string;
    harvest_date: string;
    shelf_life_days: string;
    district: string;
  }): FieldErrors<
    | "crop_name"
    | "category"
    | "quantity_kg"
    | "price_per_kg_lkr"
    | "harvest_date"
    | "shelf_life_days"
    | "district"
  > {
    const errors: FieldErrors<
      | "crop_name"
      | "category"
      | "quantity_kg"
      | "price_per_kg_lkr"
      | "harvest_date"
      | "shelf_life_days"
      | "district"
    > = {};

    if (values.crop_name.trim().length < 2) {
      errors.crop_name = "Crop name must be at least 2 characters.";
    }
    if (!values.category) {
      errors.category = "Select a crop category.";
    }
    const qty = Number(values.quantity_kg);
    if (!Number.isFinite(qty) || qty < 5 || qty > 250000) {
      errors.quantity_kg = "Quantity must be between 5 kg and 250,000 kg.";
    }
    const price = Number(values.price_per_kg_lkr);
    if (!Number.isFinite(price) || price < 10 || price > 25000) {
      errors.price_per_kg_lkr = "Price must be between LKR 10 and LKR 25,000 per kg.";
    }
    if (!values.harvest_date) {
      errors.harvest_date = "Harvest date is required.";
    }
    const shelf = Number(values.shelf_life_days);
    if (!Number.isInteger(shelf) || shelf < 1 || shelf > 180) {
      errors.shelf_life_days = "Shelf life must be a whole number from 1 to 180 days.";
    }
    if (!values.district) {
      errors.district = "Select the source district.";
    }
    return errors;
  }

  public static validateOrder(
    values: { quantity_kg: string; delivery_district: string },
    maxAvailableKg: number
  ): FieldErrors<"quantity_kg" | "delivery_district"> {
    const errors: FieldErrors<"quantity_kg" | "delivery_district"> = {};
    const qty = Number(values.quantity_kg);
    if (!Number.isFinite(qty) || qty < 5) {
      errors.quantity_kg = "Minimum wholesale order is 5 kg.";
    } else if (qty > maxAvailableKg) {
      errors.quantity_kg = `Cannot exceed available batch stock (${maxAvailableKg} kg).`;
    }
    if (!values.delivery_district) {
      errors.delivery_district = "Select a delivery district.";
    }
    return errors;
  }

  public static validateFacility(values: {
    name: string;
    district: string;
    address: string;
    temperature_range_c: string;
    total_capacity_kg: string;
    rate_per_kg_day_lkr: string;
  }): FieldErrors<
    | "name"
    | "district"
    | "address"
    | "temperature_range_c"
    | "total_capacity_kg"
    | "rate_per_kg_day_lkr"
  > {
    const errors: FieldErrors<
      | "name"
      | "district"
      | "address"
      | "temperature_range_c"
      | "total_capacity_kg"
      | "rate_per_kg_day_lkr"
    > = {};

    if (values.name.trim().length < 3) {
      errors.name = "Facility name must be at least 3 characters.";
    }
    if (!values.district) {
      errors.district = "Select a district.";
    }
    if (values.address.trim().length < 5) {
      errors.address = "Enter a valid facility address (min 5 characters).";
    }
    if (values.temperature_range_c.trim().length < 2) {
      errors.temperature_range_c = "Specify temperature range (e.g., 2°C - 6°C).";
    }
    const cap = Number(values.total_capacity_kg);
    if (!Number.isFinite(cap) || cap < 100) {
      errors.total_capacity_kg = "Capacity must be at least 100 kg.";
    }
    const rate = Number(values.rate_per_kg_day_lkr);
    if (!Number.isFinite(rate) || rate < 0.5 || rate > 500) {
      errors.rate_per_kg_day_lkr = "Daily rate must be between LKR 0.50 and LKR 500 /kg/day.";
    }
    return errors;
  }

  public static validateBooking(
    values: {
      crop_name: string;
      quantity_kg: string;
      duration_days: string;
      start_date: string;
    },
    maxAvailableKg: number
  ): FieldErrors<"crop_name" | "quantity_kg" | "duration_days" | "start_date"> {
    const errors: FieldErrors<"crop_name" | "quantity_kg" | "duration_days" | "start_date"> =
      {};
    if (values.crop_name.trim().length < 2) {
      errors.crop_name = "Enter the crop name to store.";
    }
    const qty = Number(values.quantity_kg);
    if (!Number.isFinite(qty) || qty < 10) {
      errors.quantity_kg = "Minimum storage reservation is 10 kg.";
    } else if (qty > maxAvailableKg) {
      errors.quantity_kg = `Exceeds facility available capacity (${maxAvailableKg} kg).`;
    }
    const days = Number(values.duration_days);
    if (!Number.isInteger(days) || days < 1 || days > 180) {
      errors.duration_days = "Duration must be 1 to 180 days.";
    }
    if (!values.start_date) {
      errors.start_date = "Select a valid start date.";
    } else {
      const todayIso = new Date().toISOString().slice(0, 10);
      if (values.start_date < todayIso) {
        errors.start_date = "Start date cannot be in the past.";
      }
    }
    return errors;
  }
}
