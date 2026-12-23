// Shared preset feature/limit keys for subscription plans — used by the plan
// editor (PlanFormModal) and the plan pitch PDF so both stay in sync.

export type PresetFeature = {
  key: string;
  label: string;
  /** Short plain description: the pages / parts of the app this switch controls. */
  desc: string;
  group: string;
  /** True when the key is new and the store app must be updated to read it. */
  isNew?: boolean;
  /** True when the store app never reads this key — it only shows as text. */
  labelOnly?: boolean;
};

/** Menu sections, in the order the chips are shown. */
export const FEATURE_GROUPS = [
  "Orders",
  "Products & stock",
  "Customers",
  "Courier",
  "Money",
  "Reports",
  "Vendors",
  "Storefront & marketing",
  "Settings",
  "Store settings sections",
  "Other",
  "Label only",
] as const;

// Always open on every plan (no switch): Orders (All Orders, Create/Edit Order),
// Products (All Products, Add/Edit Product, Categories), Customers (All Users,
// Create User), Subscription and the account pages.
export const PRESET_FEATURES: PresetFeature[] = [
  // ORDERS
  { group: "Orders", key: "page_order_link", label: "Order Link", desc: "Generate Order Link", isNew: true },
  { group: "Orders", key: "page_cod_settlements", label: "COD Settlements", desc: "COD Settlements", isNew: true },
  { group: "Orders", key: "online_payment", label: "Online Payments", desc: "Online Payments page + Payment Setup" },
  { group: "Orders", key: "pos", label: "POS", desc: "Quick Sale, Register Audit" },
  // PRODUCTS AND STOCK
  { group: "Products & stock", key: "page_bundles", label: "Bundles", desc: "Bundles", isNew: true },
  { group: "Products & stock", key: "brands", label: "Brands", desc: "Brands" },
  { group: "Products & stock", key: "page_stock_list", label: "Stock List", desc: "Stock List", isNew: true },
  { group: "Products & stock", key: "stock_management", label: "Stock Management", desc: "Stock Health, Reorder List, Receive Stock, Suppliers (list, bills)" },
  { group: "Products & stock", key: "multi_branch", label: "Multiple Branches", desc: "Stock Transfers, Branches" },
  // CUSTOMERS
  { group: "Customers", key: "customer_membership", label: "Customer Membership", desc: "Memberships" },
  { group: "Customers", key: "page_customer_dues", label: "Customer Dues", desc: "Customer Dues", isNew: true },
  { group: "Customers", key: "page_reviews", label: "Reviews", desc: "Reviews", isNew: true },
  // COURIER
  { group: "Courier", key: "courier_tracking", label: "Courier Tracking", desc: "Courier pages (Pathao, Steadfast, Paperfly, manual) and Delivery Courier" },
  // MONEY
  { group: "Money", key: "money_tracker", label: "Money Tracker", desc: "Money Overview" },
  { group: "Money", key: "balance_sheet", label: "Balance Sheet", desc: "Balance Sheet" },
  { group: "Money", key: "opening_cash", label: "Opening Cash", desc: "Investor Money (with investor_money)" },
  { group: "Money", key: "investor_money", label: "Investor Money", desc: "Investor Money (with opening_cash)" },
  { group: "Money", key: "page_expenses", label: "Expenses", desc: "Expense and Expense Category", isNew: true },
  // REPORTS
  { group: "Reports", key: "page_reports", label: "Reports", desc: "Sales Report and Profit & Loss", isNew: true },
  { group: "Reports", key: "page_dashboard", label: "Dashboard", desc: "Dashboard home page (overview, charts)", isNew: true },
  // VENDORS
  { group: "Vendors", key: "vendor_flow", label: "Vendor Flow", desc: "Vendors, Vendor Orders, Settlements" },
  // STOREFRONT AND MARKETING
  { group: "Storefront & marketing", key: "storefront_design", label: "Storefront Design", desc: "Storefront Design, Hero Slider, Promo Banners, Announcements" },
  { group: "Storefront & marketing", key: "page_coupons", label: "Coupons", desc: "Coupons", isNew: true },
  { group: "Storefront & marketing", key: "meta_pixel", label: "Meta Pixel", desc: "Pixel Analytics (also the Meta Pixel itself)" },
  { group: "Storefront & marketing", key: "conversion_api", label: "Conversions API", desc: "Conversions API" },
  { group: "Storefront & marketing", key: "seo_tools", label: "SEO Tools", desc: "Store SEO" },
  { group: "Storefront & marketing", key: "page_social", label: "Social", desc: "Social Platform", isNew: true },
  // SETTINGS
  { group: "Settings", key: "page_store_management", label: "Store Management", desc: "Store Management", isNew: true },
  { group: "Settings", key: "page_shipping", label: "Shipping", desc: "Delivery Charges (Shipping)", isNew: true },
  { group: "Settings", key: "custom_domain", label: "Custom Domain", desc: "Own Domain" },
  { group: "Settings", key: "staff_accounts", label: "Staff Accounts", desc: "Staff & Roles, Activity Log" },
  // STORE SETTINGS SECTIONS
  { group: "Store settings sections", key: "section_invoice_options", label: "Invoice Options", desc: "Invoice options section in Store settings", isNew: true },
  { group: "Store settings sections", key: "section_whatsapp_chat", label: "WhatsApp Chat", desc: "WhatsApp chat section in Store settings", isNew: true },
  { group: "Store settings sections", key: "section_google_analytics", label: "Google Analytics", desc: "Google Analytics section in Store settings", isNew: true },
  { group: "Store settings sections", key: "section_facebook_catalog", label: "Facebook Catalog", desc: "Facebook catalog section in Store settings", isNew: true },
  // OTHER
  { group: "Other", key: "export_data", label: "Stock Export Data", desc: "File exports" },
  { group: "Other", key: "trader_price_export", label: "Trader Price Export", desc: "File exports" },
  { group: "Other", key: "analytics", label: "Analytics", desc: "Sales trend, top products, customer insights on the dashboard" },
  { group: "Other", key: "expense_tracking", label: "Expense Tracking", desc: "Expense tracking" },
  { group: "Other", key: "essentials_only", label: "Essentials Only", desc: "Free plan master switch (Free only) — Free shops open only pages whose switch is on" },
  // LABEL ONLY — the store app does not read these
  { group: "Label only", key: "priority_support", label: "Priority Support", desc: "Text only", labelOnly: true },
  { group: "Label only", key: "api_access", label: "API Access", desc: "Text only", labelOnly: true },
  { group: "Label only", key: "barcode", label: "Barcode", desc: "Text only", labelOnly: true },
  { group: "Label only", key: "qr", label: "QR Code", desc: "Text only", labelOnly: true },
  { group: "Label only", key: "bulk_import", label: "Bulk Import", desc: "Text only", labelOnly: true },
  { group: "Label only", key: "advanced_reports", label: "Advanced Reports", desc: "Text only", labelOnly: true },
  { group: "Label only", key: "custom_store_design", label: "Custom Store Design", desc: "Text only", labelOnly: true },
  { group: "Label only", key: "product_csv_export", label: "Product CSV Export", desc: "Text only", labelOnly: true },
  { group: "Label only", key: "profit_loss", label: "Profit Loss", desc: "Text only", labelOnly: true },
];

/** Keys that did not exist before — the store app has to be updated to read them. */
export const NEW_FEATURE_KEYS = PRESET_FEATURES.filter((f) => f.isNew).map((f) => f.key);

export const PRESET_LIMITS = [
  { key: "max_products", label: "Max Products" },
  { key: "max_images_per_product", label: "Max Images/Product" },
  { key: "max_variants_per_product", label: "Max Variants/Product" },
  { key: "max_categories", label: "Max Categories" },
  { key: "max_brands", label: "Max Brands" },
  { key: "max_coupons", label: "Max Coupons" },
  { key: "max_staff", label: "Max Staff" },
  { key: "max_branches", label: "Max Branches" },
  { key: "max_orders_per_month", label: "Max Orders/Month" },
  { key: "max_users", label: "Max Users (label only)" },
];

/** Limits the store app reads — edited as labelled number fields in the plan form. */
export const CORE_LIMIT_KEYS = [
  "max_products",
  "max_images_per_product",
  "max_variants_per_product",
  "max_categories",
  "max_brands",
  "max_coupons",
  "max_staff",
  "max_branches",
  "max_orders_per_month",
];

const FEATURE_LABEL_MAP: Record<string, string> = Object.fromEntries(
  PRESET_FEATURES.map((f) => [f.key, f.label])
);
const LIMIT_LABEL_MAP: Record<string, string> = Object.fromEntries(
  PRESET_LIMITS.map((l) => [l.key, l.label])
);

function titleCase(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function featureLabel(key: string): string {
  return FEATURE_LABEL_MAP[key] ?? titleCase(key);
}

export function limitLabel(key: string): string {
  return LIMIT_LABEL_MAP[key] ?? titleCase(key);
}
