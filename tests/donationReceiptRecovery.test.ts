import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node runs TypeScript source with explicit extension.
import { parseRecoveredReceipt, receiptTokenFromFragment } from '../src/lib/donationReceiptRecovery.ts';
// @ts-expect-error Node runs TypeScript source with explicit extension.
import { SITE_DETAILS } from '../src/lib/siteDetails.ts';
const receipt = { verified: true, testMode: false, donationId: 1, orderId: 'PGP' + 'a'.repeat(24), paymentId: 'test-reference', fullName: 'Synthetic', amount: 100, paidAt: '2026-01-01T00:00:00Z' };
test('a verified recovered receipt uses the existing PDF-compatible data without login', () => assert.equal(parseRecoveredReceipt({ verified: true, testMode: false, receipt }).amount, 100));
test('test, unverified and malformed receipts never reach download', () => {
  for (const v of [{ verified: false, testMode: false, receipt }, { verified: true, testMode: true, receipt }, { verified: true, testMode: false, receipt: { ...receipt, amount: -1 } }, { verified: true, testMode: false, receipt: { ...receipt, testMode: true } }]) assert.throws(() => parseRecoveredReceipt(v));
});
test('only one well-formed bearer token is accepted from the email fragment', () => {
  const token = 'a'.repeat(20) + '.' + 'b'.repeat(43); assert.equal(receiptTokenFromFragment('#token=' + token), token);
  for (const fragment of ['', '#token=x', '#token=' + token + '&token=' + token]) assert.throws(() => receiptTokenFromFragment(fragment));
});

test('guest and account receipts generate a downloadable PDF without SMTP', async () => {
  const { readFileSync } = await import('node:fs');
  const { runInNewContext } = await import('node:vm');
  const { default: ts } = await import('typescript');
  const { jsPDF } = await import('jspdf');
  const downloads: { name: string; pdf: string }[] = [];
  // Use the real PDF renderer. Capture the resulting bytes instead of saving to disk.
  class PdfCapture extends jsPDF {
    constructor(options: ConstructorParameters<typeof jsPDF>[0]) {
      super(options);
      Object.defineProperty(this, 'save', { value: (name: string) => {
        downloads.push({ name, pdf: this.output() });
      } });
    }
  }
  const exported = {} as { downloadDonationReceipt: (r: typeof receipt) => void };
  const source = readFileSync(new URL('../src/lib/donationReceipt.ts', import.meta.url), 'utf8');
  runInNewContext(ts.transpileModule(source, { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
  } }).outputText, { exports: exported, require: (module: string) => {
    if (module === 'jspdf') return { jsPDF: PdfCapture };
    if (module === './donationReceiptLogo.json') {
      return { default: JSON.parse(readFileSync(new URL('../src/lib/donationReceiptLogo.json', import.meta.url), 'utf8')) };
    }
    assert.equal(module, './siteDetails');
    return { SITE_DETAILS };
  } });
  exported.downloadDonationReceipt(receipt);
  const member = parseRecoveredReceipt({ verified: true, testMode: false, receipt });
  exported.downloadDonationReceipt({ ...receipt, ...member });
  assert.equal(downloads.length, 2);
  for (const file of downloads) {
    assert.equal(file.name, 'PGP-donation-receipt-1.pdf');
    assert.match(file.pdf, /^%PDF-/);
    assert.match(file.pdf, /Donation Receipt/);
    assert.match(file.pdf, /INR 100/);
    assert.match(file.pdf, /PGP-1/);
    assert.match(file.pdf, /\/Subtype \/Image/);
    assert.ok(file.pdf.includes('(Ham Badlenge Bhawan, 02 Mission Compound, Ajmer Puliya, Jaipur, Rajasthan)'));
    assert.ok(file.pdf.includes('+91 9521627701  |  partypeoplesgreen@gmail.com'));
  }
});
