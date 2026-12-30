# cvhjelp.no

En norsk Next.js-app for å komme i gang med CV-en. Appen inneholder en
responsiv forside og et veiledet skjema for å lage en ny CV.

## Lokal utvikling

Krever Node.js 20.9 eller nyere.

```sh
npm install
npm run dev
```

Åpne [http://localhost:3000](http://localhost:3000). Kontroller prosjektet med:

```sh
npm test
npm run lint
npm run build
```

## Deploy til GitHub Pages

Sett Pages-kilden til **GitHub Actions** i repository-innstillingene. Workflowen
bygger og publiserer automatisk ved push til `main`, og kan også startes manuelt.
Den bruker Pages-adressens basebane, både for prosjektsider og eget domene.

Pages-versjonen er en statisk utgave: å lage og skrive ut en ny CV fungerer,
men opplasting av eksisterende CV og AI-forslag er ikke tilgjengelig fordi
disse funksjonene krever server-endepunkter. For å teste eksporten lokalt:

```sh
NEXT_PUBLIC_GITHUB_PAGES=true PAGES_BASE_PATH=/cvhjelp.no npm run build
```

Bygget ligger i `out`. Bruk tom `PAGES_BASE_PATH` for publisering på roten.

## Deploy til Vercel

1. Importer GitHub-repoet `mjhaugsdal/cvhjelp.no` fra [Vercel](https://vercel.com/new).
2. Behold standardinnstillingene for Next.js og konfigurer servervariablene
   `ANTHROPIC_API_KEY` og `ANTHROPIC_MODEL` før Vercel bygger prosjektet.
3. Åpne den genererte `*.vercel.app`-adressen og kontroller forsiden og begge
   valgene på mobil og desktop. Bruk en preview-deploy for midlertidig testing.
4. Koble til produksjonsgrenen først når prosjektet er klart for det.

Vercel-konto og repo-tilgang kreves for å koble til og verifisere en deploy.
Disse eksterne stegene er ikke utført fra utviklingsmiljøet; ingen deployadresse
er derfor oppgitt som verifisert.

## Miljøvariabler

AI-endepunktet krever `ANTHROPIC_API_KEY` og `ANTHROPIC_MODEL` på serveren.
Ikke legg hemmeligheter i repoet eller i klienteksponerte `NEXT_PUBLIC_`-variabler;
bruk server-side miljøvariabler i Vercel og lokalt en ikke-innsjekket `.env.local`.
GitHub Pages støtter ikke API-endepunktene og trenger ikke disse variablene.
Input med åpenbare e-postadresser, telefonnumre eller nettadresser avvises, men
filteret kan ikke oppdage alle personopplysninger. Fjern identifiserende
opplysninger før tekst sendes til AI-tjenesten.

## PDF-eksportbevis

På `/pdf-demo` kan du kontrollere utskriftsoppsettet med syntetiske testdata.
Velg «Skriv ut / lagre som PDF» og deretter «Lagre som PDF» i nettleserens
utskriftsdialog. Siden bruker
nettleserens innebygde utskrift i stedet for en server-renderer: eksporten
krever ingen API-rute, PDF-pakke eller Vercel-funksjonsressurser. PDF-en
genereres på brukerens enhet, og resultatet avhenger av nettleserens
utskriftsfunksjon og tilgjengelige skrifter. A4-format og sideskiftregler
hindrer så langt nettleseren tillater det at hver arbeidserfaring deles over
to sider; lange oppføringer kan fortsatt deles. Norske tegn vises med
nettleserens valgte skrifttype.

Lokale tester og bygg kontrollerer siden og de syntetiske dataene. En lokal
headless Chromium-utskrift genererte en gyldig PDF med to sider, slik at
sideskiftet faktisk blir brukt. Vercel-previewen må fortsatt åpnes manuelt,
og PDF-en der må åpnes og kontrolleres for norske tegn og sideskift før
deploytesten kan regnes som bestått. Ingen slik Vercel-kontroll er utført
ennå.

I «Lag ny CV» oppdateres den klassiske énkolonne-forhåndsvisningen mens du
fyller ut skjemaet. Gå til oppsummeringen og velg «Skriv ut / lagre som PDF»;
slå på topp- og bunntekst i nettleserens utskriftsdialog hvis du ønsker
sidetall. For kontroller av lange CV-er, marger, linjeskift og norske tegn,
prøv en flersidig CV og åpne den lagrede PDF-en. Dette bruker fortsatt
nettleserens lokale utskrift, uten servergenerert PDF. Lokal verifisering
bekrefter funksjonalitet og bygg, men CV-flyten og PDF-en må fremdeles
kontrolleres manuelt i en Vercel-preview før deploymiljøet er bekreftet.

## Verifisering

`npm test`, `npm run typecheck`, `npm run lint` og `npm run build` kontrollerer
prosjektet lokalt. I «Lag ny CV» kan du fylle ut og validere alle seks steg,
legge til flere jobber og utdanninger og gå tilbake uten å miste data.
forhåndsvise CV-en mens du fyller ut, kontrollere oppsummeringen og skrive ut
eller lagre som PDF. Opplysningene holdes i nettleserens minne og forsvinner
ved navigasjon bort eller omlasting. I «Forbedre CV-en jeg allerede har» kan
du laste opp PDF eller DOCX, sammenligne usikre felt med tekstuttrekket og
rette og bekrefte opplysningene før du velger tilbakemelding eller et nytt
CV-utkast. Enkle overskrifter gjenkjennes, men oppføringer kan bli samlet
og ferdigheter utover de første 20 må legges inn manuelt. Språk, sertifikater,
kurs, referanser og kontaktopplysninger med gjenkjente overskrifter importeres
ikke automatisk. Andre ukjente overskrifter kan bli tolket som innhold i
forrige seksjon. Kildeteksten er
tilgjengelig under gjennomgangen; den sendes ikke direkte til AI. Kontroller
også feltene for personopplysninger før du ber om AI-forslag. En faktisk Vercel-deploy må verifiseres etter at
repoet er koblet til en Vercel-konto.
