import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

// @ts-expect-error Node runs the TypeScript source directly with its explicit extension.
import { beginUnresolvedDonationAttempt, canInitiateDonationPayment, clearUnresolvedDonationAttempt, donationAmountErrorMessage, getDonationPaymentAttempt, parseDonationPaymentConfig, paymentInitiationUncertainMessage, readUnresolvedDonationAttempt, UNRESOLVED_DONATION_STORAGE_KEY, updateUnresolvedDonationAttempt, validateDonationPaymentAmount, type DonationPaymentConfig } from '../src/lib/donationPayment.ts';
// @ts-expect-error Node runs the TypeScript source directly with its explicit extension.
import { isAllowedCcavenueAction, isVerifiedCcavenueTerminalStatus, parseCcavenueOrder, parseCcavenueResultFragment, parseCcavenueStatus, readCcavenueResultReference, saveCcavenueResultReference, submitCcavenueCheckout } from '../src/lib/ccavenueCheckout.ts';
// @ts-expect-error Node runs the TypeScript source directly with its explicit extension.
import { dedicationFromVerifiedReceipt } from '../src/lib/donationDedication.ts';

const availableConfig: DonationPaymentConfig = {
  enabled: true,
  provider: 'ccavenue',
  environment: 'test',
  limitsConfirmed: true,
  minAmount: 100,
  maxAmount: 10_000,
  reason: null,
};

test('parses the public configuration including disabled and unconfirmed states', () => {
  assert.deepEqual(parseDonationPaymentConfig(availableConfig), availableConfig);

  const disabled: DonationPaymentConfig = {
    enabled: false,
    provider: null,
    environment: 'production',
    limitsConfirmed: false,
    minAmount: null,
    maxAmount: null,
    reason: 'disabled',
  };
  assert.deepEqual(parseDonationPaymentConfig(disabled), disabled);

  for (const reason of [
    'limits_unconfirmed',
    'configuration_missing',
    'hosted_checkout_approval_required',
    'integration_unavailable',
  ] as const) {
    const config: DonationPaymentConfig = { ...disabled, provider: 'ccavenue', reason };
    assert.deepEqual(parseDonationPaymentConfig(config), config);
  }

  const singleAmount = { ...availableConfig, maxAmount: availableConfig.minAmount };
  assert.deepEqual(parseDonationPaymentConfig(singleAmount), singleAmount);
});

test('rejects missing configuration fields and non-object responses', () => {
  for (const value of [undefined, null, false, 0, '', [], [availableConfig]]) {
    assert.throws(() => parseDonationPaymentConfig(value), `accepted ${String(value)}`);
  }

  for (const field of Object.keys(availableConfig)) {
    const incomplete: Record<string, unknown> = { ...availableConfig };
    delete incomplete[field];
    assert.throws(() => parseDonationPaymentConfig(incomplete), `accepted missing ${field}`);
  }
});

test('rejects wrong field types and unknown configuration enum values', () => {
  const malformedFields: [string, unknown][] = [
    ['enabled', 'true'],
    ['enabled', 1],
    ['enabled', null],
    ['provider', 'unknown-provider'],
    ['provider', true],
    ['environment', 'staging'],
    ['environment', null],
    ['limitsConfirmed', 'true'],
    ['limitsConfirmed', 1],
    ['limitsConfirmed', null],
    ['reason', 'unknown_reason'],
    ['reason', false],
    ['minAmount', '100'],
    ['maxAmount', '10000'],
    ['minAmount', false],
    ['maxAmount', {}],
  ];

  for (const [field, value] of malformedFields) {
    assert.throws(
      () => parseDonationPaymentConfig({ ...availableConfig, [field]: value }),
      `accepted malformed ${field}: ${String(value)}`,
    );
  }
});

test('requires positive safe integer limits in ascending order when supplied', () => {
  for (const field of ['minAmount', 'maxAmount']) {
    for (const value of [0, -1, 1.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      assert.throws(
        () => parseDonationPaymentConfig({ ...availableConfig, [field]: value }),
        `accepted invalid ${field}: ${value}`,
      );
    }
  }

  assert.throws(() => parseDonationPaymentConfig({ ...availableConfig, minAmount: 10_001 }));
});

test('opens checkout only for an enabled supported provider with confirmed limits', () => {
  assert.equal(canInitiateDonationPayment(availableConfig), true);
  assert.equal(canInitiateDonationPayment({ ...availableConfig, environment: 'production' }), true);
  assert.equal(canInitiateDonationPayment({ ...availableConfig, maxAmount: null }), true);
  assert.equal(canInitiateDonationPayment({ ...availableConfig, provider: 'ccavenue' }), true);
  assert.equal(canInitiateDonationPayment(null), false);

  const closedConfigs: DonationPaymentConfig[] = [
    { ...availableConfig, enabled: false },
    { ...availableConfig, provider: null },
    { ...availableConfig, provider: 'ccavenue', limitsConfirmed: false },
    { ...availableConfig, limitsConfirmed: false },
    { ...availableConfig, limitsConfirmed: false, maxAmount: null },
    { ...availableConfig, minAmount: null },
    { ...availableConfig, minAmount: 0 },
    { ...availableConfig, maxAmount: Number.MAX_SAFE_INTEGER + 1 },
    { ...availableConfig, minAmount: 10_001 },
    ...(['disabled', 'limits_unconfirmed', 'configuration_missing', 'hosted_checkout_approval_required', 'integration_unavailable'] as const)
      .map((reason) => ({ ...availableConfig, reason })),
  ];

  for (const config of closedConfigs) {
    assert.equal(canInitiateDonationPayment(config), false, JSON.stringify(config));
    assert.equal(validateDonationPaymentAmount(500, config), 'unavailable', JSON.stringify(config));
  }
});

test('validates inclusive amount boundaries and rejects non-integer amounts', () => {
  assert.equal(validateDonationPaymentAmount(99, availableConfig), 'below_minimum');
  assert.equal(validateDonationPaymentAmount(100, availableConfig), null);
  assert.equal(validateDonationPaymentAmount(500, availableConfig), null);
  assert.equal(validateDonationPaymentAmount(10_000, availableConfig), null);
  assert.equal(validateDonationPaymentAmount(10_001, availableConfig), 'above_maximum');

  for (const amount of [1.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(validateDonationPaymentAmount(amount, availableConfig), 'invalid', String(amount));
  }

  const singleAmount = { ...availableConfig, minAmount: 500, maxAmount: 500 };
  assert.equal(validateDonationPaymentAmount(499, singleAmount), 'below_minimum');
  assert.equal(validateDonationPaymentAmount(500, singleAmount), null);
  assert.equal(validateDonationPaymentAmount(501, singleAmount), 'above_maximum');
});

test('allows explicitly confirmed uncapped donations within the technical storage ceiling', () => {
  const uncapped: DonationPaymentConfig = { ...availableConfig, maxAmount: null };
  assert.deepEqual(parseDonationPaymentConfig(uncapped), uncapped);
  assert.equal(canInitiateDonationPayment(uncapped), true);
  assert.equal(validateDonationPaymentAmount(99, uncapped), 'below_minimum');
  assert.equal(validateDonationPaymentAmount(100, uncapped), null);
  assert.equal(validateDonationPaymentAmount(10_001, uncapped), null);
  assert.equal(validateDonationPaymentAmount(2_147_483_647, uncapped), null);
  assert.equal(validateDonationPaymentAmount(2_147_483_648, uncapped), 'above_storage_limit');
});

test('reports unavailable before checking the amount when configuration is absent or closed', () => {
  for (const amount of [500, 0, 1.5, NaN]) {
    assert.equal(validateDonationPaymentAmount(amount, null), 'unavailable');
    assert.equal(validateDonationPaymentAmount(amount, { ...availableConfig, enabled: false }), 'unavailable');
  }
});

const donorPayload = {
  fullName: 'Example Donor',
  phone: '9999999999',
  pan: 'ABCDE1234F',
  address: '123 Example Street',
  amount: 500,
  fund: 'green-fund',
  plantCount: 1,
  dedicationOccasion: 'Birthday',
  dedicationName: 'Example Honoree',
  publicConsent: false,
};

test('reuses the same attempt and key when retrying an unchanged donor payload', () => {
  const first = getDonationPaymentAttempt(donorPayload, null);
  const retry = getDonationPaymentAttempt({ ...donorPayload }, first);

  assert.equal(first.payload, JSON.stringify(donorPayload));
  assert.strictEqual(retry, first);
  assert.equal(retry.key, first.key);
  assert.strictEqual(getDonationPaymentAttempt({ ...donorPayload, omitted: undefined }, retry), first);
});

test('creates a new attempt after an amount, fund, or dedication edit', () => {
  const original = getDonationPaymentAttempt(donorPayload, null);
  const edits: Record<string, unknown>[] = [
    { amount: 1_000 },
    { fund: 'general-fund' },
    { dedicationName: 'Another Honoree' },
    { dedicationOccasion: 'Anniversary' },
    { plantCount: 2 },
    { publicConsent: true },
  ];

  for (const edit of edits) {
    const updatedPayload = { ...donorPayload, ...edit };
    const updated = getDonationPaymentAttempt(updatedPayload, original);

    assert.notStrictEqual(updated, original);
    assert.notEqual(updated.key, original.key);
    assert.equal(updated.payload, JSON.stringify(updatedPayload));
    assert.strictEqual(getDonationPaymentAttempt({ ...updatedPayload }, updated), updated);
  }

  assert.equal(original.payload, JSON.stringify(donorPayload));
});

test('uses an opaque UUID key without donor details and creates fresh keys for new attempts', () => {
  const first = getDonationPaymentAttempt(donorPayload, null);
  const separateAttempt = getDonationPaymentAttempt(donorPayload, null);

  assert.notEqual(separateAttempt.key, first.key);
  for (const attempt of [first, separateAttempt]) {
    assert.match(attempt.key, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    for (const donorDetail of [donorPayload.fullName, donorPayload.phone, donorPayload.pan, donorPayload.address, donorPayload.dedicationName]) {
      assert.equal(attempt.key.includes(donorDetail), false);
    }
  }
});

const ccavenueReference = { orderId: 'PGP0123456789abcdef01234567', token: 'a2345678-1234-4234-9234-123456789abc' };
const ccavenueOrder = {
  donationId: 42,
  orderId: ccavenueReference.orderId,
  statusToken: ccavenueReference.token,
  environment: 'test' as const,
  checkout: {
    action: 'https://test.ccavenue.com/gTransaction.do?command=initiateTransaction',
    method: 'POST' as const,
    fields: { encRequest: 'ab'.repeat(40), access_code: 'mock-access-code' },
  },
};

test('CCA checkout allows only exact official AES256 actions for the selected environment', () => {
  assert.equal(isAllowedCcavenueAction(ccavenueOrder.checkout.action, 'test'), true);
  assert.equal(isAllowedCcavenueAction('https://secure.ccavenue.com/gTransaction.do?command=initiateTransaction', 'production'), true);
  for (const action of [
    ccavenueOrder.checkout.action,
    'https://test.ccavenue.com/transaction.do?command=initiateTransaction',
    'https://secure.ccavenue.com/transaction.do?command=initiateTransaction',
    'http://secure.ccavenue.com/gTransaction.do?command=initiateTransaction',
    'https://secure.ccavenue.com.evil.example/gTransaction.do?command=initiateTransaction',
    'https://user@secure.ccavenue.com/gTransaction.do?command=initiateTransaction',
    'https://secure.ccavenue.com:444/gTransaction.do?command=initiateTransaction',
    'https://secure.ccavenue.com/gTransaction.do?command=initiateTransaction&next=https://example.com',
    'https://secure.ccavenue.com/gTransaction.do?command=initiateTransaction#extra',
    'javascript:alert(1)',
    '/gTransaction.do?command=initiateTransaction',
  ]) assert.equal(isAllowedCcavenueAction(action, 'production'), false, action);
  assert.equal(isAllowedCcavenueAction('https://secure.ccavenue.com/gTransaction.do?command=initiateTransaction', 'test'), false);
});

test('CCA order response is bound to environment, opaque token, and exactly two form fields', () => {
  assert.deepEqual(parseCcavenueOrder(ccavenueOrder, 'test', ccavenueReference.token), ccavenueOrder);
  const malformed = [
    { ...ccavenueOrder, donationId: 0 },
    { ...ccavenueOrder, orderId: 'evil-order' },
    { ...ccavenueOrder, environment: 'production' },
    { ...ccavenueOrder, statusToken: crypto.randomUUID() },
    { ...ccavenueOrder, checkout: { ...ccavenueOrder.checkout, method: 'GET' } },
    { ...ccavenueOrder, checkout: { ...ccavenueOrder.checkout, action: 'https://example.com' } },
    { ...ccavenueOrder, checkout: { ...ccavenueOrder.checkout, fields: { ...ccavenueOrder.checkout.fields, merchant_id: 'forbidden' } } },
    { ...ccavenueOrder, checkout: { ...ccavenueOrder.checkout, fields: { ...ccavenueOrder.checkout.fields, working_key: 'forbidden' } } },
    { ...ccavenueOrder, checkout: { ...ccavenueOrder.checkout, fields: { ...ccavenueOrder.checkout.fields, fullName: 'Donor' } } },
    { ...ccavenueOrder, checkout: { ...ccavenueOrder.checkout, fields: { ...ccavenueOrder.checkout.fields, encRequest: '' } } },
    { ...ccavenueOrder, checkout: { ...ccavenueOrder.checkout, fields: { ...ccavenueOrder.checkout.fields, encRequest: 'ab'.repeat(27) } } },
    { ...ccavenueOrder, checkout: { ...ccavenueOrder.checkout, fields: { ...ccavenueOrder.checkout.fields, encRequest: 'ab'.repeat(28) + 'a' } } },
    { ...ccavenueOrder, checkout: { ...ccavenueOrder.checkout, fields: { ...ccavenueOrder.checkout.fields, encRequest: 'x'.repeat(80) } } },
    { ...ccavenueOrder, checkout: { ...ccavenueOrder.checkout, fields: { ...ccavenueOrder.checkout.fields, encRequest: 'ab'.repeat(32769) } } },
  ];
  for (const value of malformed) assert.throws(() => parseCcavenueOrder(value, 'test', ccavenueReference.token));
});

test('CCA browser form posts only encrypted request and authorized access code without HTML injection', () => {
  const inputs: { type?: string; name?: string; value?: string }[] = [];
  let attached = false;
  let submitted = false;
  let removed = false;
  const form = {
    method: '', action: '', target: '', acceptCharset: '', hidden: false,
    appendChild: (input: typeof inputs[number]) => inputs.push(input),
    submit: () => { assert.equal(attached, true); submitted = true; },
    remove: () => { removed = true; },
  };
  const document = {
    createElement: (name: string) => name === 'form' ? form : {},
    body: { appendChild: () => { attached = true; } },
  } as unknown as Document;
  submitCcavenueCheckout(ccavenueOrder, document);
  assert.equal(form.method, 'POST');
  assert.equal(form.action, ccavenueOrder.checkout.action);
  assert.equal(form.target, '_self');
  assert.equal(submitted, true);
  assert.equal(removed, true);
  assert.deepEqual(inputs, [
    { type: 'hidden', name: 'encRequest', value: 'ab'.repeat(40) },
    { type: 'hidden', name: 'access_code', value: 'mock-access-code' },
  ]);
});

test('CCA redirect parser accepts references only and never treats URL success as proof', () => {
  const fragment = `#orderId=${ccavenueReference.orderId}&token=${ccavenueReference.token}&status=successful&verified=true`;
  assert.deepEqual(parseCcavenueResultFragment(fragment), ccavenueReference);
  for (const invalid of [
    '#status=successful',
    `#orderId=${ccavenueReference.orderId}&token=not-a-token`,
    `${fragment}&token=${ccavenueReference.token}`,
    `${fragment}&orderId=${ccavenueReference.orderId}`,
    `#orderId=evil&token=${ccavenueReference.token}`,
  ]) assert.throws(() => parseCcavenueResultFragment(invalid));
});

test('CCA result reference storage contains only opaque order and token, without donor details', () => {
  const storage = memoryStorage();
  saveCcavenueResultReference(storage, { ...ccavenueReference, ...donorPayload } as typeof ccavenueReference);
  assert.deepEqual(readCcavenueResultReference(storage), ccavenueReference);
});

const ccavenueReceipt = {
  donationId: 42, orderId: ccavenueReference.orderId, paymentId: '123456789012',
  fullName: 'Example Donor', amount: 3000, paidAt: '2026-10-30T10:00:00.000Z', receiptToken: 'a'.repeat(64),
  fund: 'green-fund', plantCount: 2, dedicationName: 'Example Honoree', dedicationOccasion: 'Birthday', publicConsent: false,
};

test('CCA verified live success returns only the complete server-bound receipt and structured metadata', () => {
  const result = parseCcavenueStatus({ orderId: ccavenueReference.orderId, status: 'successful', verified: true, testMode: false, receipt: ccavenueReceipt }, ccavenueReference);
  assert.equal(isVerifiedCcavenueTerminalStatus(result), true);
  assert.deepEqual(result.receipt, ccavenueReceipt);
  for (const receipt of [
    { ...ccavenueReceipt, orderId: 'PGP0' },
    { ...ccavenueReceipt, donationId: 0 },
    { ...ccavenueReceipt, amount: 1.5 },
    { ...ccavenueReceipt, receiptToken: undefined },
    { ...ccavenueReceipt, paidAt: 'invalid' },
  ]) assert.throws(() => parseCcavenueStatus({ orderId: ccavenueReference.orderId, status: 'successful', verified: true, testMode: false, receipt }, ccavenueReference));
});

test('dedication certificates use complete verified server metadata without form fallbacks', () => {
  const receipt = { ...ccavenueReceipt, fund: 'green-fund' as const };
  assert.deepEqual(dedicationFromVerifiedReceipt(receipt), {
    donationId: 42, paymentId: ccavenueReceipt.paymentId, donorName: 'Example Donor',
    dedicatedName: 'Example Honoree', occasion: 'Birthday', plantCount: 2, paidAt: ccavenueReceipt.paidAt,
  });
  assert.equal(dedicationFromVerifiedReceipt(undefined), null);
  for (const metadata of [
    { fund: undefined }, { fund: 'unknown-fund' }, { fund: 'democracy-fund' },
    { plantCount: undefined }, { plantCount: 0 }, { plantCount: -1 }, { plantCount: 1.5 },
    { plantCount: Number.MAX_SAFE_INTEGER + 1 }, { plantCount: 1 }, { amount: 1500 },
    { dedicationName: undefined }, { dedicationName: '   ' }, { dedicationOccasion: 42 },
    { paidAt: 'invalid' }, { donationId: 0 }, { paymentId: '' },
  ]) assert.equal(dedicationFromVerifiedReceipt({ ...receipt, ...metadata } as typeof receipt), null);
  assert.equal(dedicationFromVerifiedReceipt({ ...receipt, dedicationOccasion: undefined })?.occasion, '');
});

test('CCA simulated or unverified success never exposes a receipt or certificate metadata', () => {
  for (const settings of [{ verified: true, testMode: true }, { verified: false, testMode: false }, { verified: false, testMode: true }]) {
    const result = parseCcavenueStatus({ orderId: ccavenueReference.orderId, status: 'successful', ...settings, receipt: ccavenueReceipt }, ccavenueReference);
    assert.equal(result.receipt, undefined);
    assert.equal(isVerifiedCcavenueTerminalStatus(result), settings.verified);
  }
});

test('CCA pending and unverified failure keep the unresolved attempt; only verified terminal state may clear it', () => {
  for (const status of ['initiated', 'pending', 'failed', 'cancelled'] as const) {
    for (const verified of [true, false]) {
      const result = parseCcavenueStatus({ orderId: ccavenueReference.orderId, status, verified, testMode: false, receipt: ccavenueReceipt }, ccavenueReference);
      assert.equal(result.receipt, undefined);
      assert.equal(isVerifiedCcavenueTerminalStatus(result), verified && (status === 'failed' || status === 'cancelled'));
    }
  }
  for (const invalid of [
    { orderId: 'PGP0', status: 'successful', verified: true, testMode: true },
    { orderId: ccavenueReference.orderId, status: 'success', verified: true, testMode: true },
    { orderId: ccavenueReference.orderId, status: 'successful', verified: 'true', testMode: true },
    { orderId: ccavenueReference.orderId, status: 'successful', verified: true },
  ]) assert.throws(() => parseCcavenueStatus(invalid, ccavenueReference));
});

test('CCA marker survives provider redirect and refuses a second initiation', () => {
  const storage = memoryStorage();
  beginUnresolvedDonationAttempt(storage, ccavenueReference.token);
  updateUnresolvedDonationAttempt(storage, ccavenueReference.token, { provider: 'ccavenue', donationId: 42, orderId: ccavenueReference.orderId });
  assert.equal(readUnresolvedDonationAttempt(storage)?.provider, 'ccavenue');
  assert.equal(readUnresolvedDonationAttempt(storage)?.orderId, ccavenueReference.orderId);
  assert.throws(() => beginUnresolvedDonationAttempt(storage, crypto.randomUUID()));
  assert.equal(clearUnresolvedDonationAttempt(storage, crypto.randomUUID()), false);
  assert.equal(clearUnresolvedDonationAttempt(storage, ccavenueReference.token), true);
});

function memoryStorage() {
  const entries = new Map<string, string>();
  return {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => { entries.set(key, value); },
    removeItem: (key: string) => { entries.delete(key); },
  };
}

test('restores an unresolved attempt after navigation and refuses another initiation', () => {
  const storage = memoryStorage();
  const key = crypto.randomUUID();
  const first = beginUnresolvedDonationAttempt(storage, key);
  assert.deepEqual(readUnresolvedDonationAttempt(storage), first);
  assert.throws(() => beginUnresolvedDonationAttempt(storage, key));
  assert.throws(() => beginUnresolvedDonationAttempt(storage, crypto.randomUUID()));
  assert.deepEqual(readUnresolvedDonationAttempt(storage), first);
});

test('persists only opaque references without donor details, signatures or receipt tokens', () => {
  const storage = memoryStorage();
  const key = crypto.randomUUID();
  beginUnresolvedDonationAttempt(storage, key);
  const references = {
    donationId: 42,
    orderId: 'order_test42',
    paymentId: 'pay_test42',
    fullName: donorPayload.fullName,
    phone: donorPayload.phone,
    pan: donorPayload.pan,
    address: donorPayload.address,
    payload: JSON.stringify(donorPayload),
    signature: 'secret-signature',
    receiptToken: 'secret-receipt-token',
  };
  const updated = updateUnresolvedDonationAttempt(storage, key, references);
  const saved = storage.getItem(UNRESOLVED_DONATION_STORAGE_KEY)!;
  assert.deepEqual(Object.keys(JSON.parse(saved)).sort(), ['donationId', 'key', 'orderId', 'paymentId', 'startedAt']);
  for (const detail of [donorPayload.fullName, donorPayload.phone, donorPayload.pan, donorPayload.address, 'secret-signature', 'secret-receipt-token']) {
    assert.equal(saved.includes(detail), false);
  }
  assert.deepEqual(readUnresolvedDonationAttempt(storage), updated);
});

test('an unrelated or stale callback cannot change or clear another unresolved attempt', () => {
  const storage = memoryStorage();
  const key = crypto.randomUUID();
  const otherKey = crypto.randomUUID();
  const first = beginUnresolvedDonationAttempt(storage, key);
  assert.throws(() => updateUnresolvedDonationAttempt(storage, otherKey, { orderId: 'order_other' }));
  assert.equal(clearUnresolvedDonationAttempt(storage, otherKey), false);
  assert.deepEqual(readUnresolvedDonationAttempt(storage), first);
  assert.equal(clearUnresolvedDonationAttempt(storage, key), true);
  assert.equal(readUnresolvedDonationAttempt(storage), null);
  assert.equal(clearUnresolvedDonationAttempt(storage, key), false);
});

test('malformed or unavailable attempt storage fails closed without replacing its marker', () => {
  const storage = memoryStorage();
  for (const corrupt of ['broken JSON', '{}', 'null', JSON.stringify({ key: 'not-a-uuid', startedAt: 1 })]) {
    storage.setItem(UNRESOLVED_DONATION_STORAGE_KEY, corrupt);
    assert.throws(() => readUnresolvedDonationAttempt(storage));
    assert.throws(() => beginUnresolvedDonationAttempt(storage, crypto.randomUUID()));
    assert.equal(storage.getItem(UNRESOLVED_DONATION_STORAGE_KEY), corrupt);
  }
  assert.throws(() => beginUnresolvedDonationAttempt({
    ...memoryStorage(),
    setItem: () => { throw new Error('Storage blocked'); },
  }, crypto.randomUUID()));
});

test('an unresolved attempt does not expire into a fresh payment automatically', () => {
  const storage = memoryStorage();
  const key = crypto.randomUUID();
  storage.setItem(UNRESOLVED_DONATION_STORAGE_KEY, JSON.stringify({ key, startedAt: 1 }));
  assert.equal(readUnresolvedDonationAttempt(storage)?.key, key);
  assert.throws(() => beginUnresolvedDonationAttempt(storage, crypto.randomUUID()));
});

// Exercise actual form handlers without mounting React, authenticating or making
// network requests. Missing/renamed handlers fail extraction instead of silently
// exercising a separately copied implementation.
function initializerSource(relativePath: string, variable: string): string {
  const sourceText = readFileSync(new URL(relativePath, import.meta.url), 'utf8');
  const sourceFile = ts.createSourceFile(relativePath, sourceText, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX);
  const initializers: ts.Expression[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === variable && node.initializer) {
      initializers.push(node.initializer);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  assert.equal(initializers.length, 1, `${relativePath} must have one actual ${variable} initializer`);
  return ts.transpileModule(`globalThis.auditHandler = ${initializers[0].getText(sourceFile)};`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
}

const donationForms = [
  ['donation page', '../src/app/donation/page.tsx'],
  ['fund modal', '../src/components/donation/DonationModal.tsx'],
] as const;
const donationSubmitSources = donationForms.map(([name, path]) => [
  name, initializerSource(path, 'onSubmit'),
] as const);
const donationFunds = ['peoples-green-fund', 'green-fund', 'democracy-fund'] as const;
type DonationFund = typeof donationFunds[number];
const validGuestForm = {
  email: '', citizen: 'yes', fullName: 'Fixture Donor', phone: '9999999999', amount: '1000', pan: '',
  address: 'Fixture address', state: 'Rajasthan', city: 'Jaipur', pincode: '302001',
};

// Evaluate the actual rendered submit-button expressions as well as the real
// payment hook's gate. No authentication/session globals are supplied.
const paymentConfigPath = '../src/components/donation/useDonationPaymentConfig.ts';
const paymentConfigSource = ts.createSourceFile(paymentConfigPath,
  readFileSync(new URL(paymentConfigPath, import.meta.url), 'utf8'), ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);
const canPayExpressions: ts.Expression[] = [];
function findCanPay(node: ts.Node) {
  if (ts.isPropertyAssignment(node) && node.name.getText(paymentConfigSource) === 'canPay') {
    canPayExpressions.push(node.initializer);
  }
  ts.forEachChild(node, findCanPay);
}
findCanPay(paymentConfigSource);
assert.equal(canPayExpressions.length, 1, 'payment hook must expose one actual canPay expression');

type GuestButtonOptions = {
  status?: 'loading' | 'ready' | 'error'; config?: DonationPaymentConfig | null;
  declaration?: boolean; policies?: boolean; citizen?: string;
  blocked?: boolean; submitting?: boolean; pending?: boolean; isHi?: boolean;
};

function guestButtonFixture(path: string, fund: DonationFund, options: GuestButtonOptions = {}) {
  const ast = ts.createSourceFile(path, readFileSync(new URL(path, import.meta.url), 'utf8'),
    ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX);
  const buttons: ts.JsxElement[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isJsxElement(node) && node.openingElement.tagName.getText(ast) === 'button' &&
        node.openingElement.attributes.properties.some((attribute) => ts.isJsxAttribute(attribute) &&
          attribute.name.getText(ast) === 'type' && attribute.initializer &&
          ts.isStringLiteral(attribute.initializer) && attribute.initializer.text === 'submit')) {
      buttons.push(node);
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
  assert.equal(buttons.length, 1, `${path} must have one actual submit button`);
  const disabled = buttons[0].openingElement.attributes.properties.find((attribute) =>
    ts.isJsxAttribute(attribute) && attribute.name.getText(ast) === 'disabled');
  assert.ok(disabled && ts.isJsxAttribute(disabled) && disabled.initializer &&
    ts.isJsxExpression(disabled.initializer) && disabled.initializer.expression, 'submit button must retain a disabled guard');
  const labels = buttons[0].children.filter(ts.isJsxExpression);
  assert.equal(labels.length, 1, 'submit button must have one actual label expression');
  assert.ok(labels[0].expression);
  const state = { status: options.status ?? 'ready', config: options.config === undefined ? availableConfig : options.config };
  const sandbox: Record<string, unknown> = {
    state, canInitiateDonationPayment, payment: { ...state, canPay: false },
    form: { ...validGuestForm, citizen: options.citizen ?? 'yes' }, selectedFund: fund,
    isDeclared: options.declaration ?? true, acceptedPolicies: options.policies ?? true,
    attemptGuard: { blocked: Boolean(options.blocked) }, submitting: Boolean(options.submitting),
    paymentOutcome: options.pending ? 'pending-verification' : 'idle',
    language: options.isHi ? 'hi' : 'en', isHi: Boolean(options.isHi),
    t: { form: { submit: 'Continue to Donate →', retry: 'Retry', opening: 'Opening payment…' } },
  };
  runInNewContext(`payment.canPay = ${canPayExpressions[0].getText(paymentConfigSource)};`, sandbox, { timeout: 1000 });
  runInNewContext(`globalThis.disabled = ${disabled.initializer.expression.getText(ast)};
    globalThis.label = ${labels[0].expression.getText(ast)};`, sandbox, { timeout: 1000 });
  return { disabled: sandbox.disabled, label: sandbox.label };
}

type GuestSubmitOptions = {
  failure?: 500 | 503 | 'network'; disabled?: boolean;
  fund?: DonationFund; form?: Partial<typeof validGuestForm>;
  declaration?: boolean; policies?: boolean; wantsTaxDocumentation?: boolean;
  privateCheckout?: boolean; member?: boolean; maxAmount?: number; inFlight?: boolean; blocked?: boolean;
  plantCount?: number; dedicationOccasion?: string; dedicationName?: string; publicConsent?: boolean;
};

async function submitCcavenueFixture(
  source: string,
  environment: 'test' | 'production',
  response: Record<string, unknown>,
  mutateAt?: 'order-request',
  options: GuestSubmitOptions = {},
) {
  const storage = memoryStorage();
  const { failure } = options;
  const privateCheckout = options.privateCheckout;
  const expectedMember = options.member && environment === 'production';
  const config: DonationPaymentConfig = {
    ...availableConfig,
    environment,
    ...(options.maxAmount ? { maxAmount: options.maxAmount } : {}),
    ...(options.disabled ? { enabled: false, reason: 'disabled' as const } : {}),
  };
  const payment = { canPay: canInitiateDonationPayment(config), config, privateCheckout: options.privateCheckout };
  const opened: Record<string, unknown>[] = [];
  const requests: { endpoint: string; payload: Record<string, unknown>; skipAuth?: boolean }[] = [];
  const outcomes: string[] = [];
  const begun: string[] = [];
  const resolved: string[] = [];
  let prevented = 0;
  const mutateConfiguration = () => {
    Object.assign(payment.config, {
      environment: environment === 'test' ? 'production' : 'test',
      provider: 'ccavenue',
      minAmount: 2000,
      maxAmount: 3000,
    });
  };
  class FixtureApiError extends Error {
    readonly status: number;
    constructor(status: number) {
      super('Donation service temporarily unavailable');
      this.status = status;
    }
  }
  const attemptGuard = {
    get blocked() { return Boolean(options.blocked) || readUnresolvedDonationAttempt(storage) !== null; },
    begin: (key: string) => { begun.push(key); beginUnresolvedDonationAttempt(storage, key); },
    update: (key: string, references: Parameters<typeof updateUnresolvedDonationAttempt>[2]) =>
      updateUnresolvedDonationAttempt(storage, key, references),
    resolve: (key: string) => { resolved.push(key); clearUnresolvedDonationAttempt(storage, key); },
  };
  const ignoreState = () => undefined;
  const sandbox: Record<string, unknown> = {
    AbortSignal, Error,
    getAuthHeader: async () => options.member ? { Authorization: 'Bearer synthetic-member' } : {},
    submissionInFlight: { current: Boolean(options.inFlight) },
    attemptGuard,
    paymentOutcome: 'idle',
    payment,
    paymentAttempt: { current: null },
    form: { ...validGuestForm, ...options.form },
    isDeclared: options.declaration ?? true,
    acceptedPolicies: options.policies ?? true,
    panRequired: Number(options.form?.amount ?? validGuestForm.amount) > 20000 || Boolean(options.wantsTaxDocumentation),
    language: 'en',
    isHi: false,
    selectedFund: options.fund ?? 'democracy-fund',
    plantCount: options.plantCount,
    dedicationOccasion: options.dedicationOccasion,
    dedicationName: options.dedicationName,
    publicConsent: options.publicConsent,
    t: { form: { messages: {} } },
    SITE_DETAILS: { legalName: 'Fixture Party' },
    currentFundInfo: { title: { en: 'Fixture Fund' } },
    setSubmitMsg: ignoreState,
    setPaymentOutcome: (value: string) => { outcomes.push(value); sandbox.paymentOutcome = value; },
    setPendingPaymentId: ignoreState,
    setSubmitting: ignoreState,
    donationAmountErrorMessage,
    validateDonationPaymentAmount,
    getDonationPaymentAttempt,
    paymentInitiationUncertainMessage,
    parseCcavenueOrder,
    saveCcavenueResultReference,
    submitCcavenueCheckout: (order: Record<string, unknown>) => { opened.push(order); },
    ApiRequestError: FixtureApiError,
    window: { sessionStorage: storage },
    fetchApi: (endpoint: string, options: { body: string; skipAuth?: boolean; headers?: unknown }) => {
      assert.equal(endpoint, privateCheckout ? 'donations/me/private-order' : expectedMember ? 'donations/me/order' : 'donations/ccavenue/order');
      assert.equal(options.skipAuth, true, 'the wrapper must not replace the selected checkout identity');
      assert.equal(JSON.stringify(options.headers), expectedMember ? '{"Authorization":"Bearer synthetic-member"}' : undefined);
      requests.push({ endpoint, payload: JSON.parse(options.body) as Record<string, unknown>, skipAuth: options.skipAuth });
      if (mutateAt === 'order-request') mutateConfiguration();
      if (failure === 'network') return Promise.reject(new TypeError('Failed to fetch'));
      if (failure !== undefined) return Promise.reject(new FixtureApiError(failure));
      return Promise.resolve({ ...response, statusToken: JSON.parse(options.body).paymentAttemptKey });
    },
  };
  runInNewContext(source, sandbox, { timeout: 1000 });
  assert.equal(typeof sandbox.auditHandler, 'function');
  const submit = sandbox.auditHandler as (event: { preventDefault: () => void }) => Promise<void>;
  await submit({ preventDefault: () => { prevented += 1; } });
  const pending = readUnresolvedDonationAttempt(storage);
  return { opened, requests, outcomes, begun, resolved, prevented, pending, payment, submit };
}


test('Razorpay configuration is rejected, including stale enabled configuration', () => {
  const stale = { ...availableConfig, provider: 'razorpay' };
  assert.throws(() => parseDonationPaymentConfig(stale));
  assert.equal(canInitiateDonationPayment(stale as unknown as DonationPaymentConfig), false);
});

test('both real handlers submit only CCAvenue and reject cross-environment responses after config changes', async () => {
  for (const [name, source] of donationSubmitSources) {
    assert.doesNotMatch(source, /Razorpay|razorpay/);
    for (const environment of ['test', 'production'] as const) {
      const opposite = environment === 'test' ? 'production' : 'test';
      const order = {
        donationId: 42, orderId: 'PGP' + 'a'.repeat(24), environment,
        checkout: { action: environment === 'test'
          ? 'https://test.ccavenue.com/gTransaction.do?command=initiateTransaction'
          : 'https://secure.ccavenue.com/gTransaction.do?command=initiateTransaction',
          method: 'POST', fields: { encRequest: 'ab'.repeat(40), access_code: 'fixture_access' } },
      };
      const valid = await submitCcavenueFixture(source, environment, order, 'order-request');
      assert.equal(valid.opened.length, 1, name);
      assert.equal(valid.requests.length, 1, name);
      await valid.submit({ preventDefault() {} });
      assert.equal(valid.requests.length, 1, 'unresolved attempts block repeat submissions');
      for (const invalid of [{ ...order, environment: opposite }, { ...order, checkout: null }, { ...order, orderId: 'order_legacy' }]) {
        const rejected = await submitCcavenueFixture(source, environment, invalid, 'order-request');
        assert.equal(rejected.opened.length, 0, name);
        assert.ok(rejected.pending, 'uncertain attempt is preserved');
      }
    }
  }
});

test('both real handlers preserve uncertain attempts on HTTP 503, HTTP 500 and network failures', async () => {
  for (const [name, source] of donationSubmitSources) {
    for (const failure of [503, 500, 'network'] as const) {
      const fixture = await submitCcavenueFixture(source, 'test', {}, undefined, { failure });
      const label = `${name}: ${failure}`;
      assert.equal(fixture.requests.length, 1, label);
      assert.equal(fixture.opened.length, 0, label);
      assert.equal(fixture.begun.length, 1, label);
      assert.equal(fixture.resolved.length, 0, label);
      assert.ok(fixture.pending, label);
      assert.equal(fixture.pending.key, fixture.requests[0].payload.paymentAttemptKey, label);
      assert.equal(fixture.outcomes.at(-1), 'pending-verification', label);
      await fixture.submit({ preventDefault() {} });
      assert.equal(fixture.requests.length, 1, `${label}: repeat submission must remain blocked`);
      assert.equal(fixture.opened.length, 0, label);
      assert.equal(fixture.resolved.length, 0, label);
    }
  }
});

test('both real handlers refuse disabled configuration before creating a payment attempt or POSTing', async () => {
  for (const [name, source] of donationSubmitSources) {
    for (const environment of ['test', 'production'] as const) {
      const fixture = await submitCcavenueFixture(source, environment, {}, undefined, { disabled: true });
      const label = `${name}: ${environment}`;
      assert.equal(fixture.payment.canPay, false, label);
      assert.equal(fixture.requests.length, 0, label);
      assert.equal(fixture.opened.length, 0, label);
      assert.equal(fixture.begun.length, 0, label);
      assert.equal(fixture.pending, null, label);
      assert.equal(fixture.resolved.length, 0, label);
      await fixture.submit({ preventDefault() {} });
      assert.equal(fixture.requests.length, 0, label);
      assert.equal(fixture.opened.length, 0, label);
    }
  }
});

function contributionStepFixture(
  path: string,
  fund: DonationFund,
  options: { form?: Partial<typeof validGuestForm>; blocked?: boolean; inFlight?: boolean; pending?: boolean } = {},
) {
  const messages: unknown[] = [];
  let step = 1;
  const form = { ...validGuestForm, ...options.form };
  const sandbox: Record<string, unknown> = {
    form, selectedFund: fund,
    submissionInFlight: { current: Boolean(options.inFlight) },
    attemptGuard: { blocked: Boolean(options.blocked) },
    paymentOutcome: options.pending ? 'pending-verification' : 'idle',
    isHi: false,
    t: { form: { nonCitizen: 'Citizenship required', messages: { required: 'Details required', phone: 'Invalid phone', pincode: 'Invalid postal code' } } },
    setSubmitMsg: (message: unknown) => { if (message) messages.push(message); },
    setPaymentOutcome() {},
    setFormStep: (value: number) => { step = value; },
    window: { requestAnimationFrame: (callback: () => void) => callback() },
    document: { getElementById: () => null },
  };
  runInNewContext(initializerSource(path, 'goToContributionStep'), sandbox, { timeout: 1000 });
  (sandbox.auditHandler as () => void)();
  return { step, messages, form, selectedFund: sandbox.selectedFund };
}

const guestOrder = {
  donationId: 42, orderId: 'PGP' + 'a'.repeat(24), environment: 'test',
  checkout: {
    action: 'https://test.ccavenue.com/gTransaction.do?command=initiateTransaction',
    method: 'POST', fields: { encRequest: 'ab'.repeat(40), access_code: 'fixture_access' },
  },
};

for (const [name, path] of donationForms) {
  for (const fund of donationFunds) {
    test(`${name}: guest donor advances to contribution for ${fund} without an account`, () => {
      const result = contributionStepFixture(path, fund);
      assert.equal(result.step, 2);
      assert.equal(result.messages.length, 0);
      assert.equal(result.selectedFund, fund);
      assert.deepEqual(result.form, validGuestForm);
    });

    test(`${name}: valid guest enables the actual Continue button for ${fund} with mocked available payments`, () => {
      assert.equal(contributionStepFixture(path, fund).step, 2);
      assert.equal(guestButtonFixture(path, fund).disabled, false);
    });

    test(`${name}: guest checkout keeps ${fund}, donor details and consent without authorization`, async () => {
      const result = await submitCcavenueFixture(initializerSource(path, 'onSubmit'), 'test', guestOrder, undefined, { fund });
      assert.equal(result.requests.length, 1);
      assert.equal(result.requests[0].skipAuth, true);
      assert.equal(result.opened.length, 1);
      assert.deepEqual(result.requests[0].payload, {
        fullName: validGuestForm.fullName,
        phone: validGuestForm.phone,
        amount: 1000,
        country: 'India',
        address: validGuestForm.address,
        state: validGuestForm.state,
        city: validGuestForm.city,
        pincode: validGuestForm.pincode,
        fund,
        isIndianCitizen: true,
        declarationAccepted: true,
        policiesAccepted: true,
        policyVersion: '2026-10-28',
        paymentAttemptKey: result.pending?.key,
      });
      assert.ok(result.pending, 'the unresolved-payment guard must remain active');
      await result.submit({ preventDefault() {} });
      assert.equal(result.requests.length, 1, 'a repeat guest submission must not create a second order');
    });
  }

  test(`${name}: actual guest Continue button preserves consent, citizenship and duplicate-payment guards`, () => {
    for (const fund of donationFunds) {
      for (const options of [
        { declaration: false }, { policies: false }, { citizen: 'no' }, { citizen: '' },
        { blocked: true }, { pending: true }, { submitting: true },
      ]) {
        assert.equal(guestButtonFixture(path, fund, options).disabled, true, `${fund}: ${JSON.stringify(options)}`);
      }
    }
  });

  test(`${name}: actual guest Continue button cannot bypass unavailable payment configuration`, () => {
    const states: GuestButtonOptions[] = [
      { status: 'loading' }, { status: 'error' }, { config: null },
      { config: { ...availableConfig, enabled: false, reason: 'disabled' } },
      { config: { ...availableConfig, limitsConfirmed: false, reason: 'limits_unconfirmed' } },
      { config: { ...availableConfig, minAmount: null } },
      { config: { ...availableConfig, reason: 'configuration_missing' } },
    ];
    for (const fund of donationFunds) {
      for (const state of states) {
        assert.equal(guestButtonFixture(path, fund, state).disabled, true, `${fund}: ${JSON.stringify(state)}`);
      }
    }
    for (const isHi of [false, true]) {
      assert.equal(guestButtonFixture(path, 'green-fund', { status: 'loading', isHi }).label,
        isHi ? 'उपलब्धता जाँची जा रही है…' : 'Checking availability…');
      assert.equal(guestButtonFixture(path, 'green-fund', { config: { ...availableConfig, enabled: false }, isHi }).label,
        isHi ? 'भुगतान अभी उपलब्ध नहीं है' : 'Payments unavailable');
    }
  });

  test(`${name}: guests still need valid donor details before contribution`, () => {
    for (const form of [
      { fullName: '' }, { phone: '123' }, { address: '' }, { state: '' },
      { city: '' }, { pincode: '12345' }, { citizen: 'no' },
    ]) {
      const result = contributionStepFixture(path, 'green-fund', { form });
      assert.equal(result.step, 1, JSON.stringify(form));
      assert.equal(result.messages.length, 1, JSON.stringify(form));
    }
    for (const guard of [{ blocked: true }, { inFlight: true }, { pending: true }]) {
      assert.equal(contributionStepFixture(path, 'green-fund', guard).step, 1);
    }
  });

  test(`${name}: guest checkout preserves consent, amount, PAN and duplicate guards`, async () => {
    const cases: GuestSubmitOptions[] = [
      { declaration: false }, { policies: false }, { form: { citizen: 'no' } },
      { form: { amount: '99' } }, { form: { amount: '10001' } },
      { form: { amount: '100.50' } }, { form: { amount: 'invalid' } },
      { form: { amount: '20001', pan: '' }, maxAmount: 50000 },
      { form: { pan: 'invalid' }, wantsTaxDocumentation: true },
      { wantsTaxDocumentation: true }, { inFlight: true }, { blocked: true },
    ];
    for (const options of cases) {
      const result = await submitCcavenueFixture(initializerSource(path, 'onSubmit'), 'test', guestOrder, undefined, options);
      assert.equal(result.requests.length, 0, JSON.stringify(options));
      assert.equal(result.opened.length, 0, JSON.stringify(options));
      assert.equal(result.begun.length, 0, JSON.stringify(options));
    }
    for (const options of [
      { form: { amount: '20001', pan: 'abcde1234f' }, maxAmount: 50000 },
      { form: { pan: 'abcde1234f' }, wantsTaxDocumentation: true },
    ]) {
      const result = await submitCcavenueFixture(initializerSource(path, 'onSubmit'), 'test', guestOrder, undefined, options);
      assert.equal(result.requests.length, 1);
      assert.equal(result.requests[0].payload.pan, 'ABCDE1234F');
    }
  });

  test(`${name}: actual PAN condition remains amount-based or tax-documentation-based`, () => {
    for (const [amount, wantsTaxDocumentation, expected] of [
      ['20000', false, false], ['20001', false, true], ['1000', true, true],
    ] as const) {
      const sandbox: Record<string, unknown> = { form: { amount }, wantsTaxDocumentation };
      runInNewContext(initializerSource(path, 'panRequired'), sandbox, { timeout: 1000 });
      assert.equal(sandbox.auditHandler, expected);
    }
  });
}

test('donation dialog wraps Tab at each boundary and leaves normal navigation alone', () => {
  const source = initializerSource('../src/components/donation/DonationModal.tsx', 'keepFocusInside');
  const controls = ['close', 'name', 'continue'].map((name) => ({
    focus: () => { focused = name; },
  }));
  let focused = '';
  const doc = { activeElement: controls[0] };
  const sandbox = { document: doc } as { document: typeof doc; auditHandler: (event: unknown) => void };
  runInNewContext(source, sandbox, { timeout: 1000 });
  for (const [index, key, shiftKey, expected] of [
    [0, 'Tab', true, 'continue'], [2, 'Tab', false, 'close'],
    [1, 'Tab', false, ''], [1, 'Tab', true, ''], [0, 'Escape', true, ''],
  ] as const) {
    focused = '';
    doc.activeElement = controls[index];
    let prevented = false;
    sandbox.auditHandler({
      key, shiftKey, currentTarget: { querySelectorAll: () => controls },
      preventDefault: () => { prevented = true; },
    });
    assert.equal(focused, expected);
    assert.equal(prevented, Boolean(expected));
  }
});

test('guest Green Fund sponsorship preserves the plant amount, dedication and public-consent choice', async () => {
  const source = initializerSource('../src/components/donation/DonationModal.tsx', 'onSubmit');
  const result = await submitCcavenueFixture(source, 'test', guestOrder, undefined, {
    fund: 'green-fund', form: { amount: '3000' }, plantCount: 2,
    dedicationOccasion: 'Birthday', dedicationName: 'Fixture dedication', publicConsent: false,
  });
  assert.equal(result.opened.length, 1);
  const payload = result.requests[0].payload;
  assert.equal(payload.fund, 'green-fund');
  assert.equal(payload.amount, 3000);
  assert.equal(payload.plantCount, 2);
  assert.equal(payload.dedicationOccasion, 'Birthday');
  assert.equal(payload.dedicationName, 'Fixture dedication');
  assert.equal(payload.publicConsent, false);
});

test('guest receipt recovery uses the opaque receipt token without an account session', async () => {
  const path = '../src/app/donation/page.tsx';
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const ast = ts.createSourceFile(path, source, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX);
  const effects: ts.ArrowFunction[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && node.expression.getText(ast) === 'useEffect' &&
        ts.isArrowFunction(node.arguments[0]) && node.arguments[0].getText(ast).includes('/receipt')) effects.push(node.arguments[0]);
    ts.forEachChild(node, visit);
  };
  visit(ast);
  assert.equal(effects.length, 1, 'receipt recovery must have one real effect');
  const storage = memoryStorage();
  storage.setItem('fixture-receipt', JSON.stringify({ donationId: 42, receiptToken: 'a'.repeat(64) }));
  const requests: string[] = [];
  const receipts: unknown[] = [];
  const receipt = { donationId: 42, amount: 1000, paymentId: 'fixture-payment', orderId: guestOrder.orderId };
  const sandbox: Record<string, unknown> = {
    window: { sessionStorage: storage }, RECEIPT_STORAGE_KEY: 'fixture-receipt',
    setReceipt: (value: unknown) => receipts.push(value),
    fetchApi: (endpoint: string, options: { skipAuth?: boolean; headers?: unknown; body: string }) => {
      assert.equal(endpoint, 'donations/42/receipt');
      assert.equal(options.skipAuth, true);
      assert.equal(options.headers, undefined);
      assert.deepEqual(JSON.parse(options.body), { token: 'a'.repeat(64) });
      requests.push(endpoint);
      return Promise.resolve(receipt);
    },
  };
  runInNewContext(ts.transpileModule(`globalThis.auditHandler = ${effects[0].getText(ast)};`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText, sandbox, { timeout: 1000 });
  const cleanup = (sandbox.auditHandler as () => () => void)();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(requests.length, 1);
  assert.deepEqual(receipts, [receipt]);
  cleanup();
});

for (const [name, path] of donationForms) {
  for (const fund of donationFunds) {
    test(`${name}: optional receipt email is normalized and preserved for ${fund} without login`, async () => {
      const result = await submitCcavenueFixture(initializerSource(path, 'onSubmit'), 'test', guestOrder, undefined, { fund, form: { email: ' Synthetic@Example.Test ' } });
      assert.equal(result.requests.length, 1);
      assert.equal(result.requests[0].payload.email, 'synthetic@example.test');
      assert.equal(result.requests[0].skipAuth, true);
    });
  }
  test(`${name}: invalid optional receipt email cannot initiate checkout`, async () => {
    const result = await submitCcavenueFixture(initializerSource(path, 'onSubmit'), 'test', guestOrder, undefined, { form: { email: 'bad-email' } });
    assert.equal(result.requests.length, 0);
    assert.equal(result.opened.length, 0);
  });
}
test('receipt-email availability is optional, boolean-only and cannot enable payments', () => {
  assert.equal(parseDonationPaymentConfig({ ...availableConfig, receiptEmailAvailable: true }).receiptEmailAvailable, true);
  assert.throws(() => parseDonationPaymentConfig({ ...availableConfig, receiptEmailAvailable: 'true' }));
  assert.equal(canInitiateDonationPayment({ ...availableConfig, enabled: false, receiptEmailAvailable: true }), false);
});

test('all funds preserve verified checkout for guests and authenticated members', async () => {
  const order = { ...guestOrder, environment: 'production', checkout: {
    ...guestOrder.checkout, action: 'https://secure.ccavenue.com/gTransaction.do?command=initiateTransaction',
  } };
  for (const [, source] of donationSubmitSources) {
    for (const fund of donationFunds) {
      for (const member of [true, false]) {
        const result = await submitCcavenueFixture(source, 'production', order, undefined, { member, fund });
        assert.equal(result.requests[0].endpoint, member ? 'donations/me/order' : 'donations/ccavenue/order');
        assert.equal(result.requests[0].payload.fund, fund);
        assert.equal('accountId' in result.requests[0].payload, false);
        assert.equal(result.opened.length, 1);
      }
    }
  }
});


test('private checkout never falls back to guest, standard member or sandbox checkout', async () => {
  const source = donationSubmitSources[0][1];
  const order = { ...guestOrder, environment: 'production', checkout: {
    ...guestOrder.checkout, action: 'https://secure.ccavenue.com/gTransaction.do?command=initiateTransaction',
  } };
  const options = { privateCheckout: true, member: true, form: { amount: '100' }, maxAmount: 100 };
  const allowed = await submitCcavenueFixture(source, 'production', order, undefined, options);
  assert.equal(allowed.requests.length, 1);
  assert.equal(allowed.requests[0].endpoint, 'donations/me/private-order');
  assert.equal(allowed.requests[0].payload.amount, 100);
  assert.equal('memberId' in allowed.requests[0].payload, false);
  assert.equal(allowed.opened.length, 1);
  for (const changes of [{member:false}, {disabled:true}, {form:{amount:'101'}, maxAmount:500}, {form:{amount:'99'}}]) {
    const blocked = await submitCcavenueFixture(source, 'production', order, undefined, {...options,...changes});
    assert.equal(blocked.requests.length, 0);
    assert.equal(blocked.begun.length, 0);
    assert.equal(blocked.opened.length, 0);
  }
  const sandbox = await submitCcavenueFixture(source, 'test', guestOrder, undefined, options);
  assert.equal(sandbox.requests.length, 0);
});

test('the private link requires a noncached member availability check and an exact live limit', async () => {
  const source = ts.transpileModule(paymentConfigSource.getFullText(), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const live = { ...availableConfig, environment: 'production', maxAmount: 100 };
  for (const [config, expected] of [
    [live, true], [{ ...live, maxAmount: null }, false], [{ ...live, minAmount: 1 }, false],
    [{ ...live, receiptEmailAvailable: true }, false], [{ ...live, environment: 'test' }, false],
    [{ ...live, enabled: false, reason: 'disabled' }, false],
  ] as const) {
    const calls: [string, RequestInit & {skipAuth?: boolean}][] = [];
    let state: {status:string;config:DonationPaymentConfig|null} = {status:'loading',config:null};
    const mocks = {
      useEffect: (effect: () => void) => effect(),
      useState: (value: unknown) => [value, (result: typeof state) => {state = result;}],
      canInitiateDonationPayment, parseDonationPaymentConfig,
      fetchApi: async (path:string, options:RequestInit) => {
        calls.push([path,options]);
        return config;
      },
    };
    runInNewContext(source + ';exports.useDonationPaymentConfig(true);', {
      exports: {}, require: () => mocks, AbortController, URLSearchParams,
      window: {location:{search:'?checkout=private'},setTimeout,clearTimeout},
    }, {timeout:1000});
    await new Promise<void>(resolve => setImmediate(resolve));
    assert.equal(calls.length,1);
    assert.equal(calls[0][0],'donations/me/private-payment-config');
    assert.equal(calls[0][1].method,'POST');
    assert.equal(calls[0][1].skipAuth,false);
    assert.equal(calls[0][1].cache,'no-store');
    assert.notEqual(state.status,'loading');
    assert.equal(canInitiateDonationPayment(state.config),expected);
  }
});
