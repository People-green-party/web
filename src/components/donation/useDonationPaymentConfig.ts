"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "../../lib/api";
import { canInitiateDonationPayment, parseDonationPaymentConfig } from "../../lib/donationPayment";
import type { DonationPaymentConfig } from "../../lib/donationPayment";

type PaymentConfigState = {
  privateCheckout?: boolean;
  config: DonationPaymentConfig | null;
  status: "loading" | "ready" | "error";
};

export function useDonationPaymentConfig(allowPrivateLink = false) {
  const [state, setState] = useState<PaymentConfigState>({ config: null, status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10_000);
    // The link selects a guarded availability check. It conveys no permission.
    const privateCheckout = allowPrivateLink &&
      new URLSearchParams(window.location.search).get("checkout") === "private";
    fetchApi(privateCheckout ? "donations/me/private-payment-config" : "donations/payment-config", {
      method: privateCheckout ? "POST" : "GET",
      skipAuth: !privateCheckout,
      cache: "no-store",
      cacheTtlMs: 0,
      suppressErrorLog: true,
      signal: controller.signal,
    })
      .then(parseDonationPaymentConfig)
      .then((config) => {
        if (privateCheckout && config.enabled && (
          config.environment !== "production" || config.minAmount !== 100 ||
          config.maxAmount !== 100 || config.receiptEmailAvailable
        )) throw new Error("Unexpected private checkout configuration");
        if (active) setState({ config, status: "ready", privateCheckout });
      })
      .catch(() => {
        if (active) setState({ config: null, status: "error", privateCheckout });
      })
      .finally(() => window.clearTimeout(timeout));
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [attempt, allowPrivateLink]);

  const retry = () => {
    setState({ config: null, status: "loading" });
    setAttempt((current) => current + 1);
  };

  return {
    ...state,
    canPay: state.status === "ready" && canInitiateDonationPayment(state.config),
    retry,
  };
}
