# Daruma Lesen

Japanische Bücher nach Schwierigkeit lesen, auf dem Handy, im Stil von Tadoku: leicht anfangen, ohne Wörterbuch, Schwieriges überspringen.

- 143 kostenlose Tadoku-Bücher mit ihren offiziellen Leveln von Start bis 5 und 44 Bildergeschichten mit geschätztem Level.
- Merkt sich bei jedem Buch die Seite und ob es angefangen, abgebrochen oder gelesen ist, mit Datum und wie oft.
- Ein Tipp auf ein Wort merkt es, ein zweiter zeigt Lesung und Bedeutung. Gemerkte Wörter gehen auf Wunsch an [Daruma Karten](https://github.com/Terosify/daruma-karten). Was dort schon ist, wird nicht doppelt angelegt.
- Geöffnete Bücher sind offline lesbar. Ist ein Buch gelesen, löscht die App den Download, sobald du es schließt.
- Kein Konto, keine Statistik. Lesestand und Wörter bleiben im Browser und lassen sich als Datei sichern.

## Wortdatei

In den Tadoku-PDFs werden Wörter erst mit einer Wortdatei antippbar. Sie enthält die Texte der Bücher und ist deshalb nicht Teil dieses Repositorys. Dasselbe gilt für 100 Kindergeschichten aus Aozora Bunko. Man lädt die Datei einmal in der App; sie bleibt auf dem Gerät. Wie sie entsteht, steht unten.

## Technik

Eine statische Seite ohne Bauschritt: `index.html`, `stil.css` und die Module in `js/`. Zum Ausprobieren reicht ein beliebiger lokaler Webserver.

- Bei jeder Änderung `VERSION` in `sw.js` erhöhen, sonst bekommen installierte Apps sie nicht.
- Zwischenspeicher heißen `lesen-…`. Daruma Karten läuft unter derselben Adresse und löscht alle fremden, die mit `daruma-` beginnen.
- Lesestand, Wörter und Wortdatei liegen in der IndexedDB `daruma-lesen`, die Übergabe an Daruma Karten in `daruma-postfach`.
- Die Kennung eines Buchs nie ändern, daran hängt der Lesestand.

### Daten neu bauen

Die Skripte in `werkzeuge/` brauchen Python mit `sudachipy`, `sudachidict_core`, `pypdfium2` und `numpy`, dazu einen Arbeitsordner mit den heruntergeladenen Quellen:

1. `tadoku_meta.py` liest Titel, Level und Lizenz aus den Buchseiten von tadoku.org.
2. `tadoku_worte.py` findet jedes Wort mit seiner Stelle auf der PDF-Seite. Seiten ohne Textebene liefen vorher durch die Texterkennung [NDLOCR-Lite](https://github.com/ndl-lab/ndlocr-lite) der japanischen Nationalbibliothek (CC BY 4.0).
3. `bauen.py` schreibt `data/` und die Wortdatei. Level ohne offizielle Angabe schätzt es nach Satzlänge, Kanji-Anteil, seltenen Wörtern und Textlänge, geeicht an den Tadoku-Büchern.

`zusatz.txt` enthält von Hand geprüfte Bedeutungen.

Quellen und Lizenzen stehen in [lizenzen/QUELLEN.md](lizenzen/QUELLEN.md).
