import { LocalizedContent as L } from "./LocalizedContent";

export function RegistrationPrivacyNotice() {
  return (
    <p className="text-sm leading-5 text-[#385948]">
      <L
        en="We use your details to process your application and provide access to your account."
        hi="हम आपकी जानकारी का उपयोग आवेदन की प्रक्रिया और आपके खाते तक पहुँच देने के लिए करते हैं।"
      />{" "}
      <a className="font-semibold underline" href="/privacy-policy" target="_blank" rel="noopener noreferrer">
        <L en="Privacy policy" hi="गोपनीयता नीति" />
        <span className="sr-only"><L en=" (opens in a new tab)" hi=" (नए टैब में खुलेगी)" /></span>
      </a>
    </p>
  );
}
