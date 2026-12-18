import Box from "@mui/material/Box";
import { useEffect, useRef, useState } from "react";

const slot = import.meta.env.VITE_ADSENSE_SLOT?.trim();
const client = "ca-pub-7697644211260095";

const enabled = import.meta.env.VITE_ADSENSE_ENABLED === "true";
type GoogleConsent = {
  callbackQueue: Record<string, () => void>[];
  showRevocationMessage?: () => void;
  usstatesoptout?: {
    getInitialUsStatesOptOutStatus: () => number;
    InitialUsStatesOptOutStatusEnum: { NOT_OPTED_OUT: number };
    openConfirmationDialog: (done: (optedOut: boolean) => void) => void;
  };
};
export function AdSlot() {
  const unit = useRef<HTMLModElement>(null);
  const [consent, setConsent] = useState<GoogleConsent | null>(null);
  const [us, setUs] = useState<GoogleConsent["usstatesoptout"]>();
  useEffect(() => {
    if (!enabled || !unit.current) return;
    const host = window as Window & { googlefc?: GoogleConsent };
    const fc = (host.googlefc ??= { callbackQueue: [] });
    fc.callbackQueue ??= [];
    let active = true;
    fc.callbackQueue.push({
      CONSENT_API_READY: () => {
        if (active && fc.showRevocationMessage) setConsent(fc);
      }
    });
    fc.callbackQueue.push({
      INITIAL_US_STATES_OPT_OUT_DATA_READY: () => {
        const api = fc.usstatesoptout;
        if (active && api && api.getInitialUsStatesOptOutStatus() === api.InitialUsStatesOptOutStatusEnum.NOT_OPTED_OUT)
          setUs(api);
      }
    });
    fc.callbackQueue.push({
      CONSENT_DATA_READY: () => {
        if (!active || !unit.current || unit.current.dataset.requested) return;
        unit.current.dataset.requested = "true";
        const target = window as Window & { adsbygoogle?: object[] };
        (target.adsbygoogle ??= []).push({});
      }
    });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!enabled || !unit.current) return;
    if (!document.querySelector('script[src^="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')) {
      const script = document.createElement("script");
      script.async = true;
      script.crossOrigin = "anonymous";
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
      document.head.appendChild(script);
    }
  }, []);

  if (!slot || !/^\d{10}$/.test(slot)) return null;
  if (!enabled) return <template data-ad-slot={slot} />;
  return (
    <>
      <Box
        component="ins"
        ref={unit}
        className="adsbygoogle"
        aria-label="広告"
        sx={{
          display: "block",
          mt: 6,
          mx: "auto",
          textAlign: "center",
          width: "100%",
          "& iframe": { display: "block", mx: "auto" },
          '&[data-ad-status="unfilled"]': { display: "none !important" }
        }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-restrict-data-processing="1"
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
      {consent && (
        <button type="button" onClick={() => consent.showRevocationMessage?.()}>
          プライバシーと Cookie の設定
        </button>
      )}
      {us && (
        <button
          type="button"
          onClick={() =>
            us.openConfirmationDialog((rejected) => {
              if (rejected) window.location.reload();
            })
          }
        >
          個人情報の販売・共有を拒否する
        </button>
      )}
    </>
  );
}
