import React from "react";

type Props = {
  name:
    | "search"
    | "pin"
    | "arrowRight"
    | "dollar"
    | "calculator"
    | "hand"
    | "x"
    | "linkedin"
    | "instagram"
    | "pinterest"
    | "youtube";
  className?: string;
};

export function Icon({ name, className }: Props) {
  const common = `size-5 ${className ?? ""}`;
  switch (name) {
    case "search":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M10.5 18.5a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M16.5 16.5 21 21"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "pin":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 22s7-4.5 7-12a7 7 0 1 0-14 0c0 7.5 7 12 7 12Z"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path d="M12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" fill="currentColor" />
        </svg>
      );
    case "arrowRight":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 12h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M13 6l6 6-6 6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "dollar":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 2v20"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M16.5 7.5c0-2-1.8-3.5-4.5-3.5S7.5 5.5 7.5 7.5 9.3 11 12 11s4.5 1.5 4.5 3.5S14.7 18 12 18s-4.5-1.5-4.5-3.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "calculator":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path d="M8 6h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M8 11h2M12 11h2M16 11h0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M8 15h2M12 15h2M16 15h0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M8 19h2M12 19h2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "hand":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M7 12V6a1 1 0 0 1 2 0v6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M11 12V4a1 1 0 0 1 2 0v8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M15 12V5a1 1 0 1 1 2 0v9"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M7 12c0 6 2.5 9 7 9 3 0 5-2 5-5v-3"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "x":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M6 6l12 12M18 6 6 18"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "linkedin":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M4.98 3.5A2.5 2.5 0 1 1 5 8.5a2.5 2.5 0 0 1-.02-5ZM3 9h4v12H3V9Zm7 0h3.8v1.7h.1c.5-1 1.8-2 3.8-2 4.1 0 4.9 2.7 4.9 6.2V21h-4v-5.2c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21H10V9Z" />
        </svg>
      );
    case "instagram":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Z"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path d="M17.5 6.5h.01" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "pinterest":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12.2 2C6.7 2 3 5.7 3 10.6c0 3 1.7 5.6 4.4 6.6-.1-.6-.2-1.5 0-2.1l.9-3.6s-.2-.5-.2-1.3c0-1.2.7-2 1.6-2 .8 0 1.2.6 1.2 1.3 0 .8-.5 2-.7 3.1-.2.9.5 1.6 1.4 1.6 1.7 0 3-2.2 3-4.9 0-2-1.3-3.5-3.9-3.5-2.9 0-4.8 2.2-4.8 4.6 0 .8.2 1.4.5 1.9.1.1.1.2.1.3l-.2 1c-.1.3-.3.4-.6.3-1.7-.7-2.5-2.5-2.5-4.5 0-3.4 2.8-7.5 8.6-7.5 4.5 0 7.5 3.2 7.5 6.7 0 4.6-2.6 8.1-6.4 8.1-1.3 0-2.6-.7-3-1.5l-.6 2.2c-.2.7-.6 1.5-1 2.1.9.3 1.9.4 2.9.4 5.5 0 9.2-3.7 9.2-8.6C21.4 5.8 17.7 2 12.2 2Z" />
        </svg>
      );
    case "youtube":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M21.6 7.2a3 3 0 0 0-2.1-2.1C17.7 4.6 12 4.6 12 4.6s-5.7 0-7.5.5A3 3 0 0 0 2.4 7.2 31.4 31.4 0 0 0 2 12a31.4 31.4 0 0 0 .4 4.8 3 3 0 0 0 2.1 2.1c1.8.5 7.5.5 7.5.5s5.7 0 7.5-.5a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 22 12a31.4 31.4 0 0 0-.4-4.8ZM10 15.3V8.7L16 12l-6 3.3Z" />
        </svg>
      );
  }
}

