/* Headings whose words rise into place, and the small arrow every main link carries. */
import type { ReactNode } from "react";

/** Lines are separated by "|". Screen readers get the plain sentence. */
export function Rise({ text }: { text: string }) {
  const lines = text.split("|").map((line) => line.trim().split(/\s+/));
  const before = lines.map((_, n) => lines.slice(0, n).flat().length);
  return lines.map((words, n) => (
    <span className="line" key={n}>
      {words.map((word, i) => (
        <span key={i}>
          <span className="word">
            <i style={{ transitionDelay: `${(before[n]! + i) * 45}ms` }}>
              {word}
            </i>
          </span>{" "}
        </span>
      ))}
    </span>
  ));
}
export const plain = (text: string) => text.replace(/\s*\|\s*/g, " ");

/** The main way onwards: a box with the words, and a circle with an arrow. */
export function Act({ href, children }: { href: string; children: ReactNode }) {
  const outside = /^https?:/.test(href);
  return (
    <a
      className="act"
      href={href}
      {...(outside && { target: "_blank", rel: "noopener noreferrer" })}
    >
      <span>{children}</span>
      <b aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </b>
    </a>
  );
}
