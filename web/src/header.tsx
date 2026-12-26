import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  House,
  Moon,
  Network,
  Sun,
} from "lucide-react";
import { SITES, type AppKind, type ConsoleView } from "./console-types";
import { useSlider } from "./motion";
import { currentTheme, saveTheme } from "./theme";

const VIEWS = [
  ["home", "Overview", House],
  ["run", "Run view", Activity],
  ["system", "System map", Network],
  ["brief", "Reviewer brief", BookOpen],
] as const;

export function Logo({ app }: { app: AppKind }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#2f27ce" />
      {app === "artwork" ? (
        <path
          d="M8 12V8h4M20 8h4v4M24 20v4h-4M12 24H8v-4M11.5 16.4l3 3 6-6.4"
          fill="none"
          stroke="#fff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M8 9h16v11h-8l-5 4v-4H8zM12 14.4l2.6 2.6 5-5.2"
          fill="none"
          stroke="#fff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function Header({ app, view }: { app: AppKind; view: ConsoleView }) {
  const [theme, setTheme] = useState(currentTheme);
  const nav = useSlider<HTMLElement>(view);
  const site = SITES[app];
  const sibling = SITES[app === "artwork" ? "commerce" : "artwork"];
  const change = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    saveTheme(next);
  };
  return (
    <>
      <a className="skip" href="#content" onClick={skipToContent}>
        Skip to the content
      </a>
      <header className="topbar">
        <a className="brand" href="#home">
          <Logo app={app} />
          {site.name}
        </a>
        <nav className="slider views" aria-label="Pages" ref={nav}>
          {VIEWS.map(([id, label, Icon]) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={view === id ? "page" : undefined}
            >
              <Icon size={17} aria-hidden="true" />
              {label}
            </a>
          ))}
        </nav>
        <div className="utilities">
          <a href={sibling.url} className="sibling">
            {sibling.name}
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
          <button
            aria-label={
              theme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"
            }
            onClick={change}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>
    </>
  );
}

/** The address already says which page is open, so this moves the focus instead of changing it. */
function skipToContent(event: { preventDefault: () => void }) {
  event.preventDefault();
  document.getElementById("content")?.focus();
}

/** The heading of a page. It takes the focus when the reader changes page, so a screen reader reads it out. */
export function PageTitle({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <h1 tabIndex={-1}>{title}</h1>
        <p>{text}</p>
      </div>
      {children}
    </div>
  );
}

/** A new page starts at its top, with the focus on its heading. */
export function useFreshPage(app: AppKind, view: ConsoleView) {
  const first = useRef(true);
  useEffect(() => {
    const page = VIEWS.find(([id]) => id === view)?.[1];
    document.title =
      view === "home" ? SITES[app].name : `${page} – ${SITES[app].name}`;
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    document
      .querySelector<HTMLElement>("#content h1")
      ?.focus({ preventScroll: true });
  }, [app, view]);
}
