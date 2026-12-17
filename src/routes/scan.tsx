import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { QrCode, Image as ImageIcon, Zap, AtSign } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { buildDraftFrom, findBeneficiaryByUpi, setDraft } from "@/lib/upi-store";
import { toast } from "sonner";
import { useAppSettings } from "@/lib/app-settings";
import { parseUpiQrData, resolveRecipientName } from "@/lib/upi-recipient";

type DetectedQr = { rawValue: string };
type QrDetector = { detect: (source: HTMLVideoElement | ImageBitmap) => Promise<DetectedQr[]> };
type QrDetectorConstructor = new (options: { formats: string[] }) => QrDetector;

function createQrDetector(): QrDetector | null {
  const Constructor = (window as Window & { BarcodeDetector?: QrDetectorConstructor }).BarcodeDetector;
  return Constructor ? new Constructor({ formats: ["qr_code"] }) : null;
}

export const Route = createFileRoute("/scan")({
  head: () => ({ meta: [
    { title: "Scan QR — FreedomPay" },
    { name: "description", content: "Scan or enter UPI QR payment data to prepare a clearly simulated transfer." },
    { property: "og:title", content: "Scan QR — FreedomPay" },
    { property: "og:description", content: "Scan or enter UPI QR payment data to prepare a clearly simulated transfer." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Scan,
});

function Scan() {
  const nav = useNavigate();
  const settings = useAppSettings();
  const [upi, setUpi] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [amt, setAmt] = useState("");
  const [scanning, setScanning] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [scannerMessage, setScannerMessage] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationRef = useRef<number | null>(null);
  const detectorRef = useRef<QrDetector | null>(null);
  const parsedInput = parseUpiQrData(upi);

  const stopScanner = () => {
    if (animationRef.current !== null) window.cancelAnimationFrame(animationRef.current);
    animationRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    detectorRef.current = null;
    setScanning(false);
    setTorchOn(false);
  };

  useEffect(() => () => {
    if (animationRef.current !== null) window.cancelAnimationFrame(animationRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const startScanner = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setScannerMessage("Camera access is unavailable here. Enter a UPI ID or QR payload below.");
      return;
    }
    const detector = createQrDetector();
    if (!detector) {
      setScannerMessage("This browser cannot decode QR codes yet. Enter the UPI ID or QR payload below.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      streamRef.current = stream;
      detectorRef.current = detector;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScannerMessage("Point the camera at a UPI QR code.");
      setScanning(true);
      const detectFrame = async () => {
        const video = videoRef.current;
        if (!video || !streamRef.current || !detectorRef.current) return;
        try {
          if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            const codes = await detectorRef.current.detect(video);
            const value = codes[0]?.rawValue;
            if (value) {
              setUpi(value);
              const parsed = parseUpiQrData(value);
              if (parsed?.recipientName) setRecipientName((current) => current.trim() ? current : parsed.recipientName ?? "");
              setScannerMessage("QR read. Review the recipient and amount before continuing.");
              stopScanner();
              return;
            }
          }
        } catch {
          stopScanner();
          setScannerMessage("QR detection stopped. Enter the UPI ID or QR payload manually.");
          return;
        }
        animationRef.current = window.requestAnimationFrame(() => { void detectFrame(); });
      };
      void detectFrame();
    } catch {
      stopScanner();
      setScannerMessage("Camera permission was not granted. You can still enter a UPI ID or QR payload manually.");
    }
  };

  const scanUploadedQr = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 12 * 1024 * 1024) {
      setScannerMessage("Choose an image under 12 MB to scan its QR code.");
      return;
    }
    const detector = createQrDetector();
    if (!detector) {
      setScannerMessage("QR image decoding is unavailable in this browser. Enter the UPI ID or QR payload manually.");
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      let result: DetectedQr[];
      try {
        result = await detector.detect(bitmap);
      } finally {
        bitmap.close();
      }
      const value = result[0]?.rawValue;
      if (!value) {
        setScannerMessage("No readable UPI QR code was found in that image.");
        return;
      }
      setUpi(value);
      const parsed = parseUpiQrData(value);
      if (parsed?.recipientName) setRecipientName((current) => current.trim() ? current : parsed.recipientName ?? "");
      setScannerMessage("QR read. Review the recipient and amount before continuing.");
    } catch {
      setScannerMessage("Could not read that image. Enter the UPI ID or QR payload manually.");
    }
  };

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) {
      setScannerMessage("Start the camera before using the flashlight.");
      return;
    }
    const capabilities = track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
    if (!capabilities.torch) {
      setScannerMessage("This camera does not provide a flashlight control.");
      return;
    }
    const next = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next }] } as unknown as MediaTrackConstraints);
      setTorchOn(next);
    } catch {
      setScannerMessage("Could not change the flashlight setting.");
    }
  };

  const proceed = () => {
    const parsed = parsedInput;
    if (!parsed) {
      toast.error("Invalid UPI ID or QR data");
      return;
    }
    const enteredAmount = amt ? Number(amt) : Number.NaN;
    const fixedAmount = parsed.amount ?? (Number.isFinite(enteredAmount) && enteredAmount > 0 ? enteredAmount : undefined);
    const matched = findBeneficiaryByUpi(parsed.upiId);
    setDraft(
      buildDraftFrom({
        recipientName: resolveRecipientName(recipientName, matched?.name, parsed.recipientName),
        upiId: parsed.upiId,
        bankId: "upi",
        bankName: "UPI",
        amount: fixedAmount,
        isSavedBeneficiary: !!matched,
        beneficiaryId: matched?.id,
      }),
    );
    // If amount is fixed by QR, skip amount entry and go straight to PIN.
    nav({ to: fixedAmount ? "/pay/pin" : "/pay/amount" });
  };

  return (
    <MobileShell tone="primary">
      <TopBar title="Scan any QR" tone="primary" />
      <div className={`px-6 pt-2 text-primary-foreground ${settings.uiPreset === "pure-phone-style" ? "pb-28" : ""}`}>
        <p className="text-sm opacity-80">Scan a UPI QR to prepare a test payment. The camera does not verify bank ownership.</p>
        <div className="mt-6 aspect-square rounded-3xl bg-primary-foreground/10 border-2 border-primary-foreground/30 grid place-items-center relative overflow-hidden">
          <video ref={videoRef} autoPlay muted playsInline aria-label="QR camera preview" className={`absolute inset-0 h-full w-full object-cover ${scanning ? "" : "hidden"}`} />
          {!scanning && <QrCode className="h-24 w-24 opacity-40" />}
          {scanning && <div className="absolute inset-x-8 top-1/2 h-0.5 bg-primary-foreground/70 animate-pulse" />}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button type="button" onClick={() => document.getElementById("qr-gallery-input")?.click()} className="rounded-2xl bg-primary-foreground/10 px-4 py-4 text-left">
            <ImageIcon className="h-5 w-5 mb-2" />
            <div className="font-semibold">Upload QR</div>
            <div className="text-xs opacity-70">From gallery</div>
          </button>
          <button type="button" aria-pressed={torchOn} onClick={() => void toggleTorch()} className="rounded-2xl bg-primary-foreground/10 px-4 py-4 text-left">
            <Zap className="h-5 w-5 mb-2" />
            <div className="font-semibold">{torchOn ? "Flash on" : "Flash"}</div>
            <div className="text-xs opacity-70">Toggle torch</div>
          </button>
        </div>
        <input id="qr-gallery-input" type="file" accept="image/*" onChange={(event) => void scanUploadedQr(event)} className="sr-only" aria-label="Choose QR image from gallery" />
        <div className="mt-3 flex gap-2"><button type="button" onClick={() => scanning ? stopScanner() : void startScanner()} className="min-h-11 flex-1 rounded-xl border border-primary-foreground/30 bg-primary-foreground/10 px-3 text-sm font-semibold">{scanning ? "Stop camera" : "Start camera"}</button></div>
        {scannerMessage && <p role="status" className="mt-2 text-xs leading-relaxed opacity-90">{scannerMessage}</p>}

        <div className="mt-6 rounded-2xl bg-primary-foreground/10 p-4">
          <div className="text-xs uppercase tracking-wider opacity-70 font-semibold mb-2">
            UPI ID / QR Data
          </div>
          <div className="rounded-xl bg-background text-foreground px-3 py-2.5 flex items-center gap-2">
            <AtSign className="h-4 w-4 text-muted-foreground" />
            <input
              aria-label="UPI ID or QR Data"
              value={upi}
              onChange={(e) => {
                const value = e.target.value;
                setUpi(value);
                const parsed = parseUpiQrData(value);
                if (!recipientName.trim() && parsed?.recipientName) setRecipientName(parsed.recipientName);
              }}
              placeholder="name@okhdfcbank or upi://pay?pa=..."
              className="flex-1 bg-transparent outline-none text-sm"
            />
          </div>
          <div className="mt-3">
            <div className="mb-2 px-1 text-xs uppercase tracking-wider opacity-70 font-semibold">Recipient Name</div>
            <div className="rounded-xl bg-background text-foreground px-3 py-2.5 flex items-center gap-2">
              <input
                aria-label="Recipient Name"
                autoComplete="name"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Enter recipient full name"
                className="flex-1 bg-transparent outline-none text-sm"
              />
            </div>
          </div>
          {parsedInput && <div role="region" aria-label="QR information preview" className="mt-3 rounded-xl border border-primary-foreground/20 bg-primary-foreground/10 p-3 text-xs"><p className="font-semibold">QR information preview · not bank-verified</p><p className="mt-2 break-all">UPI ID: {parsedInput.upiId}</p><p className="mt-1">Recipient: {resolveRecipientName(recipientName, parsedInput.recipientName, "Not provided in QR")}</p><p className="mt-1">Fixed amount: {parsedInput.amount === undefined ? "No amount in QR" : `₹${parsedInput.amount.toFixed(2)}`}</p></div>}
          <div className="mt-3 rounded-xl bg-background text-foreground px-3 py-2.5 flex items-center gap-2">
            <span className="text-muted-foreground text-sm font-semibold">₹</span>
            <input
              aria-label="Optional Fixed Amount"
              value={parsedInput?.amount !== undefined ? String(parsedInput.amount) : amt}
              readOnly={parsedInput?.amount !== undefined}
              onChange={(e) => setAmt(e.target.value.replace(/[^\d.]/g, ""))}
              placeholder="Optional fixed amount"
              inputMode="decimal"
              className="flex-1 bg-transparent outline-none text-sm"
            />
          </div>
          <button
            onClick={proceed}
            disabled={!upi.trim()}
            className="mt-3 w-full rounded-xl bg-background text-foreground font-semibold py-3 disabled:opacity-40"
          >
            Continue
          </button>
        </div>
      </div>
    </MobileShell>
  );
}
