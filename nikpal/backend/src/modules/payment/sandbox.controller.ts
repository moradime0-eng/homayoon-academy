import { Request, Response } from 'express';
import { getConfig } from '../../platform/config/config';
import { paymentService } from './payment.service';

/**
 * Sandbox controller — renders HTML pages for the dummy bank flow.
 * The developer can simulate SUCCESS, FAILED, or CANCELED outcomes.
 */
export class SandboxController {
  /**
   * Shows the payment page where the developer can choose outcome.
   * GET /sandbox/pay?authority=...&amount=...
   */
  async showPayPage(req: Request, res: Response): Promise<void> {
    const authority = String(req.query.authority ?? '');
    const amount = String(req.query.amount ?? '0');

    const html = `<!DOCTYPE html>
<html dir="rtl" lang="fa">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>پرداخت آزمایشی - درگاه بانک</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Tahoma, sans-serif; background: #f0f4f8; display: flex; justify-content: center; align-items: center; min-height: 100vh; direction: rtl; }
    .card { background: white; border-radius: 16px; padding: 32px; box-shadow: 0 4px 24px rgba(0,0,0,0.1); max-width: 400px; width: 100%; text-align: center; }
    .bank-header { background: linear-gradient(135deg, #1a237e, #283593); color: white; padding: 24px; border-radius: 12px; margin-bottom: 24px; }
    .bank-header h1 { font-size: 1.2rem; margin-bottom: 8px; }
    .bank-header .amount { font-size: 1.8rem; font-weight: 700; }
    .info-row { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #eee; }
    .info-row:last-child { border-bottom: none; }
    .info-label { color: #666; font-size: 0.9rem; }
    .info-value { font-weight: 600; color: #333; font-size: 0.9rem; }
    .actions { display: flex; flex-direction: column; gap: 12px; margin-top: 24px; }
    .btn { padding: 14px 24px; border: none; border-radius: 10px; font-size: 1rem; font-weight: 600; cursor: pointer; transition: all 0.2s; }
    .btn:hover { transform: translateY(-1px); }
    .btn-success { background: #00c853; color: white; }
    .btn-success:hover { background: #00b848; }
    .btn-failed { background: #ff5252; color: white; }
    .btn-failed:hover { background: #e04848; }
    .btn-cancel { background: #9e9e9e; color: white; }
    .btn-cancel:hover { background: #8a8a8a; }
    .sandbox-badge { background: #ff9800; color: white; padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 600; display: inline-block; margin-bottom: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="bank-header">
      <span class="sandbox-badge">محیط آزمایشی</span>
      <h1>درگاه پرداخت بانک</h1>
      <div class="amount">${Number(amount).toLocaleString('fa-IR')} ریال</div>
    </div>
    <div class="info-row">
      <span class="info-label">شناسه پرداخت</span>
      <span class="info-value">${authority}</span>
    </div>
    <div class="info-row">
      <span class="info-label">مبلغ</span>
      <span class="info-value">${Number(amount).toLocaleString('fa-IR')} ریال</span>
    </div>
    <div class="actions">
      <form method="GET" action="/sandbox/callback" style="display:contents">
        <input type="hidden" name="Authority" value="${authority}" />
        <input type="hidden" name="Status" value="OK" />
        <button class="btn btn-success" type="submit">پرداخت موفق</button>
      </form>
      <form method="GET" action="/sandbox/callback" style="display:contents">
        <input type="hidden" name="Authority" value="${authority}" />
        <input type="hidden" name="Status" value="NOK" />
        <button class="btn btn-failed" type="submit">پرداخت ناموفق</button>
      </form>
      <form method="GET" action="/sandbox/callback" style="display:contents">
        <input type="hidden" name="Authority" value="${authority}" />
        <input type="hidden" name="Status" value="Cancel" />
        <button class="btn btn-cancel" type="submit">انصراف</button>
      </form>
    </div>
  </div>
</body>
</html>`;
    res.send(html);
  }

  /**
   * Handles sandbox callback — processes the payment then shows the result page.
   */
  async handleCallback(req: Request, res: Response): Promise<void> {
    const authority = String(req.query.Authority ?? '');
    const status = String(req.query.Status ?? 'NOK');

    if (status === 'OK') {
      // Generate a fake reference number for the dummy gateway
      const fakeRef = `DUMMY-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

      // 1. Process callback — sets status to SUCCESS with referenceNumber and paidAt
      await paymentService.handleCallback({ authority, status: 'OK', referenceNumber: fakeRef });

      // 2. Verify payment — sets status to VERIFIED
      await paymentService.verifyPayment(authority);
    } else {
      await paymentService.handleCallback({ authority, status });
    }

    // Fetch the updated transaction to show full details
    const txn = await paymentService.getByAuthority(authority);

    // Render the result page directly (avoids cross-origin redirect issues with helmet COOP headers)
    const cfg = getConfig();
    const frontendOrigin = cfg.server.corsOrigin || 'http://localhost:4200';
    const resultStatus = status === 'OK' ? 'success' : status === 'Cancel' ? 'canceled' : 'failed';
    this.renderResultPage(res, txn, resultStatus, frontendOrigin);
  }

  /**
   * Renders the professional payment result page as server-side HTML.
   */
  private renderResultPage(res: Response, txn: any, resultStatus: 'success' | 'failed' | 'canceled', frontendOrigin: string): void {
    const statusConfig = {
      success: { icon: '✓', title: 'پرداخت موفق', message: 'تراکنش شما با موفقیت تایید و ثبت شد.', color: '#00c853', bg: 'linear-gradient(135deg, #e8f5e9, #f1f8e9)', titleColor: '#2e7d32' },
      failed: { icon: '✕', title: 'پرداخت ناموفق', message: 'پرداخت با خطا مواجه شد.', color: '#ff5252', bg: 'linear-gradient(135deg, #fce4ec, #fff3e0)', titleColor: '#c62828' },
      canceled: { icon: '⛔', title: 'پرداخت لغو شد', message: 'شما از پرداخت انصراف دادید.', color: '#9e9e9e', bg: 'linear-gradient(135deg, #eceff1, #f5f5f5)', titleColor: '#616161' },
    }[resultStatus];

    const authority = txn?.authority ?? '';
    const refNumber = txn?.referenceNumber ?? '—';
    const amount = txn?.amount ?? 0;
    const gatewayId = txn?.gatewayId ?? '—';
    const paidAt = txn?.paidAt ? new Date(txn.paidAt).toLocaleString('fa-IR') : '—';

    const html = `<!DOCTYPE html>
<html dir="rtl" lang="fa">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${statusConfig.title}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Tahoma, sans-serif; background: #f0f4f8; display: flex; justify-content: center; align-items: center; min-height: 100vh; direction: rtl; }
    .result-container { max-width: 520px; width: 100%; padding: 24px; }
    .result-card { background: white; border-radius: 20px; box-shadow: 0 8px 40px rgba(0,0,0,0.08); overflow: hidden; }
    .card-header { padding: 40px 32px 32px; text-align: center; background: ${statusConfig.bg}; }
    .status-icon { width: 80px; height: 80px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; font-size: 40px; background: ${statusConfig.color}; color: white; }
    .status-title { font-size: 1.6rem; font-weight: 800; margin-bottom: 8px; color: ${statusConfig.titleColor}; }
    .status-subtitle { color: #64748b; font-size: 0.95rem; }
    .card-body { padding: 24px 32px; }
    .info-grid { display: flex; flex-direction: column; gap: 16px; }
    .info-row { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px; background: #f8fafc; border-radius: 12px; border: 1px solid #e8ecf1; }
    .info-label { font-size: 0.8rem; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em; }
    .info-value { font-size: 0.95rem; font-weight: 700; color: #0f172a; text-align: left; direction: ltr; word-break: break-all; }
    .info-value.amount { color: #00a86b; font-size: 1.1rem; }
    .info-value.status-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 20px; font-size: 0.8rem; direction: rtl; background: ${statusConfig.bg}; color: ${statusConfig.titleColor}; }
    .card-actions { display: flex; gap: 12px; padding: 20px 32px 28px; justify-content: center; }
    .btn { padding: 12px 28px; border: none; border-radius: 10px; font-size: 0.95rem; font-weight: 600; cursor: pointer; transition: all 0.2s; display: inline-flex; align-items: center; gap: 8px; }
    .btn:hover { transform: translateY(-1px); }
    .btn-primary { background: #1a237e; color: white; }
    .btn-primary:hover { background: #283593; }
    .btn-secondary { background: #f1f5f9; color: #475569; border: 1px solid #e2e8f0; }
    .btn-secondary:hover { background: #e2e8f0; }
    .refund-note { text-align: center; color: #94a3b8; font-size: 0.8rem; padding: 0 32px 24px; }
    .sandbox-badge { display: inline-block; background: #ff9800; color: white; padding: 4px 14px; border-radius: 20px; font-size: 0.75rem; font-weight: 600; margin-bottom: 16px; }
  </style>
</head>
<body>
  <div class="result-container">
    <div class="result-card">
      <div class="card-header">
        <span class="sandbox-badge">محیط آزمایشی</span>
        <div class="status-icon">${statusConfig.icon}</div>
        <h1 class="status-title">${statusConfig.title}</h1>
        <p class="status-subtitle">${statusConfig.message}</p>
      </div>

      <div class="card-body">
        <div class="info-grid">
          <div class="info-row">
            <span class="info-label">شناسه پرداخت</span>
            <span class="info-value">${authority}</span>
          </div>
          <div class="info-row">
            <span class="info-label">شماره مرجع</span>
            <span class="info-value">${refNumber}</span>
          </div>
          <div class="info-row">
            <span class="info-label">مبلغ</span>
            <span class="info-value amount">${amount.toLocaleString('fa-IR')} ریال</span>
          </div>
          <div class="info-row">
            <span class="info-label">درگاه</span>
            <span class="info-value">${gatewayId}</span>
          </div>
          <div class="info-row">
            <span class="info-label">وضعیت تراکنش</span>
            <span class="info-value status-badge">${statusConfig.icon} ${statusConfig.title}</span>
          </div>
          ${txn?.paidAt ? `
          <div class="info-row">
            <span class="info-label">تاریخ پرداخت</span>
            <span class="info-value">${paidAt}</span>
          </div>` : ''}
        </div>
      </div>

      <div class="card-actions">
        <button class="btn btn-primary" onclick="window.location.href='${frontendOrigin}/transactions'">بازگشت</button>
        <button class="btn btn-secondary" disabled>دانلود رسید</button>
      </div>

      <p class="refund-note">رسید پرداخت شما ذخیره شده و قابل پیگیری است.</p>
    </div>
  </div>
</body>
</html>`;
    res.send(html);
  }
}

export const sandboxController = new SandboxController();
