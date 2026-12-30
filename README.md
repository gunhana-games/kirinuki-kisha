# 切り抜き記者

自分の写真の「どこを見せるか」と見出しだけで、大事件をでっち上げる遊び。**遊ぶ：https://gunhana.com/kirinuki-kisha/**

- `scenes.js` 秒数・見出し・番組のことば / `look.js` 放送の画面（番組・スタジオ・結果） / `opener.js` 番組の冒頭 / `tsukkomi.js` ツッコミ大喜利 / `main.js` 音と編集画面 / `assets/` 絵・音・書体
- `save.js` 番組を mp4（1080×1350・30コマ）にする。1コマずつ描いて詰める方式で、できない端末では再生しながら録る
- `swipe.js` パソコンでも、マウスでつかんで横・縦に送れるようにする（ほかのゲームにもそのまま使える）
- `assets/embed.js` はダブルクリックで開いた時だけ読む、絵と音の写し。素材を替えたら `python tools/embed.py` で作り直す
- `tools/`、`素材*/`、`絵のプロンプト.md` は作る時だけ使う（公開しない）

## 素材
| 素材 | 作者 | ライセンス | 出どころ |
|---|---|---|---|
| 見本の写真：アルパカ | rawpixel | CC0 | https://www.rawpixel.com/image/5925708/photo-image-background-face-public-domain |
| 見本の写真：灰色の猫 | rawpixel | CC0 | https://www.rawpixel.com/image/6027383/photo-image-public-domain-black-cat |
| 見本の写真：パンケーキ | rawpixel | CC0 | https://www.rawpixel.com/image/5903272/photo-image-background-public-domain-food |
| 見本の写真：がらくた市 | rawpixel | CC0 | https://www.rawpixel.com/image/5920047/photo-image-background-design-public-domain |
| 見本の写真：人形のたな（Dolls mantel, Octagon Hall） | Carol M. Highsmith | CC0 | https://www.rawpixel.com/image/8056532/photo-image-border-frame-person |
| 見本の写真の寄る所（上の5枚とも、Codex で細かく描き直して重ねた。`tools/make_photos.py`） | Codex で生成 | - | `素材/*_yori.png` |
| 怒った猫（例題）と、ツッコミ大喜利のお題4枚（人物は架空） | Codex で生成 | - | `絵のプロンプト.md` 33〜38番・40番、`素材/okori_neko.png` `素材/tk_*.png` |
| 効果音 | 効果音ラボ | 商用利用可・表示は不要・素材だけの再配布は禁止 | https://soundeffect-lab.info/ |
| 書体 Shippori Mincho B1 / Dela Gothic One / Noto Sans JP / M PLUS Rounded 1c（使う字だけ取り出し。`tools/build_fonts.py`） | 各プロジェクトの作者 | SIL Open Font License 1.1 | Google Fonts |
| 中国語・韓国語の画面の書体 と、言語版の番組の題字の書体：Noto Sans SC・Noto Serif SC・ZCOOL KuaiLe・ZCOOL QingKe HuangYou・Ma Shan Zheng／Black Han Sans・Jua・Nanum Myeongjo・Nanum Gothic ほか | 各プロジェクトの作者 | SIL OFL 1.1 | https://github.com/google/fonts/tree/main/ofl |
| 曲（6曲） | ACE-Step 1.5 で生成 | 道具は MIT | `tools/music_gen.py` `tools/music_gen2.py` |
| スタジオの絵（実写風2種と顔ちがい。人物は架空。もとの絵は `素材/yoru*.png` `素材/asa*.png`、`tools/build_studio.py` で書き出し） | Codex で生成 | - | `絵のプロンプト.md` |

| 番組の冒頭の背景8枚（`assets/op_*.webp`。もとの絵は `素材/op_*.png`） | Codex で生成 | - | `絵のプロンプト.md` 41〜48番 |
| 番組の冒頭の立体の題字（`assets/ot_*.webp`。Blender で `tools/build_title.py` が書き出し。書体は Noto Sans JP / M PLUS Rounded 1c / Shippori Mincho B1 / Yuji Boku） | 自作（書体は各プロジェクトの作者） | 書体は SIL Open Font License 1.1 | https://github.com/google/fonts |
| おまけの番組の絵（昭和・怪奇・通販・スポーツ・会見と、反応の絵。人物は架空。もとの絵は `素材/`、`tools/codex_batch.py` で作り `tools/build_studio2.py` で書き出し） | Codex で生成 | - | `絵のプロンプト.md` 13〜28番 |

## 月額メンバーのおまけ
- 無料：番組3つ、反応2つ（真顔・まばたき）、場面3つ、文字の書きかえ、回転、動画の保存。
- おやつ：番組2つ（昭和のニュース・怪奇特番）、反応3つ（笑いをこらえる・二度見・原稿でかくす）、結果に「★ サポーター」。
- ごはん：オチのちがう番組3つ（通販＝値下げ、スポーツ＝審判が首をふる、会見＝おじぎ）。
- `scenes.js` の `PROGS` と `REACTS` の `m` が段。鍵のついた物を押すと、自分の写真でバレる所の見本が流れる。

## 守ること
- 画面の小さな「切り抜き記者」の印は、消したり書きかえたりできないままにする（本物のニュースと間違われないため）。

## 英語・中国語・韓国語（2026-12-30）

- 言葉は `lang/`（元は `アプリ/tools/lang/dict/kirinuki-kisha/_make.py`。直したら `tools/lang/build.py kirinuki-kisha`）。番組・見本・案の言葉は、起動の時に `scenes.js` で訳す。
- 使う人が書いた文字は訳さない（`raw()`。間に幅0の印をはさみ、辞書の言葉と同じにならないようにする）。
- 番組の題字は、`python -X utf8 tools/build_title_lang.py <書体のフォルダ> <作業フォルダ> en|zh|ko` で `assets/<言語>/ot_*.webp` を作る。
