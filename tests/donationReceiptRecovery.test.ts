import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node runs TypeScript source with explicit extension.
import { parseRecoveredReceipt, receiptTokenFromFragment } from '../src/lib/donationReceiptRecovery.ts';
const receipt = { verified: true, testMode: false, donationId: 1, orderId: 'PGP' + 'a'.repeat(24), paymentId: 'test-reference', fullName: 'Synthetic', amount: 100, paidAt: '2026-01-01T00:00:00Z' };
test('a verified recovered receipt uses the existing PDF-compatible data without login', () => assert.equal(parseRecoveredReceipt({ verified: true, testMode: false, receipt }).amount, 100));
test('test, unverified and malformed receipts never reach download', () => {
  for (const v of [{ verified: false, testMode: false, receipt }, { verified: true, testMode: true, receipt }, { verified: true, testMode: false, receipt: { ...receipt, amount: -1 } }, { verified: true, testMode: false, receipt: { ...receipt, testMode: true } }]) assert.throws(() => parseRecoveredReceipt(v));
});
test('only one well-formed bearer token is accepted from the email fragment', () => {
  const token = 'a'.repeat(20) + '.' + 'b'.repeat(43); assert.equal(receiptTokenFromFragment('#token=' + token), token);
  for (const fragment of ['', '#token=x', '#token=' + token + '&token=' + token]) assert.throws(() => receiptTokenFromFragment(fragment));
});
