# CVhjelp.no – MVP-plan

## Mål og rammer

En besøkende skal kunne lage et norsk CV-utkast uten konto, enten manuelt
eller med en eksisterende CV som kilde. Brukeren skal kunne kontrollere og
redigere innholdet, få AI-forslag, velge mal og laste ned en PDF.

- Bokmål og mobilvennlig grensesnitt først. Datamodellen skal kunne utvides
  med flere språk.
- Ingen database, konto eller permanent fillagring i MVP. Hold CV-data i
  nettleserens minne; ikke bruk localStorage eller sessionStorage uten en
  bevisst personvernbeslutning.
- AI skal bare bruke bekreftede opplysninger, ikke dikte opp eller overdrive
  fakta. Manglende informasjon skal bli spørsmål, ikke antakelser.
- Opplastet innhold og stillingsannonser er ubetrodd data, ikke instruksjoner.
- Ikke lov at data ikke lagres før hele dataflyten, inkludert hosting, logger
  og AI-leverandør, er undersøkt og konfigurert.

## Teknisk retning

Bruk Next.js og TypeScript, Tailwind og et tilgjengelig komponentbibliotek,
Zod for validering, Claude API på serversiden og Vercel som første
hostingvalg. API-nøkler skal bare finnes i serverens miljøvariabler. Velg
PDF- og DOCX-biblioteker etter testing med norske dokumenter og i valgt
deploymiljø. Ingen database, køsystem, innlogging eller betalingsløsning i MVP.

CV-en representeres som et versjonert `CVDocument` med språk, målrolle,
yrkeskategori, personopplysninger, profil, erfaring, utdanning, ferdigheter,
språk, sertifikater, kurs og valgt mal. Gjentatte elementer har stabile ID-er.
Innholdet skal ikke være bundet til presentasjonen i en bestemt mal.

## Rekkefølge og ferdigkriterier

Arbeidet under er forslag til separate, små issues som kan tildeles agenter
etter hvert. Avhengigheter viser hvilke oppgaver som bør være ferdige først;
oppgaver uten innbyrdes avhengighet kan utføres parallelt. Hvert issue bør
inneholde relevante tester og en kort beskrivelse av hvordan resultatet er
verifisert. Ekstern tilgang, leverandørvalg og deploy kan kreve manuell
oppfølging av prosjekteier.

### 1. Fundament

**1.1 Opprett og deploy appen** — ingen avhengigheter

- Opprett Next.js-prosjekt med TypeScript, Tailwind og tilgjengelige
  grunnkomponenter. Sett opp prosjektets vanlige lint-, bygge- og testløp.
- Lag en responsiv forside med «Lag ny CV» og «Forbedre CV-en jeg allerede
  har». Forklar kort tjenesten og at konto ikke kreves.
- Koble repoet til Vercel og deploy til en midlertidig adresse. Dokumenter
  eventuelle manuelle steg og miljøvariabler, uten hemmeligheter.
- **Ferdig når:** appen bygger, forsiden og navigasjonen fungerer på mobil og
  desktop, og en deploy er verifisert. Ikke påstå at CV-data ikke lagres.

**1.2 Definer CV-modell og validering** — etter 1.1

- Definer `CVDocument` og Zod-skjema med stabile ID-er, valgfrie felter og
  støtte for fremtidige språk. Skill dokumentinnhold fra malpresentasjon.
- Dekk gyldige data, manglende valgfrie felter og ugyldige data i tester.
- **Ferdig når:** samme modell kan brukes i skjema, forhåndsvisning og eksport.

**1.3 Bevis PDF-eksport i deploymiljøet** — etter 1.1; før full malutvikling

- Lag en minimal eksport av syntetiske CV-data og prøv valgt PDF-løsning på
  Vercel. Undersøk runtime, ressursgrenser, norske tegn og sideskift.
- Dokumenter valgt løsning og eventuelle begrensninger; vurder alternativ
  renderer eller hosting dersom løsningen er ustabil.
- **Ferdig når:** en PDF kan lastes ned og åpnes fra deployet miljø. Krever
  tilgang til hosting for å verifisere; ikke erklær deploytesten bestått uten
  faktisk kontroll.
- Foreløpig valg: nettleserens innebygde utskrift til PDF på `/pdf-demo`.
  Ingen server-renderer eller Vercel-funksjonsressurser brukes. Lokale
  tester/build er ikke deploybevis; kontroller en Vercel-preview og den
  resulterende PDF-en manuelt når hostingtilgang er tilgjengelig.

### 2. Manuell CV og PDF

**2.1 Lag veiledet skjema** — etter 1.2

- Lag steg for målrolle og valgfri stillingsannonse, personopplysninger,
  arbeidserfaring, utdanning, ferdigheter og tillegg, og «om meg». Vis
  fremdrift og tillat navigasjon tilbake uten å miste data.
- Støtt flere jobber og utdanninger. Bilde og kontaktinformasjon er valgfrie;
  forklar at bilde ikke er nødvendig. Ikke innhent referansers persondata.
- **Ferdig når:** brukeren kan fylle ut og validere alle steg på mobil og
  desktop, med data kun i minnet.

**2.2 Lag oppsummering og redigering** — etter 2.1

- Vis alle innsamlede opplysninger før videre behandling, og la brukeren
  rette feil og gå tilbake til relevante steg.
- **Ferdig når:** endringer beholdes under navigasjon, og tomme/valgfrie
  felter håndteres uten feil.

**2.3 Lag klassisk mal og PDF** — etter 1.3 og 2.2

- Lag én enkel énkolonne-mal uten ikoner, grafer eller kompliserte spalter,
  med løpende forhåndsvisning og nedlasting som PDF.
- Utelat tomme seksjoner og unngå at overskrifter skilles fra innhold.
  Kontroller lange CV-er, marger, linjeskift, sidetall og norske tegn.
- **Ferdig når:** en bruker kan fylle ut, forhåndsvise og laste ned en
  lesbar CV uten AI, også i deploymiljøet. Ikke garanter ATS-kompatibilitet.

**2.4 Legg til malvalg og flere maler** — etter 2.3

- Lag moderne og akademisk/offentlig eller teknisk/fagarbeider-mal, alle
  basert på samme `CVDocument`. Støtt bilde der malen tillater det.
- Anbefal maler med enkle regler basert på innhold og ønsket stil, men la
  brukeren velge fritt.
- **Ferdig når:** minst tre maler kan velges uten tap av innhold, og hver
  mal fungerer i forhåndsvisning og PDF.

### 3. AI-forslag

**3.1 Lag sikker serverintegrasjon og kontrakter** — etter 1.2

- Definer og valider begrensede input- og output-skjemaer med Zod. Lag en
  server-side Claude-klient med miljøvariabler for nøkkel og modell.
- Skill valideringsfeil, ugyldig modellsvar, timeout og leverandørfeil.
  Begrens tekstmengde og tokens, returner generiske feil og bruk `no-store`.
- Send ikke direkte identifikatorer eller bilde til AI når de ikke trengs.
  Ikke logg CV-data, prompts eller svar.
- **Ferdig når:** ugyldige data og modellsvar avvises, hemmeligheter ikke
  eksponeres i klienten, og feilveier er testet uten ekte CV-er.

**3.2 Generer og rediger forslag** — etter 2.2 og 3.1

- Generer strukturert profil, erfaringsbeskrivelser, prioriterte ferdigheter,
  forbedringstips og spørsmål om manglende informasjon fra bekreftede data.
  Stillingsannonse og yrkesprofil kan påvirke vektlegging, ikke fakta.
- Vis forslag separat fra originalen. La brukeren redigere, angre, beholde
  originalen og regenerere én seksjon om gangen.
- **Ferdig når:** brukeren styrer hva som tas inn i CV-en, og tester dekker
  manglende fakta, ubetrodd instruksjonstekst og ugyldige modellsvar. Evaluer
  også faktatrohet med syntetiske eksempler; en prompt alene er ingen garanti.

### 4. Import og analyse

**4.1 Trekk ut tekst fra PDF og DOCX** — etter 1.1

- Velg og test parsere med representative norske dokumenter. Valider filtype
  med MIME-type og filsignatur der mulig, og sett grenser for størrelse,
  sidetall og tekstmengde.
- Returner en forståelig feil for skannet PDF uten tekstlag; OCR er ikke med
  i MVP. Originalfil og eventuelle midlertidige filer skal slettes også ved
  feil. Sensitive svar skal ikke caches.
- **Ferdig når:** tekstbaserte PDF-er og DOCX-er kan leses, ugyldige og for
  store filer avvises, og feil- og oppryddingsløp er testet.

**4.2 Bekreft import og velg videre handling** — etter 2.2, 3.1 og 4.1

- Normaliser uttrekk til redigerbare felter, marker usikkerhet og la brukeren
  kontrollere og bekrefte før AI bruker informasjonen.
- Tilby både «Gi tilbakemelding på CV-en» og «Lag en ny CV fra denne
  informasjonen». Behandle importen som kilde, ikke som fasit.
- **Ferdig når:** en bekreftet import kan brukes til konkrete råd eller til
  et redigerbart CV-utkast og malvalg.

### 5. Trygg lansering

**5.1 Personvern, misbruk og kostnader** — før offentlig lansering

- Kartlegg dataflyten gjennom hosting, logger, filbehandling og Anthropic.
  Undersøk leverandørvilkår, lagring, modelltrening og databehandleravtale;
  vurder GDPR og juridisk hjelp ved behov. Lag personvernerklæring og forklar
  AI-behandlingen før brukeren sender inn data.
- Konfigurer HTTPS, logging og observability uten sensitive payloads.
  Begrens misbruk og kostnader per IP/økt og sett grenser for filer, tekst og
  kall. Mål kall, tokenbruk og estimert kostnad uten å lagre CV-innhold.
- **Ferdig når:** tiltakene er verifisert i produksjonsmiljøet, også ved
  feil, og eventuelle begrensninger er dokumentert.

**5.2 Brukertest og lansering** — etter 2.4, 3.2, 4.2 og 5.1

- Test hele flyten med 5–10 jobbsøkere først og rett de største problemene.
  Test store filer, feilende AI-kall, mobiler, PDF og midlertidig opprydding.
- Koble `cvhjelp.no`, kontroller rot- og www-domene samt HTTPS. Legg bare til
  personvernvennlig trafikkmåling dersom det er nødvendig.
- **Ferdig når:** en ukjent bruker kan fullføre uten hjelp, og dataflyt og
  kostnad er forstått. Mål videre mot 20–30 testbrukere og minst 10
  fullførte CV-er, uten alvorlige personvern- eller datalekkasjer.

## Etter MVP

Engelsk og nynorsk, flere maler, søknadsbrev, LinkedIn-tekst, deling eller
gjenoppretting, konto og lagring, betaling, OCR, DOCX-eksport og flere
yrkesprofiler er senere muligheter. Ikke bygg adminpanel, automatisk
søknadsinnsending, en kompleks AI-agent eller en ATS-score med falsk
presisjon i første versjon.
