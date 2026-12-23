# Iskra

Záverečné zadanie WEBTE1, ZS 2026/2027. Autori: Romina Bediak a Savelii Biriukov.

Iskra je responzívna PWA hra so zápalkami vytvorená v HTML, CSS a JavaScripte bez frameworkov a serverovej časti. Obsahuje 15 úloh: číselné rovnice, rímske čísla a logické tvary. V každej kategórii sú dve ľahké, dve stredne náročné a jedna ťažká úloha.

## Fungovanie

Zápalky sa kreslia na Canvas a ovládajú myšou, dotykom alebo klávesnicou. Hra načítava zadania, nápovedy a riešenia z `data/tasks.json`. Kontrola porovnáva polohy a uhly zápaliek s pripravenými riešeniami a overuje počet presunutých zápaliek. Niektoré úlohy majú viac prijímaných riešení.

Úlohy majú náhodné poradie. Hráč môže prepínať aj medzi nevyriešenými úlohami alebo úlohu preskočiť. Poradie, vybraná úloha, stav a rozloženie každej úlohy sa ukladajú do `localStorage`. Ukazovatele zobrazujú pokrok kategórie aj celej hry. Tlačidlo Hrať znova po dokončení kategórie vymaže jej uložený postup a vytvorí nové náhodné poradie úloh.

Ikona kamery zaznamenáva herné pole cez `MediaRecorder`; video možno prehrať a stiahnuť. Webkamera ani mikrofón sa nepoužívajú. Po zapnutí senzorov náklon telefónu doľava zobrazí riešenie aktuálnej úlohy. Dve krátke zatrasenia po sebe vrátia zápalky v aktuálnej nevyriešenej úlohe do pôvodnej polohy. Service worker ukladá súbory na hranie offline. Návod obsahuje popis a ovládanie.

## Súbory a spustenie

- `index.html` – hlavná stránka, hra, návod, pätička a dialóg.
- `js/puzzles.js`, `js/board.js` – príprava a kontrola hlavolamov, kreslenie a ovládanie zápaliek.
- `js/app.js`, `js/progress.js` – riadenie hry, navigácia a uložený postup.
- `js/recording.js`, `js/sensors.js` – záznam videa a pohybové ovládanie.
- `js/pwa.js`, `sw.js`, `manifest.webmanifest` – registrácia, offline cache a inštalácia PWA.
- `css/`, `data/`, `img/`, `fonts/` – štýly vrátane tlače, úlohy, ikony a lokálny font Manrope.

Otvorte projekt cez webový server, napríklad Live Server vo VS Code. Priame otvorenie cez `file://` neumožňuje načítanie JSON. Na telefóne použite HTTPS; pri lokálnom vývoji postačuje localhost. Dostupnosť senzorov, nahrávania a inštalácie závisí od prehliadača a zariadenia. Offline režim vyžaduje prvé úspešné načítanie a uloženie súborov.

## Rozdelenie zodpovednosti

- Savelii Biriukov – hlavolamy a dáta, herné pole, video, PWA, senzory.
- Romina Bediak – HTML a CSS, riadenie hry, uložený postup, navigácia medzi úlohami a dokumentácia.
- Spoločne – integrácia a záverečné overenie na počítači a telefóne.

## AI a zdroje

OpenAI Codex pomohol s návrhom, implementáciou, úlohami, textami, kontrolou a opravami. Vizuálne návrhy vznikli pomocou ImageGen. Skrátené znenia použitých požiadaviek sú v `AI_PROMPTS.md`.