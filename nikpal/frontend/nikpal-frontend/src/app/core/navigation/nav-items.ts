export interface NavItem {
  labelKey: string;
  route?: string;
  icon: string;
  children?: NavItem[];
  permission?: string;
}

export const MERCHANT_NAV_ITEMS: NavItem[] = [
  { labelKey: 'merchant.dashboard.title', route: '/merchant/dashboard', icon: 'space_dashboard' },
  { labelKey: 'merchant.transactions.title', route: '/merchant/transactions', icon: 'payments' },
  { labelKey: 'merchant.payment.title', route: '/merchant/payment/new', icon: 'add_card' },
  { labelKey: 'merchant.settlements.title', route: '/merchant/settlements', icon: 'account_balance' },
  { labelKey: 'merchant.profile.title', route: '/merchant/profile', icon: 'person' },
  { labelKey: 'merchant.webhooks.title', route: '/merchant/webhooks', icon: 'webhook' },
  { labelKey: 'merchant.docs.title', route: '/merchant/docs', icon: 'menu_book' },
  { labelKey: 'merchant.plugins.title', route: '/merchant/plugins', icon: 'extension' },
];

export const NAV_ITEMS: NavItem[] = [
  { labelKey: 'navigation.dashboard', route: '/admin/dashboard', icon: 'space_dashboard' },
  { labelKey: 'navigation.merchants', route: '/merchants', icon: 'storefront' },
  { labelKey: 'navigation.gateways', route: '/gateways', icon: 'lan' },
  { labelKey: 'navigation.transactions', route: '/transactions', icon: 'payments' },
  { labelKey: 'navigation.newPayment', route: '/payments/new', icon: 'add_payment' },
  { labelKey: 'navigation.settlements', route: '/settlements', icon: 'account_balance' },
  { labelKey: 'navigation.settlementReconciliation', route: '/settlements/reconciliation', icon: 'fact_check' },
  { labelKey: 'navigation.reports', route: '/reports', icon: 'monitoring' },
  { labelKey: 'navigation.settings', route: '/settings', icon: 'settings' },
  { labelKey: 'navigation.docs', route: '/docs', icon: 'menu_book' },
  { labelKey: 'navigation.plugins', route: '/admin/plugins', icon: 'extension' },
];
