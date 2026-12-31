import React, { useCallback, useEffect, useState } from "react";
import { listingsApi, marketApi, ordersApi, storageApi } from "./api";
import { AgriAgentWidget } from "./components/agent/AgriAgentWidget";
import { Footer } from "./components/layout/Footer";
import { AppPage, Navbar } from "./components/layout/Navbar";
import { ListingFormModal } from "./components/listings/ListingFormModal";
import { OrderModal } from "./components/listings/OrderModal";
import { BookingModal } from "./components/storage/BookingModal";
import { FacilityFormModal } from "./components/storage/FacilityFormModal";
import { ToastViewport } from "./components/ui/ToastViewport";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider, useToast } from "./context/ToastContext";
import { AuthPage } from "./pages/AuthPage";
import { ColdStoragePage } from "./pages/ColdStoragePage";
import { DashboardPage } from "./pages/DashboardPage";
import { HomePage } from "./pages/HomePage";
import { MarketplacePage } from "./pages/MarketplacePage";
import { PricesPage } from "./pages/PricesPage";
import {
  BookingStatus,
  ColdStorageFacility,
  DomainConstants,
  EconomicCentre,
  HarvestListing,
  MarketPrice,
  OrderStatus,
  PurchaseOrder,
  StorageBooking,
} from "./types/domain";

const DEFAULT_CONSTANTS: DomainConstants = {
  districts: ["Matale", "Nuwara Eliya", "Colombo", "Gampaha", "Anuradhapura", "Badulla"],
  categories: [
    "Upcountry Vegetables",
    "Lowcountry Vegetables",
    "Fruits",
    "Grains & Pulses",
    "Spices",
    "Root & Tuber Crops",
  ],
  grades: ["A", "B", "C"],
  roles: ["farmer", "buyer", "storage_operator"],
};

const AppShell: React.FC = () => {
  const { user } = useAuth();
  const { pushToast } = useToast();

  const [page, setPage] = useState<AppPage>("home");
  const [constants, setConstants] = useState<DomainConstants>(DEFAULT_CONSTANTS);
  const [centres, setCentres] = useState<EconomicCentre[]>([]);
  const [crops, setCrops] = useState<string[]>([]);
  const [prices, setPrices] = useState<MarketPrice[]>([]);
  const [listings, setListings] = useState<HarvestListing[]>([]);
  const [facilities, setFacilities] = useState<ColdStorageFacility[]>([]);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [bookings, setBookings] = useState<StorageBooking[]>([]);

  const [listingModalOpen, setListingModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<HarvestListing | null>(null);
  const [orderingListing, setOrderingListing] = useState<HarvestListing | null>(null);

  const [facilityModalOpen, setFacilityModalOpen] = useState(false);
  const [editingFacility, setEditingFacility] = useState<ColdStorageFacility | null>(null);
  const [bookingFacility, setBookingFacility] = useState<ColdStorageFacility | null>(null);
  const [agentOpen, setAgentOpen] = useState(false);

  const loadPublicData = useCallback(async () => {
    try {
      const [meta, centreRows, cropRows, priceRows, listingRows, facilityRows] =
        await Promise.all([
          marketApi.getConstants(),
          marketApi.getCentres(),
          marketApi.getCrops(),
          marketApi.getPrices(),
          listingsApi.list(),
          storageApi.listFacilities(),
        ]);
      setConstants(meta);
      setCentres(centreRows);
      setCrops(cropRows);
      setPrices(priceRows);
      setListings(listingRows);
      setFacilities(facilityRows);
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : "Failed to load market data.",
        "error"
      );
    }
  }, [pushToast]);

  const loadPrivateData = useCallback(async () => {
    if (!user) {
      setOrders([]);
      setBookings([]);
      return;
    }
    try {
      const [orderRows, bookingRows] = await Promise.all([
        ordersApi.listMine(),
        storageApi.listBookings(),
      ]);
      setOrders(orderRows);
      setBookings(bookingRows);
    } catch {
      // Handled gracefully when unauthenticated or switching users
    }
  }, [user]);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    void loadPrivateData();
  }, [loadPrivateData]);

  const refreshAll = async () => {
    await Promise.all([loadPublicData(), loadPrivateData()]);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar activePage={page} onNavigate={setPage} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {page === "home" && (
          <HomePage
            centres={centres}
            listings={listings}
            facilities={facilities}
            onNavigate={setPage}
            onOpenAgent={() => setAgentOpen(true)}
          />
        )}

        {page === "prices" && (
          <PricesPage
            centres={centres}
            prices={prices}
            crops={crops}
            categories={constants.categories}
            onGoToStorage={() => setPage("storage")}
          />
        )}

        {page === "marketplace" && (
          <MarketplacePage
            listings={listings}
            districts={constants.districts}
            categories={constants.categories}
            onOrderClick={(listing) => setOrderingListing(listing)}
            onCreateClick={() => {
              setEditingListing(null);
              setListingModalOpen(true);
            }}
            onGoToAuth={() => setPage("auth")}
          />
        )}

        {page === "storage" && (
          <ColdStoragePage
            facilities={facilities}
            districts={constants.districts}
            onBookFacility={(fac) => setBookingFacility(fac)}
            onCreateFacility={() => {
              setEditingFacility(null);
              setFacilityModalOpen(true);
            }}
            onGoToAuth={() => setPage("auth")}
          />
        )}

        {page === "auth" && (
          <AuthPage
            districts={constants.districts}
            onAuthenticated={() => setPage("dashboard")}
          />
        )}

        {page === "dashboard" && (
          <DashboardPage
            listings={listings}
            orders={orders}
            facilities={facilities}
            bookings={bookings}
            onCreateListing={() => {
              setEditingListing(null);
              setListingModalOpen(true);
            }}
            onEditListing={(listing) => {
              setEditingListing(listing);
              setListingModalOpen(true);
            }}
            onDeleteListing={async (id) => {
              try {
                await listingsApi.remove(id);
                pushToast("Harvest listing deleted.", "success");
                await refreshAll();
              } catch (err) {
                pushToast(
                  err instanceof Error ? err.message : "Could not delete listing.",
                  "error"
                );
              }
            }}
            onUpdateOrderStatus={async (orderId: number, status: OrderStatus) => {
              try {
                await ordersApi.updateStatus(orderId, status);
                pushToast(`Order #${orderId} updated to ${status}.`, "success");
                await refreshAll();
              } catch (err) {
                pushToast(
                  err instanceof Error ? err.message : "Could not update order.",
                  "error"
                );
              }
            }}
            onCreateFacility={() => {
              setEditingFacility(null);
              setFacilityModalOpen(true);
            }}
            onEditFacility={(fac) => {
              setEditingFacility(fac);
              setFacilityModalOpen(true);
            }}
            onDeleteFacility={async (id) => {
              try {
                await storageApi.deleteFacility(id);
                pushToast("Cold-storage facility deleted.", "success");
                await refreshAll();
              } catch (err) {
                pushToast(
                  err instanceof Error ? err.message : "Could not delete facility.",
                  "error"
                );
              }
            }}
            onUpdateBookingStatus={async (bookingId: number, status: BookingStatus) => {
              try {
                await storageApi.updateBookingStatus(bookingId, status);
                pushToast(`Booking #${bookingId} marked ${status}.`, "success");
                await refreshAll();
              } catch (err) {
                pushToast(
                  err instanceof Error ? err.message : "Could not update booking.",
                  "error"
                );
              }
            }}
          />
        )}
      </main>

      <Footer />
      <ToastViewport />
      <AgriAgentWidget
        open={agentOpen}
        onOpenChange={setAgentOpen}
        onNavigate={(nextPage) => setPage(nextPage)}
      />

      {/* Encapsulated CRUD Modals */}
      <ListingFormModal
        open={listingModalOpen}
        initialListing={editingListing}
        districts={constants.districts}
        categories={constants.categories}
        centres={centres}
        onClose={() => setListingModalOpen(false)}
        onSubmit={async (payload) => {
          if (editingListing) {
            await listingsApi.update(editingListing.id, {
              crop_name: payload.crop_name,
              category: payload.category,
              grade: payload.grade,
              quantity_kg: payload.quantity_kg,
              price_per_kg_lkr: payload.price_per_kg_lkr,
              shelf_life_days: payload.shelf_life_days,
              district: payload.district,
              centre_id: payload.centre_id,
              description: payload.description,
            });
            pushToast("Harvest listing updated.", "success");
          } else {
            await listingsApi.create(payload);
            pushToast("Harvest listing published!", "success");
          }
          await refreshAll();
        }}
      />

      <OrderModal
        open={Boolean(orderingListing)}
        listing={orderingListing}
        districts={constants.districts}
        onClose={() => setOrderingListing(null)}
        onSubmit={async (payload) => {
          await ordersApi.create(payload);
          pushToast("Purchase order placed and stock reserved!", "success");
          await refreshAll();
        }}
      />

      <FacilityFormModal
        open={facilityModalOpen}
        initialFacility={editingFacility}
        districts={constants.districts}
        onClose={() => setFacilityModalOpen(false)}
        onSubmit={async (payload) => {
          if (editingFacility) {
            await storageApi.updateFacility(editingFacility.id, payload);
            pushToast("Cold-storage facility updated.", "success");
          } else {
            await storageApi.createFacility(payload);
            pushToast("Cold-storage facility registered!", "success");
          }
          await refreshAll();
        }}
      />

      <BookingModal
        open={Boolean(bookingFacility)}
        facility={bookingFacility}
        onClose={() => setBookingFacility(null)}
        onSubmit={async (payload) => {
          await storageApi.createBooking(payload);
          pushToast("Cold-storage space reserved!", "success");
          await refreshAll();
        }}
      />
    </div>
  );
};

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
