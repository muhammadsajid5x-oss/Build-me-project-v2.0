import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../auth/AuthContext";

type SearchItem = {
  readonly path: string;
  readonly label: string;
  readonly description: string;
  readonly keywords: string;
};

export interface SearchBarProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly placeholder?: string;
  readonly className?: string;
  readonly "aria-label"?: string;
}

const ADMIN_SEARCH_ITEMS: SearchItem[] = [
  {
    path: "/",
    label: "Dashboard",
    description: "Admin dashboard overview",
    keywords: "dashboard overview home",
  },
  {
    path: "/users",
    label: "Users",
    description: "Manage dashboard users",
    keywords: "users user accounts admin normal",
  },
  {
    path: "/leads",
    label: "Leads",
    description: "View and manage leads",
    keywords: "leads ownership audit talk to us",
  },
  {
    path: "/bookings",
    label: "Bookings",
    description: "View service bookings",
    keywords: "bookings booking work with me",
  },
  {
    path: "/quick-wins",
    label: "Get Quick Wins",
    description: "Ownership Audit, Learning Circle and Toolkit",
    keywords: "quick wins ownership audit learning circle toolkit",
  },
  {
    path: "/talk-to-us",
    label: "Talk To Us",
    description: "View visitor contact requests",
    keywords: "talk contact message whatsapp call",
  },
  {
    path: "/feedback",
    label: "Feedback",
    description: "View visitor feedback",
    keywords: "feedback rating complaint suggestion score",
  },
  {
    path: "/analytics",
    label: "Analytics",
    description: "View product analytics",
    keywords: "analytics viewed clicked completed abandoned events",
  },
  {
    path: "/invoices",
    label: "Invoices",
    description: "View invoices",
    keywords: "invoice invoices payment",
  },
];

const NORMAL_SEARCH_ITEMS: SearchItem[] = [
  {
    path: "/",
    label: "Dashboard",
    description: "Dashboard overview",
    keywords: "dashboard overview home",
  },
  {
    path: "/users",
    label: "Users",
    description: "View dashboard users",
    keywords: "users user accounts",
  },
];

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

export function SearchBar({
  value,
  onChange,
  placeholder = "Search dashboard...",
  className = "",
  "aria-label": ariaLabel = "Search dashboard",
}: SearchBarProps) {
  const navigate = useNavigate();
  const { user } = useAuth();

  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const [localValue, setLocalValue] = useState(value);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const isAdmin = user?.app_metadata?.role === "admin";

  const searchItems = isAdmin ? ADMIN_SEARCH_ITEMS : NORMAL_SEARCH_ITEMS;

  const normalizedQuery = normalize(localValue);

  const results = useMemo(() => {
    if (!normalizedQuery) {
      return [];
    }

    return searchItems.filter((item) => {
      const searchableText = normalize(
        `${item.label} ${item.description} ${item.keywords}`,
      );

      return searchableText.includes(normalizedQuery);
    });
  }, [normalizedQuery, searchItems]);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  useEffect(() => {
    setActiveIndex(0);
  }, [normalizedQuery]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target;

      if (
        target instanceof Node &&
        !inputRef.current?.contains(target) &&
        !resultsRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [open]);

  const handleChange = (nextValue: string) => {
    setLocalValue(nextValue);
    onChange(nextValue);
    setOpen(Boolean(normalize(nextValue)));
  };

  const handleClear = () => {
    setLocalValue("");
    onChange("");
    setOpen(false);
    setActiveIndex(0);
    inputRef.current?.focus();
  };

  const navigateToResult = (item: SearchItem) => {
    navigate(item.path);
    setOpen(false);
    setLocalValue("");
    onChange("");
    setActiveIndex(0);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }

    if (event.key === "ArrowDown") {
      if (results.length === 0) {
        return;
      }

      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) =>
        current < results.length - 1 ? current + 1 : 0,
      );
      return;
    }

    if (event.key === "ArrowUp") {
      if (results.length === 0) {
        return;
      }

      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) =>
        current > 0 ? current - 1 : results.length - 1,
      );
      return;
    }

    if (event.key === "Enter") {
      const selectedResult = results[activeIndex];

      if (selectedResult) {
        event.preventDefault();
        navigateToResult(selectedResult);
      }
    }
  };

  return (
    <div
      className={`relative ${className}`.trim()}
      style={{ fontFamily: "var(--font-dashboard)" }}
    >
      <span className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center pl-3 text-black">
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M7.5 13a5.5 5.5 0 100-11 5.5 5.5 0 000 11zM13 7.5l4 4-1.5 1.5-4-4 1.5-1.5z" />
        </svg>
      </span>

      <input
        ref={inputRef}
        type="search"
        value={localValue}
        onChange={(event) => {
          handleChange(event.target.value);
        }}
        onFocus={() => {
          if (normalizedQuery) {
            setOpen(true);
          }
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-autocomplete="list"
        aria-controls="dashboard-search-results"
        className="block w-full rounded-md border border-black bg-white py-2 pl-10 pr-10 text-sm text-black placeholder-black focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
      />

      {localValue && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute inset-y-0 right-0 z-10 flex items-center pr-3 text-black hover:text-blue-700"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              d="M4 4l8 8M12 4L4 12"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}

      {open && normalizedQuery && (
        <div
          ref={resultsRef}
          id="dashboard-search-results"
          role="listbox"
          aria-label="Dashboard search results"
          className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-lg border border-black bg-white shadow-xl"
        >
          {results.length === 0 ? (
            <div className="px-4 py-4 text-sm text-black">
              No dashboard results found for{" "}
              <span className="font-semibold">
                &quot;{localValue.trim()}&quot;
              </span>
              .
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto py-1">
              {results.map((item, index) => (
                <button
                  key={item.path}
                  type="button"
                  role="option"
                  aria-selected={index === activeIndex}
                  onMouseDown={(event) => {
                    event.preventDefault();
                  }}
                  onClick={() => {
                    navigateToResult(item);
                  }}
                  className={[
                    "flex w-full items-start gap-3 px-4 py-3 text-left",
                    "transition-colors focus:outline-none",
                    index === activeIndex
                      ? "bg-blue-100"
                      : "bg-white hover:bg-blue-100",
                  ].join(" ")}
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-700 text-sm font-bold text-white">
                    {item.label.charAt(0)}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-black">
                      {item.label}
                    </span>

                    <span className="mt-0.5 block text-xs text-black">
                      {item.description}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="border-t border-black bg-blue-100 px-4 py-2 text-xs text-black">
            <span className="font-semibold">↑ ↓</span> Navigate{" "}
            <span className="mx-1">•</span>{" "}
            <span className="font-semibold">Enter</span> Open{" "}
            <span className="mx-1">•</span>{" "}
            <span className="font-semibold">Esc</span> Close
          </div>
        </div>
      )}
    </div>
  );
}
