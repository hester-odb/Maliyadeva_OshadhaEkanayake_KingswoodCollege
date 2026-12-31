import {
  AgentAction,
  AgentCapabilities,
  AgentChatResponse,
  AgentToolCall,
  BookingStatus,
  ColdStorageFacility,
  CropGrade,
  DomainConstants,
  EconomicCentre,
  HarvestListing,
  ListingStatus,
  MarketPrice,
  OrderStatus,
  PurchaseOrder,
  SimulationComparison,
  SimulationReport,
  StorageBooking,
  User,
  UserRole,
} from "../types/domain";

interface StoredUser extends User {
  email: string;
  password: string;
}

interface OfflineDbState {
  nextIds: {
    user: number;
    listing: number;
    order: number;
    facility: number;
    booking: number;
  };
  users: StoredUser[];
  centres: EconomicCentre[];
  prices: MarketPrice[];
  listings: HarvestListing[];
  orders: PurchaseOrder[];
  facilities: ColdStorageFacility[];
  bookings: StorageBooking[];
}

const STORAGE_KEY = "govilink_offline_db_v1";
const COLD_CHAIN_SPOILAGE_FACTOR = 0.18;

const DISTRICTS = [
  "Ampara",
  "Anuradhapura",
  "Badulla",
  "Batticaloa",
  "Colombo",
  "Galle",
  "Gampaha",
  "Hambantota",
  "Jaffna",
  "Kalutara",
  "Kandy",
  "Kegalle",
  "Kilinochchi",
  "Kurunegala",
  "Mannar",
  "Matale",
  "Matara",
  "Monaragala",
  "Mullaitivu",
  "Nuwara Eliya",
  "Polonnaruwa",
  "Puttalam",
  "Ratnapura",
  "Trincomalee",
  "Vavuniya",
];

const CATEGORIES = [
  "Upcountry Vegetables",
  "Lowcountry Vegetables",
  "Fruits",
  "Grains & Pulses",
  "Spices",
  "Root & Tuber Crops",
];

const SPOILAGE_RATES: Record<string, number> = {
  Tomato: 0.14,
  Carrot: 0.06,
  Cabbage: 0.08,
  Potato: 0.02,
  "Red Onion": 0.015,
  "Big Onion": 0.02,
  "Green Chilli": 0.1,
  Brinjal: 0.09,
  Pumpkin: 0.025,
  "Banana (Ambul)": 0.11,
  Papaya: 0.13,
  Pineapple: 0.09,
};

function isoOffset(days: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().slice(0, 10);
}

function buildInitialState(): OfflineDbState {
  const today = isoOffset(0);
  const centres: EconomicCentre[] = [
    {
      id: 1,
      name: "Dambulla Dedicated Economic Centre",
      district: "Matale",
      province: "Central",
      operating_hours: "04:00 - 22:00",
      transport_cost_per_kg_base_lkr: 8.5,
    },
    {
      id: 2,
      name: "Peliyagoda Manning Market",
      district: "Gampaha",
      province: "Western",
      operating_hours: "03:00 - 20:00",
      transport_cost_per_kg_base_lkr: 14.0,
    },
    {
      id: 3,
      name: "Keppetipola Dedicated Economic Centre",
      district: "Badulla",
      province: "Uva",
      operating_hours: "05:00 - 19:00",
      transport_cost_per_kg_base_lkr: 10.5,
    },
    {
      id: 4,
      name: "Thambuttegama Dedicated Economic Centre",
      district: "Anuradhapura",
      province: "North Central",
      operating_hours: "05:00 - 20:00",
      transport_cost_per_kg_base_lkr: 9.0,
    },
    {
      id: 5,
      name: "Narahenpita Dedicated Economic Centre",
      district: "Colombo",
      province: "Western",
      operating_hours: "06:00 - 21:00",
      transport_cost_per_kg_base_lkr: 15.0,
    },
    {
      id: 6,
      name: "Veyangoda Dedicated Economic Centre",
      district: "Gampaha",
      province: "Western",
      operating_hours: "05:00 - 20:00",
      transport_cost_per_kg_base_lkr: 12.0,
    },
  ];

  const cropCatalog: [string, string, number[]][] = [
    ["Tomato", "Upcountry Vegetables", [180, 230, 210, 240, 255, 225]],
    ["Carrot", "Upcountry Vegetables", [290, 340, 265, 325, 360, 330]],
    ["Cabbage", "Upcountry Vegetables", [145, 190, 130, 175, 205, 180]],
    ["Potato", "Root & Tuber Crops", [310, 345, 295, 335, 360, 340]],
    ["Big Onion", "Root & Tuber Crops", [220, 245, 235, 215, 255, 240]],
    ["Red Onion", "Root & Tuber Crops", [390, 430, 415, 380, 445, 420]],
    ["Green Chilli", "Lowcountry Vegetables", [410, 470, 440, 395, 490, 455]],
    ["Brinjal", "Lowcountry Vegetables", [195, 240, 215, 185, 255, 230]],
    ["Pumpkin", "Lowcountry Vegetables", [110, 145, 130, 105, 155, 138]],
    ["Banana (Ambul)", "Fruits", [165, 210, 185, 175, 225, 200]],
    ["Papaya", "Fruits", [140, 185, 165, 135, 195, 175]],
    ["Pineapple", "Fruits", [320, 380, 365, 355, 395, 360]],
  ];

  const prices: MarketPrice[] = [];
  let priceId = 1;
  for (const [cropName, category, avgs] of cropCatalog) {
    const spoilage = SPOILAGE_RATES[cropName] ?? 0.07;
    centres.forEach((centre, idx) => {
      const avg = avgs[idx];
      prices.push({
        id: priceId++,
        centre_id: centre.id,
        centre_name: centre.name,
        centre_district: centre.district,
        crop_name: cropName,
        category,
        unit: "kg",
        min_price_lkr: Number((avg * 0.88).toFixed(2)),
        max_price_lkr: Number((avg * 1.12).toFixed(2)),
        avg_price_lkr: avg,
        spoilage_rate_per_day: spoilage,
        recorded_date: today,
      });
    });
  }

  const users: StoredUser[] = [
    {
      id: 1,
      full_name: "Sunil Bandara (Demo Farmer)",
      email: "farmer.demo@govilink.lk",
      password: "DemoPass123!",
      role: "farmer",
      district: "Matale",
      phone_mock: "070-0001101",
      created_at: new Date().toISOString(),
    },
    {
      id: 2,
      full_name: "Kamala Perera (Upcountry Farmer)",
      email: "upcountry.farmer@govilink.lk",
      password: "DemoPass123!",
      role: "farmer",
      district: "Nuwara Eliya",
      phone_mock: "070-0001102",
      created_at: new Date().toISOString(),
    },
    {
      id: 3,
      full_name: "Nimal Jayawardena (Demo Buyer)",
      email: "buyer.demo@govilink.lk",
      password: "DemoPass123!",
      role: "buyer",
      district: "Colombo",
      phone_mock: "070-0002201",
      created_at: new Date().toISOString(),
    },
    {
      id: 4,
      full_name: "LankaCool Agro Logistics (Demo Operator)",
      email: "storage.demo@govilink.lk",
      password: "DemoPass123!",
      role: "storage_operator",
      district: "Matale",
      phone_mock: "070-0003301",
      created_at: new Date().toISOString(),
    },
  ];

  const listings: HarvestListing[] = [
    {
      id: 1,
      farmer_id: 1,
      farmer_name: "Sunil Bandara (Demo Farmer)",
      centre_id: 1,
      centre_name: "Dambulla Dedicated Economic Centre",
      crop_name: "Tomato",
      category: "Upcountry Vegetables",
      grade: "A",
      quantity_kg: 1200,
      available_kg: 950,
      price_per_kg_lkr: 185,
      harvest_date: isoOffset(-1),
      shelf_life_days: 5,
      district: "Matale",
      description:
        "Freshly picked Roma tomatoes packed in ventilated plastic crates near Dambulla.",
      status: "active",
      created_at: new Date().toISOString(),
    },
    {
      id: 2,
      farmer_id: 2,
      farmer_name: "Kamala Perera (Upcountry Farmer)",
      centre_id: 3,
      centre_name: "Keppetipola Dedicated Economic Centre",
      crop_name: "Carrot",
      category: "Upcountry Vegetables",
      grade: "A",
      quantity_kg: 1800,
      available_kg: 1800,
      price_per_kg_lkr: 270,
      harvest_date: today,
      shelf_life_days: 10,
      district: "Nuwara Eliya",
      description:
        "Washed highland carrots from Kandapola farms, sorted for supermarket and wholesale buyers.",
      status: "active",
      created_at: new Date().toISOString(),
    },
    {
      id: 3,
      farmer_id: 2,
      farmer_name: "Kamala Perera (Upcountry Farmer)",
      centre_id: 3,
      centre_name: "Keppetipola Dedicated Economic Centre",
      crop_name: "Potato",
      category: "Root & Tuber Crops",
      grade: "A",
      quantity_kg: 2500,
      available_kg: 2500,
      price_per_kg_lkr: 298,
      harvest_date: isoOffset(-2),
      shelf_life_days: 28,
      district: "Nuwara Eliya",
      description:
        "Welimada/Nuwara Eliya Granola potatoes, cured and bagged in 25 kg mesh sacks.",
      status: "active",
      created_at: new Date().toISOString(),
    },
    {
      id: 4,
      farmer_id: 1,
      farmer_name: "Sunil Bandara (Demo Farmer)",
      centre_id: 4,
      centre_name: "Thambuttegama Dedicated Economic Centre",
      crop_name: "Big Onion",
      category: "Root & Tuber Crops",
      grade: "B",
      quantity_kg: 3000,
      available_kg: 3000,
      price_per_kg_lkr: 215,
      harvest_date: isoOffset(-3),
      shelf_life_days: 35,
      district: "Anuradhapura",
      description: "Dry-zone cured Big Onions ready for direct wholesale dispatch.",
      status: "active",
      created_at: new Date().toISOString(),
    },
    {
      id: 5,
      farmer_id: 1,
      farmer_name: "Sunil Bandara (Demo Farmer)",
      centre_id: 2,
      centre_name: "Peliyagoda Manning Market",
      crop_name: "Green Chilli",
      category: "Lowcountry Vegetables",
      grade: "A",
      quantity_kg: 600,
      available_kg: 600,
      price_per_kg_lkr: 415,
      harvest_date: today,
      shelf_life_days: 6,
      district: "Kurunegala",
      description: "High-pungency MI-2 green chillies harvested this morning.",
      status: "active",
      created_at: new Date().toISOString(),
    },
    {
      id: 6,
      farmer_id: 1,
      farmer_name: "Sunil Bandara (Demo Farmer)",
      centre_id: 5,
      centre_name: "Narahenpita Dedicated Economic Centre",
      crop_name: "Papaya",
      category: "Fruits",
      grade: "A",
      quantity_kg: 900,
      available_kg: 900,
      price_per_kg_lkr: 150,
      harvest_date: today,
      shelf_life_days: 4,
      district: "Polonnaruwa",
      description:
        "Red Lady papayas at 30% maturity color break, ideal for Colombo retail chains.",
      status: "active",
      created_at: new Date().toISOString(),
    },
  ];

  const facilities: ColdStorageFacility[] = [
    {
      id: 1,
      operator_id: 4,
      operator_name: "LankaCool Agro Logistics (Demo Operator)",
      name: "Dambulla Agro-Chiller Hub A",
      district: "Matale",
      address: "Kandy-Jaffna Hwy, Near Dambulla DEC",
      temperature_range_c: "2°C - 6°C",
      total_capacity_kg: 25000,
      available_capacity_kg: 23800,
      utilization_percent: 4.8,
      rate_per_kg_day_lkr: 3.2,
      is_active: true,
      created_at: new Date().toISOString(),
    },
    {
      id: 2,
      operator_id: 4,
      operator_name: "LankaCool Agro Logistics (Demo Operator)",
      name: "Nuwara Eliya Highland Cold Vault",
      district: "Nuwara Eliya",
      address: "Udupussellawa Rd, Kandapola",
      temperature_range_c: "1°C - 4°C",
      total_capacity_kg: 18000,
      available_capacity_kg: 14500,
      utilization_percent: 19.4,
      rate_per_kg_day_lkr: 2.8,
      is_active: true,
      created_at: new Date().toISOString(),
    },
    {
      id: 3,
      operator_id: 4,
      operator_name: "LankaCool Agro Logistics (Demo Operator)",
      name: "Peliyagoda FreshLink Terminal",
      district: "Gampaha",
      address: "Negombo Rd, Peliyagoda",
      temperature_range_c: "4°C - 8°C",
      total_capacity_kg: 32000,
      available_capacity_kg: 27000,
      utilization_percent: 15.6,
      rate_per_kg_day_lkr: 4.1,
      is_active: true,
      created_at: new Date().toISOString(),
    },
    {
      id: 4,
      operator_id: 4,
      operator_name: "LankaCool Agro Logistics (Demo Operator)",
      name: "Thambuttegama Dry-Zone Precooler",
      district: "Anuradhapura",
      address: "DEC Access Road, Thambuttegama",
      temperature_range_c: "6°C - 12°C",
      total_capacity_kg: 20000,
      available_capacity_kg: 16200,
      utilization_percent: 19.0,
      rate_per_kg_day_lkr: 2.5,
      is_active: true,
      created_at: new Date().toISOString(),
    },
  ];

  const orders: PurchaseOrder[] = [
    {
      id: 1,
      listing_id: 1,
      crop_name: "Tomato",
      farmer_id: 1,
      farmer_name: "Sunil Bandara (Demo Farmer)",
      buyer_id: 3,
      buyer_name: "Nimal Jayawardena (Demo Buyer)",
      quantity_kg: 250,
      unit_price_lkr: 185,
      total_price_lkr: 46250,
      delivery_district: "Colombo",
      notes: "Please deliver in ventilated crates before 6:00 AM.",
      status: "accepted",
      created_at: new Date().toISOString(),
    },
  ];

  const bookings: StorageBooking[] = [
    {
      id: 1,
      facility_id: 1,
      facility_name: "Dambulla Agro-Chiller Hub A",
      facility_district: "Matale",
      operator_id: 4,
      farmer_id: 1,
      farmer_name: "Sunil Bandara (Demo Farmer)",
      crop_name: "Tomato",
      quantity_kg: 1200,
      duration_days: 4,
      start_date: isoOffset(1),
      total_cost_lkr: 15360,
      status: "confirmed",
      created_at: new Date().toISOString(),
    },
  ];

  return {
    nextIds: { user: 5, listing: 7, order: 2, facility: 5, booking: 2 },
    users,
    centres,
    prices,
    listings,
    orders,
    facilities,
    bookings,
  };
}

function sanitizeUser(u: StoredUser): User {
  return {
    id: u.id,
    full_name: u.full_name,
    email: u.email,
    role: u.role,
    district: u.district,
    phone_mock: u.phone_mock,
    created_at: u.created_at,
  };
}

/**
 * Encapsulated localStorage-backed fallback router for standalone file:// execution
 * when the Flask backend server is not running.
 */
export class OfflineFallbackRouter {
  private loadDb(): OfflineDbState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw) as OfflineDbState;
      }
    } catch {
      // Reset corrupted storage
    }
    const fresh = buildInitialState();
    this.saveDb(fresh);
    return fresh;
  }

  private saveDb(state: OfflineDbState): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues in restricted browsers
    }
  }

  private resolveActor(db: OfflineDbState, token: string | null): StoredUser {
    if (!token || !token.startsWith("offline-token-")) {
      throw new OfflineHttpError("Missing or invalid authentication token.", 401, "AUTHENTICATION_ERROR");
    }
    const userId = Number(token.replace("offline-token-", ""));
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      throw new OfflineHttpError("User account no longer exists.", 401, "AUTHENTICATION_ERROR");
    }
    return user;
  }

  public handle<T>(
    method: string,
    pathWithQuery: string,
    body: unknown,
    token: string | null
  ): T {
    const [path, queryStr] = pathWithQuery.split("?");
    const params = new URLSearchParams(queryStr || "");
    const db = this.loadDb();

    // Health & Constants
    if (method === "GET" && path === "/health") {
      return { status: "healthy", service: "govilink-offline-fallback" } as T;
    }
    if (method === "GET" && path === "/meta/constants") {
      const constants: DomainConstants = {
        districts: DISTRICTS,
        categories: CATEGORIES,
        grades: ["A", "B", "C"],
        roles: ["farmer", "buyer", "storage_operator"],
      };
      return constants as T;
    }

    // Auth
    if (method === "POST" && path === "/auth/login") {
      const payload = (body || {}) as { email?: string; password?: string };
      const email = (payload.email || "").trim().toLowerCase();
      const user = db.users.find((u) => u.email.toLowerCase() === email);
      if (!user || user.password !== payload.password) {
        throw new OfflineHttpError("Invalid email or password.", 401, "AUTHENTICATION_ERROR");
      }
      return {
        token: `offline-token-${user.id}`,
        user: sanitizeUser(user),
      } as T;
    }

    if (method === "POST" && path === "/auth/register") {
      const payload = (body || {}) as {
        full_name: string;
        email: string;
        password: string;
        role: UserRole;
        district: string;
        phone_mock: string;
      };
      const email = payload.email.trim().toLowerCase();
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        throw new OfflineHttpError(
          "An account with this email already exists.",
          409,
          "CONFLICT"
        );
      }
      const created: StoredUser = {
        id: db.nextIds.user++,
        full_name: payload.full_name.trim(),
        email,
        password: payload.password,
        role: payload.role,
        district: payload.district,
        phone_mock: payload.phone_mock || "070-0000000",
        created_at: new Date().toISOString(),
      };
      db.users.push(created);
      this.saveDb(db);
      return {
        token: `offline-token-${created.id}`,
        user: sanitizeUser(created),
      } as T;
    }

    if (method === "GET" && path === "/auth/me") {
      const actor = this.resolveActor(db, token);
      return { user: sanitizeUser(actor) } as T;
    }

    // Market
    if (method === "GET" && path === "/market/centres") {
      return db.centres as T;
    }
    if (method === "GET" && path === "/market/crops") {
      const crops = Array.from(new Set(db.prices.map((p) => p.crop_name))).sort();
      return crops as T;
    }
    if (method === "GET" && path === "/market/prices") {
      const crop = params.get("crop")?.toLowerCase();
      const centreId = params.get("centre_id");
      const category = params.get("category");
      const filtered = db.prices.filter((p) => {
        if (crop && !p.crop_name.toLowerCase().includes(crop)) return false;
        if (centreId && String(p.centre_id) !== centreId) return false;
        if (category && p.category !== category) return false;
        return true;
      });
      return filtered as T;
    }
    if (method === "POST" && path === "/market/simulate-profit") {
      const req = (body || {}) as {
        crop_name: string;
        quantity_kg: number;
        holding_days: number;
        use_cold_storage: boolean;
        storage_rate_per_kg_day_lkr: number;
        farm_gate_cost_per_kg_lkr: number;
      };
      const cropPrices = db.prices.filter((p) => p.crop_name === req.crop_name);
      if (cropPrices.length === 0) {
        throw new OfflineHttpError(
          `No market price records found for '${req.crop_name}'.`,
          404,
          "NOT_FOUND"
        );
      }
      const productionCost = Number((req.quantity_kg * req.farm_gate_cost_per_kg_lkr).toFixed(2));
      const comparisons: SimulationComparison[] = cropPrices.map((row) => {
        const centre = db.centres.find((c) => c.id === row.centre_id);
        const ambientRate = row.spoilage_rate_per_day;
        const effectiveRate = req.use_cold_storage
          ? ambientRate * COLD_CHAIN_SPOILAGE_FACTOR
          : ambientRate;
        const retainedRatio = Math.max(0, Math.pow(1 - effectiveRate, req.holding_days));
        const ambientRetainedRatio = Math.max(0, Math.pow(1 - ambientRate, req.holding_days));
        const sellableKg = Number((req.quantity_kg * retainedRatio).toFixed(2));
        const spoiledKg = Number((req.quantity_kg - sellableKg).toFixed(2));
        const ambientSpoiledKg = Number((req.quantity_kg * (1 - ambientRetainedRatio)).toFixed(2));
        const storageCost = req.use_cold_storage
          ? Number((req.quantity_kg * req.storage_rate_per_kg_day_lkr * req.holding_days).toFixed(2))
          : 0;
        const transportCost = Number(
          (req.quantity_kg * (centre?.transport_cost_per_kg_base_lkr ?? 6)).toFixed(2)
        );
        const grossRevenue = Number((sellableKg * row.avg_price_lkr).toFixed(2));
        const netProfit = Number(
          (grossRevenue - productionCost - storageCost - transportCost).toFixed(2)
        );
        return {
          centre_id: row.centre_id,
          centre_name: centre?.name ?? "Unknown DEC",
          district: centre?.district ?? "",
          avg_price_lkr: row.avg_price_lkr,
          sellable_kg: sellableKg,
          spoiled_kg: spoiledKg,
          spoilage_percent: Number(((1 - retainedRatio) * 100).toFixed(1)),
          saved_kg_vs_ambient: Number(Math.max(0, ambientSpoiledKg - spoiledKg).toFixed(2)),
          storage_cost_lkr: storageCost,
          transport_cost_lkr: transportCost,
          gross_revenue_lkr: grossRevenue,
          net_profit_lkr: netProfit,
        };
      });
      comparisons.sort((a, b) => b.net_profit_lkr - a.net_profit_lkr);
      const report: SimulationReport = {
        crop_name: req.crop_name,
        quantity_kg: req.quantity_kg,
        holding_days: req.holding_days,
        use_cold_storage: req.use_cold_storage,
        production_cost_lkr: productionCost,
        recommended_centre: comparisons[0] ?? null,
        comparisons,
      };
      return report as T;
    }

    // Listings
    if (method === "GET" && path === "/listings") {
      return [...db.listings].sort((a, b) => b.id - a.id) as T;
    }
    if (method === "POST" && path === "/listings") {
      const actor = this.resolveActor(db, token);
      if (actor.role !== "farmer") {
        throw new OfflineHttpError(
          "Only registered farmers can publish harvest listings.",
          403,
          "AUTHORIZATION_ERROR"
        );
      }
      const req = body as {
        crop_name: string;
        category: string;
        grade: CropGrade;
        quantity_kg: number;
        price_per_kg_lkr: number;
        harvest_date: string;
        shelf_life_days: number;
        district: string;
        centre_id?: number | null;
        description: string;
      };
      const centre = req.centre_id
        ? db.centres.find((c) => c.id === req.centre_id)
        : undefined;
      const created: HarvestListing = {
        id: db.nextIds.listing++,
        farmer_id: actor.id,
        farmer_name: actor.full_name,
        centre_id: req.centre_id ?? null,
        centre_name: centre?.name ?? null,
        crop_name: req.crop_name,
        category: req.category,
        grade: req.grade,
        quantity_kg: req.quantity_kg,
        available_kg: req.quantity_kg,
        price_per_kg_lkr: req.price_per_kg_lkr,
        harvest_date: req.harvest_date,
        shelf_life_days: req.shelf_life_days,
        district: req.district,
        description: req.description || "",
        status: "active",
        created_at: new Date().toISOString(),
      };
      db.listings.push(created);
      this.saveDb(db);
      return created as T;
    }
    const listingMatch = path.match(/^\/listings\/(\d+)$/);
    if (listingMatch) {
      const listingId = Number(listingMatch[1]);
      const idx = db.listings.findIndex((l) => l.id === listingId);
      if (idx === -1) {
        throw new OfflineHttpError(`Harvest listing #${listingId} was not found.`, 404, "NOT_FOUND");
      }
      const listing = db.listings[idx];
      if (method === "PUT") {
        const actor = this.resolveActor(db, token);
        if (listing.farmer_id !== actor.id) {
          throw new OfflineHttpError("You can only modify your own harvest listings.", 403, "AUTHORIZATION_ERROR");
        }
        const upd = (body || {}) as Partial<HarvestListing>;
        if (upd.quantity_kg !== undefined) {
          const committed = Number((listing.quantity_kg - listing.available_kg).toFixed(2));
          if (upd.quantity_kg < committed) {
            throw new OfflineHttpError(
              `Total quantity cannot be reduced below ordered weight (${committed} kg).`,
              409,
              "CONFLICT"
            );
          }
          listing.quantity_kg = upd.quantity_kg;
          listing.available_kg = Number((upd.quantity_kg - committed).toFixed(2));
          listing.status = (listing.available_kg === 0 ? "sold_out" : "active") as ListingStatus;
        }
        Object.assign(listing, {
          crop_name: upd.crop_name ?? listing.crop_name,
          category: upd.category ?? listing.category,
          grade: upd.grade ?? listing.grade,
          price_per_kg_lkr: upd.price_per_kg_lkr ?? listing.price_per_kg_lkr,
          shelf_life_days: upd.shelf_life_days ?? listing.shelf_life_days,
          district: upd.district ?? listing.district,
          description: upd.description ?? listing.description,
        });
        if (upd.centre_id !== undefined) {
          listing.centre_id = upd.centre_id;
          listing.centre_name =
            db.centres.find((c) => c.id === upd.centre_id)?.name ?? null;
        }
        this.saveDb(db);
        return listing as T;
      }
      if (method === "DELETE") {
        const actor = this.resolveActor(db, token);
        if (listing.farmer_id !== actor.id) {
          throw new OfflineHttpError("You can only delete your own harvest listings.", 403, "AUTHORIZATION_ERROR");
        }
        if (
          db.orders.some(
            (o) =>
              o.listing_id === listing.id &&
              ["pending", "accepted", "in_transit"].includes(o.status)
          )
        ) {
          throw new OfflineHttpError(
            "Cannot delete a listing with active orders.",
            409,
            "CONFLICT"
          );
        }
        db.listings.splice(idx, 1);
        this.saveDb(db);
        return { deleted: true, id: listingId } as T;
      }
    }

    // Orders
    if (method === "GET" && path === "/orders") {
      const actor = this.resolveActor(db, token);
      const mine =
        actor.role === "farmer"
          ? db.orders.filter((o) => o.farmer_id === actor.id)
          : actor.role === "buyer"
            ? db.orders.filter((o) => o.buyer_id === actor.id)
            : [];
      return [...mine].sort((a, b) => b.id - a.id) as T;
    }
    if (method === "POST" && path === "/orders") {
      const actor = this.resolveActor(db, token);
      if (actor.role !== "buyer") {
        throw new OfflineHttpError("Only registered buyers can place orders.", 403, "AUTHORIZATION_ERROR");
      }
      const req = body as {
        listing_id: number;
        quantity_kg: number;
        delivery_district: string;
        notes: string;
      };
      const listing = db.listings.find((l) => l.id === req.listing_id);
      if (!listing) {
        throw new OfflineHttpError(`Harvest listing #${req.listing_id} was not found.`, 404, "NOT_FOUND");
      }
      if (req.quantity_kg > listing.available_kg) {
        throw new OfflineHttpError(
          `Requested ${req.quantity_kg} kg exceeds available stock (${listing.available_kg} kg).`,
          409,
          "CONFLICT"
        );
      }
      listing.available_kg = Number((listing.available_kg - req.quantity_kg).toFixed(2));
      if (listing.available_kg <= 0) {
        listing.available_kg = 0;
        listing.status = "sold_out";
      }
      const created: PurchaseOrder = {
        id: db.nextIds.order++,
        listing_id: listing.id,
        crop_name: listing.crop_name,
        farmer_id: listing.farmer_id,
        farmer_name: listing.farmer_name,
        buyer_id: actor.id,
        buyer_name: actor.full_name,
        quantity_kg: req.quantity_kg,
        unit_price_lkr: listing.price_per_kg_lkr,
        total_price_lkr: Number((req.quantity_kg * listing.price_per_kg_lkr).toFixed(2)),
        delivery_district: req.delivery_district,
        notes: req.notes || "",
        status: "pending",
        created_at: new Date().toISOString(),
      };
      db.orders.push(created);
      this.saveDb(db);
      return created as T;
    }
    const orderStatusMatch = path.match(/^\/orders\/(\d+)\/status$/);
    if (method === "PATCH" && orderStatusMatch) {
      const actor = this.resolveActor(db, token);
      const orderId = Number(orderStatusMatch[1]);
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) {
        throw new OfflineHttpError(`Purchase order #${orderId} was not found.`, 404, "NOT_FOUND");
      }
      const target = (body as { status: OrderStatus }).status;
      if (actor.id !== order.buyer_id && actor.id !== order.farmer_id) {
        throw new OfflineHttpError("Not authorized to update this order.", 403, "AUTHORIZATION_ERROR");
      }
      order.status = target;
      if (target === "cancelled") {
        const listing = db.listings.find((l) => l.id === order.listing_id);
        if (listing) {
          listing.available_kg = Number(
            Math.min(listing.quantity_kg, listing.available_kg + order.quantity_kg).toFixed(2)
          );
          if (listing.available_kg > 0 && listing.status === "sold_out") {
            listing.status = "active";
          }
        }
      }
      this.saveDb(db);
      return order as T;
    }

    // Cold Storage Facilities & Bookings
    if (method === "GET" && path === "/storage/facilities") {
      return [...db.facilities] as T;
    }
    if (method === "POST" && path === "/storage/facilities") {
      const actor = this.resolveActor(db, token);
      if (actor.role !== "storage_operator") {
        throw new OfflineHttpError(
          "Only cold-storage operators can register storage facilities.",
          403,
          "AUTHORIZATION_ERROR"
        );
      }
      const req = body as {
        name: string;
        district: string;
        address: string;
        temperature_range_c: string;
        total_capacity_kg: number;
        rate_per_kg_day_lkr: number;
      };
      const created: ColdStorageFacility = {
        id: db.nextIds.facility++,
        operator_id: actor.id,
        operator_name: actor.full_name,
        name: req.name,
        district: req.district,
        address: req.address,
        temperature_range_c: req.temperature_range_c,
        total_capacity_kg: req.total_capacity_kg,
        available_capacity_kg: req.total_capacity_kg,
        utilization_percent: 0,
        rate_per_kg_day_lkr: req.rate_per_kg_day_lkr,
        is_active: true,
        created_at: new Date().toISOString(),
      };
      db.facilities.push(created);
      this.saveDb(db);
      return created as T;
    }
    const facMatch = path.match(/^\/storage\/facilities\/(\d+)$/);
    if (facMatch) {
      const facId = Number(facMatch[1]);
      const idx = db.facilities.findIndex((f) => f.id === facId);
      if (idx === -1) {
        throw new OfflineHttpError(`Cold-storage facility #${facId} was not found.`, 404, "NOT_FOUND");
      }
      const fac = db.facilities[idx];
      const actor = this.resolveActor(db, token);
      if (fac.operator_id !== actor.id) {
        throw new OfflineHttpError("You can only manage your own facilities.", 403, "AUTHORIZATION_ERROR");
      }
      if (method === "PUT") {
        const upd = (body || {}) as Partial<ColdStorageFacility>;
        if (upd.total_capacity_kg !== undefined) {
          const used = Number((fac.total_capacity_kg - fac.available_capacity_kg).toFixed(2));
          if (upd.total_capacity_kg < used) {
            throw new OfflineHttpError(
              `Total capacity cannot be less than booked space (${used} kg).`,
              409,
              "CONFLICT"
            );
          }
          fac.total_capacity_kg = upd.total_capacity_kg;
          fac.available_capacity_kg = Number((upd.total_capacity_kg - used).toFixed(2));
          fac.utilization_percent = Number(((used / fac.total_capacity_kg) * 100).toFixed(1));
        }
        Object.assign(fac, {
          name: upd.name ?? fac.name,
          district: upd.district ?? fac.district,
          address: upd.address ?? fac.address,
          temperature_range_c: upd.temperature_range_c ?? fac.temperature_range_c,
          rate_per_kg_day_lkr: upd.rate_per_kg_day_lkr ?? fac.rate_per_kg_day_lkr,
        });
        this.saveDb(db);
        return fac as T;
      }
      if (method === "DELETE") {
        if (db.bookings.some((b) => b.facility_id === fac.id && b.status === "confirmed")) {
          throw new OfflineHttpError(
            "Cannot delete a facility with confirmed bookings.",
            409,
            "CONFLICT"
          );
        }
        db.facilities.splice(idx, 1);
        this.saveDb(db);
        return { deleted: true, id: facId } as T;
      }
    }

    if (method === "GET" && path === "/storage/bookings") {
      const actor = this.resolveActor(db, token);
      const mine =
        actor.role === "farmer"
          ? db.bookings.filter((b) => b.farmer_id === actor.id)
          : actor.role === "storage_operator"
            ? db.bookings.filter((b) => b.operator_id === actor.id)
            : [];
      return [...mine].sort((a, b) => b.id - a.id) as T;
    }
    if (method === "POST" && path === "/storage/bookings") {
      const actor = this.resolveActor(db, token);
      if (actor.role !== "farmer") {
        throw new OfflineHttpError("Only farmers can reserve cold-storage capacity.", 403, "AUTHORIZATION_ERROR");
      }
      const req = body as {
        facility_id: number;
        crop_name: string;
        quantity_kg: number;
        duration_days: number;
        start_date: string;
      };
      const fac = db.facilities.find((f) => f.id === req.facility_id);
      if (!fac) {
        throw new OfflineHttpError(`Cold-storage facility #${req.facility_id} was not found.`, 404, "NOT_FOUND");
      }
      if (req.quantity_kg > fac.available_capacity_kg) {
        throw new OfflineHttpError(
          `Requested ${req.quantity_kg} kg exceeds available capacity (${fac.available_capacity_kg} kg).`,
          409,
          "CONFLICT"
        );
      }
      fac.available_capacity_kg = Number((fac.available_capacity_kg - req.quantity_kg).toFixed(2));
      fac.utilization_percent = Number(
        (((fac.total_capacity_kg - fac.available_capacity_kg) / fac.total_capacity_kg) * 100).toFixed(
          1
        )
      );
      const created: StorageBooking = {
        id: db.nextIds.booking++,
        facility_id: fac.id,
        facility_name: fac.name,
        facility_district: fac.district,
        operator_id: fac.operator_id,
        farmer_id: actor.id,
        farmer_name: actor.full_name,
        crop_name: req.crop_name,
        quantity_kg: req.quantity_kg,
        duration_days: req.duration_days,
        start_date: req.start_date,
        total_cost_lkr: Number(
          (req.quantity_kg * fac.rate_per_kg_day_lkr * req.duration_days).toFixed(2)
        ),
        status: "confirmed",
        created_at: new Date().toISOString(),
      };
      db.bookings.push(created);
      this.saveDb(db);
      return created as T;
    }
    const bookingStatusMatch = path.match(/^\/storage\/bookings\/(\d+)\/status$/);
    if (method === "PATCH" && bookingStatusMatch) {
      const actor = this.resolveActor(db, token);
      const bookingId = Number(bookingStatusMatch[1]);
      const booking = db.bookings.find((b) => b.id === bookingId);
      if (!booking) {
        throw new OfflineHttpError(`Storage booking #${bookingId} was not found.`, 404, "NOT_FOUND");
      }
      if (actor.id !== booking.farmer_id && actor.id !== booking.operator_id) {
        throw new OfflineHttpError("Not authorized to update this booking.", 403, "AUTHORIZATION_ERROR");
      }
      const target = (body as { status: BookingStatus }).status;
      booking.status = target;
      if (target === "cancelled" || target === "completed") {
        const fac = db.facilities.find((f) => f.id === booking.facility_id);
        if (fac) {
          fac.available_capacity_kg = Number(
            Math.min(fac.total_capacity_kg, fac.available_capacity_kg + booking.quantity_kg).toFixed(
              2
            )
          );
          fac.utilization_percent = Number(
            (
              ((fac.total_capacity_kg - fac.available_capacity_kg) / fac.total_capacity_kg) *
              100
            ).toFixed(1)
          );
        }
      }
      this.saveDb(db);
      return booking as T;
    }

    // AI Agent endpoints (Offline Local Fallback)
    if (method === "GET" && path === "/agent/capabilities") {
      const caps: AgentCapabilities = {
        agent_name: "GoviMind AI",
        engine: "offline-agent",
        tools: [
          "lookup_dec_prices",
          "simulate_spoilage_profit",
          "search_harvest_listings",
          "find_cold_storage",
          "get_account_summary",
        ],
        sample_prompts: [
          "Compare Tomato wholesale prices across DECs",
          "Simulate 1000kg Carrot for 5 days with cold storage",
          "Find cold storage hubs near Matale",
          "Show Grade A harvest listings available now",
        ],
      };
      return caps as T;
    }

    if (method === "POST" && path === "/agent/chat") {
      const payload = (body || {}) as { message?: string };
      const msg = (payload.message || "").trim();
      if (!msg) {
        throw new OfflineHttpError("Field 'message' must be between 1 and 1000 characters.", 422, "VALIDATION_ERROR");
      }
      let actor: StoredUser | null = null;
      if (token) {
        try {
          actor = this.resolveActor(db, token);
        } catch {
          actor = null;
        }
      }
      return this.handleOfflineAgentChat(db, msg, actor) as T;
    }

    throw new OfflineHttpError(`Offline endpoint ${method} ${path} not found.`, 404, "NOT_FOUND");
  }

  private handleOfflineAgentChat(
    db: OfflineDbState,
    message: string,
    actor: StoredUser | null
  ): AgentChatResponse {
    const lower = message.toLowerCase();
    const crops = Array.from(new Set(db.prices.map((p) => p.crop_name))).sort(
      (a, b) => b.length - a.length
    );
    const matchedCrop =
      crops.find((c) => {
        const base = c.split("(")[0].trim().toLowerCase();
        return lower.includes(c.toLowerCase()) || (base.length > 0 && lower.includes(base));
      }) || null;

    const centreHints: Record<string, string> = {
      dambulla: "Matale",
      peliyagoda: "Gampaha",
      keppetipola: "Badulla",
      thambuttegama: "Anuradhapura",
      narahenpita: "Colombo",
      veyangoda: "Gampaha",
    };
    let matchedDistrict = DISTRICTS.find((d) => lower.includes(d.toLowerCase())) || null;
    if (!matchedDistrict) {
      for (const [hint, dist] of Object.entries(centreHints)) {
        if (lower.includes(hint)) {
          matchedDistrict = dist;
          break;
        }
      }
    }

    const qtyMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:kg|kilo|kilograms?)\b/);
    const hasExplicitQty = qtyMatch !== null;
    const quantityKg = qtyMatch
      ? Math.max(10, Math.min(250000, Number(qtyMatch[1])))
      : 1000;
    const daysMatch = lower.match(/(\d+)\s*(?:day|days|d)\b/);
    const holdingDays = daysMatch ? Math.max(0, Math.min(30, Number(daysMatch[1]))) : 4;
    const gradeMatch = lower.match(/\bgrade\s*([abc])\b/);
    const grade = gradeMatch ? (gradeMatch[1].toUpperCase() as CropGrade) : null;
    const useCold = !(
      lower.includes("without cold") ||
      lower.includes("no cold") ||
      lower.includes("ambient")
    );

    const wantsSim =
      /(simulate|profit|spoil|spoilage|loss|optimizer|best market|best dec|where should i sell|holding)/.test(
        lower
      );
    let wantsPrices =
      /(price|rate|wholesale|dec|economic centre|compare|dambulla|peliyagoda|keppetipola|thambuttegama|narahenpita|veyangoda)/.test(
        lower
      );
    let wantsStorage = /(cold|storage|chiller|warehouse|vault|preserve|store|capacity)/.test(
      lower
    );
    let wantsListings = /(buy|listing|batch|harvest|market|sell|available|grade|stock)/.test(
      lower
    );
    const wantsWorkspace = /(my order|my listing|my booking|workspace|dashboard|account|status)/.test(
      lower
    );

    const simCrop = wantsSim ? matchedCrop || crops[0] || "Tomato" : matchedCrop;
    if (!wantsSim && !wantsPrices && !wantsStorage && !wantsListings && !wantsWorkspace) {
      if (matchedCrop) {
        wantsPrices = true;
        wantsListings = true;
      } else if (matchedDistrict) {
        wantsStorage = true;
        wantsListings = true;
      }
    }

    const toolCalls: AgentToolCall[] = [];
    const actions: AgentAction[] = [];
    const sections: string[] = [];

    if (wantsSim && simCrop) {
      const cropPrices = db.prices.filter((p) => p.crop_name === simCrop);
      if (cropPrices.length > 0) {
        const avgMarket =
          cropPrices.reduce((acc, p) => acc + p.avg_price_lkr, 0) / cropPrices.length;
        const farmCost = Math.max(10, avgMarket * 0.55);
        const prodCost = quantityKg * farmCost;
        const comparisons: SimulationComparison[] = cropPrices
          .map((row) => {
            const centre = db.centres.find((c) => c.id === row.centre_id);
            const effRate = useCold
              ? row.spoilage_rate_per_day * COLD_CHAIN_SPOILAGE_FACTOR
              : row.spoilage_rate_per_day;
            const retained = Math.max(0, Math.pow(1 - effRate, holdingDays));
            const ambRetained = Math.max(0, Math.pow(1 - row.spoilage_rate_per_day, holdingDays));
            const sellableKg = Number((quantityKg * retained).toFixed(2));
            const spoiledKg = Number((quantityKg - sellableKg).toFixed(2));
            const ambSpoiled = Number((quantityKg * (1 - ambRetained)).toFixed(2));
            const coldCost = useCold ? Number((quantityKg * 3.2 * holdingDays).toFixed(2)) : 0;
            const transCost = Number(
              (quantityKg * (centre?.transport_cost_per_kg_base_lkr ?? 6)).toFixed(2)
            );
            const gross = Number((sellableKg * row.avg_price_lkr).toFixed(2));
            const net = Number((gross - prodCost - coldCost - transCost).toFixed(2));
            return {
              centre_id: row.centre_id,
              centre_name: centre?.name ?? "Unknown DEC",
              district: centre?.district ?? "",
              avg_price_lkr: row.avg_price_lkr,
              sellable_kg: sellableKg,
              spoiled_kg: spoiledKg,
              spoilage_percent: Number(((1 - retained) * 100).toFixed(1)),
              saved_kg_vs_ambient: Number(Math.max(0, ambSpoiled - spoiledKg).toFixed(2)),
              storage_cost_lkr: coldCost,
              transport_cost_lkr: transCost,
              gross_revenue_lkr: gross,
              net_profit_lkr: net,
            };
          })
          .sort((a, b) => b.net_profit_lkr - a.net_profit_lkr);
        const rec = comparisons[0];
        toolCalls.push({
          tool: "simulate_spoilage_profit",
          args: { crop_name: simCrop, quantity_kg: quantityKg, holding_days: holdingDays, use_cold_storage: useCold },
          result_summary: `Best DEC: ${rec.centre_name} (LKR ${rec.net_profit_lkr.toLocaleString("en-LK")})`,
        });
        actions.push({ label: "Open Profit Optimizer", type: "navigate", page: "prices" });
        sections.push(
          `**Spoilage & Profit Analysis (${quantityKg.toLocaleString("en-LK")} kg ${simCrop}, ${holdingDays} days):**\n` +
            `- Best destination: **${rec.centre_name}** (${rec.district})\n` +
            `- Avg wholesale price: **LKR ${rec.avg_price_lkr.toFixed(2)}/kg** | Sellable: **${rec.sellable_kg.toFixed(1)} kg**\n` +
            `- Estimated net profit: **LKR ${rec.net_profit_lkr.toLocaleString("en-LK")}**\n` +
            `- ${
              useCold && rec.saved_kg_vs_ambient > 0
                ? `Cold storage saves **${rec.saved_kg_vs_ambient.toFixed(1)} kg** vs ambient transport.`
                : `Ambient spoilage loss is **${rec.spoilage_percent}%**.`
            }`
        );
      }
    }

    if (wantsPrices) {
      const matchedPrices = db.prices
        .filter((p) => !matchedCrop || p.crop_name === matchedCrop)
        .sort((a, b) => b.avg_price_lkr - a.avg_price_lkr);
      toolCalls.push({
        tool: "lookup_dec_prices",
        args: { crop_name: matchedCrop || "all" },
        result_summary: `Retrieved ${matchedPrices.length} DEC price quotes`,
      });
      if (!actions.some((a) => a.page === "prices")) {
        actions.push({ label: "View DEC Price Board", type: "navigate", page: "prices" });
      }
      const lines = matchedPrices
        .slice(0, 4)
        .map(
          (p) =>
            `- **${matchedCrop ? p.centre_name : `${p.crop_name} (${p.centre_name})`}**: LKR ${p.avg_price_lkr.toFixed(2)}/kg`
        );
      sections.push(
        `**${matchedCrop ? `Today's ${matchedCrop} DEC Wholesale Rates` : "Top DEC Wholesale Quotes"}:**\n${lines.join("\n")}`
      );
    }

    if (wantsStorage) {
      let hubs = db.facilities.filter(
        (f) =>
          (!matchedDistrict || f.district === matchedDistrict) &&
          (!hasExplicitQty || f.available_capacity_kg >= quantityKg)
      );
      if (hubs.length === 0 && matchedDistrict) {
        hubs = db.facilities;
      }
      toolCalls.push({
        tool: "find_cold_storage",
        args: { district: matchedDistrict || "all" },
        result_summary: `Found ${hubs.length} cold-storage hub(s)`,
      });
      actions.push({ label: "Explore Cold-Storage Hub", type: "navigate", page: "storage" });
      sections.push(
        `**Available Cold-Storage Hubs:**\n${hubs
          .slice(0, 3)
          .map(
            (f) =>
              `- **${f.name}** (${f.district}, ${f.temperature_range_c}): **${f.available_capacity_kg.toLocaleString("en-LK")} kg** free at **LKR ${f.rate_per_kg_day_lkr.toFixed(2)}/kg/day**`
          )
          .join("\n")}`
      );
    }

    if (wantsListings) {
      const items = db.listings.filter(
        (l) =>
          l.status === "active" &&
          (!matchedCrop || l.crop_name === matchedCrop) &&
          (!matchedDistrict || l.district === matchedDistrict) &&
          (!grade || l.grade === grade)
      );
      toolCalls.push({
        tool: "search_harvest_listings",
        args: { crop: matchedCrop || "any", district: matchedDistrict || "all" },
        result_summary: `Found ${items.length} active harvest batch(es)`,
      });
      actions.push({ label: "Browse Harvest Market", type: "navigate", page: "marketplace" });
      sections.push(
        items.length > 0
          ? `**Active Marketplace Batches:**\n${items
              .slice(0, 4)
              .map(
                (l) =>
                  `- **${l.crop_name} (Grade ${l.grade})** in ${l.district}: **${l.available_kg.toLocaleString("en-LK")} kg** @ **LKR ${l.price_per_kg_lkr.toFixed(2)}/kg**`
              )
              .join("\n")}`
          : "No active harvest listings matched that filter — try clearing district or grade filters."
      );
    }

    if (wantsWorkspace) {
      toolCalls.push({
        tool: "get_account_summary",
        args: { authenticated: Boolean(actor) },
        result_summary: actor ? `Loaded workspace for ${actor.role}` : "Guest visitor",
      });
      actions.push({
        label: actor ? "Open My Workspace" : "Sign In / Demo Accounts",
        type: "navigate",
        page: actor ? "dashboard" : "auth",
      });
      if (actor) {
        const myOrders = db.orders.filter(
          (o) => o.farmer_id === actor.id || o.buyer_id === actor.id
        ).length;
        const myBookings = db.bookings.filter(
          (b) => b.farmer_id === actor.id || b.operator_id === actor.id
        ).length;
        const myListings = db.listings.filter((l) => l.farmer_id === actor.id).length;
        sections.push(
          `**Your Workspace (${actor.full_name}):**\n- Active listings: **${myListings}** | Orders: **${myOrders}** | Storage bookings: **${myBookings}**`
        );
      } else {
        sections.push("Sign in on the **Sign in / Register** page to inspect your personal orders and bookings.");
      }
    }

    const reply =
      sections.length > 0
        ? sections.join("\n\n")
        : "Ayubowan! I am **GoviMind AI**, your local Sri Lankan agricultural advisor. Ask me to compare DEC prices, simulate spoilage & net profit, find cold storage, or search harvest batches.";

    return {
      reply,
      engine: "offline-agent",
      tool_calls: toolCalls,
      actions: actions.slice(0, 3),
      suggestions: [
        `Simulate 1000kg ${simCrop || "Tomato"} for 5 days with cold storage`,
        "Find cold storage hubs near Matale",
        "Show Grade A harvest listings",
      ],
    };
  }
}

export class OfflineHttpError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly errorCode: string
  ) {
    super(message);
  }
}

export const offlineFallbackRouter = new OfflineFallbackRouter();
