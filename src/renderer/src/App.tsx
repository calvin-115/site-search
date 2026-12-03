import { useEffect, useState } from "react";
import type { Match, SiteResult } from "../../main/search";
import type { SiteWithStatus } from "../../preload";
import Preview, { Highlighted } from "./Preview";
import Sidebar, { SITE_COLORS } from "./Sidebar";
import styles from "./App.module.css";

// Rendering thousands of rows makes the window sluggish; a query that broad needs narrowing anyway.
const MAX_SHOWN_MATCHES = 500;

const matchKey = (match: Match) => `${match.absolutePath}:${match.line}:${match.column}`;

export default function App() {
  const [sites, setSites] = useState<SiteWithStatus[]>([]);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<{ query: string; results: SiteResult[] } | null>(null);
  const [siteFilter, setSiteFilter] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const trimmedQuery = query.trim();
  const canSearch = trimmedQuery.length >= 2;
  const searching = canSearch && search?.query !== trimmedQuery;
  const results = canSearch && search ? search.results : [];

  const loadSites = () => window.api.listSites().then(setSites);

  useEffect(() => {
    window.api.listSites().then(setSites);
  }, []);

  useEffect(() => {
    if (!canSearch) return;

    let superseded = false;
    // Wait for a short pause in typing so every keystroke doesn't rescan every site,
    // and drop results from an older query that finish after a newer one.
    const timer = setTimeout(async () => {
      const results = await window.api.search(trimmedQuery);
      if (!superseded) setSearch({ query: trimmedQuery, results });
    }, 150);

    return () => {
      superseded = true;
      clearTimeout(timer);
    };
  }, [canSearch, trimmedQuery]);

  async function handleRemove(id: string) {
    await window.api.removeSite(id);
    if (siteFilter === id) setSiteFilter(null);
    await loadSites();
  }

  const matchCounts = new Map(results.map((result) => [result.site.id, result.matches.length]));
  const filteredResults = results.filter((result) => siteFilter === null || result.site.id === siteFilter);
  const total = filteredResults.reduce((sum, result) => sum + result.matches.length, 0);

  const shownResults = [];
  let remaining = MAX_SHOWN_MATCHES;
  for (const result of filteredResults) {
    if (remaining === 0) break;
    const shown = result.matches.slice(0, remaining);
    remaining -= shown.length;
    shownResults.push({ ...result, shown });
  }

  const shownMatches = shownResults.flatMap((result) => result.shown);
  const selected = shownMatches.find((match) => matchKey(match) === selectedKey) ?? shownMatches[0];
  const selectedResult = selected && filteredResults.find((result) => result.matches.includes(selected));
  const colorOf = (siteId: string) => SITE_COLORS[sites.findIndex((site) => site.id === siteId) % SITE_COLORS.length];

  return (
    <div className={styles.app}>
      <Sidebar
        sites={sites}
        matchCounts={canSearch && search ? matchCounts : null}
        totalMatches={results.reduce((sum, result) => sum + result.matches.length, 0)}
        siteFilter={siteFilter}
        onFilter={setSiteFilter}
        onRemove={handleRemove}
        onAdded={loadSites}
      />

      <main className={styles.results}>
        <div className={styles.searchBar}>
          <label className={styles.searchField}>
            <SearchIcon />
            <span className={styles.visuallyHidden}>Search all sites</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Phone number, address, a sentence from the terms…"
              autoFocus
            />
          </label>
          <p className={styles.summary}>
            {!canSearch && `Type at least 2 characters to search ${sites.length} ${sites.length === 1 ? "site" : "sites"}.`}
            {searching && "Searching…"}
            {canSearch && !searching && (
              <>
                {total} {total === 1 ? "match" : "matches"} in {filteredResults.length} {filteredResults.length === 1 ? "site" : "sites"}
                {total > MAX_SHOWN_MATCHES && ` · showing the first ${MAX_SHOWN_MATCHES}`}
                {" · phone numbers match in any format"}
              </>
            )}
          </p>
        </div>

        <div className={styles.resultList}>
          {sites.length === 0 && <p className={styles.empty}>Add your first site in the sidebar to start searching.</p>}
          {canSearch && !searching && total === 0 && <p className={styles.empty}>No matches for “{search?.query}”.</p>}

          {shownResults.map(({ site, matches, shown }) => (
            <section key={site.id}>
              <h2 className={styles.groupHeading}>
                <span className={styles.dot} style={{ background: colorOf(site.id) }} />
                {site.name}
                <span className={styles.count}>{matches.length}</span>
              </h2>
              {shown.map((match) => (
                <button
                  type="button"
                  key={matchKey(match)}
                  className={match === selected ? `${styles.resultRow} ${styles.selected}` : styles.resultRow}
                  onClick={() => setSelectedKey(matchKey(match))}
                  onDoubleClick={() => window.api.openInEditor(match.absolutePath, match.line, match.column)}
                >
                  <span className={styles.rowHeader}>
                    <span className={styles.filePath}>{match.file}</span>
                    <span className={styles.lineNumber}>:{match.line}</span>
                    <span className={match.route ? styles.routeBadge : styles.sharedBadge}>{match.route ?? "shared file"}</span>
                  </span>
                  <span className={styles.snippet}>
                    <Highlighted text={match.snippet} ranges={match.ranges.map(([start, end]) => [start - match.snippetStart, end - match.snippetStart])} />
                  </span>
                </button>
              ))}
            </section>
          ))}
        </div>
      </main>

      <Preview
        match={selected}
        siteName={selectedResult?.site.name}
        fileMatches={selectedResult?.matches.filter((match) => match.absolutePath === selected?.absolutePath) ?? []}
      />
    </div>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}
