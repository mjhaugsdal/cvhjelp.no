import type { CVDocument } from "./cv-document";

export const pdfDemoDocument = {
  version: 1,
  content: {
    language: "nb",
    targetRole: "Prosjektleder",
    personalDetails: {
      fullName: "Sofie Ås",
      email: "sofie.as@example.no",
      phone: "+47 900 00 001",
      location: "Trondheim",
    },
    profile:
      "Strukturert prosjektleder med erfaring fra bærekraftige byggeprosjekter. Trives med å samle mennesker, løse utfordringer og skape gode resultater.",
    experience: [
      {
        id: "550e8400-e29b-41d4-a716-446655440010",
        employer: "Nordlys Prosjekt AS",
        role: "Prosjektleder",
        location: "Trondheim",
        startDate: "2021",
        endDate: "Nåværende",
        description:
          "Ledet tverrfaglige team gjennom planlegging og gjennomføring av rehabiliteringsprosjekter. Innførte tydeligere rutiner for fremdrift, økonomi og kvalitet, og fulgte opp samarbeid med kunder og leverandører.",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440011",
        employer: "Fjord og Fjell Entreprenør",
        role: "Prosjektingeniør",
        location: "Stjørdal",
        startDate: "2017",
        endDate: "2021",
        description:
          "Koordinerte prosjektering, innkjøp og byggeplass. Bidro til trygge arbeidsforhold og god dialog mellom faggrupper, også når planer måtte endres på kort varsel.",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440012",
        employer: "Bygg og Miljø",
        role: "Junior prosjektingeniør",
        location: "Trondheim",
        startDate: "2015",
        endDate: "2017",
        description:
          "Utarbeidet dokumentasjon og fulgte opp mindre tiltak innen energieffektivisering. Arbeidet ga god forståelse for miljøkrav, sikkerhet og samarbeid i byggebransjen.",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440019",
        employer: "Trøndelag Bygg",
        role: "Prosjektkoordinator",
        location: "Trondheim",
        startDate: "2013",
        endDate: "2015",
        description:
          "Planla møter, fulgte opp leveranser og holdt prosjektinformasjon oppdatert for interne og eksterne samarbeidspartnere. Bidro til å finne praktiske løsninger når fremdrift, budsjett eller materialtilgang endret seg. Dokumenterte beslutninger og sørget for at ansvar og frister var tydelige for hele teamet.",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440020",
        employer: "Grønn Byutvikling",
        role: "Miljørådgiver",
        location: "Trondheim",
        startDate: "2011",
        endDate: "2013",
        description:
          "Kartla energibruk og foreslo tiltak for mer miljøvennlig drift av offentlige bygg. Samarbeidet med rådgivere, håndverkere og kommunale fagmiljøer for å vurdere kostnader, gjennomførbarhet og forventet effekt. Presenterte anbefalinger på norsk og engelsk for både tekniske og ikke-tekniske målgrupper.",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440021",
        employer: "NTNU Eiendom",
        role: "Sommerstudent, bygg",
        location: "Trondheim",
        startDate: "2010",
        endDate: "2011",
        description:
          "Bisto med befaringer, tegningsunderlag og enkel tilstandsdokumentasjon. Lærte å omsette tekniske krav til ryddig og forståelig informasjon for driftspersonell. Tok initiativ til en felles sjekkliste som gjorde det enklere å følge opp avvik og sikre at nødvendige oppgaver ble avsluttet.",
      },
    ],
    education: [
      {
        id: "550e8400-e29b-41d4-a716-446655440013",
        institution: "NTNU",
        qualification: "Master i bygg- og miljøteknikk",
        startDate: "2010",
        endDate: "2015",
      },
    ],
    skills: [
      { id: "550e8400-e29b-41d4-a716-446655440014", name: "Prosjektledelse" },
      { id: "550e8400-e29b-41d4-a716-446655440015", name: "Bærekraft" },
      { id: "550e8400-e29b-41d4-a716-446655440016", name: "Budsjett og fremdrift" },
    ],
    languages: [
      {
        id: "550e8400-e29b-41d4-a716-446655440017",
        name: "Norsk",
        proficiency: "Morsmål",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440018",
        name: "Engelsk",
        proficiency: "Flytende",
      },
    ],
    certificates: [],
    courses: [],
  },
  presentation: { templateId: "classic" },
} satisfies CVDocument;
