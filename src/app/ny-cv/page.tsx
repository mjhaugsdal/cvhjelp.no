import Link from "next/link";

export default function NewCvPage() {
  return (
    <main className="coming-soon">
      <Link className="back-link focus-ring" href="/">
        ← Til forsiden
      </Link>
      <p className="eyebrow">Lag ny CV</p>
      <h1>Vi gjør klart for en ny start.</h1>
      <p>
        Arbeidsflyten for å lage CV kommer snart. I mellomtiden kan du gå
        tilbake til forsiden og se hva som er planlagt.
      </p>
    </main>
  );
}
