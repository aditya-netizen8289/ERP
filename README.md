# Apex Enterprise ERP — Office Management & Business Software

A modern, commercial-grade, full-stack **Office Management & Business ERP Software** designed for small and medium-sized enterprises. Built with a responsive interface, custom metrics analytics, double-entry accounting ledger books, and natural language query processing.

---

## 🚀 Key Modules & Capabilities

1. **Dashboard Analytics Hub**: Real-time sales margins, payables/receivables widgets, active branch selectors, and Recharts operational trends charts.
2. **Sales & Billing Invoices**: Dynamic invoice line-item calculations (automatic subtotal, discount, and standard GST inputs), status reconciliation (draft, partially paid, paid, cancelled), and stock availability checks.
3. **Double-Entry General Ledger**: Automated accounts ledger logging (debiting accounts receivable and crediting sales revenue on billing, debiting opex on expense log).
4. **Interactive AI Assistant**: Natural language database analyzer powered by local SQLite vector aggregations.
5. **Customer CRM Directory**: Account profiles, credit limits, outstanding balances, transaction logs, CSV data export, and bulk customer CSV imports.
6. **Smart GSTIN Autofill**: Real-time taxpayer profile lookups using Indian GSTINs. Automatically parses company legal names, trade names, state codes, and addresses to pre-fill client folders.
7. **Inventory & Warehouse Tracking**: SKU level catalogs, warning flags for **Low Stock** and **Out of Stock** items, and manual inventory adjustments.
8. **Procurement Purchases**: Supplier directories and purchase order registrations (automatically increasing warehouse stock levels).
9. **Staff HR, Attendance & Payroll**: Personal files, daily attendance logging sheets, leave authorization workflow, monthly payroll release, and client-side PDF payslips (powered by `jsPDF`).
10. **Financial Reports Center**: Profit & Loss (P&L) statements, date-range filters, custom print formats, and spreadsheet CSV downloads.
11. **Kanban Task Manager**: Board system to allocate tasks, set priority levels, and toggle work statuses.
12. **System Configurations & Backups**: Dynamic settings for standard tax/discount parameters, employee permission settings, and database backups (JSON export and restore).

---

## 🛠️ Technology Stack

*   **Frontend & Layout**: Next.js (App Router, Tailwind CSS v4, TypeScript)
*   **Icons**: Lucide Icons
*   **Charts**: Recharts
*   **Database ORM**: Prisma (configured with SQLite for local sandbox sandbox execution)
*   **Authentication**: Edge-compatible JWT cookie sessions
*   **PDF Exports**: Client-side jsPDF document rendering

---

## 🔑 Default Login Credentials

Seeded user accounts for role-based authorization:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Super Admin** | `admin@apex.com` | `admin123` |
| **Admin Manager** | `manager@apex.com` | `manager123` |
| **Accountant** | `accountant@apex.com` | `accountant123` |
| **Employee Staff** | `employee@apex.com` | `employee123` |

---

## 🏃 Local Development Setup

To start the local database and run the application:

1.  **Install project dependencies**:
    ```bash
    npm install
    ```

2.  **Initialize Database & Seed Data**:
    ```bash
    npx prisma db push
    npx prisma db seed
    ```

3.  **Launch the Next.js Server**:
    ```bash
    # (Bypasses PowerShell execution policies on Windows if needed)
    npm.cmd run dev
    ```

Open your browser and navigate to `http://localhost:3000`.

---

## ⚙️ Swapping to PostgreSQL in Production

To transition from local SQLite to PostgreSQL in production:

1.  Modify your database provider block in [`prisma/schema.prisma`](prisma/schema.prisma):
    ```prisma
    datasource db {
      provider = "postgresql"
      url      = env("DATABASE_URL")
    }
    ```

2.  Update your connection string inside `.env`:
    ```env
    DATABASE_URL="postgresql://username:password@localhost:5432/apex_erp?schema=public"
    ```

3.  Generate client assets and deploy migrations:
    ```bash
    npx prisma migrate dev --name init
    ```
