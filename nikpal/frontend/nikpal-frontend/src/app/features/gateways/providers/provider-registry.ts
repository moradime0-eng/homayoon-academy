import { GatewayProvider, PaymentMethod } from '../gateway.models';

// Provider model — adding a new PSP/bank requires only appending to this registry.
// UI logic never hardcodes providers; it reads from PROVIDERS and looks up by code.
export const PROVIDERS: GatewayProvider[] = [
  {
    code: 'parsian',
    name: 'Parsian Bank',
    displayName: 'Parsian',
    type: 'bank',
    logoColor: '#0a4d8c',
    logoTextColor: '#ffffff',
    supportedMethods: ['card', 'card_to_card', 'installment'],
    supportedCurrencies: ['IRR', 'IRT'],
    defaultApiEndpoint: 'https://pec.shaparak.ir/NewIPG/',
    defaultVerifyEndpoint: 'https://pec.shaparak.ir/NewIPG/Verify',
    defaultRefundEndpoint: 'https://pec.shaparak.ir/NewIPG/Refund'
  },
  {
    code: 'mellat',
    name: 'Bank Mellat',
    displayName: 'Mellat',
    type: 'bank',
    logoColor: '#1b6b3a',
    logoTextColor: '#ffffff',
    supportedMethods: ['card', 'card_to_card'],
    supportedCurrencies: ['IRR', 'IRT'],
    defaultApiEndpoint: 'https://bpm.shaparak.ir/pgwchannel/startpay.svc',
    defaultVerifyEndpoint: 'https://bpm.shaparak.ir/pgwchannel/confirm.svc',
    defaultRefundEndpoint: 'https://bpm.shaparak.ir/pgwchannel/refund.svc'
  },
  {
    code: 'saman',
    name: 'Saman Bank',
    displayName: 'Saman',
    type: 'bank',
    logoColor: '#0e7490',
    logoTextColor: '#ffffff',
    supportedMethods: ['card', 'card_to_card', 'iban'],
    supportedCurrencies: ['IRR', 'IRT'],
    defaultApiEndpoint: 'https://sep.shaparak.ir/OnlinePG/OnlinePG',
    defaultVerifyEndpoint: 'https://sep.shaparak.ir/OnlinePG/Verify',
    defaultRefundEndpoint: 'https://sep.shaparak.ir/OnlinePG/Refund'
  },
  {
    code: 'pasargad',
    name: 'Pasargad Bank',
    displayName: 'Pasargad',
    type: 'bank',
    logoColor: '#7c2d12',
    logoTextColor: '#ffffff',
    supportedMethods: ['card', 'iban', 'wallet'],
    supportedCurrencies: ['IRR', 'IRT'],
    defaultApiEndpoint: 'https://pep.shaparak.ir/',
    defaultVerifyEndpoint: 'https://pep.shaparak.ir/Verify',
    defaultRefundEndpoint: 'https://pep.shaparak.ir/Refund'
  },
  {
    code: 'sep',
    name: 'Saman Electronic Payment (SEP)',
    displayName: 'SEP',
    type: 'psp',
    logoColor: '#0369a1',
    logoTextColor: '#ffffff',
    supportedMethods: ['card', 'card_to_card', 'qr'],
    supportedCurrencies: ['IRR', 'IRT'],
    defaultApiEndpoint: 'https://sep.shaparak.ir/OnlinePG/OnlinePG',
    defaultVerifyEndpoint: 'https://sep.shaparak.ir/OnlinePG/Verify',
    defaultRefundEndpoint: 'https://sep.shaparak.ir/OnlinePG/Refund'
  },
  {
    code: 'asan_pardakht',
    name: 'Asan Pardakht (AP)',
    displayName: 'Asan Pardakht',
    type: 'psp',
    logoColor: '#9333ea',
    logoTextColor: '#ffffff',
    supportedMethods: ['card', 'wallet', 'qr'],
    supportedCurrencies: ['IRR', 'IRT'],
    defaultApiEndpoint: 'https://asan.shaparak.ir',
    defaultVerifyEndpoint: 'https://asan.shaparak.ir/verify',
    defaultRefundEndpoint: 'https://asan.shaparak.ir/refund'
  },
  {
    code: 'beh_pardakht',
    name: 'Beh Pardakht Mellat',
    displayName: 'Beh Pardakht',
    type: 'psp',
    logoColor: '#15803d',
    logoTextColor: '#ffffff',
    supportedMethods: ['card', 'card_to_card', 'qr'],
    supportedCurrencies: ['IRR', 'IRT'],
    defaultApiEndpoint: 'https://www.behpardakht.com',
    defaultVerifyEndpoint: 'https://www.behpardakht.com/verify',
    defaultRefundEndpoint: 'https://www.behpardakht.com/refund'
  },
  {
    code: 'iran_kish',
    name: 'Iran Kish',
    displayName: 'Iran Kish',
    type: 'psp',
    logoColor: '#b91c1c',
    logoTextColor: '#ffffff',
    supportedMethods: ['card', 'card_to_card', 'qr', 'wallet'],
    supportedCurrencies: ['IRR', 'IRT'],
    defaultApiEndpoint: 'https://ikc.shaparak.ir',
    defaultVerifyEndpoint: 'https://ikc.shaparak.ir/verify',
    defaultRefundEndpoint: 'https://ikc.shaparak.ir/refund'
  },
  {
    code: 'fanava',
    name: 'Fanava',
    displayName: 'Fanava',
    type: 'aggregator',
    logoColor: '#0f766e',
    logoTextColor: '#ffffff',
    supportedMethods: ['card', 'iban', 'qr'],
    supportedCurrencies: ['IRR', 'IRT'],
    defaultApiEndpoint: 'https://pg.fanava.com',
    defaultVerifyEndpoint: 'https://pg.fanava.com/verify',
    defaultRefundEndpoint: 'https://pg.fanava.com/refund'
  },
  {
    code: 'zarinpal',
    name: 'ZarinPal',
    displayName: 'ZarinPal',
    type: 'wallet',
    logoColor: '#e11d48',
    logoTextColor: '#ffffff',
    supportedMethods: ['card', 'wallet', 'qr', 'direct_debit'],
    supportedCurrencies: ['IRR', 'IRT'],
    defaultApiEndpoint: 'https://api.zarinpal.com/pg/v4/payment/request.json',
    defaultVerifyEndpoint: 'https://api.zarinpal.com/pg/v4/payment/verify.json',
    defaultRefundEndpoint: 'https://api.zarinpal.com/pg/v4/payment/refund.json'
  },
  {
    code: 'idpay',
    name: 'IDPay',
    displayName: 'IDPay',
    type: 'psp',
    logoColor: '#2563eb',
    logoTextColor: '#ffffff',
    supportedMethods: ['card', 'wallet', 'qr'],
    supportedCurrencies: ['IRR', 'IRT'],
    defaultApiEndpoint: 'https://api.idpay.ir/v1.1/payment',
    defaultVerifyEndpoint: 'https://api.idpay.ir/v1.1/payment/verify',
    defaultRefundEndpoint: 'https://api.idpay.ir/v1.1/payment/refund'
  },
  {
    code: 'nextpay',
    name: 'NextPay',
    displayName: 'NextPay',
    type: 'psp',
    logoColor: '#4f46e5',
    logoTextColor: '#ffffff',
    supportedMethods: ['card', 'qr'],
    supportedCurrencies: ['IRR', 'IRT'],
    defaultApiEndpoint: 'https://nextpay.org/nx/gateway',
    defaultVerifyEndpoint: 'https://nextpay.org/nx/verify',
    defaultRefundEndpoint: 'https://nextpay.org/nx/refund'
  },
  {
    code: 'pay_ir',
    name: 'Pay.ir',
    displayName: 'Pay.ir',
    type: 'psp',
    logoColor: '#0891b2',
    logoTextColor: '#ffffff',
    supportedMethods: ['card', 'qr'],
    supportedCurrencies: ['IRR', 'IRT'],
    defaultApiEndpoint: 'https://pay.ir/pg',
    defaultVerifyEndpoint: 'https://pay.ir/pg/verify',
    defaultRefundEndpoint: 'https://pay.ir/pg/refund'
  }
];

export const PROVIDER_MAP: Record<string, GatewayProvider> = PROVIDERS.reduce(
  (acc, p) => {
    acc[p.code] = p;
    return acc;
  },
  {} as Record<string, GatewayProvider>
);

export function getProvider(code: string): GatewayProvider | undefined {
  return PROVIDER_MAP[code];
}

export function providerDisplayName(code: string): string {
  return PROVIDER_MAP[code]?.displayName ?? code;
}

export const ALL_PAYMENT_METHODS: PaymentMethod[] = [
  'card',
  'card_to_card',
  'iban',
  'wallet',
  'qr',
  'installment',
  'direct_debit'
];

export const SUPPORTED_CURRENCIES = ['IRR', 'IRT', 'USD', 'EUR'];
