# easy_build — ReclaimBuild: AI-Powered Construction Material Recovery, Reusability Assessment & Resource Exchange Management System

A full-stack **MERN + Python AI/ML** SaaS platform that helps construction organizations inspect leftover building materials, grade their structural reusability, predict fair recovery value, track embodied carbon savings, and exchange surplus inventory across active project sites.

---

## System & Workflow Flowcharts

### 1. End-to-End Material Recovery & Exchange Flow

```mermaid
flowchart TD
    A["1. Supplier Uploads Site Photo and Material Specs"] --> B["2. AI Material Scanner (POST /api/ai/assess)"]
    B --> C["OpenCV + YOLO Adapter: Detects Region, Wear, Rust, Integrity"]
    C --> D["Scikit-learn RandomForest: Predicts Grade (A/B/C), Price, CO2 Saved"]
    D --> E["3. Supplier Submits Listing (Status: pending_review)"]
    E --> F{"4. Project Manager Quality Review"}
    F -- "Reject" --> G["Listing Rejected (rejected)"]
    F -- "Approve" --> H["5. Listed on Marketplace (available)"]
    H --> I["6. Buyer Submits Exchange Claim (pending_supplier)"]
    I --> J["7. Supplier Stages Material (pending_manager)"]
    J --> K["8. Project Manager Approves Gate Pass (approved, Inventory Reserved)"]
    K --> L["9. Supplier Dispatches Material (in_transit)"]
    L --> M["10. Buyer Confirms Delivery (completed, Site Tons and CO2 Credited)"]
```

### 2. High-Level MERN + AI Architecture

```mermaid
flowchart LR
    U["React + Vite Frontend (Bootstrap 5, Chart.js)"] -->|"/api/* & JWT"| S["Node.js + Express REST API (Port 5000)"]
    S -->|"Mongoose ODM"| DB[("MongoDB / Embedded Memory Server")]
    S -->|"HTTP POST /assess (Port 5001)"| AI["Python Flask AI Service (service.py)"]
    S -. "Fallback if Port 5001 Offline" .-> CLI["Python CLI Bridge (cli_predict.py)"]
    AI --> PIP["Shared AI Pipeline (pipeline.py)"]
    CLI --> PIP
    PIP --> CV["OpenCV + YOLO Adapter (detector.py)"]
    PIP --> ML["Scikit-learn Model (recovery_price_model.joblib)"]
    CV -->|"Annotated Image"| UPL["/uploads/annotated/"]
    S -->|"Static Assets"| UPL
```

---

## Architecture & Tech Stack

### Frontend (`frontend/`)
- **React 18 + Vite** SPA with role-aware routing
- **Bootstrap 5** + custom Construction-Tech SaaS theme (Deep Navy `#0F2744`, Light Slate `#F4F6F9`, Emerald Green `#10B981` for recovered/reusable assets, Amber Orange `#F59E0B` for pending approvals)
- **Chart.js (`react-chartjs-2`)** for recovery trend charts, category breakdowns, and Scikit-learn feature importance visualizations
- **Lucide React** icons

### Backend (`server/`)
- **Node.js + Express.js** REST API
- **MongoDB + Mongoose** (`MONGODB_URI` for Atlas/local `mongod`, with automatic embedded `mongodb-memory-server` fallback for zero-config demos)
- **JWT (`jsonwebtoken`) + `bcryptjs`** Role-Based Access Control (`supplier`, `buyer`, `manager`, `admin`)
- **Multer** image upload handling and static asset serving (`/uploads`)

### AI/ML Engine (`ai-engine/`)
- **Python + OpenCV (`cv2`)**: Surface degradation metrics (Canny edge/crack density, HSV rust/oxidation segmentation, Laplacian sharpness, structural integrity scoring) + annotated bounding-box inspection image export
- **YOLO Material Detector Adapter (`YOLOMaterialDetector`)**: Plug-and-play `ultralytics.YOLO` weights interface (`ai-engine/model_artifacts/yolov8_materials.pt`) with deterministic OpenCV contour/ROI fallback
- **Scikit-learn (`RandomForestRegressor` Pipeline)**: Trained on 1,800 construction recovery records (`OneHotEncoder` + `StandardScaler` + `RandomForestRegressor`) predicting recovery value ratio, unit/total recovery valuation, ensemble confidence intervals, reusability score (`0–100`), grade (`Grade A/B/C/Recycle`), and embodied carbon (`kg CO₂e`) savings
- **Dual Invocation Bridge (`server/src/services/aiBridge.js`)**: Uses the fast Flask AI microservice (`ai-engine/service.py` on port `5001`) when running, with automatic fallback to `ai-engine/cli_predict.py`

---

## Quick Start

### 1. Prerequisites
- **Node.js** 18+ (`v24.21.0` verified)
- **Python** 3.10+ (`3.12.10` verified)
- **MongoDB** (optional — embedded `mongodb-memory-server` starts automatically if no `MONGODB_URI` is active)

### 2. Install Dependencies
```bash
npm install
npm --prefix server install
npm --prefix frontend install
pip install -r ai-engine/requirements.txt
```

### 3. Train Scikit-learn Model & Generate Sample Site Photos (Already Pre-Generated)
```bash
python ai-engine/train_model.py
python ai-engine/generate_samples.py
```

### 4. Run Full Stack (AI Service + Express API + React Frontend)
```bash
npm run dev
```
- **Frontend UI**: http://localhost:5173
- **Backend API**: http://localhost:5000/api/health
- **Python AI Microservice**: http://127.0.0.1:5001/health

### 5. Production Build & Cloud Deployment
```bash
npm run build
npm start
```
When `frontend/dist` is built, Express serves both the REST API and React SPA on port `5000`.

For **separate frontend hosting** (Vercel, Netlify, or Render Static Site):
1. Set Root Directory to `frontend/`.
2. Set Build Command to `npm run build` and Output Directory to `dist`.
3. Configure `VITE_API_URL` (see `frontend/.env.example`) to your deployed Express backend URL.
4. SPA route rewrites are pre-configured via `frontend/vercel.json` and `frontend/public/_redirects`.
5. A full multi-service Render blueprint is also included in `render.yaml`.

---

## Demo Accounts (Password: `Demo@123`)

| Role | Company | Email | Capabilities |
| :--- | :--- | :--- | :--- |
| **Supplier** | Apex Structural Builders | `supplier@apexbuild.com` | Scan surplus materials, publish listings, approve buyer stage requests, manage inventory |
| **Buyer** | MetroLine Constructors | `buyer@metroconstruct.com` | Browse marketplace, inspect AI grades, submit exchange claims, confirm deliveries |
| **Project Manager** | GreenStruct Audit Partners | `manager@greenstruct.com` | Verify pending listings, override grades, issue gate passes, export site ESG CSV reports |
| **Admin** | ReclaimBuild Platform Ops | `admin@reclaimbuild.io` | Manage organizations/users, configure material & CO₂ benchmarks, retrain Scikit-learn model |
