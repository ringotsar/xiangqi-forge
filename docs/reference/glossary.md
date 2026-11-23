# Glossary — Chinese / English / French

The single reference for domain terminology. Every Chinese term used in the documentation, in a
commit message or in a reply to the user takes its gloss here at its first occurrence, in the shape
`长将` (perpetual check / échec perpétuel), then the Chinese term alone afterwards
(`AGENTS.md` §0.11).

Pinyin is given in the spelling found in the documents, tone marks included where they disambiguate;
the note carries the meaning, which is what a reader needs.

## 1. Rules and outcomes

| Chinese | Pinyin | English | French | Note |
|---|---|---|---|---|
| 象棋 | xiàngqí | xiangqi, Chinese chess | xiangqi, échecs chinois | The game itself. "Chinese chess" is a description, not a translation: the rules differ from international chess on every piece but the chariot. |
| 将军 | jiāngjūn | check | échec | The general is attacked. Written `+` in a move when the notation allows it. |
| 将死 | jiāngsǐ | checkmate | échec et mat | No legal move removes the check. Ends the game, loss for the side to move. |
| 困毙 | kùnbì | stalemate | pat | **In xiangqi a stalemate is a loss**, not a draw: the side to move has no legal move and loses. Documented in `xiangqi-core/game.ts`. |
| 长将 | cháng jiāng | perpetual check | échec perpétuel | Repeating a position while checking every move. The sole offender **loses**; both sides offending, or neither, is a draw. |
| 长捉 | cháng zhuō | perpetual chase | poursuite perpétuelle | Repeating a position while threatening the same piece every move. Same consequence as 长将. |
| 自然限着 | zìrán xiànzhe | natural move limit (60-move rule) | règle des 60 coups | A draw after a number of plies without a capture or a soldier move. The visible label says "60 coups" while the code's mandatory threshold is 160 half-moves; see `ADR-022` and `termination.ts`. |
| 和棋 | héqí | draw | nulle | Agreement, claim, repetition or the natural limit. |
| 认输 | rènshū | resignation | abandon | Always asked before it is applied in this application. |
| 飞将 | fēijiàng | flying generals | généraux face à face | An illegal position: the two generals on the same open file with nothing between them. |

## 2. Pieces

Red and Black use different characters for the same piece; both are listed.

| Chinese | Pinyin | English | French | Note |
|---|---|---|---|---|
| 帅 / 将 | shuài / jiàng | general | général | Moves one step orthogonally, inside the palace. Cannot face the opposing general. |
| 仕 / 士 | shì / shì | advisor, guard | conseiller, garde | Moves one step diagonally, inside the palace. |
| 相 / 象 | xiàng / xiàng | elephant, minister | éléphant, ministre | Two steps diagonally; cannot cross the river; blocked by a filled 象眼. |
| 俥 / 车 | jū / jū | chariot, rook | char, tour | Any number of empty squares orthogonally. The only piece that behaves as in international chess. |
| 傌 / 马 | mǎ / mǎ | horse, knight | cheval, cavalier | One step orthogonally then one diagonally; blocked by a filled 马腿. |
| 炮 / 砲 | pào / pào | cannon | canon | Moves like a chariot; captures only by jumping exactly one piece, the screen. Two mutually defending cannons on one rank are `担子炮` (linked cannons). |
| 兵 / 卒 | bīng / zú | soldier, pawn | soldat, pion | One step forward; after crossing the river, forward or sideways. Never backwards. |

## 3. Board and geometry

| Chinese | Pinyin | English | French | Note |
|---|---|---|---|---|
| 楚河漢界 | Chǔ Hé Hàn Jiè | Chu River, Han Border | rivière Chu, frontière Han | The river between the two halves; the phrase names the two camps of the Chu–Han war. |
| 马腿 | mǎtuǐ | horse leg | jambe du cheval | The orthogonal square that, when occupied, blocks the horse. |
| 象眼 | xiàngyǎn | elephant eye | œil de l'éléphant | The diagonal intersection that, when occupied, blocks the elephant. |
| 空头炮 / 空頭炮 | kōngtóupào | empty cannon | canon vide | A cannon on the central file pointing at the opposing general with no screen in front of it. |
| 馬後炮 | mǎhòupào | horse-behind-cannon mate | mat du canon derrière le cheval | The horse in front of a cannon aligned with the general acts as the screen and covers the escape squares. |
| 殺法 | shāfǎ | mating patterns | combinaisons de mat | The classical named checkmates. |
| 老兵 / 底兵 | lǎobīng / dǐbīng | aged pawn, dead pawn | pion vieilli, pion au fond | A soldier on the opponent's back rank: it can no longer move and only helps in rare cases. |
| 士象全 | shìxiàngquán | full palace guard | palais complet | Both advisors and both elephants present. Also written `單車對士象全` for the chariot-versus-full-palace endgame. |
| 缺士 / 缺象 | quēshì / quēxiàng | missing advisor / missing elephant | conseiller manquant / éléphant manquant | A weakened palace; often the difference between a draw and a loss in the endgame. |
| 連環象 | liánhuánxiàng | linked elephants | éléphants enchaînés | Both elephants on adjacent diagonals, each defending the other. |
| 梅花譜 | Méihuāpǔ | *Plum Blossom Manual* | *Manuel de la fleur de prunier* | Opening treatise, 1632; one of the classical references of the game. |
| 適情雅趣 | Shìqíng Yǎqù | *Elegant Diversions* | *Divertissements élégants* | Collection of studies and problems, 1570. |
| 百局象棋譜 | Bǎijú Xiàngqí Pǔ | *Hundred Xiangqi Positions* | *Cent positions de xiangqi* | Endgame study collection, 1801. |
| 順炮 / 列炮 | shùnpào / lièpào | same-direction cannons / opposite-direction cannons | canons de même sens / canons de sens opposé | ECCO family D and E: whether both cannons end up on the same or on opposite wings. |
| 橘中秘 | Júzhōng Mì | *Secret in the Orange* | *Le secret dans l'orange* | Opening and mating-pattern treatise, 1632; public domain, cited by the pattern-detection design. |

## 4. Openings and studies

| Chinese | Pinyin | English | French | Note |
|---|---|---|---|---|
| 中炮 | zhōngpào | central cannon | canon central | Opening: the cannon takes the central file on move one. |
| 屏风马 / 屏風馬 | píngfēngmǎ | screen horses | chevaux en paravent | Defence against 中炮: both horses on the third rank, screening the general. |
| 仙人指路 | xiānrén zhǐlù | immortal guiding the way | l'immortel montre le chemin | Opening: a soldier advances one square on the second or eighth file. |
| 七星聚会 | Qīxīng Jùhuì | Gathering of Seven Stars | Le Rassemblement des sept étoiles | Endgame study from the Qing dynasty *Baihuan Qipu*, dated 1808; the best-known study of the game. |
| 棋谱 | qípǔ | game record, score | relevé de partie, recueil | A written game, historically a printed collection. |
| 飛相局 | fēixiàngjú | flying elephant opening | ouverture de l'éléphant volant | Opening: the elephant moves on move one. ECCO family A. |
| 起馬局 | qǐmǎjú | horse-starting opening | ouverture du cavalier | Opening: a horse moves on move one. ECCO family A. |
| 士角炮 | shìjiǎopào | palace-corner cannon | canon à l'angle du palais | Opening: the cannon takes a palace-corner file (3 or 5). ECCO family A. |
| 過宮炮 | guògōngpào | cross-palace cannon | canon traversant le palais | Opening: the cannon crosses to the opposite palace corner. ECCO family A. |
| 單提馬 | dāntímǎ | single raised horse | cheval unique levé | Opening: one horse central, the other on a wing. ECCO family B. |
| 反宮馬 | fǎngōngmǎ | sandwich horses, reverse palace horse | chevaux en sandwich | Defence: both horses on the third rank with a cannon between them. ECCO family B. |
| 三步虎 | sānbùhǔ | three-step tiger | tigre en trois pas | Opening: coordinated wing horse, wing cannon and fast chariot on the same wing. ECCO family B. |
| 龜背炮 / 鴛鴦炮 | guībèipào / yuānyāngpào | turtle-back cannon / mandarin-duck cannons | canon dos de tortue / canons mandarins | Off-centre cannon setups against the central cannon. ECCO family B. |
| 中炮對屏風馬 | zhōngpào duì píngfēngmǎ | central cannon versus screen horses | canon central contre chevaux en paravent | The main line of the game. ECCO family C. |
| 巡河炮 / 巡河車 | xúnhépào / xúnhéchē | river-patrolling cannon / chariot | canon / char patrouillant la rivière | The piece takes the rank in front of the river. |
| 河口馬 / 騎河車 | hékǒumǎ / qíhéchē | river-mouth horse / river-riding chariot | cheval à l'embouchure / char sur la rivière | The piece takes the rank in front of the river or on the opponent's soldier rank. |
| 橫車 / 直車 | héngchē / zhíchē | cross chariot / straight chariot | char transversal / char direct | Whether the chariot first moves sideways onto an open file or straight up it. |
| 五七炮 / 五八炮 / 五六炮 | wǔqīpào / wǔbāpào / wǔliùpào | five-seven / five-eight / five-six cannons | canons cinq-sept / cinq-huit / cinq-six | Named by the two files carrying the cannons. |
| 开局 / 中局 / 残局 (殘局) | kāijú / zhōngjú / cánjú | opening / middlegame / endgame | ouverture / milieu de partie / finale | The three phases. `殘局` is the traditional form used in the pattern-detection design. |

## 5. Tactics and mating patterns

The vocabulary of `checkmates.ts`. These names are the ones a Chinese player uses; they are never
translated in a code identifier, only described.

| Chinese | Pinyin | English | French | Note |
|---|---|---|---|---|
| 雙將 | shuāngjiāng | double check | échec double | Two pieces attack the general at once. |
| 閃將 / 閃擊 | shǎnjiāng / shǎnjī | discovered check / discovered attack | échec à la découverte / attaque à la découverte | A piece moves away and uncovers an attack behind it. |
| 捉雙 | zhuōshuāng | fork, double attack | fourchette, double attaque | The arriving piece creates two threats at once. |
| 串打 / 炮串打 | chuàndǎ / pàochuàndǎ | skewer / cannon skewer | enfilade / canon enfilant deux pièces | A valuable piece moves away and exposes what stands behind it on the same ray. |
| 棄子 | qìzǐ | sacrifice | sacrifice | Giving up material for a concrete gain. |
| 調虎離山 | diàohǔ líshān | deflection | déviation | Lure the tiger down from the mountain: force the only defender to abandon its post. |
| 困子 | kùnzǐ | trapped piece | pièce enfermée | A major piece with no escape square at non-negative SEE. |
| 塞象眼 | sāixiàngyǎn | blocking the elephant's eye | obstruction de l'œil de l'éléphant | Occupying the elephant's eye so it can no longer defend. |
| 重炮 | chóngpào | double cannon mate | mat des deux canons | Two cannons aligned on the general; the first screens the second. |
| 鐵門栓 | tiěménshuān | iron bolt mate | mat du verrou de fer | A central cannon pins the central advisor while a chariot or soldier mates on the general's file. |
| 悶宮 | mèngōng | smothered palace mate | mat du palais étouffé | A cannon mates a general boxed in by its own two advisors. |
| 臥槽馬 | wòcáomǎ | elbow horse mate | mat du cheval au râtelier | A horse on the palace edge gives check while a chariot or cannon holds the freed line. |
| 掛角馬 | guàjiǎomǎ | corner horse mate | mat du cheval à l'angle | A horse on a palace corner gives check with orthogonal support. |
| 釣魚馬 | diàoyúmǎ | fishing horse mate | mat du cheval pêcheur | A horse controls the palace while a chariot mates. |
| 雙車錯 | shuāngchēcuò | double chariot mate | mat des deux chars | Two chariots alternately controlling two adjacent palace lines. |
| 天地炮 | tiāndìpào | heaven-and-earth cannon mate | mat des canons ciel et terre | One central cannon plus one on the back rank lock the whole palace. |
| 白臉將 | báiliǎnjiàng | flying-general mate | mat du général dévoilé | A mate that is legal only because the friendly general forbids the escape square or the recapture. |
| 海底撈月 / 海底月 | hǎidǐ lāoyuè / hǎidǐyuè | scooping the moon from the seabed | puiser la lune au fond de la mer | A chariot or cannon operating from the opponent's back rank behind the general. |
| 夾車炮 | jiāchēpào | chariot-and-cannon pincer mate | mat du char et du canon en tenaille | A chariot plus two cannons (or a chariot plus a cannon) coordinated on the palace ranks. |
| 高兵 | gāobīng | high soldier | pion haut | A soldier on ranks 6–7 (Red) or 3–2 (Black), the optimal zone for winning endgames. |
| 佔中 / 帥助攻 | zhànzhōng / shuàizhùgōng | central general / general assisting | général au centre / général en appui | The general holding the central file and taking part in the attack. |

## 6. Software and practice

| Chinese | Pinyin | English | French | Note |
|---|---|---|---|---|
| 复盘 | fùpán | game review, post-game analysis | revue de partie | Reviewing a finished game move by move. The application's review feature. |
| 天天象棋 | Tiāntiān Xiàngqí | *Tian Tian Xiangqi* | *Tian Tian Xiangqi* | A popular Chinese xiangqi application, literally "Everyday Xiangqi". Cited as a competitor; a proper noun, never translated. |
| 象棋分析器 | xiàngqí fēnxīqì | xiangqi analyser | analyseur de xiangqi | How the application names itself in its page title; a description, not a brand. |

## 7. Using this glossary

* **A term is glossed, not just identified.** « the `长将` rule » tells a reader who does not read
  Chinese nothing; « the `长将` (perpetual check) rule » does.
* **A proper noun keeps its Chinese form** and is not translated: 七星聚会 is glossed *Gathering of
  Seven Stars*, but the study is named either way.
* **A new Chinese term in a document adds its row here**, in the same change. A gloss that lives
  only in one document is lost at the next rewrite.
* **This file is not UI copy.** User-visible strings are translated through the eight locale files
  under `packages/core/src/i18n/locales/`; nothing here is imported by the application.
