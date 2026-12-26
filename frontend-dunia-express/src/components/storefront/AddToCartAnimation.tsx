"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";

export interface AddToCartAnimationProps {
  /** Increment this key on every click to replay the animation cleanly */
  triggerKey: number;
  /** Optional scale multiplier (e.g. 1 for ProductCard, 1.25 for ProductDetailsView) */
  scale?: number;
}

export function AddToCartAnimation({
  triggerKey,
  scale = 1,
}: AddToCartAnimationProps) {
  const [dismissedKey, setDismissedKey] = React.useState(0);
  const visibleKey = triggerKey > 0 && dismissedKey !== triggerKey ? triggerKey : null;

  React.useEffect(() => {
    if (triggerKey <= 0) return;
    const timer = window.setTimeout(() => {
      setDismissedKey(triggerKey);
    }, 1250);
    return () => window.clearTimeout(timer);
  }, [triggerKey]);

  return (
    <AnimatePresence>
      {visibleKey !== null && (
        <motion.div
          key={visibleKey}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          style={{ transform: `translateX(-50%) scale(${scale})` }}
          className="pointer-events-none absolute bottom-[calc(100%-10px)] left-1/2 z-40 h-[108px] w-[140px] origin-bottom select-none"
        >
          {/* Glowing concentric ripple rings on top of the button */}
          <svg
            viewBox="0 0 140 108"
            fill="none"
            className="h-full w-full overflow-visible"
          >
            <defs>
              <linearGradient
                id={`cartFront-${visibleKey}`}
                x1="0"
                y1="0"
                x2="1"
                y2="1"
              >
                <stop offset="0%" stopColor="#ef4444" />
                <stop offset="100%" stopColor="#d20808" />
              </linearGradient>
              <linearGradient
                id={`giftBody-${visibleKey}`}
                x1="0"
                y1="0"
                x2="1"
                y2="1"
              >
                <stop offset="0%" stopColor="#d20808" />
                <stop offset="100%" stopColor="#991b1b" />
              </linearGradient>
              <radialGradient
                id={`ringGlow-${visibleKey}`}
                cx="50%"
                cy="50%"
                r="50%"
              >
                <stop offset="0%" stopColor="#d20808" stopOpacity="0.4" />
                <stop offset="70%" stopColor="#f87171" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#d20808" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Base glow */}
            <motion.ellipse
              cx="70"
              cy="94"
              rx="46"
              ry="10"
              fill={`url(#ringGlow-${visibleKey})`}
              initial={{ scale: 0.2, opacity: 0 }}
              animate={{ scale: [0.2, 1.1, 1.25], opacity: [0, 0.9, 0] }}
              transition={{ duration: 1.05, times: [0, 0.4, 1], ease: "easeOut" }}
              style={{ transformOrigin: "70px 94px" }}
            />

            {/* Ripple ring 1 */}
            <motion.ellipse
              cx="70"
              cy="94"
              rx="34"
              ry="7.5"
              stroke="#d20808"
              strokeWidth="1.6"
              initial={{ scale: 0.35, opacity: 0 }}
              animate={{ scale: [0.35, 1.15, 1.45], opacity: [0, 0.95, 0] }}
              transition={{
                duration: 0.95,
                delay: 0.28,
                ease: "easeOut",
              }}
              style={{ transformOrigin: "70px 94px" }}
            />

            {/* Ripple ring 2 */}
            <motion.ellipse
              cx="70"
              cy="94"
              rx="48"
              ry="10.5"
              stroke="#f87171"
              strokeWidth="1.2"
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: [0.3, 1.08, 1.35], opacity: [0, 0.8, 0] }}
              transition={{
                duration: 1.0,
                delay: 0.38,
                ease: "easeOut",
              }}
              style={{ transformOrigin: "70px 94px" }}
            />

            {/* Motion trail arc */}
            <motion.path
              d="M42 10 Q66 16 74 52"
              stroke="#fca5a5"
              strokeWidth="2"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{
                pathLength: [0, 1, 1],
                opacity: [0, 0.85, 0],
              }}
              transition={{ duration: 0.55, times: [0, 0.55, 1], ease: "easeOut" }}
            />
            <motion.path
              d="M52 24 Q68 28 73 50"
              stroke="#ef4444"
              strokeWidth="1.3"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{
                pathLength: [0, 1, 1],
                opacity: [0, 0.65, 0],
              }}
              transition={{
                duration: 0.5,
                delay: 0.05,
                times: [0, 0.55, 1],
                ease: "easeOut",
              }}
            />

            {/* Shopping cart group (bounces when gift lands) */}
            <motion.g
              initial={{ y: 12, scale: 0.72, opacity: 0 }}
              animate={{
                y: [12, 0, 5, -2, 0],
                scale: [0.72, 1, 1.05, 0.98, 1],
                opacity: [0, 1, 1, 1, 1],
              }}
              transition={{
                duration: 0.85,
                times: [0, 0.25, 0.52, 0.76, 1],
                ease: "easeOut",
              }}
              style={{ transformOrigin: "70px 82px" }}
            >
              {/* Handle */}
              <path
                d="M36 53 H44 L47 60"
                stroke="#d20808"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Cart basket back grid */}
              <path
                d="M46 58 L98 63 L93 81 H52 L46 58 Z"
                fill="#e2e8f0"
                fillOpacity="0.32"
                stroke="#cbd5e1"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              {/* Wireframe grid lines */}
              <path
                d="M54 59 L58 81 M64 60 L67 81 M74 61 L76 81 M84 62 L85 81 M49 69 H96"
                stroke="#cbd5e1"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeOpacity="0.85"
              />

              {/* Dropping gift box tucked inside the cart */}
              <motion.g
                initial={{ x: -24, y: -44, rotate: -22, scale: 0.8, opacity: 0 }}
                animate={{
                  x: [-24, -6, 0, 0],
                  y: [-44, -14, 3, 0],
                  rotate: [-22, -6, 14, 10],
                  scale: [0.8, 1, 0.96, 1],
                  opacity: [0, 1, 1, 1],
                }}
                transition={{
                  duration: 0.62,
                  delay: 0.08,
                  times: [0, 0.48, 0.8, 1],
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ transformOrigin: "74px 55px" }}
              >
                {/* Gift cube */}
                <rect
                  x="61"
                  y="41"
                  width="26"
                  height="24"
                  rx="3"
                  fill={`url(#giftBody-${visibleKey})`}
                  stroke="#991b1b"
                  strokeWidth="1"
                />
                {/* Vertical yellow ribbon */}
                <rect x="71.5" y="41" width="5" height="24" fill="#fde68a" />
                {/* Horizontal yellow ribbon */}
                <rect x="61" y="50.5" width="26" height="4.5" fill="#fef08a" />
                {/* Ribbon bow loops */}
                <path
                  d="M74 41 C69 34, 63 36, 68 41 C72 41, 74 41, 74 41 Z"
                  fill="#fde047"
                />
                <path
                  d="M74 41 C79 34, 85 36, 80 41 C76 41, 74 41, 74 41 Z"
                  fill="#fef08a"
                />
              </motion.g>

              {/* Purple front face of cart so the gift looks inside */}
              <path
                d="M78 62 L99 63 L93 82 H74 L78 62 Z"
                fill={`url(#cartFront-${visibleKey})`}
                stroke="#fca5a5"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />

              {/* Cart lower frame */}
              <path
                d="M52 81 L55 88 H91"
                stroke="#94a3b8"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Wheels */}
              <circle cx="59" cy="92" r="4.2" fill="#334155" stroke="#cbd5e1" strokeWidth="1.5" />
              <circle cx="87" cy="92" r="4.2" fill="#334155" stroke="#cbd5e1" strokeWidth="1.5" />
            </motion.g>

            {/* Golden sparkle bursts around the cart on impact */}
            {[
              { x1: 99, y1: 42, x2: 108, y2: 34, d: 0.36 },
              { x1: 104, y1: 50, x2: 114, y2: 47, d: 0.4 },
              { x1: 102, y1: 58, x2: 111, y2: 61, d: 0.42 },
              { x1: 37, y1: 74, x2: 28, y2: 71, d: 0.4 },
              { x1: 40, y1: 82, x2: 31, y2: 85, d: 0.44 },
            ].map((s, idx) => (
              <motion.line
                key={idx}
                x1={s.x1}
                y1={s.y1}
                x2={s.x2}
                y2={s.y2}
                stroke="#fde047"
                strokeWidth="2.2"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: [0, 1, 0], opacity: [0, 1, 0] }}
                transition={{
                  duration: 0.45,
                  delay: s.d,
                  times: [0, 0.45, 1],
                  ease: "easeOut",
                }}
              />
            ))}

            {/* Small floating sparkle dots */}
            {[
              { cx: 109, cy: 74, r: 1.8, d: 0.44 },
              { cx: 34, cy: 64, r: 1.6, d: 0.42 },
              { cx: 94, cy: 29, r: 1.5, d: 0.38 },
            ].map((dot, idx) => (
              <motion.circle
                key={`dot-${idx}`}
                cx={dot.cx}
                cy={dot.cy}
                r={dot.r}
                fill="#fef08a"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1.3, 0], opacity: [0, 1, 0] }}
                transition={{ duration: 0.48, delay: dot.d, ease: "easeOut" }}
                style={{ transformOrigin: `${dot.cx}px ${dot.cy}px` }}
              />
            ))}
          </svg>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
