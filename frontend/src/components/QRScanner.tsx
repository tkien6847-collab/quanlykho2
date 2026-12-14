/**
 * Popup quét mã QR từ camera hoặc ảnh tải lên bằng thư viện html5-qrcode.
 * Quản lý mở/dừng camera; trả chuỗi quét được về component cha qua onDetected.
 */
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Html5Qrcode as Html5QrcodeInstance } from "html5-qrcode";

export default function QRScanner({
  onDetected,
  onClose,
}: {
  onDetected: (value: string) => void;
  onClose: () => void;
}) {
  const elementId = `qr-reader-${useId().replace(/:/g, "")}`;
  // Giữ callback mới nhất mà không phải khởi động lại camera mỗi lần component cha render.
  const callbacks = useRef({ onDetected, onClose });
  const [error, setError] = useState("");
  const [status, setStatus] = useState("Đang mở camera...");
  const scannerRef = useRef<Html5QrcodeInstance | null>(null);
  callbacks.current = { onDetected, onClose };

  useEffect(() => {
    // disposed chặn cập nhật sau khi đóng; completed chặn camera trả cùng một mã nhiều lần.
    let disposed = false;
    let completed = false;
    let scanner: Html5QrcodeInstance | undefined;
    void import("html5-qrcode")
      .then(async ({ Html5Qrcode, Html5QrcodeSupportedFormats }) => {
        if (disposed) return;
        const instance = new Html5Qrcode(elementId, {
          verbose: false,
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        });
        scanner = instance;
        scannerRef.current = instance;
        const config = {
          fps: 10,
          qrbox: (width: number, height: number) => {
            const side = Math.min(Math.floor(Math.min(width, height) * 0.8), 320);
            return { width: side, height: side };
          },
        };
        const detected = (value: string) => {
          if (disposed || completed) return;
          completed = true;
          callbacks.current.onDetected(value);
          callbacks.current.onClose();
        };
        // Ưu tiên camera sau; thử camera trước nếu thiết bị không mở được camera sau.
        try {
          await instance.start({ facingMode: "environment" }, config, detected, () => undefined);
        } catch {
          if (disposed) return;
          await instance.start({ facingMode: "user" }, config, detected, () => undefined);
        }
        if (disposed && instance.isScanning) await instance.stop();
        else if (!disposed)
          setStatus("Camera đã sẵn sàng. Đưa toàn bộ mã QR vào khung vuông và giữ yên.");
      })
      .catch((cause) => {
        if (!disposed) {
          setStatus("");
          setError(
            cause instanceof Error
              ? `Không mở được camera: ${cause.message}`
              : "Không thể mở camera để quét mã.",
          );
        }
      });

    // Giải phóng camera khi đóng popup, kể cả khi quá trình mở camera chưa hoàn tất.
    return () => {
      disposed = true;
      scannerRef.current = null;
      if (scanner?.isScanning) {
        void scanner
          .stop()
          .catch((cause) => console.error("Không thể dừng camera quét QR.", cause));
      }
    };
  }, [elementId]);

  const scanImage = async (file: File) => {
    const scanner = scannerRef.current;
    if (!scanner) return;
    setError("");
    setStatus("Đang đọc mã QR từ ảnh...");
    try {
      // Dừng luồng camera trước khi dùng cùng bộ quét để đọc ảnh tải lên.
      if (scanner.isScanning) await scanner.stop();
      const value = await scanner.scanFile(file, true);
      callbacks.current.onDetected(value);
      callbacks.current.onClose();
    } catch {
      setStatus("");
      setError("Không tìm thấy mã QR trong ảnh. Hãy chụp rõ toàn bộ mã rồi thử lại.");
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[2000] grid place-items-center overflow-y-auto bg-slate-950/60 p-4">
      <section
        className="panel w-full max-w-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-scanner-title"
      >
        <div className="panel-heading">
          <h2 id="qr-scanner-title">Quét QR</h2>
          <button type="button" className="text-button" onClick={onClose}>
            Đóng
          </button>
        </div>
        <div id={elementId} className="min-h-[18rem] overflow-hidden rounded-lg bg-slate-950" />
        {status && (
          <p className="mb-0 mt-3 text-sm text-slate-600" role="status">
            {status}
          </p>
        )}
        {error && (
          <p className="alert alert-error mt-3" role="alert">
            {error}
          </p>
        )}
        <label className="button button-secondary mt-3 inline-flex cursor-pointer">
          Quét từ ảnh chụp
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void scanImage(file);
              event.target.value = "";
            }}
          />
        </label>
        <p className="mb-0 mt-3 text-sm text-slate-600">
          Camera cần quyền truy cập và trang HTTPS hoặc localhost.
        </p>
      </section>
    </div>,
    document.body,
  );
}
