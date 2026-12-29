# Mapová archeologie – technický audit a Release Candidate
**2026.12.29 · Stability & Integrity** · Mapové studio 2.8.1  
Výchozí commit: `8dbd8e59caa59dc2cbf378e9bcbe389916709a0e` (`main`).

## 1. Rozsah a inventář
Kompletní mělký klon výchozího commitu: 189 verzovaných souborů (209 položek včetně adresářů), 333 669 803 B, 32 HTML stránek, 11 katalogových hradišť. Vedle katalogu je Mapové studio, 4 články a samostatné historické rekonstrukce. Největší jednotlivý soubor je `lokality/zavist.html` (25 490 803 B). Nebyl měněn žádný datový díl, GLB, STL, ZIP, archeologický text ani souřadnice lokalit či projektové schéma Mapového studia.

## 2. Zjištění, rizika a řešení
| Priorita | Problém / zjištění | Stav v RC |
|---|---|---|
| Vysoká | Úvodní stránka má eager iframe se Starou Kouřimí. Model vyžaduje 17 474 416 B ještě před úmyslným otevřením. | Načtení na výslovné kliknutí; přímý odkaz na prohlížeč zachován. |
| Vysoká | Čtyři dělené exporty ověřovaly pouze přítomnost značek HTML/GLB, nikoliv totožnost dat. U Oseku již kontrolní součet fungoval. | Všech pět ověřuje délku každé části, celkovou délku a SHA-256. Jedno společné jádro; původní bajty HTML i názvy exportů zachovány. |
| Vysoká | Paralelní stahování až 24 částí, bez časového limitu a možnosti snadného opakování. | Maximálně 4 paralelní přenosy, limit 45 s na část, zrušení při chybě, tlačítko opakovat; bez WebGL zůstávají ověřené exporty ke stažení. |
| Vysoká | Studio vyžadovalo CDN Leaflet již pro start aplikace. | Originální distribuce Leaflet 1.9.4 v repozitáři včetně licence a obrázků; odpojené CDN již není překážka inicializace. Externí dlaždice nejsou cachovány. |
| Střední | API nerozlišovalo chybný uživatelský požadavek od výpadku služby; limit velikosti odpovědi se kontroloval až po přečtení celé odpovědi. | 400 pro validaci, 502 pro vadný upstream, 504 pro timeout; strop přenesených dat 300 000 B, privátní cache úspěšných odpovědí. Zachován pevný upstream a limit geometrie. |
| Střední | Při výpadku WebGL mohlo dojít k prázdnému iframe nebo neošetřené chybě rendereru. | Společný loader hlásí nedostupné WebGL, umožňuje stáhnout ověřený HTML/GLB. Neřeší výpadek GPU až během vykreslování všech starších exportů. |
| Střední | Volitelný soubor Vyšehradu zůstával po neúspěšném načtení v mapě příslibů; bez WebCrypto loader prováděl skripty jen po kontrole délky. | Selhaný příslib se uvolní, ověření SHA-256 je povinné. HTTPS/localhost je nutné; 3D data beze změny. |
| Střední | Vyšehrad a kaple Zlatá Koruna nebyly přímo z hlavního rozcestníku dosažitelné. | Samostatná sekce rekonstrukcí, mimo 11 katalogových hradišť. |
| Nízká | Při náhradě nepřístupné fotografie reliéfem mohl původní popisek stále tvrdit, že jde o fotografii; u Češova fallback chyběl. | Opravené označení Divoké Šárky a Levého Hradce, nouzový stav Češova a skrytí nefunkčních náhledů. |
| Nízká | Chyběla vlastní 404 a opakovatelné kontroly zdrojů. | Přidána česká 404, základní bezpečnostní hlavičky pro statické odpovědi a dva testovací skripty. |

## 3. Ověření integrity a statické kontroly
Výchozí stav: 32 HTML stránek, 50 kontrolovaných JS bloků/souborů, 0 chybných interních odkazů, 0 syntaktických chyb. Po úpravě: 33 HTML stránek, 65 kontrolovaných JS bloků/souborů včetně složených HTML exportů; 0 chyb.
| Lokalita | Díly | B |
|---|---:|---:|
| Divoká Šárka | 10 | 19 042 367 |
| Stará Kouřim | 9 | 17 474 416 |
| Mařín | 9 | 17 608 842 |
| Levý Hradec | 24 | 19 078 248 |
| Osek/Sekeřice | 21 | 12 343 854 |

Všech pět exportů i hlavičky GLB ověřeny v Node 24, 8/8 automatických testů prošlo. Kontrolní součty všech 10 zdrojů Vyšehradu, tiskového ZIPu Levého Hradce a dat DEM Osek souhlasí. Test ověřuje odmítnutí poškozeného/neúplného dílu, 404, neplatného GLB, chybějící WebCrypto i simulované chyby API. SHA-256 jsou v konfiguraci konkrétních stránek; odpovídají výchozím verzovaným bajtům, nikoli nově posuzované správnosti archeologických dat.

## 4. Lokální browser test
Chromium, softwarové WebGL, testy se záměrně zablokovanými cizími zdroji:
- Úvodní stránka na 1280 px a 390 px: bez horizontálního přetečení; před kliknutím žádný požadavek na díly Kouřimi.
- Mapové studio na desktopu: Leaflet a mapové plátno spuštěny z lokálního souboru, hlášená nedostupnost externích dlaždic; bez nezachycené JS chyby.
- Všech pět změněných modelových stránek načteno, uvnitř iframe dvě canvas plochy, žádná lokální HTTP chyba ani nezachycená JS chyba.
- Mobilní scénář: vyžádání Kouřimi → simulovaný HTTP 404 → opakování → prostředí bez WebGL → ověřené stažení HTML/GLB povoleno. 390 px, bez nezachycené JS chyby.
- Další samostatné modely byly podrobeny základnímu smoke testu; nejde o úplnou kontrolu všech měřicích funkcí, interiérů či GPU výkonu.

## 5. Zbývající rizika před produkcí
- Živá služba ČÚZK a externí dlaždice/fotografie nebyly ověřeny end-to-end (síťové prostředí přímý pokus o ČÚZK blokovalo HTTP 403). Ověřit na preview Cloudflare Pages, včetně skutečného vzorkování a chování při výpadku.
- Optional GeoTIFF/proj4, historické mapy a ortofoto zůstávají závislé na externích službách. Studio jako celek není plně offline.
- Velké monolitické HTML exporty mají vysoké síťové a paměťové náklady. Další verze: GLB oddělené od rendereru, LOD a přenos po částech, lokální lazy cache a výkonové profily. Zdrojové exporty záměrně neměněny kvůli zachování měření a dat.
- Vlastnictví licencí, georeference a archeologické interpretace nejsou předmětem automatické kontroly. Zejména přiřazení Mařína zůstává pracovní.
- Lokální HTML/JS test neověřuje produkční CDN, pravidla Cloudflare, Safari, fyzický Android ani výkon na RTX 3050. Nepřidán restriktivní CSP, aby se nerozbily inline skripty, Blob exporty a externí mapové podklady; zavést po jejich inventarizaci s reálným preview.
- Fotografie a odkazy třetích stran se mohou měnit; doplnit evidenci licence a ověřené lokální kopie, pokud to licence dovolí.
- Produkční `main` zůstává nedotčená. Před sloučením otestovat preview nasazení a následně provést vizuální a interakční regresi na fyzických zařízeních.

## 6. Reprodukovatelnost
```sh
python3 tests/check_site.py
node --test tests/stability.test.mjs
python3 -m http.server 8000
```
Otevřít `http://localhost:8000/`, `/studio/`, všech 11 detailů a obě samostatné rekonstrukce. Testy API používají simulované odpovědi upstreamu; lokální statický server Cloudflare Functions nespouští. Pro skutečný API test použít preview. 
