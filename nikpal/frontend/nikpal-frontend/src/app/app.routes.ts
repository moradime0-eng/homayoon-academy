import { Routes } from '@angular/router';
import { adminOnlyGuard, authenticatedOnlyGuard, authGuard, guestGuard, loginAvailabilityGuard, merchantOnlyGuard, setupGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'auth',
    children: [
      { path: 'initial-setup', canActivate: [setupGuard], loadComponent: () => import('./features/auth/initial-setup/initial-setup').then((m) => m.InitialSetup) },
      { path: 'login', canActivate: [loginAvailabilityGuard, guestGuard], loadComponent: () => import('./features/auth/login/login').then((m) => m.Login) },
      { path: 'forgot-password', canActivate: [guestGuard], loadComponent: () => import('./features/auth/forgot-password/forgot-password').then((m) => m.ForgotPassword) },
      { path: 'change-password', canActivate: [authenticatedOnlyGuard], loadComponent: () => import('./features/auth/change-password/change-password').then((m) => m.ChangePassword) },
      { path: 'locked', loadComponent: () => import('./features/auth/locked/locked').then((m) => m.Locked) },
      { path: 'unauthorized', loadComponent: () => import('./features/auth/unauthorized/unauthorized').then((m) => m.Unauthorized) },
      { path: 'session-expired', loadComponent: () => import('./features/auth/session-expired/session-expired').then((m) => m.SessionExpired) },
      { path: '', redirectTo: 'login', pathMatch: 'full' }
    ]
  },
  { path: 'register', canActivate: [guestGuard], loadComponent: () => import('./features/landing/register').then((m) => m.Register) },
  {
    path: 'merchant',
    children: [
      { path: 'login', canActivate: [loginAvailabilityGuard, guestGuard], loadComponent: () => import('./features/merchant/merchant-login').then((m) => m.MerchantLogin) },
      {
        path: '',
        canActivate: [authGuard, merchantOnlyGuard],
        loadComponent: () => import('./features/merchant/merchant-portal-shell').then((m) => m.MerchantPortalShell),
        children: [
          { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
          { path: 'dashboard', loadComponent: () => import('./features/merchant/merchant-dashboard').then((m) => m.MerchantDashboard) },
          { path: 'transactions', loadComponent: () => import('./features/merchant/merchant-transactions').then((m) => m.MerchantTransactions) },
          { path: 'transactions/:authority', loadComponent: () => import('./features/merchant/merchant-transaction-detail').then((m) => m.MerchantTransactionDetail) },
          { path: 'payment/new', loadComponent: () => import('./features/merchant/merchant-payment-create').then((m) => m.MerchantPaymentCreate) },
          { path: 'settlements', loadComponent: () => import('./features/merchant/merchant-settlements').then((m) => m.MerchantSettlements) },
          { path: 'profile', loadComponent: () => import('./features/merchant/merchant-profile').then((m) => m.MerchantProfile) },
          { path: 'webhooks', loadComponent: () => import('./features/merchant/merchant-webhooks').then((m) => m.MerchantWebhooks) },
          { path: 'docs', loadComponent: () => import('./features/docs/docs').then((m) => m.Docs) },
          { path: 'plugins', loadComponent: () => import('./features/plugins/woocommerce-plugin').then((m) => m.WoocommercePlugin) },
          { path: 'change-password', loadComponent: () => import('./features/merchant/merchant-change-password').then((m) => m.MerchantChangePassword) },
        ]
      }
    ]
  },
  {
    path: 'payment/result',
    loadComponent: () => import('./features/payment/result/payment-result').then((m) => m.PaymentResult),
  },
  {
    path: 'docs',
    loadComponent: () => import('./features/docs/docs').then((m) => m.Docs),
  },
  // Landing page — MUST be before the admin panel route (path: '') so it matches first for unauthenticated users
  { path: '', loadComponent: () => import('./features/landing/landing').then((m) => m.Landing) },
  {
    path: 'admin',
    canActivate: [authGuard, adminOnlyGuard],
    loadComponent: () => import('./layout/app-shell/app-shell').then((m) => m.AppShell),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard) },
      { path: 'merchants', loadComponent: () => import('./features/merchants/list/merchant-list').then((m) => m.MerchantList) },
      { path: 'merchants/new', loadComponent: () => import('./features/merchants/create/merchant-create').then((m) => m.MerchantCreate) },
      { path: 'merchants/:id', loadComponent: () => import('./features/merchants/details/merchant-details').then((m) => m.MerchantDetails) },
      { path: 'merchants/:id/edit', loadComponent: () => import('./features/merchants/edit/merchant-edit').then((m) => m.MerchantEdit) },
      { path: 'gateways', loadComponent: () => import('./features/gateways/list/gateway-list').then((m) => m.GatewayList) },
      { path: 'gateways/new', loadComponent: () => import('./features/gateways/create/gateway-create').then((m) => m.GatewayCreate) },
      { path: 'gateways/routing', loadComponent: () => import('./features/gateways/routing/gateway-routing').then((m) => m.GatewayRouting) },
      { path: 'gateways/health', loadComponent: () => import('./features/gateways/health/gateway-health').then((m) => m.GatewayHealth) },
      { path: 'gateways/monitoring', loadComponent: () => import('./features/gateways/monitoring/gateway-monitoring').then((m) => m.GatewayMonitoring) },
      { path: 'gateways/analytics', loadComponent: () => import('./features/gateways/analytics/gateway-analytics').then((m) => m.GatewayAnalytics) },
      { path: 'gateways/:id', loadComponent: () => import('./features/gateways/details/gateway-details').then((m) => m.GatewayDetails) },
      { path: 'gateways/:id/operations/:terminalId', loadComponent: () => import('./features/gateways/operations/gateway-operations').then((m) => m.GatewayOperations) },
      { path: 'gateways/:id/edit', loadComponent: () => import('./features/gateways/edit/gateway-edit').then((m) => m.GatewayEdit) },
      { path: 'gateways/:id/settlement', loadComponent: () => import('./features/gateways/settlement/gateway-settlement').then((m) => m.GatewaySettlement) },
      { path: 'transactions', loadComponent: () => import('./features/transactions/transactions').then((m) => m.Transactions) },
      { path: 'payments/new', loadComponent: () => import('./features/payment/create/payment-create').then((m) => m.PaymentCreate) },
      { path: 'settlements/reconciliation', loadComponent: () => import('./features/settlements/reconciliation').then((m) => m.Reconciliation) },
      { path: 'settlements/:id', loadComponent: () => import('./features/settlements/settlement-detail').then((m) => m.SettlementDetail) }, // detail page
      { path: 'settlements', loadComponent: () => import('./features/settlements/settlements').then((m) => m.Settlements) },
      { path: 'reports', loadComponent: () => import('./features/reports/reports').then((m) => m.Reports) },
      { path: 'settings', loadComponent: () => import('./features/settings/settings').then((m) => m.Settings) },
      { path: 'plugins', loadComponent: () => import('./features/plugins/woocommerce-plugin').then((m) => m.WoocommercePlugin) },
    ]
  },
  // Backward compatibility: redirect old /dashboard to /admin/dashboard
  { path: 'dashboard', redirectTo: 'admin/dashboard', pathMatch: 'full' },
  { path: 'merchants', redirectTo: 'admin/merchants', pathMatch: 'full' },
  { path: 'gateways', redirectTo: 'admin/gateways', pathMatch: 'full' },
  { path: 'transactions', redirectTo: 'admin/transactions', pathMatch: 'full' },
  { path: 'settlements', redirectTo: 'admin/settlements', pathMatch: 'full' },
  { path: 'reports', redirectTo: 'admin/reports', pathMatch: 'full' },
  { path: 'settings', redirectTo: 'admin/settings', pathMatch: 'full' },
  { path: 'payments/new', redirectTo: 'admin/payments/new', pathMatch: 'full' },
  { path: '**', redirectTo: '' }
];
