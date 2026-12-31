"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { liveCalculators, liveCategories } from "@/lib/calculators";
import { Badge } from "@/components/ui/Badge";
import { categoryPath, calculatorPath } from "@/lib/site";
import type { CalculatorDefinition } from "@/lib/calculators";
import { Input } from "@/components/ui/Input";
import { getCalculatorIdsForQuery } from "@/lib/searchAliases";
import { useFavourites, useRecents, toggleFavourite } from "@/lib/storage";
import { trackSearch, trackSearchNoResults } from "@/lib/analytics";

// High-value canonical entry points for featured discovery
const FEATURED_IDS = [
  "TAX-001", // UK Income Tax
  "TAX-002", // Salary
  "PRO-001", // UK Mortgage
  "PRO-023", // Stamp Duty (SDLT)
  "INV-002", // Compound Interest
  "PEN-001", // Pension Growth
  "ISA-001", // Stocks & Shares ISA
  "HLT-001", // BMI
  "TAX-015", // VAT Calculator
  "PEN-011", // FIRE
  "INV-029", // Monte Carlo
  "PRO-008", // Fixed vs Tracker
];

const POPULAR_SUGGESTIONS = [
  "Income Tax",
  "Mortgage",
  "Stamp Duty",
  "Pension",
  "Compound Interest",
  "BMI",
  "Salary"
];

export function CalculatorBrowser() {
  const [search, setSearch] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activeFilterTab, setActiveFilterTab] = useState<"all" | "favourites" | "recents">("all");
  
  const favouriteSlugs = useFavourites();
  const recentSlugs = useRecents();

  const featuredCalculators = useMemo(() => {
    return FEATURED_IDS
      .map((id) => liveCalculators.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const aliasMatchedIds = query ? getCalculatorIdsForQuery(query) : new Set<string>();
    const queryTokens = query ? query.split(/\s+/).filter(Boolean) : [];

    return liveCalculators.filter((calc) => {
      // 1. Tab filters (favourites / recents)
      if (activeFilterTab === "favourites") {
        if (!favouriteSlugs.includes(calc.slug.toLowerCase())) return false;
      } else if (activeFilterTab === "recents") {
        if (!recentSlugs.includes(calc.slug.toLowerCase())) return false;
      }

      // 2. Category filter
      const matchesCat =
        selectedCategory === "All" ||
        calc.category.toLowerCase() === selectedCategory.toLowerCase();

      if (!matchesCat) return false;

      // 3. Search query matching
      if (!query) return true;

      const calcName = calc.name.toLowerCase();
      const calcSlug = calc.slug.toLowerCase();
      const calcSubcat = calc.subcategory ? calc.subcategory.toLowerCase() : "";
      const calcCatName = calc.category.toLowerCase();

      // Check alias dictionary match
      if (aliasMatchedIds.has(calc.id)) return true;

      // Check exact / substring matches
      if (calcName.includes(query) || calcSlug.includes(query)) return true;
      if (calcSubcat && calcSubcat.includes(query)) return true;
      if (calcCatName.includes(query)) return true;

      // Check all query tokens
      if (queryTokens.length > 0 && queryTokens.every(tok => calcName.includes(tok) || calcSubcat.includes(tok) || calcCatName.includes(tok))) {
        return true;
      }

      return false;
    });
  }, [search, selectedCategory, activeFilterTab, favouriteSlugs, recentSlugs]);

  const isFiltering = search.trim().length > 0 || selectedCategory !== "All" || activeFilterTab !== "all";
  // Suggestions reuse the same validated registry, aliases and active filters.
  // They are interaction-only: all directory links remain server-rendered on
  // the unfiltered homepage and no new route or indexable page is introduced.
  const suggestions = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return [];
    const rank = (calc: CalculatorDefinition) => {
      const name = calc.name.toLowerCase();
      return name === query ? 0 : name.startsWith(query) ? 1 : name.includes(query) ? 2 : 3;
    };
    return [...filtered].sort((a, b) => rank(a) - rank(b)).slice(0, 6);
  }, [search, filtered]);
  const showSuggestions = suggestionsOpen && suggestions.length > 0;


  // Privacy-Safe Search Analytics
  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed.length < 2) return;

    const timer = setTimeout(() => {
      const aliasMatched = getCalculatorIdsForQuery(trimmed.toLowerCase());
      const aliasId = aliasMatched.size === 1 ? Array.from(aliasMatched)[0] : undefined;

      if (filtered.length === 0) {
        trackSearchNoResults({
          query_length: trimmed.length,
          category_filter: selectedCategory !== "All" ? selectedCategory : undefined,
        });
      } else {
        trackSearch({
          result_count: filtered.length,
          category_filter: selectedCategory !== "All" ? selectedCategory : undefined,
          alias_matched_id: aliasId,
        });
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [search, filtered.length, selectedCategory]);

  const handleCardFavouriteToggle = (e: React.MouseEvent, slug: string) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavourite(slug);
  };

  const handleResetFilters = () => {
    setSearch("");
    setSuggestionsOpen(false);
    setSelectedCategory("All");
    setActiveFilterTab("all");
  };

  const categoryCounts = useMemo(
    () => new Map(liveCategories.map(category => [category, liveCalculators.filter(calc => calc.category === category).length])),
    []
  );
  const groups = useMemo(() => {
    const grouped = new Map<string, CalculatorDefinition[]>();
    for (const calc of filtered) {
      const items = grouped.get(calc.category) ?? [];
      items.push(calc);
      grouped.set(calc.category, items);
    }
    return Array.from(grouped.entries()).sort(([a], [b]) => a.localeCompare(b, "en-GB"));
  }, [filtered]);

  const priorityCategories = ["UK Tax & Salary", "Mortgages & Property", "Pensions & Retirement", "Investing & Wealth", "ISA & Tax Wrappers", "Finance & Debt"];
  const categories = [...priorityCategories.filter(category => liveCategories.includes(category)), ...liveCategories.filter(category => !priorityCategories.includes(category))];
  const recentCalculators = recentSlugs.map(slug => liveCalculators.find(c => c.slug.toLowerCase() === slug)).filter((c): c is CalculatorDefinition => Boolean(c)).slice(0, 3);

  function calculatorItem(calc: CalculatorDefinition, featured = false) {
    const favourited = favouriteSlugs.includes(calc.slug.toLowerCase());
    return (
      <article key={calc.id} data-calculator-id={calc.id} className={featured ? "uk-feature-card" : "uk-directory-row"}>
        <div className="min-w-0 flex-1">
          {featured && <Badge variant="neutral">{calc.category}</Badge>}
          <h3 className={featured ? "mt-2 text-lg font-bold text-[var(--uk-navy)]" : "font-semibold text-[var(--uk-navy)]"}>
            <Link href={calculatorPath(calc.slug)} prefetch={false} aria-label={calc.name} className="uk-card-link">{calc.name}</Link>
          </h3>
          <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 items-center text-sm text-slate-600">
            {!featured && calc.subcategory && <span>{calc.subcategory}</span>}
            {featured && calc.subcategory && <span>{calc.subcategory}</span>}
            {calc.rulesSensitive && <span className="uk-year-label">2026/27</span>}
          </div>
        </div>
        <button type="button" onClick={e => handleCardFavouriteToggle(e, calc.slug)} aria-label={favourited ? "Remove favourite" : "Add favourite"} aria-pressed={favourited} className="uk-favourite">
          <svg width="19" height="19" viewBox="0 0 24 24" fill={favourited ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>
          </svg>
        </button>
      </article>
    );
  }

  return (
    <div className="uk-home flex flex-col gap-9 md:gap-12">
      <section aria-labelledby="uk-home-heading" className="uk-hero">
        <h1 id="uk-home-heading" className="uk-hero-label">Calculators</h1>
        <p className="uk-display">Clear, verifiable UK financial &amp; everyday calculations</p>
        <p className="mx-auto max-w-2xl text-base leading-relaxed text-slate-600">
          Browse and search {liveCalculators.length} free UK calculators across {liveCategories.length} categories for tax, property, finance, investments and everyday calculations.
        </p>
        <div className="uk-search-row">
          <div className="uk-search-control flex-1 min-w-0"
            onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setSuggestionsOpen(false); }}
            onKeyDown={e => {
              if (e.key === "Escape" && showSuggestions) {
                e.preventDefault();
                e.currentTarget.querySelector("input")?.focus();
                setSuggestionsOpen(false);
              }
            }}>
            <Input id="calculator-search" placeholder="Search calculators..." value={search}
              onFocus={() => setSuggestionsOpen(true)}
              onChange={e => { setSearch(e.target.value); setSuggestionsOpen(true); }}
              aria-label="Search calculators"
              aria-controls={showSuggestions ? "quick-search-suggestions" : undefined}
              autoComplete="off" />
            {showSuggestions && (
              <div id="quick-search-suggestions" className="uk-search-suggestions" role="region" aria-label="Quick search suggestions">
                <p className="uk-search-suggestion-heading">Matching calculators</p>
                <ul>
                  {suggestions.map(calc => (
                    <li key={calc.id}>
                      <Link href={calculatorPath(calc.slug)} prefetch={false} aria-label={`Open ${calc.name} directly`} className="uk-search-suggestion">
                        <span className="min-w-0"><strong>{calc.name}</strong><small>{calc.category}</small></span>
                        <span aria-hidden="true">→</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <a href="#calculator-directory" className="uk-search-all" onClick={() => setSuggestionsOpen(false)}>View all {filtered.length} matching {filtered.length === 1 ? "calculator" : "calculators"} <span aria-hidden="true">→</span></a>
              </div>
            )}
          </div>
          <a href="#calculator-directory" className="uk-primary-action" onClick={() => setSuggestionsOpen(false)}>Browse directory <span aria-hidden="true">→</span></a>
        </div>
        {!isFiltering && (
          <div className="flex flex-wrap justify-center items-center gap-x-2 gap-y-1 text-sm">
            <span className="text-slate-600">Popular tools:</span>
            {POPULAR_SUGGESTIONS.slice(0, 5).map(suggestion => <button key={suggestion} type="button" className="uk-text-button" onClick={() => setSearch(suggestion)}>{suggestion}</button>)}
          </div>
        )}
        {!isFiltering && recentCalculators.length > 0 && (
          <div className="flex flex-wrap justify-center items-center gap-x-3 gap-y-1 text-sm">
            <span className="text-slate-600">Recently used:</span>
            {recentCalculators.map(calc => <Link key={calc.id} href={calculatorPath(calc.slug)} prefetch={false} className="uk-text-button">{calc.name}</Link>)}
          </div>
        )}
      </section>

      {!isFiltering && featuredCalculators.length > 0 && (
        <section aria-labelledby="featured-heading" className="flex flex-col gap-4">
          <div className="uk-section-heading">
            <div><h2 id="featured-heading">Featured Calculators</h2><p>Popular UK calculators for tax, mortgages &amp; finance</p></div>
            <a href="#calculator-directory" className="uk-secondary-action">View all {liveCalculators.length} calculators <span aria-hidden="true">→</span></a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">{featuredCalculators.slice(0, 6).map(calc => calculatorItem(calc, true))}</div>
          {featuredCalculators.length > 6 && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {featuredCalculators.slice(6).map(calc => <Link key={calc.id} href={calculatorPath(calc.slug)} prefetch={false} className="uk-text-button">{calc.name}</Link>)}
            </div>
          )}
        </section>
      )}

      {!isFiltering && (
        <section aria-labelledby="category-heading" className="flex flex-col gap-4">
          <div className="uk-section-heading"><div><h2 id="category-heading">Browse by Category</h2><p>Explore all {liveCategories.length} specialist and everyday disciplines.</p></div><a href="#calculator-directory" className="uk-secondary-action">Full directory <span aria-hidden="true">→</span></a></div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {categories.map(category => (
              <Link key={category} href={categoryPath(category)} aria-label={category} prefetch={false} className="uk-category-tile">
                <span className="uk-category-mark" aria-hidden="true">{category === "UK Tax & Salary" ? "£" : category === "Maths & Algebra" ? "∑" : category === "Statistics & Data" ? "σ" : category === "Date & Time" ? "◷" : category === "Geometry" ? "△" : "↗"}</span>
                <span className="flex-1 min-w-0 font-semibold">{category}</span>
                <span className="uk-category-count" aria-hidden="true">{categoryCounts.get(category)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section id="calculator-directory" aria-labelledby="all-calculators-heading" className="flex flex-col gap-4 scroll-mt-24">
        <div className="uk-section-heading">
          <div>
            <h2 id="all-calculators-heading">{activeFilterTab === "favourites" ? "Favourite Calculators" : activeFilterTab === "recents" ? "Recently Used Calculators" : isFiltering ? "Matching Calculators" : "All Calculators"}</h2>
            <p>Calculator directory</p>
          </div>
          <span className="text-sm font-semibold text-slate-600" aria-live="polite">Showing {filtered.length} {filtered.length === 1 ? "tool" : "tools"}</span>
        </div>
        <div className="uk-directory-controls">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Calculator view">
            <button type="button" onClick={() => setActiveFilterTab("all")} aria-pressed={activeFilterTab === "all"} className="uk-filter">All Calculators</button>
            {favouriteSlugs.length > 0 && <button type="button" onClick={() => setActiveFilterTab("favourites")} aria-pressed={activeFilterTab === "favourites"} className="uk-filter">Favourites ({favouriteSlugs.length})</button>}
            {recentSlugs.length > 0 && <button type="button" onClick={() => setActiveFilterTab("recents")} aria-pressed={activeFilterTab === "recents"} className="uk-filter">Recently Used ({recentSlugs.length})</button>}
          </div>
          <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700">
            Category:
            <select aria-label="Filter by category" value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)} className="uk-category-select">
              <option value="All">All categories</option>
              {liveCategories.map(category => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          {isFiltering && filtered.length > 0 && <button type="button" className="uk-text-button" onClick={handleResetFilters}>Clear filters</button>}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {groups.map(([category, items]) => (
            <section key={category} className="uk-directory-group" aria-label={category}>
              <div className="uk-directory-group-heading">
                <h3>{category}</h3><span>{items.length} {items.length === 1 ? "tool" : "tools"}</span>
              </div>
              <div>{items.map(calc => calculatorItem(calc))}</div>
            </section>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full py-12 px-5 text-center bg-white border border-slate-200 rounded-xl flex flex-col items-center gap-5">
              <div><p className="font-semibold text-slate-800">No calculators found matching &quot;{search}&quot;{selectedCategory !== "All" && ` in ${selectedCategory}`}.</p><p className="mt-2 text-sm text-slate-600">Try checking your spelling or search using keywords like &quot;PAYE&quot;, &quot;SDLT&quot;, or &quot;Pension&quot;.</p></div>
              <div className="flex flex-wrap items-center justify-center gap-2"><span className="text-sm font-semibold">Popular:</span>{POPULAR_SUGGESTIONS.map(sug => <button key={sug} type="button" className="uk-filter" onClick={() => { setSearch(sug); setSelectedCategory("All"); setActiveFilterTab("all"); }}>{sug}</button>)}</div>
              <button type="button" onClick={handleResetFilters} className="uk-primary-action">Reset Search &amp; Filters</button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
