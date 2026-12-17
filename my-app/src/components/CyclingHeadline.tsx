"use client";

import React, { useEffect, useState, useMemo } from "react";

interface CyclingHeadlineProps {
  constant: string;
  contexts: string[];
  className?: string;
  fontFamily?: string;
}

export const CyclingHeadline: React.FC<CyclingHeadlineProps> = ({
  constant,
  contexts,
  className = "",
  fontFamily,
}) => {
  const [current, setCurrent] = useState(0);
  const [visibleCount, setVisibleCount] = useState(contexts[0]?.length ?? 0);
  const [direction, setDirection] = useState<"in" | "out">("out");

  useEffect(() => {
    let timeout: NodeJS.Timeout;

    if (direction === "in") {
      if (visibleCount < contexts[current].length) {
        timeout = setTimeout(() => setVisibleCount(visibleCount + 1), 85);
      } else {
        timeout = setTimeout(() => setDirection("out"), 1400);
      }
    } else {
      if (visibleCount > 0) {
        timeout = setTimeout(() => setVisibleCount(visibleCount - 1), 55);
      } else {
        timeout = setTimeout(() => {
          setCurrent((prev) => (prev + 1) % contexts.length);
          setDirection("in");
        }, 350);
      }
    }

    return () => clearTimeout(timeout);
  }, [visibleCount, direction, current, contexts]);

  const visibleText = [...contexts[current]].slice(0, visibleCount).join("");

  const longestContext = useMemo(() => {
    return contexts.reduce((a, b) => (a.length > b.length ? a : b), "");
  }, [contexts]);

  return (
    <h1 className="flex flex-col items-center lg:items-start">
      <span
        className={`bg-gradient-to-r from-gray-950 to-gray-700 bg-clip-text text-transparent font-extrabold leading-[1.08] tracking-tight ${className}`}
        style={{
          ...(fontFamily ? { fontFamily } : {}),
          WebkitTextFillColor: "transparent",
          padding: "0.25rem 0",
        }}
      >
        {constant}
      </span>

      <span className="h-14 sm:h-16 md:h-20 flex items-center mt-2 relative justify-center lg:justify-start">
        <span
          aria-hidden="true"
          className="text-red-600 text-3xl sm:text-4xl md:text-5xl font-semibold invisible whitespace-nowrap"
          style={{
            ...(fontFamily ? { fontFamily } : {}),
            lineHeight: "1.2",
            letterSpacing: "-0.01em",
          }}
        >
          {longestContext}
        </span>
        <span
          className={`absolute inset-y-0 left-1/2 -translate-x-1/2 lg:left-0 lg:translate-x-0 flex items-center text-red-600 text-3xl sm:text-4xl md:text-5xl font-semibold whitespace-nowrap ${
            visibleCount > 0 ? "visible" : "invisible"
          }`}
          style={{
            ...(fontFamily ? { fontFamily } : {}),
            lineHeight: "1.2",
            letterSpacing: "-0.01em",
          }}
        >
          {visibleText}
          <span
            aria-hidden="true"
            className="inline-block h-8 sm:h-9 md:h-11 w-1 bg-red-600 ml-2.5 align-middle"
            style={{
              animation: "blink 0.7s steps(1) infinite",
            }}
          />
        </span>
      </span>
    </h1>
  );
};
