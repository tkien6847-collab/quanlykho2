import { useEffect, useId, useRef, useState } from "react";
import type { Html5Qrcode as Html5QrcodeInstance } from "html5-qrcode";

export default function QRScanner({ onDetected, onClose }: {
  onDetected: (value: string) => void;
  onClose: () => void;
}) {
  const elementId = `qr-reader-${useId().replace(/:/g, "")}`;
  const callbacks = useRef({onDetected, onClose});
  const [error, setError] = useState("");
  callbacks.current = {onDetected, onClose};

  useEffect(() => {
    let disposed = false;
    let completed = false;
    let scanner: Html5QrcodeInstance | undefined;
    void import("html5-qrcode").then(({Html5Qrcode, Html5QrcodeSupportedFormats}) => {
      if (disposed) return;
      const instance = new Html5Qrcode(elementId, {
        verbose: false,
        formatsToSupport: [
          Html5QrcodeSupportedFormats.QR_CODE,
        ],
      });
      scanner = instance;
      return instance.start(
        {facingMode: "environment"},
        {fps: 10, qrbox: (width, height) => ({width: Math.min(width, 360), height: Math.min(height, 220)})},
        value => {
          if (disposed || completed) return;
          completed = true;
          callbacks.current.onDetected(value);
          callbacks.current.onClose();
        },
        () => undefined,
      ).then(() => {
        if (disposed && instance.isScanning) return instance.stop();
      });
    }).catch(cause => {
      if (!disposed) setError(cause instanceof Error ? cause.message : "Không thể mở camera để quét mã.");
    });

    return () => {
      disposed = true;
      if (scanner?.isScanning) {
        void scanner.stop().catch(cause => console.error("Không thể dừng camera quét QR.", cause));
      }
    };
  }, [elementId]);

  return <div className="fixed inset-0 z-[2000] grid place-items-center overflow-y-auto bg-slate-950/60 p-4">
    <section className="panel w-full max-w-xl" role="dialog" aria-modal="true" aria-labelledby="qr-scanner-title">
      <div className="panel-heading">
        <h2 id="qr-scanner-title">Quét QR</h2>
        <button type="button" className="text-button" onClick={onClose}>Đóng</button>
      </div>
      <div id={elementId} className="min-h-[18rem] overflow-hidden rounded-lg bg-slate-950" />
      {error && <p className="alert alert-error mt-3" role="alert">{error}</p>}
      <p className="mb-0 mt-3 text-sm text-slate-600">Cho phép trình duyệt truy cập camera và hướng mã vào khung quét.</p>
    </section>
  </div>;
}
