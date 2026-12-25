import Link from "next/link";

interface ServiceCardItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  icon:
    | {
        kind: "single";
        src: string;
        alt: string;
        className: string;
      }
    | {
        kind: "stacked-bill";
        frontSrc: string;
        backSrc: string;
        alt: string;
      };
}

const SERVICE_CARDS: ServiceCardItem[] = [
  {
    id: "bill-recharge",
    title: "Bill & Recharge",
    subtitle: "All Operators",
    href: "/services/bill-recharge",
    icon: {
      kind: "stacked-bill",
      frontSrc: "/figma/89a4669c5b7447881846fc3aa7c4189fd2e25c4f.png",
      backSrc: "/figma/1386ec9f739f8fceccfec8d09e7a73b21ab9a18f.png",
      alt: "Mobile recharge and utility bill payment",
    },
  },
  {
    id: "smm-service",
    title: "SMM Service",
    subtitle: "Facebook, TikTok, Instagram",
    href: "/services/smm",
    icon: {
      kind: "single",
      src: "/figma/3d0ace81d93594da0357beb997ef37ace7824491.png",
      alt: "Social media marketing services",
      className: "mt-[3px] h-[96px] w-[96px] object-contain",
    },
  },
  {
    id: "money-exchange",
    title: "Money Exchange",
    subtitle: "Binance, Bitget, PayPal",
    href: "/services/money-exchange",
    icon: {
      kind: "single",
      src: "/figma/de4396da9abbdf0f43b572417a243bb0c41504e8.png",
      alt: "International money exchange",
      className: "mt-[8px] h-[89px] w-[89px] object-contain",
    },
  },
  {
    id: "diamond-top-up",
    title: "Diamond Top Up",
    subtitle: "Games & Apps",
    href: "/services/diamond-top-up",
    icon: {
      kind: "single",
      src: "/figma/3e2d7e021a80a2812ad928c7ed6ed411436ae2be.png",
      alt: "Gaming diamond top up",
      className: "mt-[11px] h-[80px] w-[80px] -translate-x-[5px] object-contain",
    },
  },
  {
    id: "travels",
    title: "Travels",
    subtitle: "Train, Bus, Airplane",
    href: "/services/travels",
    icon: {
      kind: "single",
      src: "/figma/79e6ddb96ae60752a14359ab85fdb36c60b27b9e.png",
      alt: "Travel ticket booking",
      className: "mt-[4px] h-[96px] w-[96px] object-contain",
    },
  },
];

export function ServiceCards() {
  return (
    <section
      aria-label="Services"
      className="mt-[14px] w-full bg-white antialiased"
      style={{ transform: "translateZ(0)" }}
    >
      {/* Top section divider bar */}
      <div aria-hidden="true" className="h-[9px] w-full bg-[#d3d3d3]" />

      {/* 5-card responsive grid */}
      <div className="box-border w-full px-[20px] py-[10px]">
        <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {SERVICE_CARDS.map((card) => (
            <Link
              key={card.id}
              href={card.href}
              className="group box-border flex min-h-[168px] flex-col items-center justify-center rounded-[14px] border border-[#e9e9e9] bg-white px-[12px] py-[12px] transition-colors hover:border-[#d3d3d3]"
            >
              {/* Icon slot */}
              <div className="flex h-[100px] w-full items-start justify-center">
                {card.icon.kind === "stacked-bill" ? (
                  <div
                    className="relative h-[100px] w-[163px]"
                    style={{
                      filter: "drop-shadow(0px 4px 3px rgba(0, 0, 0, 0.22))",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={card.icon.backSrc}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute left-[55px] top-[-1px] h-[108px] w-[108px] select-none object-contain"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={card.icon.frontSrc}
                      alt={card.icon.alt}
                      className="pointer-events-none relative z-10 mt-[11px] h-[84px] w-[83px] select-none object-contain"
                    />
                  </div>
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={card.icon.src}
                    alt={card.icon.alt}
                    className={`pointer-events-none select-none ${card.icon.className}`}
                  />
                )}
              </div>

              {/* Title */}
              <h3 className="mt-[4px] text-center text-[17.5px] font-bold leading-[1.2] tracking-[-0.01em] text-black">
                {card.title}
              </h3>

              {/* Subtitle */}
              <p className="mt-[6px] text-center text-[12.5px] font-normal leading-[1.3] tracking-[0em] text-[#666666]">
                {card.subtitle}
              </p>
            </Link>
          ))}
        </div>
      </div>

      {/* Bottom section divider bar */}
      <div aria-hidden="true" className="h-[9px] w-full bg-[#d3d3d3]" />
    </section>
  );
}
