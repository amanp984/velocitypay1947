import { useId, useState, type ReactNode } from "react";
import type { PhonePeHomeIconCropShape } from "@/lib/phonepe-home-icons";

export type PhonePeHomeIllustrationKind =
  | "transferPhone"
  | "transferBank"
  | "transferWalletOffer"
  | "transferWalletCard"
  | "billMobile"
  | "billRent"
  | "billElectricity"
  | "billLoan"
  | "sim";

type IllustrationProps = {
  kind: PhonePeHomeIllustrationKind;
  className?: string;
  imageUrl?: string;
  cropShape?: PhonePeHomeIconCropShape;
  imageTestId?: string;
};

type PhonePeHomeImageProps = {
  url: string;
  shape: PhonePeHomeIconCropShape;
  className: string;
  fallback: ReactNode;
  testId?: string;
};

export function PhonePeHomeImage({ url, shape, className, fallback, testId }: PhonePeHomeImageProps) {
  const [failedUrl, setFailedUrl] = useState("");
  const imageFailed = failedUrl === url;
  return <span className={`relative block shrink-0 overflow-hidden ${shape === "circle" ? "rounded-full" : "rounded-xl"} ${className}`.trim()}>
    {imageFailed
      ? <span {...(testId ? { "data-testid": `${testId}-fallback` } : {})}>{fallback}</span>
      : <img
        src={url}
        alt=""
        aria-hidden="true"
        width={96}
        height={96}
        {...(testId ? { "data-testid": testId } : {})}
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setFailedUrl(url)}
        className="absolute inset-0 h-full w-full object-contain"
      />}
  </span>;
}

function IllustrationDefs({ id }: { id: string }) {
  const fill = (name: string) => `home-art-${id}-${name}`;
  return <defs>
    <linearGradient id={fill("phone")} x1="24" y1="10" x2="70" y2="86" gradientUnits="userSpaceOnUse">
      <stop stopColor="#5942A6" />
      <stop offset="1" stopColor="#21194D" />
    </linearGradient>
    <linearGradient id={fill("screen")} x1="32" y1="18" x2="64" y2="72" gradientUnits="userSpaceOnUse">
      <stop stopColor="#EAFBFF" />
      <stop offset="1" stopColor="#A7DDF4" />
    </linearGradient>
    <linearGradient id={fill("purple")} x1="24" y1="24" x2="73" y2="78" gradientUnits="userSpaceOnUse">
      <stop stopColor="#9C7BFA" />
      <stop offset=".52" stopColor="#7046DB" />
      <stop offset="1" stopColor="#4830A4" />
    </linearGradient>
    <linearGradient id={fill("blue")} x1="22" y1="20" x2="73" y2="76" gradientUnits="userSpaceOnUse">
      <stop stopColor="#63D7EE" />
      <stop offset="1" stopColor="#3184D7" />
    </linearGradient>
    <linearGradient id={fill("gold")} x1="31" y1="24" x2="68" y2="73" gradientUnits="userSpaceOnUse">
      <stop stopColor="#FFE58B" />
      <stop offset="1" stopColor="#F4A830" />
    </linearGradient>
    <linearGradient id={fill("mint")} x1="23" y1="20" x2="71" y2="77" gradientUnits="userSpaceOnUse">
      <stop stopColor="#A9F0D8" />
      <stop offset="1" stopColor="#36BCA9" />
    </linearGradient>
    <linearGradient id={fill("coral")} x1="31" y1="24" x2="69" y2="75" gradientUnits="userSpaceOnUse">
      <stop stopColor="#FFAC86" />
      <stop offset="1" stopColor="#F15F72" />
    </linearGradient>
    <filter id={fill("shadow")} x="-28%" y="-24%" width="156%" height="166%" colorInterpolationFilters="sRGB">
      <feDropShadow dx="0" dy="3" stdDeviation="2.4" floodColor="#30204F" floodOpacity=".23" />
    </filter>
  </defs>;
}

export function PhonePeHomeIllustration({ kind, className, imageUrl, cropShape = "rounded-square", imageTestId }: IllustrationProps) {
  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  if (imageUrl) {
    return <PhonePeHomeImage
      url={imageUrl}
      shape={cropShape}
      className={className ?? ""}
      fallback={<PhonePeHomeIllustration kind={kind} className={className ?? ""} />}
      {...(imageTestId ? { testId: imageTestId } : {})}
    />;
  }
  const resource = (name: string) => `url(#home-art-${instanceId}-${name})`;
  const shadow = resource("shadow");

  let artwork: ReactNode;
  switch (kind) {
    case "transferPhone":
      artwork = <g filter={shadow}>
        <path d="M34 8h28c5 0 9 4 9 9v62c0 5-4 9-9 9H34c-5 0-9-4-9-9V17c0-5 4-9 9-9Z" fill={resource("phone")} />
        <rect x="31" y="19" width="34" height="52" rx="4" fill={resource("screen")} />
        <path d="M42 14h12" stroke="#BDB4E6" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M39.1 33.2c-1.7-1.7-4.4-1.7-6.1 0l-2.2 2.2c-1.4 1.4-1.7 3.6-.7 5.3 3.8 7.3 9.8 13.3 17.1 17.1 1.7.9 3.9.7 5.3-.7l2.2-2.2c1.7-1.7 1.7-4.4 0-6.1l-3.5-3.5c-1.3-1.3-3.3-1.6-4.9-.7l-2.4 1.3a24.8 24.8 0 0 1-6.9-6.9l1.3-2.4c.9-1.6.6-3.6-.7-4.9l-3.5-3.5Z" fill="#6145BD" />
        <circle cx="48" cy="78" r="3" fill="#C9C0F2" />
        <path d="M72 23c4 3 6 7 6 12" stroke="#F7D969" strokeWidth="3" strokeLinecap="round" />
      </g>;
      break;
    case "transferBank":
      artwork = <g filter={shadow}>
        <ellipse cx="48" cy="78" rx="34" ry="6" fill="#251A4A" fillOpacity=".12" />
        <path d="m14 36 34-22 34 22H14Z" fill={resource("purple")} />
        <path d="M20 38h56v7H20z" fill="#F9D56C" />
        <path d="M23 70h50v7H23z" fill="#6B50C2" />
        <path d="M18 78h60v5H18z" fill="#33256D" />
        <path d="M29 47h8v22h-8zM44 47h8v22h-8zM59 47h8v22h-8z" fill="#FFF8E3" />
        <path d="M25 47h3v22h-3zM39 47h3v22h-3zM54 47h3v22h-3zM69 47h3v22h-3z" fill="#9D7CEB" />
        <circle cx="48" cy="32" r="4" fill="#FFE28A" />
      </g>;
      break;
    case "transferWalletOffer":
      artwork = <g filter={shadow}>
        <path d="M19 36c0-5 4-9 9-9h42c5 0 8 4 8 9v7H28c-5 0-9 4-9 9V36Z" fill="#F6D16E" />
        <path d="M19 44h54c5 0 9 4 9 9v21c0 5-4 9-9 9H28c-5 0-9-4-9-9V44Z" fill={resource("purple")} />
        <path d="M19 48c0-3 3-6 7-6h51v10H30c-6 0-11 3-11 8V48Z" fill="#6B4ACD" />
        <path d="M59 53h21v16H59c-4 0-7-4-7-8s3-8 7-8Z" fill="#352678" />
        <circle cx="62" cy="61" r="2.4" fill="#FFE08A" />
        <circle cx="69" cy="32" r="14" fill={resource("gold")} stroke="#FFF5C9" strokeWidth="2" />
        <text x="69" y="37" fill="#82521D" fontSize="15" fontWeight="800" textAnchor="middle">₹</text>
        <path d="m28 34 4-4 4 4" stroke="#FFF4C3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="10" y="70" width="28" height="13" rx="6.5" fill={resource("coral")} stroke="#FFF" strokeWidth="2" />
        <text x="24" y="79" fill="#FFF" fontSize="6.5" fontWeight="800" letterSpacing=".3" textAnchor="middle">OFFER</text>
      </g>;
      break;
    case "transferWalletCard":
      artwork = <g filter={shadow}>
        <path d="M21 32c0-5 4-9 9-9h39c5 0 8 4 8 9v9H30c-5 0-9 4-9 9V32Z" fill="#FFE6A5" />
        <path d="M18 44h56c5 0 9 4 9 9v20c0 5-4 9-9 9H27c-5 0-9-4-9-9V44Z" fill={resource("blue")} />
        <path d="M18 50c0-4 3-7 7-7h58v9H31c-7 0-13 3-13 9V50Z" fill="#67CDE3" />
        <path d="M60 54h23v16H60c-4 0-7-4-7-8s3-8 7-8Z" fill="#286FB5" />
        <circle cx="62" cy="62" r="2.3" fill="#FFE38D" />
        <circle cx="42" cy="34" r="15" fill="#FFF9E8" stroke="#F8C45E" strokeWidth="3" />
        <text x="42" y="40" fill="#DA8B25" fontSize="17" fontWeight="800" textAnchor="middle">₹</text>
        <path d="M27 76h20" stroke="#B9F5ED" strokeWidth="2" strokeLinecap="round" />
      </g>;
      break;
    case "billMobile":
      artwork = <g filter={shadow}>
        <path d="M34 9h28c5 0 9 4 9 9v60c0 5-4 9-9 9H34c-5 0-9-4-9-9V18c0-5 4-9 9-9Z" fill={resource("phone")} />
        <rect x="31" y="21" width="34" height="48" fill={resource("screen")} />
        <path d="M42 15h12" stroke="#BFB6E5" strokeWidth="2.5" strokeLinecap="round" />
        <path d="m53 28-14 19h9l-4 15 15-21h-9l3-13Z" fill={resource("gold")} stroke="#FFF4BF" strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="48" cy="77" r="3" fill="#C7BDF0" />
        <path d="M72 29c4 3 6 7 6 11" stroke="#F18D69" strokeWidth="3" strokeLinecap="round" />
      </g>;
      break;
    case "billRent":
      artwork = <g filter={shadow}>
        <path d="m15 43 31-27 31 27v33c0 4-3 7-7 7H22c-4 0-7-3-7-7V43Z" fill="#F8B86D" />
        <path d="m12 43 34-30 20 18" stroke="#E97870" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M33 55c0-5 4-9 9-9h41c4 0 7 3 7 7v20c0 4-3 7-7 7H42c-5 0-9-4-9-9V55Z" fill="#4C43A0" />
        <path d="M33 58h57v6H43c-4 0-8 2-10 5V58Z" fill="#7773CE" />
        <rect x="45" y="67" width="10" height="7" rx="1.5" fill="#FFD36D" />
        <text x="74" y="76" fill="#FFF4D1" fontSize="11" fontWeight="800" textAnchor="middle">₹</text>
        <path d="M25 48h11v22H25z" fill="#E6F5F5" />
        <path d="M47 25v8M40 29h14" stroke="#FFF4CD" strokeWidth="2.5" strokeLinecap="round" />
      </g>;
      break;
    case "billElectricity":
      artwork = <g filter={shadow}>
        <path d="M48 13c-15 0-25 11-25 25 0 10 5 16 11 22 3 3 5 7 5 11h18c0-4 2-8 5-11 6-6 11-12 11-22 0-14-10-25-25-25Z" fill={resource("gold")} />
        <path d="M35 39c0-8 5-14 13-14" stroke="#FFF8CF" strokeWidth="5" strokeLinecap="round" />
        <rect x="40" y="70" width="16" height="6" rx="2" fill="#6451B8" />
        <rect x="42" y="78" width="12" height="5" rx="2" fill="#3DB7A5" />
        <path d="m47 38-7 11h7l-2 10 11-15h-7l3-6Z" fill="#FFF" stroke="#F19A37" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M48 6v5M18 23l5 4M78 23l-5 4M15 48h7M81 48h-7" stroke="#F17F77" strokeWidth="3" strokeLinecap="round" />
        <circle cx="30" cy="17" r="3" fill="#7FC9EB" />
        <circle cx="66" cy="17" r="3" fill="#A68AEF" />
      </g>;
      break;
    case "billLoan":
      artwork = <g filter={shadow}>
        <rect x="45" y="11" width="38" height="43" rx="7" fill="#FFFDF6" stroke="#BBA8EF" strokeWidth="3" />
        <path d="M45 20c0-5 3-8 8-8h22c5 0 8 3 8 8v7H45v-7Z" fill={resource("purple")} />
        <path d="M56 8v9M72 8v9" stroke="#6951BC" strokeWidth="4" strokeLinecap="round" />
        <path d="M54 35h7M68 35h7M54 43h7" stroke="#9E8BD7" strokeWidth="3" strokeLinecap="round" />
        <path d="M22 40 48 30l25 10v7c0 17-11 29-25 34-14-5-26-17-26-34v-7Z" fill={resource("gold")} />
        <path d="M22 43 48 34l25 9" stroke="#FFF1B9" strokeWidth="3" strokeLinecap="round" />
        <path d="M41 49c2-3 4-4 7-4s5 2 5 4-2 4-5 4-5 2-5 4 2 4 5 4 6-2 7-4M48 42v22" stroke="#9A5E22" strokeWidth="2.5" strokeLinecap="round" />
        <path d="m42 34 6-7 7 7" fill="#F07E69" />
      </g>;
      break;
    case "sim":
      artwork = <g filter={shadow}>
        <path d="M28 12h30l16 16v47c0 5-4 9-9 9H28c-5 0-9-4-9-9V21c0-5 4-9 9-9Z" fill={resource("mint")} stroke="#FFF" strokeWidth="3" />
        <path d="M58 12v15c0 2 2 4 4 4h12" fill="#DDF9EA" />
        <rect x="33" y="36" width="31" height="29" rx="5" fill="#F9D579" stroke="#FFF4C5" strokeWidth="2" />
        <path d="M38 42h8v7h-8zM51 42h8v7h-8zM38 52h8v7h-8zM51 52h8v7h-8z" fill="#D88B3D" />
        <text x="48" y="75" fill="#167B72" fontSize="9" fontWeight="900" letterSpacing="1.4" textAnchor="middle">SIM</text>
        <circle cx="27" cy="25" r="2" fill="#D9FFF0" />
        <path d="M68 65v8" stroke="#FFF" strokeWidth="2" strokeLinecap="round" />
      </g>;
      break;
  }

  return <svg className={`phone-pe-home-illustration ${className ?? ""}`.trim()} viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <IllustrationDefs id={instanceId} />
    {artwork}
  </svg>;
}