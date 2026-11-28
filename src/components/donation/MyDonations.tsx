"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "../../lib/api";
import { downloadDonationReceipt } from "../../lib/donationReceipt";
import { parseRecoveredReceipt } from "../../lib/donationReceiptRecovery";

type Contribution = { id: number; amount: number; paidAt: string };

export function MyDonations({ hindi }: { hindi: boolean }) {
  const [items, setItems] = useState<Contribution[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [downloadError, setDownloadError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetchApi("donations/me/receipts", {
      method: "POST", cache: "no-store", signal: controller.signal, suppressErrorLog: true,
    }).then(rows => {
      if (!Array.isArray(rows)) throw new Error("Invalid donation list");
      if (!controller.signal.aborted) setItems(rows);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [retry]);

  async function download(id: number) {
    setDownloadError(false);
    try {
      const data = await fetchApi(`donations/me/${id}/receipt`, {
        method: "POST", cache: "no-store", suppressErrorLog: true,
      });
      const receipt = parseRecoveredReceipt(data);
      if (receipt.donationId !== id) throw new Error("Receipt mismatch");
      downloadDonationReceipt(receipt);
    } catch { setDownloadError(true); }
  }

  return <section id="my-donations" className="mb-8 rounded-[2rem] bg-white p-6 text-[#04330B] shadow-sm">
    <h2 className="text-2xl font-bold">{hindi ? "मेरे दान" : "My Donations"}</h2>
    {failed ? <p role="alert">{hindi ? "दान की सूची लोड नहीं हुई।" : "Your donations could not be loaded."}{" "}
      <button className="underline" onClick={() => { setFailed(false); setRetry(n => n + 1); }}>{hindi ? "फिर प्रयास करें" : "Try again"}</button></p>
      : items === null ? <p role="status">{hindi ? "लोड हो रहा है…" : "Loading donations…"}</p>
      : !items.length ? <p>{hindi ? "इस खाते से जुड़ा कोई सत्यापित दान अभी उपलब्ध नहीं है।" : "No verified donations are linked to this account yet."}</p>
      : <ul className="divide-y">{items.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <span>PGP-{item.id} · ₹{item.amount.toLocaleString("en-IN")} · {new Date(item.paidAt).toLocaleDateString(hindi ? "hi-IN" : "en-IN")}</span>
        <button className="font-bold underline" onClick={() => void download(item.id)}>{hindi ? "रसीद डाउनलोड करें (PDF)" : "Download receipt (PDF)"}</button>
      </li>)}</ul>}
    {downloadError && <p role="alert">{hindi ? "रसीद डाउनलोड नहीं हुई। फिर प्रयास करें।" : "Your receipt could not be downloaded. Please try again."}</p>}
  </section>;
}
