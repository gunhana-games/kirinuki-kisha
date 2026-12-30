// 場面データ：秒数・番組の見た目・ことば。text は全場面で共通の見出し。cuts は、1つのニュースの中で順に出る下の文章（sub）と、その時に映す場所（cx cy 中心、w 横幅。写真に対する割合）
const CFG = { open: 2.8, shot: 3.6, studio: 2.8, last: 4, zoom: 3.4, silent: 2.3, after: 2, minW: 0.02, minPx: 60, max: 3 };
// 番組。選ぶと、型・色・書体・スタジオ・曲・ことばがまとめて替わる。
// m：月額のおまけ（1 おやつ、2 ごはん）。kind：真相が見えた後のオチ（news は「バレた時の反応」を選べる）。書いていないことばは BASE と FIXED のまま
const NEWS = ['現地から届いた映像です。', '専門家は「前例がない」と話しています。', '付近の住民に、不安が広がっています。', '関係者は、固く口を閉ざしています。', '詳しい原因は、分かっていません。'];
const PROGS = {
  night: { n: '夜の報道', kind: 'news', look: 'houdou', color: 0, font: 'gothic', studio: 'night', bgm: 'bgm', title: '切抜速報', clock: '21:02' },
  special: { n: '緊急特番', kind: 'news', look: 'kinkyu', color: 0, font: 'gothic', studio: 'night', bgm: 'bgm', title: '緊急特番', clock: '19:58' },
  morning: { n: '朝の番組', kind: 'news', look: 'wide', color: 1, font: 'maru', studio: 'morning', bgm: 'bgm2', title: '朝の切抜', clock: '7:02' },
  showa: { n: '昭和のニュース', m: 1, kind: 'news', look: 'showa', color: 2, font: 'mincho', studio: 'showa', bgm: 'bgm_showa', title: '切抜ニュース', clock: '昭和39年', name: '切抜テレビヂョン', place: '切抜市　上空', credit: '本社特派員撮影',
    note: '白黒の、むかしのニュースになります。', anchor: 'アナウンサー　切抜 正一', lead: 'それでは、全景をご覧いただきます。', after: '……つづいて、天気予報であります。', studioLine: '現場は、黒山の人だかりであります。', sample: '帝都の夜に\n猛獣あらはる', tags: ['號外', '續報'], subs: ['記者も、思わず息をのみました。', '学者は「科学の勝利」と語りました。', '見物人は、一万人をこえたそうであります。'],
    ideas: ['銀座の地下に\n大洞窟あらはる', '科学の勝利\n夢の新素材', '街の人気者\nつひに正体判明', '月世界より\n第一報とどく', '怪獣の足跡か\n博士も首をひねる', '黒山の人だかり\n押すな押すな'] },
  kaiki: { n: '怪奇特番', m: 1, kind: 'news', look: 'doc', color: 3, font: 'mincho', studio: 'kaiki', bgm: 'bgm_kaiki', title: '怪奇！切抜特番', clock: '2:22', name: '切抜怪奇ファイル', place: '撮影場所　非公開', credit: '投稿者の希望で匿名',
    note: 'ろうそくの明かりの、こわい番組になります。', anchor: '案内人　切抜 よみ', lead: '……では、全体をお見せしましょう。', after: '……見なかったことに、してください。', studioLine: 'この映像には、続きがあります。', sample: '夜の村に響く\n謎のうなり声', tags: ['閲覧注意', '戦慄'], subs: ['この映像は、一度しか公開できません。', '撮影者とは、連絡が取れていません。', 'よく見ると、何かがおかしいのです。'],
    ideas: ['覗いた者は\n戻らない穴', '写ってはいけない\nものが写った', '毎晩2時に\n動いている', '最後の1枚に\n残されたもの', '触れた者は\n語らなくなった', '誰もいないのに\nこちらを見ている'] },
  shop: { n: '通販番組', m: 2, kind: 'shop', look: 'wide', color: 4, font: 'dela', studio: 'tsuhan', bgm: 'bgm_tsuhan', title: '切抜大特価', clock: '残り3分', name: '切抜ショッピング', place: '限定1点かぎり', credit: '※個人の感想です',
    note: '写真を商品として売りこみます。正体が見えると、値段が一気に下がります。', anchor: '司会　切抜 のぞみ', lead: 'では、商品の全体をご覧ください！', after: '……なお、送料は980円です。', studioLine: 'お電話が、ぞくぞくと鳴っています！', sample: '最高級の牙\n天然もの！', tags: ['本日の目玉', 'まだあります'], subs: ['この手ざわり、画面でも伝わりますか！', '売り切れたら、次はいつか分かりません！', 'お客様の声「毎日ながめています」'], prices: ['98万', '9万8千', '9,800', '980', '98'],
    ideas: ['幻の高級毛皮\n限定1点！', '職人が30年\n手作業で仕上げ', '王族も愛した\n伝説の手ざわり', '今だけ特別に\nもう1つ付ける！', '一生使える\nプロ仕様', '置くだけで\n部屋が高級ホテル', '注文殺到\n電話がつながらない', '天然素材100%\n二度と入荷なし'] },
  sport: { n: 'スポーツ中継', m: 2, kind: 'sport', look: 'kinkyu', color: 5, font: 'dela', studio: 'sports', bgm: 'bgm_sports', title: '切抜スタジアム', clock: '後半44分', name: '切抜スポーツ', place: '生中継　切抜競技場', credit: '審判カメラ',
    note: '決定的瞬間を、スローで見せます。正体が見えると、審判が首を横にふります。', anchor: '主審　切抜 まもる', lead: 'では、全体の映像で確認します。', after: '……試合を、再開します。', studioLine: '審判団が、映像を確認しています。', sample: '決まったか!?\n渾身のひとかみ', tags: ['スロー再生', '別の角度'], subs: ['入ったように見えますが、どうでしょう！', '解説「私にも、入ったように見えます」', '会場が、静まり返っています！'],
    ideas: ['決まったか!?\n運命の一瞬', '世紀の大逆転\nラスト1秒', '人類初\n10秒の壁を突破', '場外へ消えた\n特大の一発', '判定は!?\n会場騒然', '伝説の新技\nついに成功', '奇跡の着地\n満点なるか', '無名の新人\n王者をたおす'] },
  press: { n: '記者会見', m: 2, kind: 'press', look: 'houdou', color: 6, font: 'gothic', studio: 'kaiken', bgm: 'bgm', title: '緊急記者会見', clock: '14:00', name: '切抜テレビ', place: '生中継　会見場', credit: '切抜株式会社 提供',
    note: 'フラッシュの中で重大発表をします。正体が見えると、社長が深々と頭を下げます。', anchor: '切抜株式会社　社長', lead: 'では、全体の写真をご覧ください。', after: '……申し訳ございませんでした。', studioLine: '記者から、質問が相次いでいます。', sample: '弊社が極秘に\n猛獣を保護', tags: ['会見中', '質疑応答'], subs: ['「まちがいなく、世界初であります」', '「第三者の目で、確認しております」', '「詳しくは、全体の写真で説明します」'],
    ideas: ['弊社の新製品が\n宇宙で発見', '社運をかけた\n世紀の大発明', '世界初の成功\n株価に影響か', '社長が断言\n「本物です」', '30年の研究\nついに完成', '幻の生き物\n社内で保護', '重大発表\n「人類は変わる」', '極秘計画\nすべて明かす'] } };
const BASE = { prog: 'night', react: 'maji', name: '切抜テレビ', clock: PROGS.night.clock, place: '中継　切抜市', credit: '視聴者提供' };   // 番組で1つ。1か所で書きかえると、全部の場面で変わる
const FIXED = { anchor: 'アナウンサー　切抜 まこと', lead: 'では、現場の全体をご覧ください。', after: '……続いて、お天気です。', studioLine: '現場では、今も目撃が相次いでいます。', end: '本日の切り抜き', tags: ['速報', '続報'], subs: NEWS, sample: '凶暴な動物\n村に出現' };
// バレた時の、アナウンサーの反応（kind が news の番組だけ）
const REACTS = { maji: { n: '真顔でこらえる' }, pachi: { n: 'まばたきが増える' }, warai: { n: '笑いをこらえる', m: 1 }, niji: { n: '二度見する', m: 1 }, kao: { n: '原稿で顔をかくす', m: 1 } };
const SITE = 'https://gunhana.com/kirinuki-kisha/', START = .42;   // START：写真を入れた時の寄り具合。いきなり寄った所から始める
const PLANS = ['', 'おやつプラン（月550円）', 'ごはんプラン（月1,100円）'];
// 見本の写真。1つ目が、最初の画面と例題に使う物（見出しは番組ごとの sample）
const SAMPLES = [
  { n: '怒った猫', src: 'assets/s_kiba.webp', cx: .7006, cy: .478, w: .076 },
  { n: 'アルパカ', src: 'assets/s_alpaca.webp', cx: .528, cy: .835, w: .2, text: '謎の白い石板\n2枚ならんで発見' },
  { n: '灰色の猫', src: 'assets/s_hai.webp', cx: .578, cy: .455, w: .15, text: '森の奥から\n不気味な笑い声' },
  { n: 'パンケーキ', src: 'assets/s_pan.webp', cx: .4, cy: .5, w: .28, text: '1億年前の地層\n町内で発見' },
  { n: 'がらくた市', src: 'assets/s_ichi.webp', cx: .515, cy: .2, w: .15, text: '山にこもった仙人\n30年ぶりに下山' },
  { n: '人形のたな', src: 'assets/s_ningyo.webp', cx: .37, cy: .66, w: .2, text: '深夜の会議\n全員、無言のまま' }];
const SAMPLE = SAMPLES[0];
// ツッコミ大喜利のお題
const ODAI = [{ n: '夕飯の居間', src: 'assets/o_ima.webp' }, { n: '商店街', src: 'assets/o_shoten.webp' }, { n: '会社', src: 'assets/o_kaisha.webp' }, { n: '運動会', src: 'assets/o_undo.webp' }];
const TKIDEAS = ['なんでだよ！', 'だれか止めて！', 'そこじゃない！', '二度見したわ！', '店長を呼べ！', '一回落ち着け！', '似合うな！', 'せめて かくせ！', '仕事しろ！', '全員帰れ！', '逆だ、逆！', '慣れた手つき！'];
const HINT = { text: '見出しを書く', tag: '札', sub: '下の文章', place: '場所', credit: '提供元', clock: '時刻', name: '番組名' };
const COLORS = [{ a: '#c3201a', d: '#6a0f0c' }, { a: '#d4610c', d: '#7a3604' }, { a: '#3c3c3c', d: '#161616' }, { a: '#6a1b4d', d: '#1d0a1c' }, { a: '#e0207c', d: '#8f0c4c' }, { a: '#0f58c9', d: '#07235c' }, { a: '#2c4f7c', d: '#122339' }];
const FONTS = { gothic: { css: 'KkGothic' }, maru: { css: 'KkMaru' }, mincho: { css: 'KkMincho' }, dela: { css: 'KkDela' } };
const MONITOR = { x: 40, y: 182, w: 944, h: 502 }, BODY = { x: 270, y: 696, w: 484, h: 454 };
const set = (n, x, y, w, h, act = 1) => ({ a: 'assets/' + n + '.webp', b: 'assets/' + n + '_face.webp', c: act && 'assets/' + n + '_act.webp', mon: MONITOR, face: { x, y, w, h }, act: BODY });
// a 絵、b 顔ちがい3つ（無言・まばたき・口）、c 人物ごと差しかえる絵（news は こらえる・見上げる・かくす。sports は 左・右。kaiken は 途中・深いおじぎ）、mon モニター、face 顔、act 人物の場所
const STUDIOS = { night: set('night', 440, 730, 150, 170), morning: set('morning', 438, 745, 150, 160), showa: set('showa', 415, 767, 180, 210), kaiki: set('kaiki', 420, 801, 180, 210), tsuhan: set('tsuhan', 418, 701, 180, 210, 0), sports: set('sports', 420, 707, 180, 210), kaiken: set('kaiken', 418, 755, 180, 210) };
const HEADLINES = [
  '謎の巨大生物\n市街地に出現', '深さ不明の穴\n専門家も絶句', '観測史上初\n一面が銀世界に', '未知の山脈\n上空から発見',
  '住民が証言\n「夜になると動く」', '政府が緊急会見\n「目を合わせるな」', '海底で撮影\n新種の可能性', '一夜にして出現\n誰も見ていない',
  '絶滅したはずが\n静かに増えていた', '宇宙から届いた\n最後の1枚', '近づいた者は\n全員、無言に', '歴史が変わる\n教科書も書き直しへ',
];
// ことばの案。押した文字の種類ごと
const IDEAS = { text: HEADLINES, tag: ['速報', '独自', '緊急', '衝撃', '悲報', '朗報', '中継', '独占入手', 'ついに解明'], sub: [...NEWS, '「長年見てきたが、これは初めてだ」', '現在、立ち入りが制限されています。', '近所の人「いつもの事ですよ」', '映像には、決定的な瞬間が。'],
  place: ['中継　切抜市', '現場上空', 'きょう午前', '記者が見た', '再現映像', '極秘入手', '5分前'], credit: ['視聴者提供', '提供：近所の人', '資料映像', '記者撮影', '※個人の感想です'], clock: ['7:02', '11:59', '21:02', '25:30'], name: ['切抜テレビ', 'ニュース切抜', 'モーニング切抜', '報道の切り口'] };
// ---- ほかの言語 ----
// もとからの言葉は、ここで先に訳しておく。だから、この後 SHOW や cuts に入る日本語は、使う人が自分で書いた物だけ
const LANG = ghLang.id, LSX = LANG === 'ja' ? '' : '_' + LANG;   // LSX：覚えておく場所を、言語ごとに分ける
if (LANG !== 'ja') {
  (function deep(o) { for (const k in o) if (typeof o[k] === 'string') o[k] = T(o[k]); else if (o[k] && typeof o[k] === 'object') deep(o[k]); })([PROGS, BASE, FIXED, REACTS, PLANS, SAMPLES, ODAI, TKIDEAS, HINT, HEADLINES, IDEAS]);
  const p = { en: ['$9,800', '$980', '$98', '$9.80', '98¢'], ko: ['980만', '98만', '9만8천', '9,800', '980'] }[LANG]; if (p) PROGS.shop.prices = p;
}
// 使う人が書いた文字は、訳さない。間に「幅0の印」をはさむと、絵に描く時に、辞書の言葉と同じにならない（見た目は変わらない）
const raw = s => LANG === 'ja' || !/[\u3040-\u30ff\u3400-\u9fff\u3005]/.test(s) ? s : ['', ...String(s).replace(/\u200b/g, ''), ''].join('\u200b');
const SPACED = LANG === 'en' || LANG === 'ko', GAP = SPACED ? ' ' : '　', LONG = { en: 2, ko: 1.3 }[LANG] || 1;   // 空白で分ける言語、2行を1行につなぐ時の間、1行に入る字数の倍率
