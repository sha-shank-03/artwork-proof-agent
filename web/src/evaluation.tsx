/* The live evaluation results, one square per case, read from the same file the site offers for download. */
import { useEffect, useState } from "react";
import { z } from "zod";
import { RollingNumber } from "./motion";

const resultsSchema = z.object({
  cases: z.number(),
  passed: z.number(),
  results: z.array(z.object({ id: z.string(), passed: z.boolean() })),
});
type Results = z.infer<typeof resultsSchema>;

function useResults() {
  const [results, setResults] = useState<Results | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/verification.json")
      .then((response) => response.json())
      .then((data) => {
        if (active) setResults(resultsSchema.parse(data));
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);
  return { results, failed };
}

export function EvaluationScore() {
  const { results, failed } = useResults();
  if (failed)
    return (
      <p>The evaluation results could not be loaded. Refresh to try again.</p>
    );
  return (
    <div className="score">
      <p className="score-count">
        <strong>
          {results ? (
            <RollingNumber text={`${results.passed} of ${results.cases}`} />
          ) : (
            "\u00a0"
          )}
        </strong>
        <span>defined live evaluation cases passed</span>
      </p>
      <ul className="score-squares" aria-hidden="true">
        {results?.results.map((result, i) => (
          <li
            key={result.id}
            className={result.passed ? "" : "missed"}
            title={`${result.id}: ${result.passed ? "passed" : "did not pass"}`}
            style={{ animationDelay: `${i * 18}ms` }}
          />
        ))}
      </ul>
    </div>
  );
}
