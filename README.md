# AgriTech – Smart Digital Agriculture Marketplace & Farm Resource Management System

AgriTech is a full-stack **MERN (MongoDB, Express, React, Node.js)** web application built strictly following the **Model–View–Controller (MVC)** architectural pattern. It connects **Customers**, **Farmers**, **Landowners**, and **Administrators** on one unified digital platform for direct agricultural produce trading, daily/weekly promotional deals, surplus harvest rescue, agricultural land leasing, order tracking, complaint handling, and in-app notifications.

---

## Key Features by Role

### 1. Customer / Buyer (`user`)
- Register and sign in to a dedicated **Customer Dashboard**.
- Browse the **Digital Marketplace** with keyword search, category filters, Daily/Weekly Deal filters, Surplus Produce filter, and pagination.
- Inspect farmer farm-profile details directly from product cards.
- Place product orders (automatically applies active deal discounts and updates product stock).
- Track order status (`Pending` → `Accepted` → `Shipped` → `Delivered`), cancel pending orders, and complete mock payments (`TXN-...`).
- Submit complaints or feedback and view administrator replies.
- Receive in-app notifications with unread badge counter.

### 2. Farmer (`farmer`)
- **Enhanced Farmer Overview Dashboard**: 7 real-time KPI cards (Total Products, Total Quantity Sold, Remaining Stock, Total Revenue, Pending Orders, Active Orders, Pending Land Lease Requests) plus Monthly Revenue, Product-wise Sales, Sold vs Remaining Stock, and Order Status Distribution charts.
- Manage personal and agricultural business details (**Farm Profile**: farm name, location, specialization, bio).
- Full **Agricultural Product Management** (create, edit, delete, upload product photos via Multer, harvest date, Pulses/Vegetables/Fruits/Grains categories, toggle availability, and database-computed **Product Sales Summary**).
- **Market Price & Crop Demand Analysis**: search crop rates across states/districts/markets (per kg & per quintal), estimated demand badges (High/Medium/Low), market price comparison charts, daily/historical trends, selling price evaluator, and crop alert subscriptions.
- Publish **Daily & Weekly Deals** with discount percentages and highlight **Surplus Produce** to minimize post-harvest wastage.
- Manage incoming orders through the 7-step shipping workflow (`Order Placed` → `Order Accepted` → `Processing` → `Packed` → `Shipped` → `Out for Delivery` → `Delivered`) or `Rejected`.
- List agricultural land for lease and review incoming lease requests (`Accept` / `Reject`), or browse and request leases on other lands.
- View live **Farm Weather Advisory** (via Open-Meteo with graceful offline fallback).

### 3. Landowner (`landowner`)
- Dedicated **Landowner Dashboard** showing listed plots and pending lease applications.
- Full **Land Listing Management** (title, description, location, area in acres, soil type, water source, monthly lease rate, photo upload, availability toggle).
- Review incoming **Lease Requests** from farmers (`Approve` or `Reject`; approval automatically marks the land unavailable).

### 4. Administrator (`admin`)
- Dedicated **Admin Dashboard** displaying platform analytics (users by role, products, active deals, surplus items, lands, orders, order volume, and open complaints).
- **User Management**: search/filter registered accounts, suspend/activate accounts, or delete non-admin users.
- Moderate marketplace product listings, land listings, and platform orders.
- **Complaint & Feedback Resolution**: review user tickets, update status (`Open` → `In Review` → `Resolved`), and send responses with automatic notifications.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS (dark slate theme), React Router v6, Axios, Lucide Icons
- **Backend:** Node.js, Express.js (ES Modules), Mongoose ODM, JWT (`jsonwebtoken`), `bcryptjs`, `multer`
- **Database:** MongoDB
- **External Free API (optional):** Open-Meteo Weather Forecast API (no API key required; falls back gracefully offline)

---

## Folder Structure (Strict MVC Pattern)

```text
StarterPack/
├── client/                     # React + Vite Frontend (Views & Services)
│   ├── src/
│   │   ├── components/         # Reusable UI components (Table, Modal, Badge, etc.)
│   │   ├── context/            # AuthContext (JWT session & role state)
│   │   ├── layouts/            # DashboardLayout (Navbar + Role Sidebar)
│   │   ├── pages/              # View layer (Role Dashboards, Marketplace, Orders, Lands, etc.)
│   │   ├── services/           # Axios API clients using api.js
│   │   └── utils/              # Role redirect & media URL helpers
│   └── .env.example
├── server/                     # Node + Express Backend (Models, Controllers, Routes)
│   ├── config/db.js            # MongoDB connection
│   ├── controllers/            # Business logic only (no route definitions)
│   ├── middleware/             # authMiddleware (protect + authorize), uploadMiddleware, errorMiddleware
│   ├── models/                 # Mongoose schemas only (User, Product, Order, Land, LeaseRequest, Complaint, Notification)
│   ├── routes/                 # URL-to-controller mapping only
│   ├── uploads/                # Uploaded product & land images served at /uploads
│   ├── utils/                  # generateToken, pagination, notificationHelper
│   ├── app.js                  # Express app & route mounting
│   ├── server.js               # Entry point
│   ├── seed.js                 # Database seeder (Admin + roles + sample records)
│   └── .env.example
├── .gitignore
└── README.md
```

---

## Setup & Installation

### Prerequisites
- **Node.js** (v18+ recommended)
- **MongoDB** running locally (`mongodb://localhost:27017`) or a MongoDB Atlas URI

### 1. Configure Environment Variables
Copy the example `.env` files in both `server/` and `client/`:

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Verify `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/agritech
JWT_SECRET=your_jwt_secret_key_here
```

Verify `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Install Dependencies
```powershell
cd server
npm install

cd ..\client
npm install
```

### 3. Seed Sample Data
```powershell
cd ..\server
npm run seed
```

### 4. Run Both Servers
In Terminal 1 (Backend):
```powershell
cd server
npm run dev
```

In Terminal 2 (Frontend):
```powershell
cd client
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Seeded Login Accounts

All seeded accounts share the password **`password123`**:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator** | `admin@agritech.com` | `password123` |
| **Farmer 1** | `farmer@agritech.com` | `password123` |
| **Farmer 2** | `priya.farmer@agritech.com` | `password123` |
| **Customer** | `customer@agritech.com` | `password123` |
| **Landowner** | `landowner@agritech.com` | `password123` |

---

## REST API Endpoints

| Method | Endpoint | Access | Controller Function |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public (`user`, `farmer`, `landowner`) | `registerUser` |
| `POST` | `/api/auth/login` | Public | `loginUser` |
| `GET` | `/api/auth/me` | Logged-in | `getUserProfile` |
| `PUT` | `/api/auth/profile` | Logged-in | `updateUserProfile` |
| `GET` | `/api/products` | Logged-in | `getProducts` |
| `GET` | `/api/products/my` | `farmer` | `getMyProducts` |
| `GET` | `/api/products/:id` | Logged-in | `getProductById` |
| `POST` | `/api/products` | `farmer` (supports image upload) | `createProduct` |
| `PUT` | `/api/products/:id` | `farmer`, `admin` | `updateProduct` |
| `DELETE` | `/api/products/:id` | `farmer`, `admin` | `deleteProduct` |
| `GET` | `/api/orders` | `user`, `farmer`, `admin` | `getOrders` |
| `POST` | `/api/orders` | `user`, `farmer` | `createOrder` |
| `PUT` | `/api/orders/:id/status` | `user`, `farmer`, `admin` | `updateOrderStatus` |
| `PUT` | `/api/orders/:id/pay` | `user`, `farmer` | `payOrder` |
| `DELETE` | `/api/orders/:id` | `admin` | `deleteOrder` |
| `GET` | `/api/lands` | Logged-in | `getLands` |
| `GET` | `/api/lands/my` | `landowner` | `getMyLands` |
| `GET` | `/api/lands/:id` | Logged-in | `getLandById` |
| `POST` | `/api/lands` | `landowner` (supports image upload) | `createLand` |
| `PUT` | `/api/lands/:id` | `landowner`, `admin` | `updateLand` |
| `DELETE` | `/api/lands/:id` | `landowner`, `admin` | `deleteLand` |
| `GET` | `/api/leases` | `farmer`, `landowner`, `admin` | `getLeaseRequests` |
| `POST` | `/api/leases` | `farmer` | `createLeaseRequest` |
| `PUT` | `/api/leases/:id/status` | `farmer`, `landowner`, `admin` | `updateLeaseStatus` |
| `PUT` | `/api/leases/:id/pay` | `farmer` | `payLeaseDeposit` |
| `GET` | `/api/complaints` | Logged-in | `getComplaints` |
| `POST` | `/api/complaints` | Logged-in | `createComplaint` |
| `PUT` | `/api/complaints/:id` | `admin` | `updateComplaint` |
| `DELETE` | `/api/complaints/:id` | Owner or `admin` | `deleteComplaint` |
| `GET` | `/api/notifications` | Logged-in | `getMyNotifications` |
| `PUT` | `/api/notifications/read-all` | Logged-in | `markAllNotificationsRead` |
| `PUT` | `/api/notifications/:id/read` | Logged-in | `markNotificationRead` |
| `GET` | `/api/admin/stats` | `admin` | `getAdminStats` |
| `GET` | `/api/admin/users` | `admin` | `getAllUsers` |
| `PUT` | `/api/admin/users/:id/toggle` | `admin` | `toggleUserStatus` |
| `DELETE` | `/api/admin/users/:id` | `admin` | `deleteUser` |
| `GET` | `/api/weather` | Logged-in | `getWeatherAdvisory` |

---

## Screenshots

> Add screenshots of your running application here before final college submission:

- **Login & Role Registration:** `![Login Page](docs/screenshots/login.png)`
- **Digital Marketplace (Deals & Surplus):** `![Marketplace](docs/screenshots/marketplace.png)`
- **Farmer Product & Order Management:** `![Farmer Dashboard](docs/screenshots/farmer-dashboard.png)`
- **Agricultural Land Leasing & Requests:** `![Land Leasing](docs/screenshots/lands.png)`
- **Admin Analytics & Complaint Resolution:** `![Admin Dashboard](docs/screenshots/admin-dashboard.png)`
