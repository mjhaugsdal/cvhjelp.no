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

Velg **Settings → Pages → Build and deployment → Source → GitHub Actions** i
repoet. Workflowen bygger og publiserer automatisk ved push til `main`, og kan
også startes manuelt fra Actions. Nettstedets basebane hentes fra Pages, slik at
både prosjektadressen og et eventuelt konfigurert eget domene støttes. Etter
første deploy, åpne adressen i workflowen og kontroller navigasjon og direkte
lenker. Pages-deployen er ikke verifisert før dette er gjort.

## Deploy til Vercel

1. Importer GitHub-repoet `mjhaugsdal/cvhjelp.no` fra [Vercel](https://vercel.com/new).
2. Behold standardinnstillingene for Next.js og la Vercel bygge prosjektet.
3. Åpne den genererte `*.vercel.app`-adressen og kontroller forsiden og begge
   valgene på mobil og desktop. Bruk en preview-deploy for midlertidig testing.
4. Koble til produksjonsgrenen først når prosjektet er klart for det.

Vercel-konto og repo-tilgang kreves for å koble til og verifisere en deploy.
Disse eksterne stegene er ikke utført fra utviklingsmiljøet; ingen deployadresse
er derfor oppgitt som verifisert.

## Miljøvariabler

Denne grunnversjonen trenger ingen miljøvariabler. Ikke legg hemmeligheter i
repoet eller i klienteksponerte `NEXT_PUBLIC_`-variabler. Hvis senere funksjoner
krever API-nøkler, legg dem kun inn som server-side miljøvariabler i Vercel og
lokalt i en ikke-innsjekket `.env.local`-fil.

## PDF-eksportbevis

Åpne `/pdf-demo` lokalt eller på en Vercel-preview, og velg «Skriv ut / lagre
som PDF». Velg «Lagre som PDF» i nettleserens utskriftsdialog. Siden bruker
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

## Verifisering

`npm test`, `npm run typecheck`, `npm run lint` og `npm run build` kontrollerer
prosjektet lokalt. I «Lag ny CV» kan du fylle ut og validere alle seks steg,
legge til flere jobber og utdanninger og gå tilbake uten å miste data.
Opplysningene holdes i nettleserens minne og forsvinner ved navigasjon bort
eller omlasting. Oppsummering og eksport kommer senere. «Forbedre CV-en jeg
allerede har» viser fortsatt en introduksjon. En faktisk Vercel-deploy må
verifiseres etter at repoet er koblet til en Vercel-konto.
