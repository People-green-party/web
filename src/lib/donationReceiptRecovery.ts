import type { DonationReceipt } from './donationReceipt';
export const RECEIPT_LINK_SESSION_KEY = 'pgp-receipt-link';
export function receiptTokenFromFragment(fragment: string): string {
  const params = new URLSearchParams(fragment.replace(/^#/, ''));
  const token = params.get('token');
  if (params.getAll('token').length !== 1 || !token || !/^[A-Za-z0-9_-]{1,900}\.[A-Za-z0-9_-]{43}$/.test(token)) throw new Error('Invalid receipt link');
  return token;
}
export function parseRecoveredReceipt(value: unknown): DonationReceipt {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid receipt');
  const result = value as Record<string, unknown>;
  const r = result.receipt as Record<string, unknown> | undefined;
  if (result.verified !== true || result.testMode !== false || !r || typeof r !== 'object' || Array.isArray(r) ||
    r.verified !== true || r.testMode !== false || !Number.isSafeInteger(r.donationId) || Number(r.donationId) < 1 ||
    typeof r.orderId !== 'string' || !/^PGP[a-f0-9]{24}$/.test(r.orderId) ||
    typeof r.paymentId !== 'string' || !r.paymentId.trim() || typeof r.fullName !== 'string' || !r.fullName.trim() ||
    !Number.isSafeInteger(r.amount) || Number(r.amount) < 1 || typeof r.paidAt !== 'string' || !Number.isFinite(Date.parse(r.paidAt))) throw new Error('Invalid receipt');
  return { donationId: Number(r.donationId), orderId: r.orderId, paymentId: r.paymentId,
    fullName: r.fullName, amount: Number(r.amount), paidAt: r.paidAt,
    ...(typeof r.pan === 'string' ? { pan: r.pan } : {}),
    ...(['peoples-green-fund', 'green-fund', 'democracy-fund'].includes(String(r.fund)) ? { fund: r.fund as DonationReceipt['fund'] } : {}) };
}
