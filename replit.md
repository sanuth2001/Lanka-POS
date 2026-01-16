# Sri Lanka Shops & Agents POS System

## Overview

A web-based Point of Sale (POS) system designed for Sri Lankan shops, distributors, and field agents. The system manages branches, agents, product inventory, invoice creation with LKR-based totals, and basic sales tracking. Built as a full-stack TypeScript application with a React frontend and Express backend.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state caching and synchronization
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS custom properties for theming
- **Build Tool**: Vite for development and production builds

**Design Pattern**: The frontend follows a task-oriented design approach prioritizing efficiency for repeated daily POS operations. Components are organized in a flat structure with UI primitives in `client/src/components/ui/` and page components in `client/src/pages/`.

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Style**: RESTful JSON API with `/api` prefix
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Validation**: Zod with drizzle-zod for type-safe validation

**Storage Pattern**: The application uses an abstracted storage interface (`IStorage`) with an in-memory implementation (`MemStorage`) that can be swapped for database-backed storage. This allows for easy testing and gradual migration to persistent storage.

### Data Model
The system manages the following entities:
1. **Shops** - Business locations with name and city
2. **Agents** - Field representatives linked to shops
3. **Products** - Inventory items with cost price (buying), selling price (LKR), stock quantity, optional image key, and category
4. **Sales/SaleItems** - Transaction records with invoice numbers and line items (including cost price at time of sale)
5. **Promotions** - "Buy X Get Y Free" promotional rules linked to products

### Key Features
- **Touch-Optimized POS Interface** - Large tappable product cards (140px+), category tabs for one-tap filtering, bulk quantity input dialog
- **Dashboard** - Eye-catching gradient stat cards showing today's sales, invoices, inventory value, low stock alerts
- **Hourly Sales Chart** - Visual bar chart showing sales by hour for timing/cashflow analysis
- **Past Orders View** - Searchable order history with click-to-view invoice details
- **Quick Price Update** - Tap any price in inventory to quickly update it (for daily price changes)
- **Category Dropdown** - Easy category selection when adding/editing products
- **Product Search & Filtering** - Search bar and category filter to handle 500+ products efficiently
- **Inventory Management** - Full CRUD operations for products with low stock alerts, cost price tracking
- **Profit Report** - View total revenue, cost, profit and margin from sales with per-product breakdown
- **Promotions System** - "Buy X Get Y Free" promotional deals with auto-application at checkout
- **Stock Overview** - Visual stock level indicators with color-coded status
- **Sidebar Navigation** - Easy switching between POS, Dashboard, Stock Overview, Promotions, Profit Report, and Inventory pages

### Build System
- Development: Vite dev server with HMR proxied through Express
- Production: Vite builds static assets, esbuild bundles server code
- The build script (`script/build.ts`) bundles specific dependencies to reduce cold start times

## External Dependencies

### Database
- **PostgreSQL**: Primary database (configured via `DATABASE_URL` environment variable)
- **Drizzle Kit**: Database migrations stored in `./migrations` directory

### UI Framework Dependencies
- **Radix UI**: Accessible component primitives (dialogs, selects, tooltips, etc.)
- **Lucide React**: Icon library
- **Embla Carousel**: Carousel component
- **React Day Picker**: Calendar/date picker component
- **Recharts**: Charting library for data visualization

### Development Tools
- **Replit Plugins**: Runtime error overlay, cartographer, and dev banner for Replit environment
- **TypeScript**: Strict mode enabled with path aliases (`@/*` for client, `@shared/*` for shared code)