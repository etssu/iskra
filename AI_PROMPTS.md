# Prompty pre AI

Skrátené znenia požiadaviek použitých pri návrhu, implementácii a opravách projektu.

1. Navrhni jednoduchý minimalistický dizajn webu s hlavolamami so zápalkami. Web má mať názov, samostatný návod a tri kategórie: bežné čísla, rímske čísla a logické úlohy. V strede bude veľké herné pole so zápalkami. Pod ním bude tlačidlo Skontrolovať a ikony na obnovenie úlohy, nápovedu a riešenie. Hore pridaj ikonu kamery na nahrávanie hry. Vygeneruj PNG návrhy pre počítač aj mobil, podľa ktorých spravíme stránku.

2. Vymysli 15 hlavolamov so zápalkami: 5 s bežnými číslami, 5 s rímskymi číslami a 5 s tvarmi, napríklad skladanie domčeka zo zápaliek. Ku každej úlohe pridaj zadanie a riešenie.

3. Rozdeľ úlohy podľa náročnosti. V každej kategórii chceme 2 ľahké, 2 stredne náročné a 1 ťažkú úlohu. Použi označenia Ľahká, Stredná a Ťažká.

4. Navrhni jednoduchú štruktúru nášho projektu podľa zadania. Rozdeľ súbory do priečinkov a stručne vysvetli, za čo bude každý súbor zodpovedať a ako budú spolupracovať. Zahrň načítanie úloh z JSON, ovládanie zápaliek, kontrolu riešení, ukladanie postupu, nahrávanie videa, senzory a PWA. Mysli aj na mobilné zobrazenie a tlač návodu. Všetko má byť prehľadné a jednoduché. Zatiaľ iba navrhni štruktúru a vysvetli fungovanie projektu.

5. Uprav drag & drop tak, aby zápalka pri chytení neodskakovala a zostávala pod kurzorom alebo prstom.

6. Pridaj otáčanie vybranej zápalky pomocou malého úchytu. Malo by fungovať myšou aj prstom.

7. Ako nahrať iba herné pole bez webkamery a mikrofónu? Ukáž jednoduchý príklad v JavaScripte.

8. Po zastavení nahrávania zobraz video a tlačidlo na stiahnutie.

9. Ukáž príklad jednoduchého manifestu a service workera, aby hra po prvom načítaní fungovala aj bez internetu.

10. Ako pri novej verzii PWA obnoviť súbory v cache a pritom nevymazať uložený postup hráča?

11. Uprav rozloženie pre menšiu obrazovku mobilu. Nadpis sa má zalomiť a tlačidlá majú zostať dostatočne veľké, aby sa dali pohodlne stláčať.

12. Ako pri ťahaní zápalky na mobile zabrániť posúvaniu stránky a zároveň ho umožniť mimo herného poľa?

13. Uprav veľkosť hlavolamov, aby boli dobre viditeľné na počítači aj na mobile.

14. Pri zobrazení riešenia sa herné pole posúva kvôli textu Späť k hre. Oprav to, aby zostalo na rovnakom mieste.

15. Prejdi celym projektom a pridaj krátke a jednoduché komentáre v angličtine (kde treba a kde este nie su).

16. Kedy sa vratis k vyriešenej úlohe - zmizne zelené označenie a zníži sa pokrok. Oprav ukladanie tak, aby vyriešené úlohy zostali hotové až do opakovania celej kategórie.

17. Na mobile je pätička nerovnomerne rozložená a ozdobná zápalka prekrýva text na hlavnej stránke. Uprav aby zapalka sa nezobrazovala pri mensich zariadeniach a pätičku zarovnaj.