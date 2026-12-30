"use client";

import { useState } from "react";
import {
  AISuggestionsInputSchema,
  AISuggestionsOutputSchema,
  type AISuggestionsInput,
} from "@/lib/ai-contracts";
import {
  applyAISuggestion,
  createAISuggestionsInput,
  mergeAIProposals,
  proposalKey,
  restoreAISuggestion,
  type AIProposal,
  type AISuggestion,
} from "@/lib/ai-review";
import { type CVDocument } from "@/lib/cv-document";

function proposalTitle(suggestion: AISuggestion) {
  if (suggestion.section === "profile") return "Profil";
  if (suggestion.section === "skills") return "Prioriterte ferdigheter";
  if (suggestion.section === "tips") return "Forbedringstips";
  return `Erfaring: ${suggestion.index === undefined ? "" : suggestion.index + 1}`;
}

function originalText(document: CVDocument, suggestion: AISuggestion) {
  if (suggestion.section === "profile") {
    return document.content.profile?.trim() || "Ingen profiltekst er oppgitt.";
  }
  if (suggestion.section === "experience") {
    const experience = document.content.experience[suggestion.index ?? -1];
    return experience?.description?.trim() || "Ingen beskrivelse er oppgitt.";
  }
  if (suggestion.section === "skills") {
    return document.content.skills.map(({ name }) => name).join("\n") || "Ingen ferdigheter er oppgitt.";
  }
  return "Tipsene holdes utenfor CV-en.";
}

export function AISuggestionsReview({
  document,
  onChange,
  task = "rewrite",
}: {
  document: CVDocument;
  onChange: (document: CVDocument) => void;
  task?: AISuggestionsInput["task"];
}) {
  const [original] = useState(document);
  const [proposals, setProposals] = useState<AIProposal[]>([]);
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");

  async function requestSuggestions(focus?: AISuggestionsInput["focus"]) {
    const requestKey = focus ? `${focus.section}:${focus.index ?? ""}` : "all";
    setLoading(requestKey);
    setError("");
    try {
      const input = createAISuggestionsInput(document, focus, task);
      if (!AISuggestionsInputSchema.safeParse(input).success) {
        setError("Kontroller opplysningene før du ber om AI-forslag. Fjern kontaktopplysninger og nettadresser fra tekstfeltene, og kort ned lange tekster eller for mange erfaringer og ferdigheter.");
        return;
      }
      const response = await fetch("/api/ai/suggestions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
        cache: "no-store",
      });
      if (!response.ok) throw new Error();
      const parsed = AISuggestionsOutputSchema.safeParse(await response.json());
      if (!parsed.success) throw new Error();
      if (focus) {
        if (parsed.data.suggestions.length !== 1) throw new Error();
        const regenerated = parsed.data.suggestions[0];
        if (regenerated.section !== focus.section || regenerated.index !== focus.index) throw new Error();
      }
      setProposals((current) => mergeAIProposals(current, parsed.data.suggestions, !!focus));
    } catch {
      setError("Kunne ikke hente forslag nå. Opplysningene dine er beholdt.");
    } finally {
      setLoading("");
    }
  }

  function apply(proposal: AIProposal) {
    const updated = applyAISuggestion(document, original, { ...proposal, text: proposal.draft });
    if (!updated) {
      setError(proposal.section === "experience"
        ? "Erfaringsbeskrivelsen må inneholde mellom 1 og 800 tegn."
        : "Ferdighetsforslaget kan bare prioritere ferdigheter du har oppgitt.");
      return;
    }
    onChange(updated);
    setError("");
    setProposals((current) => current.map((item) =>
      proposalKey(item) === proposalKey(proposal) ? { ...item, status: "pending", appliedText: proposal.draft } : item,
    ));
  }

  function keepOriginal(proposal: AIProposal) {
    if (proposal.appliedText !== undefined) {
      onChange(restoreAISuggestion(document, original, proposal));
    }
    setProposals((current) => current.map((item) =>
      proposalKey(item) === proposalKey(proposal) ? { ...item, status: "kept", appliedText: undefined } : item,
    ));
  }

  function undo(proposal: AIProposal) {
    if (proposal.appliedText !== undefined) {
      onChange(restoreAISuggestion(document, original, proposal));
    }
    setProposals((current) => current.map((item) =>
      proposalKey(item) === proposalKey(proposal)
        ? { ...item, draft: item.generatedText, status: "pending", appliedText: undefined }
        : item,
    ));
  }

  if (process.env.NEXT_PUBLIC_GITHUB_PAGES === "true") {
    return <p>AI-forslag er ikke tilgjengelig på GitHub Pages fordi funksjonen krever en server.</p>;
  }

  return (
    <section className="ai-review" aria-label="AI-forslag">
      <h3>AI-forslag</h3>
      <p>Forslagene vises separat. Stillingsannonse og yrkesprofil kan påvirke vektlegging, ikke fakta. Ingenting tas inn i CV-en før du velger det.</p>
      {proposals.length === 0 && (
        <button
          type="button"
          className="cv-secondary"
          disabled={!!loading}
          onClick={() => void requestSuggestions()}
        >
          {loading === "all" ? "Henter forslag…" : task === "review" ? "Hent tilbakemelding" : "Lag AI-forslag"}
        </button>
      )}
      {error && <p className="cv-error" role="alert">{error}</p>}
      {proposals.map((proposal) => (
        <article className="ai-proposal" key={proposalKey(proposal)}>
          <div className="ai-proposal-heading">
            <h4>{proposalTitle(proposal)}</h4>
            <span>{proposal.appliedText !== undefined ? (proposal.appliedText === proposal.draft ? "Lagt inn i CV-en" : "Et annet forslag er lagt inn i CV-en") : proposal.status === "kept" ? "Original beholdt" : "Ikke lagt inn"}</span>
          </div>
          <div className="ai-proposal-original">
            <h5>Original</h5>
            <p>{originalText(original, proposal)}</p>
          </div>
          {proposal.appliedText !== undefined && proposal.appliedText !== proposal.draft && (
            <div className="ai-proposal-original">
              <h5>Lagt inn i CV-en</h5>
              <p>{proposal.appliedText}</p>
            </div>
          )}
          <label className="cv-field">
            <span>Forslag – rediger før du eventuelt bruker det</span>
            <textarea
              rows={4}
              maxLength={proposal.section === "experience" ? 800 : undefined}
              value={proposal.draft}
              aria-label={`Rediger forslag: ${proposalTitle(proposal)}`}
              onChange={(event) => {
                const draft = event.target.value;
                setProposals((current) => current.map((item) =>
                  proposalKey(item) === proposalKey(proposal)
                    ? { ...item, draft, status: "pending" }
                    : item,
                ));
              }}
            />
          </label>
          <p>{proposal.reason}</p>
          {proposal.evidence.length > 0 && (
            <div className="ai-proposal-original">
              <h5>Oppgitte fakta som grunnlag</h5>
              <ul>{proposal.evidence.map((fact) => <li key={fact}>{fact}</li>)}</ul>
            </div>
          )}
          {proposal.questions.length > 0 && (
            <div>
              <h5>Spørsmål om manglende informasjon</h5>
              <ul>{proposal.questions.map((question) => <li key={question}>{question}</li>)}</ul>
            </div>
          )}
          {proposal.section === "tips" && <p>Råd, ikke ferdig CV-tekst. Bruk bare det som stemmer for deg.</p>}
          <div className="ai-proposal-actions">
            {proposal.section !== "tips" && (
              <button type="button" className="cv-primary" onClick={() => apply(proposal)}>
                Bruk forslag
              </button>
            )}
            {proposal.appliedText !== undefined ? (
              <button type="button" className="cv-secondary" onClick={() => undo(proposal)}>Angre</button>
            ) : (
              <button type="button" className="cv-secondary" onClick={() => keepOriginal(proposal)}>Behold originalen</button>
            )}
            {proposal.appliedText === undefined && proposal.status === "pending" && proposal.draft !== proposal.generatedText && (
              <button type="button" className="cv-secondary" onClick={() => undo(proposal)}>Angre redigering</button>
            )}
            {proposal.status === "kept" && (
              <button type="button" className="cv-secondary" onClick={() => undo(proposal)}>Angre</button>
            )}
            <button
              type="button"
              className="cv-secondary"
              disabled={!!loading}
              onClick={() => void requestSuggestions({ section: proposal.section, ...(proposal.index === undefined ? {} : { index: proposal.index }) })}
            >
              {loading === proposalKey(proposal) ? "Regenererer…" : "Regenerer denne seksjonen"}
            </button>
          </div>
        </article>
      ))}
      {proposals.length > 0 && (
        <button
          type="button"
          className="cv-secondary"
          disabled={!!loading}
          onClick={() => void requestSuggestions()}
        >
          Regenerer alle forslag
        </button>
      )}
    </section>
  );
}
