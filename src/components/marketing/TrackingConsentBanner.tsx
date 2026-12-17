import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  CONSENT_EVENT,
  configuredPixelId,
  getConsent,
  grantAndFlush,
  setConsent,
  type TrackingConsent,
} from "@/lib/meta-pixel";

interface PixelProps {
  /** Injected for tests; defaults to VITE_META_PIXEL_ID. */
  pixelId?: string | null;
}

function useConsentState(): [TrackingConsent | null, (choice: TrackingConsent) => void] {
  const [consent, setLocal] = useState<TrackingConsent | null>(() => getConsent());
  useEffect(() => {
    const onChange = () => setLocal(getConsent());
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);
  const choose = (choice: TrackingConsent) => {
    setConsent(choice);
    setLocal(choice);
  };
  return [consent, choose];
}

/**
 * Asks once, with two equal choices, before the Meta Pixel may load.
 * Renders nothing when no pixel id is configured or a choice already exists.
 */
export default function TrackingConsentBanner({ pixelId = configuredPixelId() }: PixelProps) {
  const { pathname } = useLocation();
  const [consent, choose] = useConsentState();
  if (!pixelId || consent !== null) return null;

  const accept = () => {
    choose("granted");
    // Events for this page were held while undecided: send its PageView and,
    // on a product page, its ViewContent. Nothing else is replayed.
    grantAndFlush(pathname, pixelId);
  };

  return (
    <section
      role="region"
      aria-label="اختيار التتبع"
      className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[60] rounded-2xl border border-manjoor-sand bg-[#f7f1e8] p-4 text-sm leading-7 text-manjoor-charcoal shadow-xl lg:inset-x-auto lg:bottom-4 lg:right-4 lg:max-w-md"
    >
      <p>
        نستخدم أداة قياس من Meta لمعرفة عدد زيارات الصفحات والنقر على التواصل، حتى نقيس نتائج إعلاناتنا.
        لا نرسل اسمك أو رقمك. لن يعمل القياس إلا إذا وافقت.{" "}
        <Link to="/privacy" className="font-bold underline">التفاصيل</Link>
      </p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={accept} className="h-11 flex-1 rounded-full bg-manjoor-walnut font-bold text-manjoor-sand">
          أوافق
        </button>
        <button type="button" onClick={() => choose("denied")} className="h-11 flex-1 rounded-full border border-manjoor-walnut font-bold text-manjoor-walnut">
          لا أوافق
        </button>
      </div>
    </section>
  );
}

/** Lets the visitor see and change the stored choice (privacy page). */
export function TrackingChoiceControls({ pixelId = configuredPixelId() }: PixelProps) {
  const [consent, choose] = useConsentState();
  if (!pixelId) {
    return <p>أداة القياس من Meta لا تعمل على الموقع حالياً.</p>;
  }
  const label =
    consent === "granted" ? "أنت موافق حالياً على القياس." : consent === "denied" ? "أنت غير موافق على القياس." : "لم تختر بعد.";
  return (
    <div className="mt-2 flex flex-wrap items-center gap-3">
      <p>{label}</p>
      {consent === "granted" ? (
        <button type="button" onClick={() => choose("denied")} className="rounded-full border border-manjoor-walnut px-4 py-1 font-bold text-manjoor-walnut">
          إيقاف التتبع
        </button>
      ) : (
        <button type="button" onClick={() => choose("granted")} className="rounded-full bg-manjoor-walnut px-4 py-1 font-bold text-manjoor-sand">
          السماح بالتتبع
        </button>
      )}
    </div>
  );
}
