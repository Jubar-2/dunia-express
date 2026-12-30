import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { ACTIVITY_POINTS } from "../_data";

function buildChartGeometry(
  width: number,
  height: number,
  padX: number,
  padTop: number,
  padBottom: number,
) {
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;
  const maxVal = Math.max(...ACTIVITY_POINTS.map((p) => p.value), 100);

  const coords = ACTIVITY_POINTS.map((point, index) => {
    const ratio =
      typeof point.x === "number"
        ? point.x / 100
        : ACTIVITY_POINTS.length > 1
          ? index / (ACTIVITY_POINTS.length - 1)
          : 0.5;
    const x = padX + ratio * usableW;
    const y = padTop + usableH - (point.value / maxVal) * usableH;
    return { x, y, label: point.label, value: point.value };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const first = coords[0];
  const last = coords[coords.length - 1];
  const baseY = height - padBottom;
  const areaPath = `${linePath} L ${last.x.toFixed(1)} ${baseY} L ${first.x.toFixed(1)} ${baseY} Z`;

  return { coords, linePath, areaPath };
}

export function ActivityCard() {
  const width = 460;
  const height = 108;
  const { coords, linePath, areaPath } = buildChartGeometry(
    width,
    height,
    10,
    12,
    0,
  );

  return (
    <section
      id="your-activity"
      aria-labelledby="your-activity-heading"
      className="overflow-hidden rounded-[14px] border border-[#D9D9D9] bg-white pt-[18px] shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-[18px]">
        <div className="flex items-center gap-[10px]">
          <span
            aria-hidden="true"
            className="inline-flex h-[18px] items-end gap-[3.5px]"
          >
            <span className="h-[11px] w-[4.5px] rounded-[1px] bg-[#060E5A]" />
            <span className="h-[18px] w-[4.5px] rounded-[1px] bg-[#D20808]" />
            <span className="h-[13px] w-[4.5px] rounded-[1px] bg-[#D20808]" />
          </span>
          <h2
            id="your-activity-heading"
            className="font-sans text-[20px] font-bold leading-[1.2] text-[#000000]"
          >
            Your Activity
          </h2>
        </div>

        <Link
          href="#recent-orders"
          className="inline-flex items-center gap-[5px] font-sans text-[13px] font-semibold text-[#C80A0A] transition-opacity hover:opacity-80"
        >
          <span>View Details</span>
          <ArrowRight className="h-[14px] w-[14px]" strokeWidth={2.2} />
        </Link>
      </div>

      {/* Content */}
      <div className="mt-[6px] flex flex-col gap-[12px] pl-[18px] pr-[18px] md:flex-row md:items-end md:justify-between md:pr-[28px] lg:pr-[64px]">
        {/* Latest activity item */}
        <div className="flex shrink-0 items-start gap-[14px] pb-[16px] pt-[12px]">
          <div className="flex h-[56px] w-[54px] shrink-0 items-center justify-center rounded-[10px] border border-[#DFDFDF] bg-white p-[4px]">
            <Image
              src="/figma/airpods-angle-3.png"
              alt="Air Pods 2 pro"
              width={44}
              height={44}
              unoptimized
              className="h-full w-full object-contain"
            />
          </div>

          <div className="flex items-center gap-[12px] pt-[2px]">
            <span className="inline-flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full bg-[#10BD29] text-white">
              <Check className="h-[14px] w-[14px]" strokeWidth={3.2} />
            </span>

            <p className="whitespace-nowrap font-sans text-[14px] text-[#222222]">
              <span className="font-medium">Order #DE20261025001</span>{" "}
              <span className="ml-[4px] font-semibold text-[#15A83B]">
                Delivered
              </span>
            </p>
          </div>
        </div>

        {/* Red area/line chart flush at bottom */}
        <div className="w-full min-w-0 max-w-[440px] flex-1">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label="Recent order activity chart"
            className="block h-auto w-full"
          >
            <defs>
              <linearGradient
                id="dashboardActivityFill"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#D90404" stopOpacity="0.62" />
                <stop offset="72%" stopColor="#E11D1D" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#E11D1D" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            <path d={areaPath} fill="url(#dashboardActivityFill)" />
            <path
              d={linePath}
              fill="none"
              stroke="#D20808"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {coords.map((point) => (
              <circle
                key={point.label}
                cx={point.x}
                cy={point.y}
                r="6.2"
                fill="#D20808"
              />
            ))}
          </svg>
        </div>
      </div>
    </section>
  );
}
