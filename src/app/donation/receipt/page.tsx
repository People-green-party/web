'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Navbar } from '../../../components/Navbar';
import { Footer } from '../../../components/Footer';
import { useLanguage } from '../../../components/LanguageContext';
import { fetchApi } from '../../../lib/api';
import { downloadDonationReceipt, type DonationReceipt } from '../../../lib/donationReceipt';
import { parseRecoveredReceipt, receiptTokenFromFragment, RECEIPT_LINK_SESSION_KEY } from '../../../lib/donationReceiptRecovery';

export default function FindMyReceiptPage() {
  const hi = useLanguage().language === 'hi';
  const [email, setEmail] = useState(''); const [reference, setReference] = useState('');
  const [receipt, setReceipt] = useState<DonationReceipt | null>(null);
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState('');
  const [recoveryAvailable, setRecoveryAvailable] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false); const [downloadFailed, setDownloadFailed] = useState(false);
  const sending = useRef(false);
  useEffect(() => {
    let active = true; const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    void (async () => {
      await Promise.resolve(); if (!active) return;
      try {
        const fragment = window.location.hash;
        if (fragment) window.history.replaceState(window.history.state, '', window.location.pathname);
        const token = fragment ? receiptTokenFromFragment(fragment) : window.sessionStorage.getItem(RECEIPT_LINK_SESSION_KEY);
        if (!token) return;
        try { window.sessionStorage.setItem(RECEIPT_LINK_SESSION_KEY, token); } catch { /* Link still works in memory. */ }
        setChecking(true);
        const data = await fetchApi('donations/receipts/redeem', { method: 'POST', body: JSON.stringify({ token }), skipAuth: true, cache: 'no-store', suppressErrorLog: true, signal: controller.signal });
        if (active) setReceipt(parseRecoveredReceipt(data));
      } catch {
        if (active) { setMessage(hi ? 'लिंक अमान्य या समाप्त हो गया है। नीचे नया लिंक माँगें।' : 'This link is invalid, expired or temporarily unavailable. Request a new link below.'); try { window.sessionStorage.removeItem(RECEIPT_LINK_SESSION_KEY); } catch {} }
      } finally { if (active) setChecking(false); window.clearTimeout(timeout); }
    })();
    return () => { active = false; controller.abort(); window.clearTimeout(timeout); };
  }, [hi]);
  useEffect(() => {
    let active = true;
    void fetchApi('donations/payment-config', { skipAuth: true, cache: 'no-store', suppressErrorLog: true })
      .then(config => { if (active) setRecoveryAvailable((config as { receiptEmailAvailable?: boolean }).receiptEmailAvailable === true); })
      .catch(() => { if (active) setRecoveryAvailable(false); });
    return () => { active = false; };
  }, []);
  async function requestLink(event: React.FormEvent) {
    event.preventDefault(); if (sending.current || recoveryAvailable !== true) return;
    sending.current = true; setBusy(true); setMessage('');
    try {
      await fetchApi('donations/receipts/request', { method: 'POST', skipAuth: true, cache: 'no-store', suppressErrorLog: true,
        body: JSON.stringify({ email: email.trim(), reference: reference.trim() }), signal: AbortSignal.timeout(15000) });
      setMessage(hi ? 'यदि सत्यापित योगदान का विवरण मेल खाता है, तो आपके ईमेल पर सुरक्षित लिंक भेजा जाएगा। इनबॉक्स और स्पैम फ़ोल्डर देखें।' : 'If a matching verified donation exists, a secure receipt link will be emailed. Check your inbox and spam folder.');
    } catch { setMessage(hi ? 'अभी अनुरोध पूरा नहीं हो सका। कृपया बाद में प्रयास करें या सहायता से संपर्क करें।' : 'The request could not be completed. Please try later or contact support.'); }
    finally { sending.current = false; setBusy(false); }
  }
  return <div className="min-h-screen bg-[#F5F9F6] pt-[110px] text-[#04330B]"><Navbar /><main className="mx-auto max-w-2xl px-4 py-12"><section className="rounded-3xl border bg-white p-6 sm:p-10">
    <h1 className="text-3xl font-bold">{hi ? 'अपनी रसीद प्राप्त करें' : 'Find My Receipt'}</h1>
    <p className="mt-3">{hi ? 'लॉगिन या खाता आवश्यक नहीं है। केवल सत्यापित वास्तविक योगदान की रसीद मिल सकती है।' : 'No account or login is required. Receipts are available only for verified live donations.'}</p>
    {checking ? <p role="status" className="mt-5">{hi ? 'रसीद की जाँच हो रही है…' : 'Checking your receipt…'}</p> : null}
    {receipt ? <div className="mt-6 rounded-xl bg-green-50 p-5"><h2 className="text-xl font-bold">{hi ? 'योगदान सत्यापित है — धन्यवाद' : 'Thank you — donation verified'}</h2><p className="mt-3">PGP-{receipt.donationId} · INR {receipt.amount.toLocaleString('en-IN')}</p><p>{receipt.fullName}</p><p className="break-all">{receipt.orderId}</p><button type="button" className="mt-4 rounded-lg bg-[#04330B] px-5 py-3 font-bold text-white" onClick={() => { try { downloadDonationReceipt(receipt); setDownloadFailed(false); } catch { setDownloadFailed(true); } }}>{hi ? 'रसीद डाउनलोड करें (PDF)' : 'Download receipt (PDF)'}</button>{downloadFailed ? <p role="alert">{hi ? 'डाउनलोड नहीं हुआ। फिर प्रयास करें; आपका योगदान सत्यापित है।' : 'Download failed. Try again; your donation remains verified.'}</p> : null}</div> : null}
    {recoveryAvailable === false ? <p role="status" className="mt-5">{hi ? 'लॉगिन करके दिए गए दान के लिए मेरे दान खोलें। अतिथि रसीद में सहायता के लिए अपना भुगतान संदर्भ बताएं।' : 'If you donated while signed in, open My Donations. For help with a guest receipt, contact support with your payment reference.'}</p> : null}
    <Link className="mt-4 inline-block underline" href="/dashboard#my-donations">{hi ? 'मेरे दान' : 'My Donations'}</Link>
    {recoveryAvailable === true && <form onSubmit={requestLink} className="mt-7 space-y-5"><p>{hi ? 'दान के समय दिए गए ईमेल और ऑर्डर या भुगतान संदर्भ का उपयोग करें। लिंक 30 मिनट में समाप्त होगा।' : 'Use the email given when donating and your order or payment reference. Email links expire after 30 minutes.'}</p>
      <div><label htmlFor="receipt-email" className="block font-semibold">{hi ? 'ईमेल' : 'Email used for the donation'}</label><input id="receipt-email" type="email" required maxLength={160} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-2 w-full rounded-lg border p-3" /></div>
      <div><label htmlFor="receipt-reference" className="block font-semibold">{hi ? 'ऑर्डर या भुगतान संदर्भ' : 'Order or payment reference'}</label><input id="receipt-reference" required maxLength={80} pattern="[A-Za-z0-9_-]+" value={reference} onChange={e => setReference(e.target.value)} className="mt-2 w-full rounded-lg border p-3" /></div>
      <button disabled={busy || recoveryAvailable !== true} className="rounded-lg bg-[#04330B] px-5 py-3 font-bold text-white disabled:opacity-50">{busy ? (hi ? 'भेजा जा रहा है…' : 'Requesting…') : (hi ? 'सुरक्षित रसीद लिंक भेजें' : 'Email my receipt link')}</button>
    </form>}<p role="status" aria-live="polite" className="mt-5">{message}</p><p className="mt-6 text-sm">{hi ? 'यदि ईमेल नहीं दिया था या संदर्भ खो गया है, तो सहायता से संपर्क करें।' : 'If you did not provide an email or have lost your reference, contact support.'} <a className="underline" href="mailto:partypeoplesgreen@gmail.com">partypeoplesgreen@gmail.com</a></p><Link className="mt-5 inline-block underline" href="/donation">{hi ? 'योगदान पृष्ठ' : 'Donation page'}</Link>
  </section></main><Footer /></div>;
}
