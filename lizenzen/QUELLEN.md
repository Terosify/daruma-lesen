# Quellen und Lizenzen

Der Code dieser App (`index.html`, `stil.css`, `sw.js`, `js/`, `werkzeuge/`) ist selbst geschrieben. Alles andere kommt von hier:

| Teil | Herkunft | Lizenz |
|---|---|---|
| `buecher/*.pdf` | [Kostenlose Tadoku-Bücher](https://tadoku.org/japanese/free-books/) der NPO多言語多読. Die Dateien sind unverändert. Level, Titel und Beteiligte in `data/katalog.json` stammen von dort. | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `umschlaege/*.jpg` | Die Umschlagbilder derselben Bücher von tadoku.org, unverändert | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `data/geschichten.json` | Japanische Texte des [Global African Storybook Project](https://github.com/global-asp/global-asp) nach dem [African Storybook](https://www.africanstorybook.org/). Ergänzt sind Lesungen, Wortgrenzen und Bedeutungen; das Level ist geschätzt. | je Geschichte CC BY oder CC BY-NC, siehe Tabelle unten |
| `bilder/` | Bilder derselben Geschichten aus [gsn-imagebank](https://github.com/global-asp/gsn-imagebank) und [asp-imagebank](https://github.com/global-asp/asp-imagebank), unverändert übernommen | wie oben |
| Bedeutungen in `data/geschichten.json` | [JMdict](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project) der Electronic Dictionary Research and Development Group, über [jmdict-simplified](https://github.com/scriptin/jmdict-simplified), gekürzt | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), [Lizenz der EDRDG](https://www.edrdg.org/edrdg/licence.html) |
| `data/daruma-grund.json` | Wortliste aus [Daruma Karten](https://github.com/Terosify/daruma-karten) | siehe dort |
| `vendor/pdfjs/` | [PDF.js](https://github.com/mozilla/pdf.js) 6.5.438 von Mozilla, unverändert, nicht benötigte Zeichentabellen weggelassen | Apache 2.0, siehe `vendor/pdfjs/LICENSE`; Schriften, Zeichentabellen und wasm siehe die Lizenzdateien dort |
| `fonts/nunito-*` | Nunito | SIL OFL 1.1, siehe `nunito-OFL.txt` |
| `fonts/mplus-*` | M PLUS Rounded 1c | SIL OFL 1.1, siehe `mplus-rounded-1c-OFL.txt` |

Die App ist nicht kommerziell. Wegen der Bücher und einiger Geschichten (NC) darf sie so auch nur nicht kommerziell weitergegeben werden.

Die Kindergeschichten aus [青空文庫 (Aozora Bunko)](https://www.aozora.gr.jp/) und die Wortstellen zu den Tadoku-Büchern liegen nicht in diesem Repository.

## Bildergeschichten

| Nummer | Titel | Beteiligte | Lizenz |
|---|---|---|---|
| 0001 | とても背の高い男がいた | Text: Cornelius Gulere; Bilder: Catherine Groenewald; Übersetzung: Tomoyo Okuda | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0002 | 動物たちを見てごらん | Text: Jenny Katz; Bilder: Sandy Campbell; Übersetzung: Tamami Y | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |
| 0003 | 学校の制服 | Text: Clare Verbeek, Thembani Dladla, Zanele Buthelezi; Bilder: Mlungisi Dlamini, Ingrid Schechter; Übersetzung: Hiroshi Tada | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |
| 0004 | ヤギと犬と牛 | Text: Fabian Wakholi; Bilder: Marleen Visser, Ingrid Schechter; Übersetzung: Eriko | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0006 | アナンシと知恵 | Text: Ghanaian folktale; Bilder: Wiehan de Jager; Übersetzung: Kohei Tsuji | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0008 | なにしてるの？ | Text: Nina Orange; Bilder: Wiehan de Jager; Übersetzung: dohliam | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0009 | わたしのネコちゃんはどこ？ | Text: Clare Verbeek, Thembani Dladla, Zanele Buthelezi; Bilder: Bronwen Heath, Ingrid Schechter; Übersetzung: dohliam | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |
| 0027 | 決意 | Text: Ursula Nafula; Bilder: Vusi Malindi; Übersetzung: Naoko Tanaka | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 0030 | いろんな気持ち | Text: Clare Verbeek, Thembani Dladla, Zanele Buthelezi; Bilder: Kathy Arbuckle, Ingrid Schechter; Übersetzung: Tomoko Meguro | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |
| 0052 | シンベグィレ | Text: Rukia Nantale; Bilder: Benjamin Mitchley; Übersetzung: Ryoko Sakakibara | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0066 | ノジベレと三本の髪の毛 | Text: Tessa Welch; Bilder: Wiehan de Jager; Übersetzung: Masato Tanaka | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0067 | 料理 | Text: Clare Verbeek, Thembani Dladla, Zanele Buthelezi; Bilder: Kathy Arbuckle, Ingrid Schechter; Übersetzung: Masaki Kudo | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |
| 0072 | ミツオシエの仕返し | Text: Zulu folktale; Bilder: Wiehan de Jager; Übersetzung: Akiko Nagayama | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0087 | 本を読むのが好き！ | Text: Letta Machoga; Bilder: Wiehan de Jager; Übersetzung: Tetsuya Okabe | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0089 | 草木に話しかけるカライ | Text: Ursula Nafula; Bilder: Jesse Pietersen; Übersetzung: Aiko Komatsu | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 0095 | ザーマはすごいよ！ | Text: Michael Oguttu; Bilder: Vusi Malindi; Übersetzung: Yoko Katakura | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0110 | 小さな種：ワンガリ・マータイの物語 | Text: Nicola Rijsdijk; Bilder: Maya Marshak; Übersetzung: Kei Fukumoto, Konomi Nakagawa, Sayaka Yamamoto, Saari Yoshida | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 0111 | カバに毛がない訳 | Text: Basilio Gimo, David Ker; Bilder: Carol Liddiment; Übersetzung: Sayuri Hayashi | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0112 | 僕の体 | Text: Clare Verbeek, Thembani Dladla, Zanele Buthelezi; Bilder: Mlungisi Dlamini, Ingrid Schechter; Übersetzung: y-mountain | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |
| 0120 | 髪 | Text: Clare Verbeek, Thembani Dladla, Zanele Buthelezi; Bilder: Bronwen Heath, Ingrid Schechter; Übersetzung: Kyoko Murata | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |
| 0127 | 遊びの動作 | Text: Ajarubo Philiam; Bilder: Vusi Malindi, Marion Drew, Benjamin Mitchley, Joseph Ejoyi, Mlungisi Dlamini and Kathy Arbuckle; Übersetzung: dohliam | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 0129 | 働かない弟 | Text: Clare Verbeek, Thembani Dladla, Zanele Buthelezi; Bilder: Mlungisi Dlamini, Ingrid Schechter; Übersetzung: Haruhi Iwaki | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |
| 0139 | 体の中のワニ | Text: Val Morris; Bilder: Felicity Bell; Übersetzung: Kaise Hoshika, Rina Fukui, Daichi Ota, Naru Seto | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 0141 | 鶏とヤスデ | Text: Winny Asara; Bilder: Magriet Brink; Übersetzung: Rion Nakamichi | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0156 | はらぺこのワニ | Text: Christian G.; Bilder: Wiehan de Jager; Übersetzung: Hiromi K. Shimizu | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0158 | メンドリとワシ | Text: Ann Nduku; Bilder: Wiehan de Jager; Übersetzung: kiki | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0201 | ロバの子 | Text: Lindiwe Matshikiza; Bilder: Meghan Judge; Übersetzung: Yuka Makari | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 0210 | ティンギと牛たち | Text: Ingrid Schechter; Bilder: Ingrid Schechter; Übersetzung: Shoko Miyaguchi | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0231 | お天気の本 | Text: Clare Verbeek, Thembani Dladla, Zanele Buthelezi; Bilder: Sandra McDougall, Ingrid Schechter; Übersetzung: Haru Kairi | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |
| 0234 | サッカースターのアンディスワ | Text: Eden Daniels; Bilder: Eden Daniels; Übersetzung: Kazuko Uchiyama | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |
| 0243 | おばあさんとの休日 | Text: Violet Otieno; Bilder: Catherine Groenewald; Übersetzung: Maaya UCHIMURA | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 0253 | 私の絵本 | Text: Oku Modesto; Bilder: Rob Owen, Marleen Visser, Katrien Coetzer, Wiehan de Jager, Karen Lilje, Catherine Groenewald, Alice Toich; Übersetzung: dohliam | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 0262 | マゴズウェ | Text: Lesley Koyi; Bilder: Wiehan de Jager; Übersetzung: Rie TAKANUMA | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 0271 | 二つ | Text: Carole Bloch; Bilder: Richard MacIntosh; Übersetzung: Satomi I | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |
| 0291 | ブーシーのお姉さんが言ったこと | Text: Nina Orange; Bilder: Wiehan de Jager; Übersetzung: Kohei Uesaka | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0294 | おばあちゃんのバナナ | Text: Ursula Nafula; Bilder: Catherine Groenewald; Übersetzung: Yoshimi Matsui | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0296 | バナナ売りのトム | Text: Humphreys Odunga; Bilder: Zablon Alex Nguku; Übersetzung: Yuko Ari | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 0302 | 火 | Text: Deborah Namugosa, Beatrice Nabune, Alison Tukei, Rose Sabano; Bilder: Rob Owen; Übersetzung: Chihiro Kato | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0315 | サキマの歌 | Text: Ursula Nafula; Bilder: Peris Wachuka; Übersetzung: Miho Irie | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 0324 | 僕が街に向けて家を出た日 | Text: Lesley Koyi, Ursula Nafula; Bilder: Brian Wambi; Übersetzung: Eri Souda | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 0327 | 動物を数える | Text: Zanele Buthelezi, Thembani Dladla, Clare Verbeek; Bilder: Rob Owen; Übersetzung: Mariko Tani | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0329 | 怠け者のアナンシ | Text: Ghanaian folktale; Bilder: Wiehan de Jager; Übersetzung: Kii Takahashi | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 0337 | ワックスの子供たち | Text: Southern African Folktale; Bilder: Wiehan de Jager; Übersetzung: Shinji Kanda | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 0342 | お仕置き | Text: Adelheid Marie Bwire; Bilder: Melany Pietersen; Übersetzung: Noriko Shibata | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
