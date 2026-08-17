# SuperAdmin Panel Phase 1: Core Functionality

This phase focuses on wiring the new SuperAdmin server functions to the UI and localizing the dashboard.

## Technical Details

### Backend: Server Functions (`src/lib/superadmin.functions.ts`)
- Re-implemented with proper TanStack Start syntax.
- Uses Supabase Service Role for cross-firm administrative operations.
- Operations: Firm Management (list, suspend, activate), User Management (list, disable), Revenue Analytics (MRR/ARR), Coupon CRUD, and Audit Logs.

### Localization (`src/i18n/locales/*/superadmin.json`)
- Created `superadmin` namespace for all 6 supported languages.
- Translated all UI strings for firms, users, subscriptions, coupons, and logs.

### UI Components (`src/components/superadmin/`)
- `SuperAdminLayout`: Sidebar navigation and header branding.
- `LoadingSpinner`: Standardized loading state for data fetching.

### Auth & Routing
- `SuperAdminGuard`: Protects `/superadmin/*` routes using `useSuperAdmin` hook.
- Redirects non-admins back to the main dashboard.

## Next Steps
- Implement Step 5: Concrete management components (`FirmRow`, `UserRow`, etc.).
- Wire `RevenueChart` to `revenueAnalytics` function.
- Add SuperAdmin Impersonation Banner.
