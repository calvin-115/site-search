import { useState } from "react";
import type { SiteWithStatus } from "../../preload";
import AddSiteForm from "./AddSiteForm";
import styles from "./App.module.css";

export const SITE_COLORS = ["#4cc2ff", "#f2a65a", "#6fcf97", "#c08cff", "#ff7b9c", "#e3d26f"];

type SidebarProps = {
  sites: SiteWithStatus[];
  matchCounts: Map<string, number> | null;
  totalMatches: number;
  siteFilter: string | null;
  onFilter: (siteId: string | null) => void;
  onRemove: (siteId: string) => void;
  onAdded: () => void;
};

export default function Sidebar({ sites, matchCounts, totalMatches, siteFilter, onFilter, onRemove, onAdded }: SidebarProps) {
  const [adding, setAdding] = useState(false);

  return (
    <nav aria-label="Sites" className={styles.sidebar}>
      <h2 className={styles.sidebarHeading}>Sites</h2>

      <button type="button" className={siteFilter === null ? `${styles.siteRow} ${styles.active}` : styles.siteRow} onClick={() => onFilter(null)}>
        <span className={styles.siteName}>All sites</span>
        {matchCounts && <span className={styles.count}>{totalMatches}</span>}
      </button>

      {sites.map((site, index) => (
        <div key={site.id} className={styles.siteItem}>
          <button
            type="button"
            className={siteFilter === site.id ? `${styles.siteRow} ${styles.active}` : styles.siteRow}
            onClick={() => onFilter(site.id)}
            title={site.path}
          >
            <span className={styles.dot} style={{ background: SITE_COLORS[index % SITE_COLORS.length] }} />
            <span className={styles.siteName}>{site.name}</span>
            {site.missing && <span className={styles.missing}>Folder not found</span>}
            {matchCounts && <span className={styles.count}>{matchCounts.get(site.id) ?? 0}</span>}
          </button>
          <button
            type="button"
            className={styles.removeButton}
            aria-label={`Remove ${site.name}`}
            title="Removes it from this list. Files are not touched."
            onClick={() => onRemove(site.id)}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      ))}

      <div className={styles.sidebarSpacer} />

      {adding ? (
        <AddSiteForm
          onAdded={() => {
            setAdding(false);
            onAdded();
          }}
          onCancel={() => setAdding(false)}
        />
      ) : (
        <button type="button" className={styles.addSiteButton} onClick={() => setAdding(true)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add site
        </button>
      )}
    </nav>
  );
}
