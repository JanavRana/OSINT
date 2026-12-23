/**
 * global-search.tsx
 *
 * Global search component that searches investigations and identifiers.
 * Integrated into the app-shell topbar search input.
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, Loader2, FileSearch, Hash, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Command } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatConfidencePct } from "@/lib/format";
import { getDataProvider } from "@/lib/api/data-provider";
import type { Investigation, Identifier } from "@/types/domain";

interface SearchResult {
  type: "investigation" | "identifier";
  id: string;
  title: string;
  subtitle: string;
  metadata: string;
  investigationId?: string;
}

const DEBOUNCE_MS = 300;
const MAX_RESULTS = 10;

export function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const requestIdRef = useRef(0);
  const navigate = useNavigate();

  // Global Cmd/Ctrl+K shortcut to focus search
  useEffect(() => {
    function handleGlobalKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Search function (single investigations fetch, single identifiers fetch per investigation)
  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      setSearchError(null);
      setIsLoading(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setSearchError(null);
    try {
      const provider = getDataProvider();
      const investigations = await provider.listInvestigations();
      if (requestId !== requestIdRef.current) return;

      const lowerQuery = searchQuery.toLowerCase();
      const searchResults: SearchResult[] = [];

      // Search investigations
      for (const inv of investigations) {
        if (
          inv.name.toLowerCase().includes(lowerQuery) ||
          inv.target.toLowerCase().includes(lowerQuery) ||
          inv.id.toLowerCase().includes(lowerQuery)
        ) {
          searchResults.push({
            type: "investigation",
            id: inv.id,
            title: inv.name,
            subtitle: inv.target || "—",
            metadata:
              inv.hasCounts !== false
                ? `${inv.status} • ${inv.identifiers} identifiers • ${inv.connectors} connectors`
                : inv.status,
            investigationId: inv.id,
          });
        }
      }

      // Fetch identifiers once per investigation in parallel
      const identifierGroups = await Promise.all(
        investigations.map(async (inv) => ({
          investigation: inv,
          identifiers: await provider.listIdentifiers(inv.id),
        })),
      );
      if (requestId !== requestIdRef.current) return;

      const identifierMap = new Map<string, { identifier: Identifier; investigation: Investigation }>();
      for (const { investigation, identifiers } of identifierGroups) {
        for (const identifier of identifiers) {
          if (identifier.value.toLowerCase().includes(lowerQuery)) {
            identifierMap.set(identifier.id, { identifier, investigation });
          }
        }
      }

      for (const { identifier, investigation } of identifierMap.values()) {
        searchResults.push({
          type: "identifier",
          id: identifier.id,
          title: identifier.value,
          subtitle: `${identifier.type} • ${formatConfidencePct(identifier.confidence)} confidence`,
          metadata: `From: ${investigation.name}`,
          investigationId: investigation.id,
        });
      }

      setResults(searchResults.slice(0, MAX_RESULTS));
      setSelectedIndex(0);
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      setResults([]);
      setSearchError(error instanceof Error ? error.message : "Search request failed.");
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  // Debounced search
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (!query.trim()) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    debounceTimerRef.current = setTimeout(() => {
      performSearch(query);
    }, DEBOUNCE_MS);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [query, performSearch]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
        break;
      case "Enter":
        e.preventDefault();
        if (results[selectedIndex]) {
          handleSelectResult(results[selectedIndex]);
        }
        break;
      case "Escape":
        e.preventDefault();
        setIsOpen(false);
        inputRef.current?.blur();
        break;
    }
  };

  // Handle result selection
  const handleSelectResult = (result: SearchResult) => {
    if (result.investigationId) {
      navigate({ to: "/investigations/$id", params: { id: result.investigationId } });
    }
    setIsOpen(false);
    setQuery("");
    setResults([]);
  };

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    setIsOpen(value.trim().length > 0);
  };

  // Handle input focus
  const handleInputFocus = () => {
    if (query.trim().length > 0) {
      setIsOpen(true);
    }
  };

  // Clear search
  const handleClear = () => {
    setQuery("");
    setResults([]);
    setIsOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div ref={searchRef} className="relative flex-1 max-w-xl">
      {/* Search input bar */}
      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
      <Input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Search investigations and identifiers"
        aria-expanded={isOpen}
        aria-controls="global-search-results"
        aria-autocomplete="list"
        aria-activedescendant={
          isOpen && results[selectedIndex] ? `search-opt-${results[selectedIndex].id}` : undefined
        }
        placeholder="Search targets, case IDs, IPs, domains, emails..."
        value={query}
        onChange={handleInputChange}
        onFocus={handleInputFocus}
        onKeyDown={handleKeyDown}
        className="pl-8 pr-14 h-8 bg-surface-2 border-border text-xs font-mono focus-visible:ring-primary/40"
      />
      {query && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-12 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-sm"
          aria-label="Clear search"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
      <kbd className="absolute right-2 top-1/2 -translate-y-1/2 h-5 px-1 rounded-sm border border-border bg-surface text-[10px] font-mono text-muted-foreground flex items-center gap-0.5 pointer-events-none">
        <Command className="h-2.5 w-2.5" aria-hidden="true" />K
      </kbd>

      {/* Search results dropdown */}
      {isOpen && (
        <div
          id="global-search-results"
          role="listbox"
          aria-label="Search results"
          className="absolute top-full mt-1.5 left-0 right-0 bg-surface border border-border rounded-sm shadow-2xl max-h-96 overflow-y-auto z-50 font-mono text-xs"
        >
          {isLoading && (
            <div role="status" aria-live="polite" className="flex items-center justify-center gap-2 p-3 text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" />
              <span className="text-xs">Searching investigations…</span>
            </div>
          )}

          {!isLoading && searchError && (
            <div role="alert" className="flex flex-col items-center justify-center gap-2 p-5 text-center">
              <p className="text-xs font-semibold text-destructive">Search unavailable</p>
              <p className="text-[11px] text-muted-foreground">{searchError}</p>
              <button
                type="button"
                onClick={() => performSearch(query)}
                className="mt-1 px-2.5 py-1 rounded-sm border border-border bg-surface-2 hover:bg-surface-3 text-[11px] text-foreground transition focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
              >
                Retry search
              </button>
            </div>
          )}

          {!isLoading && !searchError && results.length === 0 && query.trim() && (
            <div role="status" aria-live="polite" className="flex flex-col items-center justify-center gap-1.5 p-6 text-muted-foreground">
              <FileSearch className="h-6 w-6 opacity-40" aria-hidden="true" />
              <p className="text-xs font-bold text-foreground">No matches found</p>
              <p className="text-[11px] text-muted-foreground">No entity or investigation matches "{query}"</p>
            </div>
          )}

          {!isLoading && !searchError && results.length > 0 && (
            <div className="py-1">
              <div className="px-3 py-1 text-[11px] uppercase font-semibold text-muted-foreground border-b border-border/60 bg-surface-2">
                Matches ({results.length})
              </div>
              {results.map((result, index) => (
                <button
                  key={result.id}
                  id={`search-opt-${result.id}`}
                  type="button"
                  role="option"
                  aria-selected={index === selectedIndex}
                  onClick={() => handleSelectResult(result)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={cn(
                    "w-full text-left px-3 py-2 flex items-start gap-2.5 transition-colors border-l-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary",
                    index === selectedIndex
                      ? "bg-surface-2 border-primary"
                      : "border-transparent hover:bg-surface-2/60"
                  )}
                >
                  <div className={cn(
                    "h-6 w-6 rounded-sm border grid place-items-center shrink-0 mt-0.5",
                    result.type === "investigation"
                      ? "bg-primary/10 border-primary/30 text-primary"
                      : "bg-accent/10 border-accent/30 text-accent"
                  )}>
                    {result.type === "investigation" ? (
                      <FileSearch className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Hash className="h-3 w-3" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-foreground truncate font-sans">
                      {result.title}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate font-mono">
                      {result.subtitle}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      {result.metadata}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
