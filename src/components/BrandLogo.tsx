import React from "react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  subtitle?: string;
}

/**
 * Logo oficial Traço Psi — Ψ em traço contínuo cor petróleo (#29475A)
 * com pinceladas suaves deslocadas em sálvia (#6D8C7E) e terracota (#C97D60).
 */
export function BrandLogo({
  size = "md",
  showText = false,
  subtitle,
}: BrandLogoProps) {
  const iconSize =
    size === "lg" ? "h-16 w-16" : size === "sm" ? "h-9 w-9" : "h-11 w-11";
  const box =
    size === "lg"
      ? "h-20 w-20 rounded-3xl border border-areia-border bg-marfim shadow-sm"
      : size === "sm"
        ? "h-10 w-10 rounded-2xl border border-areia-border bg-marfim"
        : "h-12 w-12 rounded-2xl border border-areia-border bg-marfim shadow-sm";

  return (
    <div className="inline-flex items-center gap-3">
      <div className={`flex shrink-0 items-center justify-center ${box}`}>
        <svg
          viewBox="0 0 64 64"
          fill="none"
          className={iconSize}
          aria-hidden="true"
        >
          {/* Sombra sálvia à esquerda */}
          <path
            d="M14 16C19 16 18 33 26 33C31 33 32 14 34 14C36 14 33 29 30 35"
            stroke="#6D8C7E"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.45"
          />
          {/* Sombra terracota à direita */}
          <path
            d="M31 39C27 44 26 52 29 53C33 54 34 42 40 37C46 32 50 22 52 16"
            stroke="#C97D60"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.5"
          />
          {/* Traço principal contínuo Ψ em Petróleo (#29475A) */}
          <path
            d="M15 16C20 16 18 35 27 35C32 35 33 14 36 14C39 14 34 32 31 40C28 48 27 52 30 53C33 54 34 44 39 38C45 31 48 20 52 16"
            stroke="#29475A"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M33 33C35 29 36 25 36.5 21"
            stroke="#29475A"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.9"
          />
        </svg>
      </div>
      {showText && (
        <div className="text-left">
          <p className="inline-flex items-baseline gap-1 font-script leading-none">
            <span className="text-2xl font-semibold text-petroleo-600">
              Traço
            </span>
            <span className="translate-y-0.5 text-lg font-semibold text-terracota-500">
              Psi
            </span>
          </p>
          {subtitle && (
            <p className="mt-0.5 text-[11px] text-slate-500">{subtitle}</p>
          )}
        </div>
      )}
    </div>
  );
}
