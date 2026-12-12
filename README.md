# Fryseren

Web-app for å holde oversikt over hva som ligger i fryseren. Laget for iPhone (legges på hjemskjermen), men virker i alle nettlesere.

## Hva den gjør
- Legg inn varer med bilde, navn, type, vekt per pakke, antall pakker, dato frosset ned og plassering
- Foreslår «bør brukes innen» ut fra typen (kan endres per vare og per type i Innstillinger)
- Gjetter typen ut fra navnet (f.eks. «laksefilet» → Laks og fet fisk)
- **Les etikett automatisk**: ta bilde av etiketten, så fylles navn, type, vekt og «best før» inn der teksten kan leses (Tesseract.js, kjører på telefonen – ingen data sendes bort; språkfilene lastes ned første gang)
- Varer som snart går ut, vises øverst med et varsel; filter for «Bruk snart» og per type
- «Ta ut noe» (færre pakker) og «Brukt opp» (med angre-knapp)
- Påminnelser i iPhone-kalenderen (.ics) – per vare eller alle samtidig
- Tall på app-ikonet med antall varer som bør brukes snart (iOS 16.4+, fra hjemskjermen)
- **Middagsforslag**: velg én eller flere råvarer, få tre forslag med bilde, trykk «Nytt utvalg» for flere, og trykk på en rett for hele oppskriften. 49 innebygde oppskrifter; med egen Claude API-nøkkel i Innstillinger leter Claude på matprat.no, allrecipes.com og smittenkitchen.com etter tre ekte oppskrifter (engelske oversettes til norsk med norske mål), med bilde og lenke til hele oppskriften (nøkkelen lagres bare på telefonen). Alle forslag har også lenke til søk på MatPrat. Bilder hentes fra Wikipedia
- Sikkerhetskopi: eksport/import av alt, med bilder
- Virker uten nett etter første åpning

All data lagres **bare på telefonen** (IndexedDB). Ingen server, ingen konto. Unntak: slår du på AI-forslag, sendes navnene på råvarene du velger til Anthropic når du ber om forslag.

## Filer
| Fil | Innhold |
|---|---|
| `index.html` | Sideoppsett og skjemaer |
| `style.css` | Utseende (lys/mørk modus) |
| `app.js` | All logikk |
| `label.js` | Etikettlesing: tekstgjenkjenning og tolking av navn, vekt og datoer |
| `recipes.js` | De innebygde oppskriftene |
| `cook.js` | Middagsforslag: valg av råvarer, forslag, oppskrift, AI og bilder |
| `sw.js` | Offline-støtte |
| `manifest.webmanifest`, `icon*` | Navn og ikon på hjemskjermen |

## Få den på iPhone
Appen må ligge på en HTTPS-adresse (f.eks. GitHub Pages eller Netlify). Deretter:
1. Åpne adressen i **Safari** på iPhone
2. Trykk **Del** → **Legg til på Hjem-skjerm**
3. Åpne «Fryseren» fra hjemskjermen

## Videre planer
- Kjøleskap: hver vare har allerede feltet `storage` (`'fryser'`), så kjøleskap kan bli en egen fane
