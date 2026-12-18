import Link from "next/link";
import entryOptions from "./entry-options.json";

function Brand() {
  return (
    <Link
      href="/"
      className="brand focus-ring"
      aria-label="CVhjelp.no – til forsiden"
    >
      <span className="brand-mark" aria-hidden="true">
        c
      </span>
      <span>cvhjelp.no</span>
    </Link>
  );
}

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">
        Hopp til hovedinnhold
      </a>
      <header className="site-header">
        <div className="header-inner">
          <Brand />
          <nav aria-label="Hovedmeny" className="site-nav">
            <a className="focus-ring" href="#slik-fungerer-det">
              Slik fungerer det
            </a>
            <a className="focus-ring" href="#kom-i-gang">
              Kom i gang
            </a>
          </nav>
        </div>
      </header>

      <main id="main">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              CV-hjelp på norsk
            </p>
            <h1>
              Vis fram det
              <br />
              <span>du kan.</span>
            </h1>
            <p className="hero-description">
              En god CV trenger ikke være vanskelig. Få hjelp til å lage en ny
              eller løfte den du allerede har – med deg i førersetet.
            </p>
            <div className="hero-actions" id="kom-i-gang">
              {entryOptions.map((option, index) => (
                <Link
                  className={`action-card focus-ring${index === 0 ? " action-card-primary" : ""}`}
                  href={option.href}
                  key={option.href}
                >
                  <span className="action-icon" aria-hidden="true">
                    {index === 0 ? "＋" : "↗"}
                  </span>
                  <span className="action-content">
                    <span className="action-title">{option.label}</span>
                    <span className="action-description">
                      {option.description}
                    </span>
                  </span>
                  <span className="action-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              ))}
            </div>
            <p className="no-account">
              <span aria-hidden="true">✳</span> Du trenger ikke opprette konto
              for å komme i gang.
            </p>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="sun-shape" />
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="resume-card">
              <div className="resume-topline">
                <span className="resume-avatar" />
                <span className="resume-lines">
                  <i />
                  <i />
                </span>
              </div>
              <div className="resume-rule" />
              <span className="resume-label">ERFARING</span>
              <span className="resume-line line-long" />
              <span className="resume-line line-medium" />
              <span className="resume-line line-short" />
              <div className="resume-rule" />
              <span className="resume-label">KOMPETANSE</span>
              <div className="resume-tags">
                <i />
                <i />
                <i />
              </div>
            </div>
            <span className="sparkle sparkle-one">✳</span>
            <span className="sparkle sparkle-two">✦</span>
            <div className="note-card">
              <span aria-hidden="true">✓</span> Din erfaring teller
            </div>
          </div>
        </section>

        <section className="how-section" id="slik-fungerer-det">
          <div className="section-heading">
            <p className="eyebrow">En enklere vei videre</p>
            <h2>CV-en din, på din måte.</h2>
            <p>
              Start med det du har. Vi hjelper deg med å få oversikt og komme
              videre, ett steg om gangen.
            </p>
          </div>
          <div className="steps">
            <article className="step-card">
              <span className="step-number">01</span>
              <h3>Velg hvor du vil starte</h3>
              <p>Lag noe nytt, eller ta utgangspunkt i CV-en din.</p>
            </article>
            <article className="step-card">
              <span className="step-number">02</span>
              <h3>Fortell om erfaringen din</h3>
              <p>Det viktigste er det du har gjort og det du kan.</p>
            </article>
            <article className="step-card">
              <span className="step-number">03</span>
              <h3>Gjør den til din egen</h3>
              <p>Du bestemmer hva CV-en skal inneholde og hvordan den ser ut.</p>
            </article>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <Brand />
          <p>Et godt neste steg begynner med det du kan.</p>
        </div>
      </footer>
    </>
  );
}
