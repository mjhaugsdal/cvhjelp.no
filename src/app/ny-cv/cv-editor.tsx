"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { type CVDocument } from "@/lib/cv-document";
import { getSummarySections, newDocument, steps, validateStep } from "@/lib/guided-cv";
import { cvTemplates, getTemplateRecommendation } from "@/lib/cv-templates";
import { AISuggestionsReview } from "./ai-suggestions-review";
import { CvPreview } from "./cv-preview";

type Content = CVDocument["content"];
type Collection = "experience" | "education" | "skills" | "languages" | "certificates" | "courses";
type Field = { key: string; label: string; multiline?: boolean; required?: boolean };

const collections: Record<Collection, { title: string; add: string; fields: Field[] }> = {
  experience: { title: "Arbeidserfaring", add: "Legg til jobb", fields: [
    { key: "role", label: "Stilling", required: true },
    { key: "employer", label: "Arbeidsgiver", required: true },
    { key: "location", label: "Sted" },
    { key: "startDate", label: "Fra (måned/år)" },
    { key: "endDate", label: "Til (måned/år eller nå)" },
    { key: "description", label: "Arbeidsoppgaver og resultater", multiline: true },
  ] },
  education: { title: "Utdanning", add: "Legg til utdanning", fields: [
    { key: "qualification", label: "Utdanning eller grad", required: true },
    { key: "institution", label: "Lærested", required: true },
    { key: "startDate", label: "Fra (måned/år)" },
    { key: "endDate", label: "Til (måned/år eller nå)" },
    { key: "description", label: "Beskrivelse", multiline: true },
  ] },
  skills: { title: "Ferdigheter", add: "Legg til ferdighet", fields: [
    { key: "name", label: "Ferdighet", required: true }, { key: "level", label: "Nivå" },
  ] },
  languages: { title: "Språk", add: "Legg til språk", fields: [
    { key: "name", label: "Språk", required: true }, { key: "proficiency", label: "Nivå" },
  ] },
  certificates: { title: "Sertifikater", add: "Legg til sertifikat", fields: [
    { key: "name", label: "Sertifikat", required: true }, { key: "issuer", label: "Utsteder" }, { key: "date", label: "Dato" },
  ] },
  courses: { title: "Kurs", add: "Legg til kurs", fields: [
    { key: "name", label: "Kurs", required: true }, { key: "provider", label: "Arrangør" }, { key: "date", label: "Dato" },
  ] },
};

export function CvEditor({ initialDocument, source }: { initialDocument?: CVDocument; source?: string }) {
  const [document, setDocument] = useState<CVDocument>(() => initialDocument ?? newDocument());
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [photoError, setPhotoError] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [importAction, setImportAction] = useState<"review" | "draft">();
  const heading = useRef<HTMLHeadingElement>(null);
  const photo = document.content.personalDetails?.photo;
  const recommendation = getTemplateRecommendation(document);

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  useEffect(() => { if (source) heading.current?.focus(); }, [source]);

  function setContent<K extends keyof Content>(key: K, value: Content[K]) {
    setDocument((current) => ({ ...current, content: { ...current.content, [key]: value } }));
  }

  function clearError(path: string) {
    setErrors((current) => {
      const next = { ...current };
      delete next[path];
      return next;
    });
  }

  function field(path: string, label: string, value: string | undefined, onChange: (value: string) => void, options: { multiline?: boolean; required?: boolean; type?: string } = {}) {
    const id = `field-${path.replaceAll(".", "-")}`;
    const props = {
      id,
      value: value ?? "",
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        onChange(event.target.value);
        clearError(path);
      },
      "aria-invalid": !!errors[path],
      "aria-describedby": errors[path] ? `${id}-error` : undefined,
      required: options.required,
    };
    return (
      <div className="cv-field" key={path}>
        <label htmlFor={id}>{label}{options.required && " *"}</label>
        {options.multiline ? <textarea {...props} rows={4} /> : <input {...props} type={options.type ?? "text"} />}
        {errors[path] && <span className="cv-error" id={`${id}-error`}>{errors[path]}</span>}
      </div>
    );
  }

  function renderCollection(key: Collection) {
    const config = collections[key];
    const entries = document.content[key];
    return (
      <section className="cv-collection" key={key} aria-label={config.title}>
        <h3>{config.title}</h3>
        {entries.map((entry, index) => (
          <fieldset className="cv-entry" key={entry.id}>
            <legend>{config.title} {index + 1}</legend>
            {config.fields.map((item) => field(
              `${key}.${index}.${item.key}`, item.label,
              (entry as unknown as Record<string, string>)[item.key],
              (value) => setContent(key, entries.map((existing) => existing.id === entry.id ? { ...existing, [item.key]: value } : existing) as Content[typeof key]),
              item,
            ))}
            <button type="button" className="cv-secondary" onClick={() => {
              setContent(key, entries.filter((existing) => existing.id !== entry.id) as Content[typeof key]);
              setErrors({});
            }}>Fjern {config.title.toLowerCase()} {index + 1}</button>
          </fieldset>
        ))}
        <button type="button" className="cv-secondary" onClick={() => {
          const entry = Object.fromEntries(config.fields.filter((item) => item.required).map((item) => [item.key, ""]));
          setContent(key, [...entries, { id: crypto.randomUUID(), ...entry }] as Content[typeof key]);
        }}>{config.add}</button>
      </section>
    );
  }

  function moveTo(next: number) {
    setErrors({});
    setStep(next);
    setReviewing(false);
    setImportAction(undefined);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateStep(document, step);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length || (step === 1 && photoError)) return;
    if (step < steps.length - 1) moveTo(step + 1);
    else {
      setReviewing(true);
      requestAnimationFrame(() => heading.current?.focus());
    }
  }

  const personal = document.content.personalDetails ?? {};
  const summarySections = getSummarySections(document);
  const setPersonal = (key: keyof NonNullable<Content["personalDetails"]>, value: string | undefined) =>
    setContent("personalDetails", { ...personal, [key]: value });

  return (
    <main className="cv-shell cv-builder-shell">
      <Link className="back-link focus-ring" href="/">← Til forsiden</Link>
      <p className="eyebrow">{source ? "Importer CV" : "Lag ny CV"}</p>
      <h1>{source ? "Kontroller importen" : "Fortell om deg selv"}</h1>
      <p>Fyll inn det du ønsker å ha med. Du kan gå tilbake og endre underveis.</p>
      <p>Opplysningene ligger bare i minnet i denne nettleserfanen og forsvinner når du forlater eller laster siden på nytt.</p>
      {source && <details>
        <summary>Vis opprinnelig uttrekk</summary>
        <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{source}</p>
      </details>}
      {source && <p>Importen er et usikkert forslag, ikke en fasit. Kontroller alle felter mot kilden, fordel eventuelle samlede oppføringer og legg til informasjon som ikke ble gjenkjent. Høyst 20 ferdigheter legges inn automatisk; se kilden for resten. Ingen opplysninger sendes til AI før du bekrefter dem.</p>}
      <nav aria-label="Fremdrift">
        <p>Steg {reviewing ? steps.length + 1 : step + 1} av {steps.length + 1}</p>
        <progress value={reviewing ? steps.length + 1 : step + 1} max={steps.length + 1} aria-label="Fremdrift i skjemaet" />
        <ol className="cv-progress">
          {steps.map((label, index) => <li key={label} aria-current={index === step && !reviewing ? "step" : undefined}>{label}</li>)}
          <li aria-current={reviewing ? "step" : undefined}>Oppsummering</li>
        </ol>
      </nav>
      <div className="cv-workspace">
        <form className="cv-form" onSubmit={submit} noValidate>
          <h2 tabIndex={-1} ref={heading}>{reviewing ? "Se gjennom opplysningene" : steps[step]}</h2>
          <fieldset className="cv-template-picker">
            <legend>Velg mal</legend>
            <p>Anbefalt for innholdet ditt: {cvTemplates.find((template) => template.id === recommendation.templateId)?.name}. {recommendation.reason} Du kan velge fritt.</p>
            <div className="cv-template-options">
              {cvTemplates.map((template) => (
                <label className="cv-template-option" key={template.id}>
                  <input
                    type="radio"
                    name="cv-template"
                    value={template.id}
                    checked={document.presentation.templateId === template.id}
                    onChange={() => setDocument((current) => ({
                      ...current,
                      presentation: { ...current.presentation, templateId: template.id },
                    }))}
                  />
                  <span>
                    <strong>{template.name}</strong>
                    {template.id === recommendation.templateId && <span className="cv-template-recommended">Anbefalt</span>}
                    <span>{template.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {reviewing ? (
            <section className="cv-summary" aria-label="Oppsummering av CV-opplysninger">
              <p>Kontroller opplysningene. Du kan gå tilbake og rette dem i hvert steg.</p>
              {summarySections.map((section) => (
                <section className="cv-summary-section" key={section.title}>
                  <div className="cv-summary-heading">
                    <h3>{section.title}</h3>
                    <button type="button" className="cv-secondary" onClick={() => moveTo(section.step)}>
                      Endre {section.title.toLowerCase()}
                    </button>
                  </div>
                  {section.fields.length ? (
                    <dl>
                      {section.fields.map(({ label, value }, index) => (
                        <div key={`${label}-${index}`}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : <p>Ingen opplysninger fylt inn.</p>}
                </section>
              ))}
              {source && !importAction && <>
                <p>Bekreft at du har kontrollert og rettet opplysningene før du velger hva du vil gjøre videre.</p>
                <div className="cv-actions">
                  <button type="button" className="cv-secondary" onClick={() => setImportAction("review")}>Bekreft og gi tilbakemelding på CV-en</button>
                  <button type="button" className="cv-primary" onClick={() => setImportAction("draft")}>Bekreft og lag en ny CV fra denne informasjonen</button>
                </div>
              </>}
              {source && importAction === "draft" && <p>CV-utkastet er klart. Velg mal og bruk «Endre» for å redigere opplysningene videre.</p>}
              {(!source || importAction) && <AISuggestionsReview document={document} onChange={setDocument} task={importAction === "review" ? "review" : "rewrite"} />}
            </section>
          ) : (
            <>
              <p>Felter merket med * er obligatoriske når du legger til en oppføring. Andre felter er valgfrie.</p>
              {(Object.keys(errors).length > 0 || photoError) && <p className="cv-error" role="alert">Kontroller feltene som er markert nedenfor.</p>}
              {step === 0 && <>
                {field("targetRole", "Hvilken rolle ønsker du deg?", document.content.targetRole, (value) => setContent("targetRole", value))}
                {field("jobPosting", "Stillingsannonse", document.content.jobPosting, (value) => setContent("jobPosting", value), { multiline: true })}
              </>}
              {step === 1 && <>
                {field("personalDetails.fullName", "Navn", personal.fullName, (value) => setPersonal("fullName", value))}
                {field("personalDetails.email", "E-post", personal.email, (value) => setPersonal("email", value), { type: "email" })}
                {field("personalDetails.phone", "Telefon", personal.phone, (value) => setPersonal("phone", value), { type: "tel" })}
                {field("personalDetails.location", "Bosted", personal.location, (value) => setPersonal("location", value))}
                <div className="cv-field">
                  <label htmlFor="photo">Bilde (valgfritt)</label>
                  <p id="photo-help">Du trenger ikke bilde i CV-en. Velg eventuelt en bildefil på høyst 5 MB.</p>
                  <input id="photo" type="file" accept="image/*" aria-describedby={photoError ? "photo-help photo-error" : "photo-help"} aria-invalid={!!photoError} onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
                      setPhotoError("Velg en bildefil på høyst 5 MB.");
                      event.target.value = "";
                      return;
                    }
                    setPhotoError("");
                    setPersonal("photo", URL.createObjectURL(file));
                    event.target.value = "";
                  }} />
                  {photoError && <span className="cv-error" id="photo-error">{photoError}</span>}
                  {photo && <button type="button" className="cv-secondary" onClick={() => { setPersonal("photo", undefined); setPhotoError(""); }}>Fjern valgt bilde</button>}
                  {photo && <span>Bilde er valgt.</span>}
                </div>
              </>}
              {step === 2 && renderCollection("experience")}
              {step === 3 && renderCollection("education")}
              {step === 4 && (["skills", "languages", "certificates", "courses"] as const).map(renderCollection)}
              {step === 5 && field("profile", "Fortell kort om deg selv", document.content.profile, (value) => setContent("profile", value), { multiline: true })}
            </>
          )}
          {reviewing && (!source || importAction) && <p>Velg «Lagre som PDF» i utskriftsdialogen. Slå på topp- og bunntekst hvis du ønsker sidetall.</p>}
          <div className="cv-actions">
            {(step > 0 || reviewing) && <button type="button" className="cv-secondary" onClick={() => moveTo(reviewing ? step : step - 1)}>Tilbake</button>}
            {!reviewing && <button type="submit" className="cv-primary">{step === steps.length - 1 ? "Se oppsummering" : "Neste steg"}</button>}
            {reviewing && (!source || importAction) && <button type="button" className="cv-primary" onClick={() => window.print()}>Skriv ut / lagre som PDF</button>}
          </div>
        </form>
        <CvPreview document={document} />
      </div>
    </main>
  );
}
