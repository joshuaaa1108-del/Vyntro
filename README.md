# Vyntro

Libre at offline na money tracker para sa mga Pilipino. Isang app para makita ang lahat ng pera mo: Cash, GCash, Maya, MariBank, GoTyme at iba pang bank. React + Vite, installable PWA, data sa IndexedDB (Dexie).

**Mahalaga:** hindi naka-link ang Vyntro sa totoong account ng kahit sino. Ang user mismo ang nagta-type ng balance ng bawat account at nag-a-update nito paminsan-minsan. Walang server, walang login, walang account number na sine-save.

## Mga feature

- Mga account na parang card (Cash, GCash, Maya, MariBank, GoTyme, Other bank), swipe kaliwa o kanan, at "Show all"
- Total funds na may gauge ng gastos kumpara sa kita
- Mag-add, mag-edit, mag-delete (may Undo) ng income at expense na may category
- Buwanang budget kada category at kabuuan, may alert sa 80% at 100%
- Summary: kita, gastos at net kada buwan, category donut, huling 6 na buwan, pera kada account
- Backup at Restore (JSON), paalala sa Home, humihiling ng persistent storage
- Export: CSV ng Activity at Summary (buwan, taon o lahat), at Print / Save as PDF ng Summary
- Makinis na galaw gamit ang GSAP, at sumusunod sa "reduce motion" ng phone
- Light at dark, English at Filipino, "How it works" para sa bagong user
- Gumagana offline

Hindi pa kasama (v1.1 pataas): PIN lock, password sa backup, cloud sync.

## Patakbuhin

```bash
npm install
npm run dev          # development, http://localhost:5173
npm run dev -- --host  # para mabuksan din sa phone (parehong Wi-Fi)
npm run build        # production build sa dist/
npm run preview      # subukan ang production build (kasama ang offline/PWA)
npm test             # lahat ng test sa scripts/*.test.mjs
```

Ang service worker (offline) ay gumagana lang sa `npm run preview` o sa na-deploy na build, hindi sa `npm run dev`.

## Paano mag-edit (kung saan babaguhin ang ano)

| Gusto mong baguhin | File |
| --- | --- |
| **Mga kulay**, spacing, font, radius (light at dark) | `src/styles/tokens.css` |
| Itsura ng mga bahagi (buttons, nav, cards, sheet, print) | `src/styles/base.css` |
| **Mga teksto** sa English | `src/i18n/en.json` |
| **Mga teksto** sa Filipino | `src/i18n/fil.json` |
| Mga account (kulay, initials, itinatago) | `src/lib/accounts.js` (`ACCOUNT_PRESETS`) |
| Itsura at swipe ng account cards | `src/features/home/AccountStack.jsx` |
| Mga default na category | `src/db/db.js` (`DEFAULT_CATEGORIES`) |
| Mga icon ng category | `src/lib/categoryIcons.jsx` |
| Mga icon ng nabigasyon at UI | `src/components/Icon.jsx` |
| Mga screen | `src/features/` |
| Mga hakbang sa "How it works" | `src/features/HowTo.jsx`, `src/components/HowItWorks.jsx` |
| Laman ng CSV at ng printed report | `src/lib/exportCsv.js` (pure), `src/lib/exportStore.js`, `src/components/PrintReport.jsx` |
| Format ng backup file at mga patakaran ng paalala | `src/lib/backup.js` (pure), `src/lib/backupStore.js` |
| **Mga animation** (GSAP: ease, tagal, pagpasok ng screen, count-up) | `src/lib/motion.js`; card stack: `src/features/home/AccountStack.jsx`; Total funds card: `src/features/home/HeroCard.jsx` |
| Splash (Loading Page) at tagline | `index.html`, `src/main.jsx` (`MIN_SPLASH_MS`) |
| Pangalan ng app, kulay ng splash, manifest | `vite.config.js` |
| Logo at icon | `public/brand/`, `scripts/make-icons.py`, `src/components/Logo.jsx` |
| Mga currency | `src/lib/money.js` (`CURRENCIES`) |

Mga tip:
- Lahat ng kulay ay galing sa `tokens.css`. Huwag mag-hardcode ng kulay sa components. Ang mga kulay ng account cards ay nasa `accounts.js` dahil kulay iyon ng brand.
- Lahat ng teksto sa UI ay dumadaan sa `t('...')`. Magdagdag sa **parehong** `en.json` at `fil.json`. Ang splash ay laging English.
- Huwag gumamit ng totoong logo ng ibang brand. Initials ang ginagamit sa account tiles.
- Huwag palitan ang pangalan ng umiiral na icon key sa `categoryIcons.jsx` (naka-save ito sa database ng users).

## Estruktura

```
src/
  db/            Dexie schema (v1 hanggang v3), mga default na category, migration
  lib/           Pure logic na may test: balances, budgets, ledger, summary, backup, exportCsv, money, dates
                 May database: accountStore, budgetStore, backupStore, exportStore, transactions, categories
  i18n/          en.json, fil.json
  styles/        tokens.css (design tokens), base.css
  components/    BottomNav, PageHeader, Sheet, ExportSheet, PrintReport, HowItWorks, Icon, Logo, ...
  features/      Dashboard, Transactions (Activity), Summary, Budgets, Settings, HowTo,
                 home/ (AccountStack), accounts/, categories/, entry/, onboarding/
scripts/         *.test.mjs (npm test), make-icons.py
```

## Mga tuntunin sa code

- Pera ay naka-store bilang buong centavos (integer). Gamitin ang `formatMoney` para ipakita at `parseAmount` para basahin ang tina-type ng user.
- Petsa ay `YYYY-MM-DD`, buwan ay `YYYY-MM`, sa lokal na kalendaryo ng user (hindi UTC).
- Categories at accounts ay ina-archive, hindi binubura, para hindi masira ang history.
- Ang balanse ng account = panimulang balanse + income − expense. Ang uri na `transfer` ay nananatili sa data para sa mga lumang backup, pero wala na itong UI.
- Kapag nagbago ang hugis ng data, magdagdag ng bagong `db.version(n)` sa `src/db/db.js` na may `upgrade`, huwag baguhin ang lumang version. Huwag palitan ang pangalan ng database (`kita-t-gastos`).
- Kapag nagbago ang laman ng backup, itaas ang `BACKUP_FORMAT` sa `src/lib/backup.js` at panatilihing nababasa ang luma.
- Ang mga file na galing sa user (backup) ay sinusuri muna bago gamitin, at all-or-nothing ang restore.


## I-deploy

Tingnan ang `DEPLOY.md`. Naka-set para sa Vercel (`vercel.json`).

## Status

- Phase 1 hanggang 4: foundation, kategorya, transaksyon, budget at alerts. Tapos.
- Rebrand sa Vyntro, mga account card, "How it works". Tapos.
- Phase 5: Summary charts. Tapos.
- Phase 6: Backup at Restore. Tapos.
- Phase 7: CSV at Print. Tapos.
- Susunod: pagsubok sa totoong Android at iPhone, i-host, tapos v1.1 (PIN lock, mga paalala sa pag-update ng balance).
