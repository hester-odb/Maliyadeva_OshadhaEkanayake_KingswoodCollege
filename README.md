# GoviLink — Sri Lanka Smart Harvest, Economic Centre Price & Cold-Storage Platform

## Contestant Details

| Field | Detail |
| :--- | :--- |
| **School Code** | `MCIT26-011` |
| **Name of the Contestant** | `Oshadha Ekanayake` |
| **Contact Number** | `0718906497` |
| **E-Mail** | `oshadhaekanayake09@gmail.com` |

---

## Project Name & Description

**Project Name:** **GoviLink**

**Description:**  
GoviLink is a full-stack web application designed to modernize Sri Lanka's agricultural supply chain by connecting **farmers**, **wholesale buyers**, and **cold-storage facility operators** in one encapsulated platform. Built with strictly separated `backend/` (Python Flask + SQLAlchemy + local SQLite) and `frontend/` (React + TypeScript + Tailwind CSS) directories, the application provides transparent Dedicated Economic Centre (DEC) wholesale price discovery, an interactive post-harvest spoilage & net profit optimizer, direct farm-to-buyer harvest trading, and on-demand cold-storage capacity reservations.

---

## Identified Problem & Proposed Solution

### Identified Real-World Problem in Sri Lanka
Smallholder farmers across key agricultural regions such as Dambulla, Nuwara Eliya, Keppetipola, Anuradhapura, and Polonnaruwa lose an estimated **30–40% of perishable crops post-harvest** due to:
1. **Price Opacity Across DECs:** Farmers often dispatch harvests without knowing daily wholesale min/avg/max rates at Dedicated Economic Centres (Dambulla, Peliyagoda, Keppetipola, Thambuttegama, Narahenpita, Veyangoda), leaving them vulnerable to middleman price exploitation.
2. **Cold-Chain Fragmentation:** During bumper harvests or transport delays, growers lack real-time visibility into nearby cold-storage chamber availability and daily storage fees.
3. **Disconnected Direct Market Access:** Wholesale buyers struggle to source graded produce batches directly from verified regional farms with predictable stock availability.

### Proposed Solution
GoviLink addresses these gaps through four integrated capabilities:
1. **Daily DEC Wholesale Price Board:** Displays mocked daily wholesale price bands (`min`, `avg`, `max` LKR/kg) and tropical ambient spoilage rates per crop across major Sri Lankan Economic Centres.
2. **Interactive Post-Harvest Spoilage & Net Profit Optimizer:** Lets farmers model holding days, transport costs, farm-gate production costs, and cold-storage protection across all DECs simultaneously to choose the highest-net-profit destination.
3. **Direct Harvest Marketplace (Full CRUD):** Farmers publish, edit, and delete graded produce batches; buyers filter by district, category, and grade and place tracked purchase orders with atomic inventory reservation.
4. **Cold-Storage Hub & Booking System (Full CRUD):** Storage operators manage chilled warehouse capacity, while farmers reserve and cancel capacity per kg/day with automatic remaining-capacity updates.

---

## Technologies & Frameworks Used

### Backend (`backend/`)
- **Language & Runtime:** Python 3.12
- **Web Framework:** Flask 3.1 (`flask`, `flask-cors`)
- **ORM & Local Relational Database:** SQLAlchemy 2.0 + Flask-SQLAlchemy + **SQLite** (local file `backend/instance/govilink.db` with `PRAGMA foreign_keys=ON`)
- **Security & Configuration:** `werkzeug.security` (password hashing), `itsdangerous` (`URLSafeTimedSerializer` expiring Bearer tokens), `python-dotenv`
- **Testing:** `pytest`

### Frontend (`frontend/`)
- **Language & Runtime:** TypeScript 5.7 + Node.js v22 LTS
- **UI Framework:** React 18 (`vite`)
- **Styling & Icons:** Tailwind CSS 3.4, `lucide-react`

---

## Architecture & Encapsulation

The codebase separates concerns into distinct layers and directories:

```text
WEB/
├── .env.example                 # Root environment configuration template
├── README.md                    # Project & competition documentation
├── backend/                     # Python + Flask + SQLAlchemy + SQLite
│   ├── .env.example
│   ├── requirements.txt
│   ├── run.py
│   ├── seed.py
│   ├── tests/
│   └── app/
│       ├── config.py            # Encapsulated AppConfig class
│       ├── container.py         # ServiceContainer dependency injection wiring
│       ├── extensions.py        # Encapsulated db & cors extensions
│       ├── exceptions.py        # Typed domain error hierarchy
│       ├── models/              # ORM entities with encapsulated state transitions
│       ├── repositories/        # All SQLAlchemy queries isolated behind BaseRepository
│       ├── validators/          # Strict server-side payload validation classes
│       ├── services/            # Business logic, RBAC & spoilage simulation
│       └── api/                 # Thin Flask Blueprints & ResponseFormatter
└── frontend/                    # React + TypeScript + Vite + Tailwind CSS
    ├── .env.example
    ├── package.json
    └── src/
        ├── types/               # Strict TypeScript domain contracts
        ├── api/                 # Encapsulated HttpClient & resource API classes
        ├── utils/               # Client-side FormValidator & CurrencyFormatter
        ├── context/             # AuthContext & ToastContext providers
        ├── components/          # Reusable UI primitives, layout & CRUD modals
        └── pages/               # Overview, DEC Prices & Optimizer, Marketplace, Cold Storage, Workspace, Auth
```

---

## Main Features & Functionalities

- **Role-Based Authentication & Security:** Secure registration and sign-in for `farmer`, `buyer`, and `storage_operator` roles with password hashing, expiring signed tokens, ownership checks, and mocked competition demo accounts.
- **Full CRUD Workflows:**
  - **Harvest Listings:** Create, Read/Filter, Update, and Delete batches (with protection against deleting batches that have active orders).
  - **Purchase Orders:** Buyers place orders (atomically deducting `available_kg`), farmers accept/dispatch/complete/decline orders, and cancellations automatically restore batch inventory.
  - **Cold-Storage Facilities & Bookings:** Operators create, update, and delete storage facilities; farmers reserve capacity (atomically deducting `available_capacity_kg`), and cancellations/completions restore capacity.
- **Dual Client & Server Validation:** Client-side `FormValidator` gives instant field errors, while backend `validators/` enforce types, bounds, Sri Lankan districts, and date invariants.
- **Interactive Spoilage & Profit Optimizer:** Real-time scenario calculator comparing net LKR profit, sellable weight, and spoilage savings across six Sri Lankan Economic Centres.
- **GoviMind AI Agent (Tool-Augmented Agri Advisor):** Embedded floating assistant (`POST /api/v1/agent/chat`) that executes real local database tools (`lookup_dec_prices`, `simulate_spoilage_profit`, `search_harvest_listings`, `find_cold_storage`, `get_account_summary`), displays executed tool traces, provides one-click navigation action chips, and works offline in `file:///` mode as well as with the Flask + SQLite backend.
- **Responsive Desktop & Mobile UI:** Adaptive navigation bar with mobile drawer, responsive data grids, and accessible modal dialogs.

---

## External APIs & Third-Party Resources

- **Core Local Operation:** No external API key is required to run GoviLink or the **GoviMind AI Agent**. All market prices, Economic Centres, harvest listings, cold-storage capacities, orders, bookings, and local AI tool-calling operate against the local SQLite database and Flask backend (with `OfflineFallbackRouter` support when opened directly via `frontend/index.html`).
- **Optional External AI API — Google Gemini (`GEMINI_API_KEY`):**
  - **Purpose:** Enhances natural-language synthesis for `GoviMind AI` using grounded JSON observations retrieved from the local SQLite database (`backend/app/services/agent_service.py`).
  - **Endpoint:** `https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent` (via Python standard library `urllib.request`).
  - **Configuration:** Set `GEMINI_API_KEY` and `GEMINI_MODEL` (defaults to `gemini-2.5-flash`) in `backend/.env`. If left blank or offline, `AgriAgentService` automatically falls back to its built-in local reasoning engine.
- **Optional Typography Resource:** Google Fonts (`Plus Jakarta Sans`) is referenced in `frontend/index.html` with automatic fallback to `system-ui, sans-serif` when offline.

---

## Installation & Configuration Instructions

### Prerequisites
- **Python 3.12+**
- **Node.js 20+ LTS** and **npm**
- **Git**

### 1. Clone / Open the Repository
```bash
git clone <YOUR_REPOSITORY_URL>
cd WEB
```

### 2. Environment Configuration
Review `.env.example` in the root folder, then create local `.env` files for both services:
```bash
# Windows PowerShell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```
> Update `SECRET_KEY` in `backend/.env` to a strong random string before running outside local testing.

### 3. Backend Setup (`backend/`)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 4. Frontend Setup (`frontend/`)
```powershell
cd frontend
npm install
```

---

## Database Setup Instructions

GoviLink uses a local **SQLite** relational database (`backend/instance/govilink.db`) managed via SQLAlchemy ORM. Schema creation happens automatically when the Flask app boots, and realistic mocked Sri Lankan data can be seeded idempotently:

```powershell
cd backend
.\.venv\Scripts\python.exe seed.py
```

### Seeded Competition Demo Accounts (Mock Data Only)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Farmer (Dambulla)** | `farmer.demo@govilink.lk` | `DemoPass123!` |
| **Wholesale Buyer (Colombo)** | `buyer.demo@govilink.lk` | `DemoPass123!` |
| **Cold-Storage Operator** | `storage.demo@govilink.lk` | `DemoPass123!` |

---

## Instructions for Running the Application

### Option 1: Full-Stack Development Mode (Backend + Vite Dev Server)
Open **two terminals** (one for the backend API and one for the React frontend):

#### Terminal 1 — Start Flask Backend (`http://127.0.0.1:5000`)
```powershell
cd backend
.\.venv\Scripts\python.exe run.py
```

#### Terminal 2 — Start React Frontend (`http://127.0.0.1:5173`)
```powershell
cd frontend
npm run dev
```

Then open **http://127.0.0.1:5173** in your browser.

### Option 2: Single-Server Mode (Flask Serving Built Frontend + SQLite API)
Build the frontend once (`cd frontend && npm run build`), then start only the Flask server:
```powershell
cd backend
.\.venv\Scripts\python.exe run.py
```
Then open **http://127.0.0.1:5000/** in your browser.

### Option 3: Direct `frontend/index.html` File Loading
You can also double-click or open `frontend/index.html` directly in any modern browser (`file:///`).  
- If `backend/run.py` is running, `frontend/index.html` connects directly to the live Flask + SQLite API.  
- If the backend is not running, the encapsulated `OfflineFallbackRouter` automatically provides local `localStorage` persistence and seeded Sri Lankan data so all UI features remain interactive.

> If you modify files inside `frontend/src/`, run `npm run build` in `frontend/` to refresh `frontend/dist/` and `frontend/standalone/`.

### Running Automated Backend Tests
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

---

## References & Acknowledgements

- [Flask Documentation](https://flask.palletsprojects.com/)
- [SQLAlchemy 2.0 Documentation](https://docs.sqlalchemy.org/)
- [React Documentation](https://react.dev/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Lucide Icons](https://lucide.dev/)
- Sri Lankan Dedicated Economic Centre (DEC) concepts & district taxonomy modeled for educational and competition demonstration using mock datasets.
