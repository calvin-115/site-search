import { useEffect, useRef, useState } from "react";
import type { Match } from "../../main/search";
import styles from "./App.module.css";

type PreviewProps = {
  match: Match | undefined;
  siteName: string | undefined;
  fileMatches: Match[];
};

export default function Preview({ match, siteName, fileMatches }: PreviewProps) {
  const [file, setFile] = useState<{ path: string; lines: string[] } | null>(null);
  const targetLine = useRef<HTMLDivElement>(null);
  const absolutePath = match?.absolutePath;

  useEffect(() => {
    if (!absolutePath) return;

    let superseded = false;
    window.api.readFile(absolutePath).then((text) => {
      if (!superseded) setFile({ path: absolutePath, lines: text.split(/\r?\n/) });
    });
    return () => {
      superseded = true;
    };
  }, [absolutePath]);

  const lines = file && file.path === absolutePath ? file.lines : null;

  useEffect(() => {
    targetLine.current?.scrollIntoView({ block: "center" });
  }, [lines, match?.line]);

  if (!match) {
    return (
      <aside aria-label="Preview" className={styles.preview}>
        <p className={styles.empty}>Select a result to preview the file.</p>
      </aside>
    );
  }

  return (
    <aside aria-label="Preview" className={styles.preview}>
      <div className={styles.previewHeader}>
        <div className={styles.previewTitle}>
          <div className={styles.filePath}>{match.file}</div>
          <div className={styles.previewMeta}>
            {siteName} · {match.route ?? "shared file"} · line {match.line}
          </div>
        </div>
        <button type="button" className={styles.primaryButton} onClick={() => window.api.openInEditor(match.absolutePath, match.line, match.column)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
          </svg>
          Open in VS Code
        </button>
      </div>

      <div className={styles.code}>
        {lines?.map((text, index) => {
          const lineNumber = index + 1;
          const isTarget = lineNumber === match.line;
          return (
            <div key={lineNumber} ref={isTarget ? targetLine : undefined} className={isTarget ? `${styles.codeLine} ${styles.targetLine}` : styles.codeLine}>
              <span className={styles.gutter}>{lineNumber}</span>
              <Highlighted text={text} ranges={fileMatches.find((fileMatch) => fileMatch.line === lineNumber)?.ranges ?? []} />
            </div>
          );
        })}
      </div>
    </aside>
  );
}

export function Highlighted({ text, ranges }: { text: string; ranges: [number, number][] }) {
  const parts = [];
  let position = 0;
  for (const [start, end] of ranges) {
    if (end <= position || start >= text.length) continue;
    parts.push(text.slice(position, Math.max(start, position)), <mark key={start}>{text.slice(Math.max(start, position), end)}</mark>);
    position = end;
  }
  parts.push(text.slice(position));
  return <span>{parts}</span>;
}
