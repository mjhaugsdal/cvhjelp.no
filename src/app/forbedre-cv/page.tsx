import Link from "next/link";

export default function ImproveCvPage() {
  return (
    <main className="coming-soon">
      <Link className="back-link focus-ring" href="/">
        ← Til forsiden
      </Link>
      <p className="eyebrow">Forbedre CV-en</p>
      <h1>Snart kan vi se på CV-en sammen.</h1>
      <p>
        Verktøyet for å forbedre en eksisterende CV kommer snart. Ingen fil
        lastes opp på denne siden ennå.
      </p>
    </main>
  );
}
