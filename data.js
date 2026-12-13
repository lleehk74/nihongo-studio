const KANA_BASIC = [
  { h: 'あ', k: 'ア', r: 'a', tip: 'Like "a" in "father". / 口を大きく開けて「あ」と発音します。', mn: 'An apple with a stem and leaf. / 茎と葉がついたリンゴの形。', ex: 'あめ', exR: 'ame', exEn: 'rain / candy', moreEx: [{ ex: 'あさ', exR: 'asa', exEn: 'morning' }, { ex: 'あか', exR: 'aka', exEn: 'red' }] },
  { h: 'い', k: 'イ', r: 'i', tip: 'Like "ee" in "feet". / 口を横に引いて「い」と発音します。', mn: 'Two eels swimming side by side. / 並んで泳ぐ2匹のウナギの形。', ex: 'いぬ', exR: 'inu', exEn: 'dog', moreEx: [{ ex: 'いえ', exR: 'ie', exEn: 'house / home' }, { ex: 'いす', exR: 'isu', exEn: 'chair' }] },
  { h: 'う', k: 'ウ', r: 'u', tip: 'Like "oo" in "food", lips relaxed. / 唇を丸めすぎず「う」と発音します。', mn: 'A sideways smiling mouth. / 横向きの笑顔の口元。', ex: 'うみ', exR: 'umi', exEn: 'sea / ocean', moreEx: [{ ex: 'うた', exR: 'uta', exEn: 'song' }, { ex: 'うし', exR: 'ushi', exEn: 'cow' }] },
  { h: 'え', k: 'エ', r: 'e', tip: 'Like "e" in "bet". / 口を少し横に開けて「え」と発音します。', mn: 'An energetic dancer. / 元気に踊る人の姿。', ex: 'えき', exR: 'eki', exEn: 'train station', moreEx: [{ ex: 'えんぴつ', exR: 'enpitsu', exEn: 'pencil' }, { ex: 'えいが', exR: 'eiga', exEn: 'movie' }] },
  { h: 'お', k: 'オ', r: 'o', tip: 'Like "o" in "more". / 口を丸くして「お」と発音します。', mn: 'A golfer swinging at a ball. / ボールを打つゴルファーの形。', ex: 'おちゃ', exR: 'ocha', exEn: 'tea', moreEx: [{ ex: 'おんがく', exR: 'ongaku', exEn: 'music' }, { ex: 'おかね', exR: 'okane', exEn: 'money' }] },

  { h: 'か', k: 'カ', r: 'ka', tip: 'K + a. / 「k」と「あ」を合わせた音。', mn: 'A sharp katana blade cutting. / 鋭い刀が切るような形。', ex: 'かさ', exR: 'kasa', exEn: 'umbrella', moreEx: [{ ex: 'かわ', exR: 'kawa', exEn: 'river' }, { ex: 'かぜ', exR: 'kaze', exEn: 'wind' }] },
  { h: 'き', k: 'キ', r: 'ki', tip: 'K + i. / 「k」と「い」を合わせた音。', mn: 'Looks like an old-fashioned key. / 昔ながらの鍵（キー）の形。', ex: 'き', exR: 'ki', exEn: 'tree', moreEx: [{ ex: 'きた', exR: 'kita', exEn: 'north' }, { ex: 'きって', exR: 'kitte', exEn: 'postage stamp' }] },
  { h: 'く', k: 'ク', r: 'ku', tip: 'K + u. / 「k」と「う」を合わせた音。', mn: 'The beak of a cuckoo bird. / カッコウのくちばしの形。', ex: 'くつ', exR: 'kutsu', exEn: 'shoes', moreEx: [{ ex: 'くも', exR: 'kumo', exEn: 'cloud' }, { ex: 'くるま', exR: 'kuruma', exEn: 'car' }] },
  { h: 'け', k: 'ケ', r: 'ke', tip: 'K + e. / 「k」と「え」を合わせた音。', mn: 'A wooden keg on its side. / 横に倒した木製の樽の形。', ex: 'けさ', exR: 'kesa', exEn: 'this morning', moreEx: [{ ex: 'けしき', exR: 'keshiki', exEn: 'scenery' }, { ex: 'ケーキ', exR: 'kēki', exEn: 'cake' }] },
  { h: 'こ', k: 'コ', r: 'ko', tip: 'K + o. / 「k」と「お」を合わせた音。', mn: 'Two koi fish swimming. / 泳ぐ2匹の鯉（コイ）の形。', ex: 'こえ', exR: 'koe', exEn: 'voice', moreEx: [{ ex: 'こども', exR: 'kodomo', exEn: 'child' }, { ex: 'コーヒー', exR: 'kōhī', exEn: 'coffee' }] },

  { h: 'さ', k: 'サ', r: 'sa', tip: 'S + a. / 「s」と「あ」を合わせた音。', mn: 'A person sitting in a saddle. / 鞍（サドル）に座る人の形。', ex: 'さくら', exR: 'sakura', exEn: 'cherry blossom', moreEx: [{ ex: 'さかな', exR: 'sakana', exEn: 'fish' }, { ex: 'さとう', exR: 'satō', exEn: 'sugar' }] },
  { h: 'し', k: 'シ', r: 'shi', tip: 'Like "she". / 英語の「she」に近い「し」の音。', mn: 'A shepherd\'s hook. / 羊飼いの杖の形。', ex: 'しろ', exR: 'shiro', exEn: 'white / castle', moreEx: [{ ex: 'しお', exR: 'shio', exEn: 'salt' }, { ex: 'しま', exR: 'shima', exEn: 'island' }] },
  { h: 'す', k: 'ス', r: 'su', tip: 'S + u. / 「s」と「う」を合わせた音。', mn: 'A swing looping around. / くるっと回るブランコの形。', ex: 'すし', exR: 'sushi', exEn: 'sushi', moreEx: [{ ex: 'すいか', exR: 'suika', exEn: 'watermelon' }, { ex: 'すな', exR: 'suna', exEn: 'sand' }] },
  { h: 'せ', k: 'セ', r: 'se', tip: 'S + e. / 「s」と「え」を合わせた音。', mn: 'A mouth saying something. / 何かを言っている口の形。', ex: 'せかい', exR: 'sekai', exEn: 'world', moreEx: [{ ex: 'せんせい', exR: 'sensei', exEn: 'teacher' }, { ex: 'せなか', exR: 'senaka', exEn: 'back (body)' }] },
  { h: 'そ', k: 'ソ', r: 'so', tip: 'S + o. / 「s」と「お」を合わせた音。', mn: 'A sewing stitch zig-zag. / 縫い目のジグザグした形。', ex: 'そら', exR: 'sora', exEn: 'sky', moreEx: [{ ex: 'そと', exR: 'soto', exEn: 'outside' }, { ex: 'そば', exR: 'soba', exEn: 'soba noodles / near' }] },

  { h: 'た', k: 'タ', r: 'ta', tip: 'T + a. / 「t」と「あ」を合わせた音。', mn: 'Looks like the letters "ta". / アルファベットの「ta」に似た形。', ex: 'たまご', exR: 'tamago', exEn: 'egg', moreEx: [{ ex: 'たべもの', exR: 'tabemono', exEn: 'food' }, { ex: 'たけ', exR: 'take', exEn: 'bamboo' }] },
  { h: 'ち', k: 'チ', r: 'chi', tip: 'Like "chee" in "cheese". / 「cheese」の「チ」に近い音。', mn: 'A cheerleader\'s pom-pom. / チアリーダーがポンポンを持つ姿。', ex: 'ちず', exR: 'chizu', exEn: 'map', moreEx: [{ ex: 'ちかてつ', exR: 'chikatetsu', exEn: 'subway' }, { ex: 'ちち', exR: 'chichi', exEn: 'father' }] },
  { h: 'つ', k: 'ツ', r: 'tsu', tip: 'Like "ts" in "cats" + u. / 「cats」の「ts」に「う」をつけた音。', mn: 'A curling tsunami wave. / 渦を巻く津波の形。', ex: 'つき', exR: 'tsuki', exEn: 'moon', moreEx: [{ ex: 'つくえ', exR: 'tsukue', exEn: 'desk' }, { ex: 'つる', exR: 'tsuru', exEn: 'crane (bird)' }] },
  { h: 'て', k: 'テ', r: 'te', tip: 'T + e. / 「t」と「え」を合わせた音。', mn: 'A dog\'s wagging tail. / 犬が振るしっぽの形。', ex: 'てがみ', exR: 'tegami', exEn: 'letter', moreEx: [{ ex: 'てんき', exR: 'tenki', exEn: 'weather' }, { ex: 'てら', exR: 'tera', exEn: 'temple' }] },
  { h: 'と', k: 'ト', r: 'to', tip: 'T + o. / 「t」と「お」を合わせた音。', mn: 'A toe with a thorn in it. / トゲが刺さったつま先の形。', ex: 'とり', exR: 'tori', exEn: 'bird', moreEx: [{ ex: 'とけい', exR: 'tokei', exEn: 'clock / watch' }, { ex: 'ともだち', exR: 'tomodachi', exEn: 'friend' }] },

  { h: 'な', k: 'ナ', r: 'na', tip: 'N + a. / 「n」と「あ」を合わせた音。', mn: 'A knot tied in a rope. / ロープに結んだ結び目の形。', ex: 'なつ', exR: 'natsu', exEn: 'summer', moreEx: [{ ex: 'なまえ', exR: 'namae', exEn: 'name' }, { ex: 'なみ', exR: 'nami', exEn: 'wave' }] },
  { h: 'に', k: 'ニ', r: 'ni', tip: 'N + i. / 「n」と「い」を合わせた音。', mn: 'A needle and thread. / 針と糸の形。', ex: 'にほん', exR: 'nihon', exEn: 'Japan', moreEx: [{ ex: 'にく', exR: 'niku', exEn: 'meat' }, { ex: 'にわ', exR: 'niwa', exEn: 'garden' }] },
  { h: 'ぬ', k: 'ヌ', r: 'nu', tip: 'N + u. / 「n」と「う」を合わせた音。', mn: 'Swirling noodles. / くるくる巻いた麺（ヌードル）の形。', ex: 'ぬの', exR: 'nuno', exEn: 'cloth', moreEx: [{ ex: 'ぬま', exR: 'numa', exEn: 'swamp / marsh' }, { ex: 'ぬいぐるみ', exR: 'nuigurumi', exEn: 'stuffed toy' }] },
  { h: 'ね', k: 'ネ', r: 'ne', tip: 'N + e. / 「n」と「え」を合わせた音。', mn: 'A cat (neko) curled by a pole. / 柱のそばで丸くなる猫の形。', ex: 'ねこ', exR: 'neko', exEn: 'cat', moreEx: [{ ex: 'ねつ', exR: 'netsu', exEn: 'fever / heat' }, { ex: 'ねずみ', exR: 'nezumi', exEn: 'mouse / rat' }] },
  { h: 'の', k: 'ノ', r: 'no', tip: 'N + o. / 「n」と「お」を合わせた音。', mn: 'A "No" sign. / 禁止標識（「No」）のような形。', ex: 'のり', exR: 'nori', exEn: 'seaweed', moreEx: [{ ex: 'のみもの', exR: 'nomimono', exEn: 'drink / beverage' }, { ex: 'ノート', exR: 'nōto', exEn: 'notebook' }] },

  { h: 'は', k: 'ハ', r: 'ha', tip: 'H + a (pronounced "wa" as a particle). / 「h+あ」（助詞では「わ」と発音）。', mn: 'Looks like the letter "H" with a hat. / 帽子をかぶった「H」のような形。', ex: 'はな', exR: 'hana', exEn: 'flower', moreEx: [{ ex: 'はる', exR: 'haru', exEn: 'spring' }, { ex: 'はし', exR: 'hashi', exEn: 'chopsticks / bridge' }] },
  { h: 'ひ', k: 'ヒ', r: 'hi', tip: 'Like "he". / 英語の「he」に近い「ひ」の音。', mn: 'A big smiling "hee-hee" mouth. / ニッと笑った口の形。', ex: 'ひと', exR: 'hito', exEn: 'person', moreEx: [{ ex: 'ひこうき', exR: 'hikōki', exEn: 'airplane' }, { ex: 'ひかり', exR: 'hikari', exEn: 'light' }] },
  { h: 'ふ', k: 'フ', r: 'fu', tip: 'Soft "f/h" blowing air. / 息を軽く吹き出すような「ふ」の音。', mn: 'Mount Fuji. / 富士山の形。', ex: 'ふゆ', exR: 'fuyu', exEn: 'winter', moreEx: [{ ex: 'ふね', exR: 'fune', exEn: 'ship / boat' }, { ex: 'ふく', exR: 'fuku', exEn: 'clothes' }] },
  { h: 'へ', k: 'ヘ', r: 'he', tip: 'H + e (pronounced "e" as a particle). / 「h+え」（助詞では「え」と発音）。', mn: 'A mountain peak. / 山の頂上の形。', ex: 'へや', exR: 'heya', exEn: 'room', moreEx: [{ ex: 'へび', exR: 'hebi', exEn: 'snake' }, { ex: 'へいわ', exR: 'heiwa', exEn: 'peace' }] },
  { h: 'ほ', k: 'ホ', r: 'ho', tip: 'H + o. / 「h」と「お」を合わせた音。', mn: 'A house with a chimney. / 煙突のある家（ホーム）の形。', ex: 'ほん', exR: 'hon', exEn: 'book', moreEx: [{ ex: 'ほし', exR: 'hoshi', exEn: 'star' }, { ex: 'ホテル', exR: 'hoteru', exEn: 'hotel' }] },

  { h: 'ま', k: 'マ', r: 'ma', tip: 'M + a. / 「m」と「あ」を合わせた音。', mn: 'A mast with two sails. / 2枚の帆がついたマストの形。', ex: 'まち', exR: 'machi', exEn: 'town', moreEx: [{ ex: 'まど', exR: 'mado', exEn: 'window' }, { ex: 'まくら', exR: 'makura', exEn: 'pillow' }] },
  { h: 'み', k: 'ミ', r: 'mi', tip: 'M + i. / 「m」と「い」を合わせた音。', mn: 'Looks like a fancy number 21. / 飾りのついた数字の「21」のような形。', ex: 'みず', exR: 'mizu', exEn: 'water', moreEx: [{ ex: 'みち', exR: 'michi', exEn: 'road / path' }, { ex: 'みみ', exR: 'mimi', exEn: 'ear' }] },
  { h: 'む', k: 'ム', r: 'mu', tip: 'M + u. / 「m」と「う」を合わせた音。', mn: 'A cow saying "moo". / 「モー」と鳴く牛の顔の形。', ex: 'むし', exR: 'mushi', exEn: 'insect', moreEx: [{ ex: 'むら', exR: 'mura', exEn: 'village' }, { ex: 'むね', exR: 'mune', exEn: 'chest' }] },
  { h: 'め', k: 'メ', r: 'me', tip: 'M + e. / 「m」と「え」を合わせた音。', mn: 'A swirling eye (me). / くるっとした目（め）の形。', ex: 'め', exR: 'me', exEn: 'eye', moreEx: [{ ex: 'めがね', exR: 'megane', exEn: 'glasses' }, { ex: 'メロン', exR: 'meron', exEn: 'melon' }] },
  { h: 'も', k: 'モ', r: 'mo', tip: 'M + o. / 「m」と「お」を合わせた音。', mn: 'A fishing hook catching more fish. / たくさん魚が釣れる釣り針の形。', ex: 'もり', exR: 'mori', exEn: 'forest', moreEx: [{ ex: 'もも', exR: 'momo', exEn: 'peach' }, { ex: 'もん', exR: 'mon', exEn: 'gate' }] },

  { h: 'や', k: 'ヤ', r: 'ya', tip: 'Y + a. / 「y」と「あ」を合わせた音。', mn: 'A yak\'s horns. / ヤクの角の形。', ex: 'やま', exR: 'yama', exEn: 'mountain', moreEx: [{ ex: 'やさい', exR: 'yasai', exEn: 'vegetable' }, { ex: 'やすみ', exR: 'yasumi', exEn: 'rest / holiday' }] },
  null,
  { h: 'ゆ', k: 'ユ', r: 'yu', tip: 'Like "you". / 英語の「you」に近い「ゆ」の音。', mn: 'A U-turn sign. / Uターンの標識のような形。', ex: 'ゆき', exR: 'yuki', exEn: 'snow', moreEx: [{ ex: 'ゆめ', exR: 'yume', exEn: 'dream' }, { ex: 'ゆび', exR: 'yubi', exEn: 'finger' }] },
  null,
  { h: 'よ', k: 'ヨ', r: 'yo', tip: 'Y + o. / 「y」と「お」を合わせた音。', mn: 'A yo-yo hanging down. / ぶら下がったヨーヨーの形。', ex: 'よる', exR: 'yoru', exEn: 'night', moreEx: [{ ex: 'よこ', exR: 'yoko', exEn: 'side' }, { ex: 'よやく', exR: 'yoyaku', exEn: 'reservation' }] },

  { h: 'ら', k: 'ラ', r: 'ra', tip: 'Soft tap R/L + a. / 舌先を軽く弾く「ら」の音。', mn: 'A rabbit sitting up. / 座っているウサギ（ラビット）の形。', ex: 'らいねん', exR: 'rainen', exEn: 'next year', moreEx: [{ ex: 'ラーメン', exR: 'rāmen', exEn: 'ramen' }, { ex: 'らく', exR: 'raku', exEn: 'comfortable / easy' }] },
  { h: 'り', k: 'リ', r: 'ri', tip: 'Soft tap R/L + i. / 舌先を軽く弾く「り」の音。', mn: 'Two reeds growing. / 生えている2本の葦（アシ）の形。', ex: 'りんご', exR: 'ringo', exEn: 'apple', moreEx: [{ ex: 'りす', exR: 'risu', exEn: 'squirrel' }, { ex: 'りゆう', exR: 'riyū', exEn: 'reason' }] },
  { h: 'る', k: 'ル', r: 'ru', tip: 'Soft tap R/L + u. / 舌先を軽く弾く「る」の音。', mn: 'A loop-the-loop route. / くるっと回るルート（道）の形。', ex: 'るす', exR: 'rusu', exEn: 'away from home', moreEx: [{ ex: 'ルール', exR: 'rūru', exEn: 'rule' }, { ex: 'さる', exR: 'saru', exEn: 'monkey' }] },
  { h: 'れ', k: 'レ', r: 're', tip: 'Soft tap R/L + e. / 舌先を軽く弾く「れ」の音。', mn: 'A reindeer\'s antlers. / トナカイ（レインディア）の角の形。', ex: 'れきし', exR: 'rekishi', exEn: 'history', moreEx: [{ ex: 'れんしゅう', exR: 'renshū', exEn: 'practice' }, { ex: 'レモン', exR: 'remon', exEn: 'lemon' }] },
  { h: 'ろ', k: 'ロ', r: 'ro', tip: 'Soft tap R/L + o. / 舌先を軽く弾く「ろ」の音。', mn: 'A winding road. / 曲がりくねった道（ロード）の形。', ex: 'ろく', exR: 'roku', exEn: 'six', moreEx: [{ ex: 'ろうそく', exR: 'rōsoku', exEn: 'candle' }, { ex: 'ロボット', exR: 'robotto', exEn: 'robot' }] },

  { h: 'わ', k: 'ワ', r: 'wa', tip: 'W + a. / 「w」と「あ」を合わせた音。', mn: 'A wasp flying in a circle. / 輪を描いて飛ぶハチの形。', ex: 'わたし', exR: 'watashi', exEn: 'I / me', moreEx: [{ ex: 'わに', exR: 'wani', exEn: 'crocodile' }, { ex: 'わかい', exR: 'wakai', exEn: 'young' }] },
  null,
  null,
  null,
  { h: 'を', k: 'ヲ', r: 'wo', tip: 'Usually pronounced "o" (object particle). / 通常「お」と発音します（目的格の助詞）。', mn: 'A person leaping over a hurdle. / ハードルを飛び越える人の形。', ex: 'ほんをよむ', exR: 'hon o yomu', exEn: 'read a book', moreEx: [{ ex: 'みずをのむ', exR: 'mizu o nomu', exEn: 'drink water' }, { ex: 'えいがをみる', exR: 'eiga o miru', exEn: 'watch a movie' }] },

  { h: 'ん', k: 'ン', r: 'n', tip: 'Syllabic "n" (or "m" before b/p/m). / 撥音「ん」（b/p/mの前では「m」に近い音）。', mn: 'Looks just like a cursive "n". / 筆記体の「n」に似た形。', ex: 'にほん', exR: 'nihon', exEn: 'Japan', moreEx: [{ ex: 'ほん', exR: 'hon', exEn: 'book' }, { ex: 'かんじ', exR: 'kanji', exEn: 'kanji characters' }] },
  null, null, null, null
];

const KANA_DAKUTEN = [
  { h: 'が', k: 'ガ', r: 'ga', tip: 'Hard G + a. / 清音「か」の濁音「が」。', mn: 'Ka + dakuten (゛) voices K to G. / 「か」に濁点（゛）をつけた文字。', ex: 'がっこう', exR: 'gakkō', exEn: 'school', moreEx: [{ ex: 'がくせい', exR: 'gakusei', exEn: 'student' }, { ex: 'がいこく', exR: 'gaikoku', exEn: 'foreign country' }] },
  { h: 'ぎ', k: 'ギ', r: 'gi', tip: 'Hard G + i. / 清音「き」の濁音「ぎ」。', mn: 'Ki + dakuten. / 「き」に濁点（゛）をつけた文字。', ex: 'ぎんこう', exR: 'ginkō', exEn: 'bank', moreEx: [{ ex: 'ギター', exR: 'gitā', exEn: 'guitar' }, { ex: 'かぎ', exR: 'kagi', exEn: 'key' }] },
  { h: 'ぐ', k: 'グ', r: 'gu', tip: 'Hard G + u. / 清音「く」の濁音「ぐ」。', mn: 'Ku + dakuten. / 「く」に濁点（゛）をつけた文字。', ex: 'ぐあい', exR: 'guai', exEn: 'condition', moreEx: [{ ex: 'グラス', exR: 'gurasu', exEn: 'glass (cup)' }, { ex: 'すぐ', exR: 'sugu', exEn: 'right away / soon' }] },
  { h: 'げ', k: 'ゲ', r: 'ge', tip: 'Hard G + e. / 清音「け」の濁音「げ」。', mn: 'Ke + dakuten. / 「け」に濁点（゛）をつけた文字。', ex: 'げんき', exR: 'genki', exEn: 'healthy / energetic', moreEx: [{ ex: 'げつようび', exR: 'getsuyōbi', exEn: 'Monday' }, { ex: 'ゲーム', exR: 'gēmu', exEn: 'game' }] },
  { h: 'ご', k: 'ゴ', r: 'go', tip: 'Hard G + o. / 清音「こ」の濁音「ご」。', mn: 'Ko + dakuten. / 「こ」に濁点（゛）をつけた文字。', ex: 'ごはん', exR: 'gohan', exEn: 'rice / meal', moreEx: [{ ex: 'ごご', exR: 'gogo', exEn: 'afternoon / PM' }, { ex: 'ゴミ', exR: 'gomi', exEn: 'trash / garbage' }] },

  { h: 'ざ', k: 'ザ', r: 'za', tip: 'Z + a. / 清音「さ」の濁音「ざ」。', mn: 'Sa + dakuten. / 「さ」に濁点（゛）をつけた文字。', ex: 'ざっし', exR: 'zasshi', exEn: 'magazine', moreEx: [{ ex: 'ざせき', exR: 'zaseki', exEn: 'seat' }, { ex: 'ピザ', exR: 'piza', exEn: 'pizza' }] },
  { h: 'じ', k: 'ジ', r: 'ji', tip: 'Like "jee" in "jeep". / 清音「し」の濁音「じ」。', mn: 'Shi + dakuten. / 「し」に濁点（゛）をつけた文字。', ex: 'じかん', exR: 'jikan', exEn: 'time', moreEx: [{ ex: 'じしょ', exR: 'jisho', exEn: 'dictionary' }, { ex: 'じてんしゃ', exR: 'jitensha', exEn: 'bicycle' }] },
  { h: 'ず', k: 'ズ', r: 'zu', tip: 'Z + u. / 清音「す」の濁音「ず」。', mn: 'Su + dakuten. / 「す」に濁点（゛）をつけた文字。', ex: 'ちず', exR: 'chizu', exEn: 'map', moreEx: [{ ex: 'ずっと', exR: 'zutto', exEn: 'all along / much more' }, { ex: 'ズボン', exR: 'zubon', exEn: 'trousers / pants' }] },
  { h: 'ぜ', k: 'ゼ', r: 'ze', tip: 'Z + e. / 清音「せ」の濁音「ぜ」。', mn: 'Se + dakuten. / 「せ」に濁点（゛）をつけた文字。', ex: 'ぜんぶ', exR: 'zenbu', exEn: 'all / everything', moreEx: [{ ex: 'ぜひ', exR: 'zehi', exEn: 'by all means / definitely' }, { ex: 'ゼロ', exR: 'zero', exEn: 'zero' }] },
  { h: 'ぞ', k: 'ゾ', r: 'zo', tip: 'Z + o. / 清音「そ」の濁音「ぞ」。', mn: 'So + dakuten. / 「そ」に濁点（゛）をつけた文字。', ex: 'ぞう', exR: 'zō', exEn: 'elephant', moreEx: [{ ex: 'かぞく', exR: 'kazoku', exEn: 'family' }, { ex: 'どうぞ', exR: 'dōzo', exEn: 'please / go ahead' }] },

  { h: 'だ', k: 'ダ', r: 'da', tip: 'D + a. / 清音「た」の濁音「だ」。', mn: 'Ta + dakuten. / 「た」に濁点（゛）をつけた文字。', ex: 'だいがく', exR: 'daigaku', exEn: 'university', moreEx: [{ ex: 'だいじょうぶ', exR: 'daijōbu', exEn: 'okay / all right' }, { ex: 'だれ', exR: 'dare', exEn: 'who' }] },
  { h: 'ぢ', k: 'ヂ', r: 'ji', tip: 'Pronounced like "ji" (rare). / 「じ」と同じ発音（使用は限定的）。', mn: 'Chi + dakuten. / 「ち」に濁点（゛）をつけた文字。', ex: 'はなぢ', exR: 'hanaji', exEn: 'nosebleed', moreEx: [{ ex: 'ちぢむ', exR: 'chijimu', exEn: 'to shrink' }, { ex: 'みぢか', exR: 'mijika', exEn: 'nearby / familiar' }] },
  { h: 'づ', k: 'ヅ', r: 'zu', tip: 'Pronounced like "zu" (rare). / 「ず」と同じ発音（使用は限定的）。', mn: 'Tsu + dakuten. / 「つ」に濁点（゛）をつけた文字。', ex: 'つづく', exR: 'tsuzuku', exEn: 'to continue', moreEx: [{ ex: 'みかづき', exR: 'mikazuki', exEn: 'crescent moon' }, { ex: 'きづく', exR: 'kizuku', exEn: 'to notice / realize' }] },
  { h: 'で', k: 'デ', r: 'de', tip: 'D + e. / 清音「て」の濁音「で」。', mn: 'Te + dakuten. / 「て」に濁点（゛）をつけた文字。', ex: 'でんわ', exR: 'denwa', exEn: 'telephone', moreEx: [{ ex: 'でんしゃ', exR: 'densha', exEn: 'train' }, { ex: 'でぐち', exR: 'deguchi', exEn: 'exit' }] },
  { h: 'ど', k: 'ド', r: 'do', tip: 'D + o. / 清音「と」の濁音「ど」。', mn: 'To + dakuten. / 「と」に濁点（゛）をつけた文字。', ex: 'どこ', exR: 'doko', exEn: 'where', moreEx: [{ ex: 'ドア', exR: 'doa', exEn: 'door' }, { ex: 'どうぶつ', exR: 'dōbutsu', exEn: 'animal' }] },

  { h: 'ば', k: 'バ', r: 'ba', tip: 'B + a. / 清音「は」の濁音「ば」。', mn: 'Ha + dakuten. / 「は」に濁点（゛）をつけた文字。', ex: 'ばしょ', exR: 'basho', exEn: 'place', moreEx: [{ ex: 'ばんごう', exR: 'bangō', exEn: 'number' }, { ex: 'バス', exR: 'basu', exEn: 'bus' }] },
  { h: 'び', k: 'ビ', r: 'bi', tip: 'B + i. / 清音「ひ」の濁音「び」。', mn: 'Hi + dakuten. / 「ひ」に濁点（゛）をつけた文字。', ex: 'びょういん', exR: 'byōin', exEn: 'hospital', moreEx: [{ ex: 'ビール', exR: 'bīru', exEn: 'beer' }, { ex: 'えび', exR: 'ebi', exEn: 'shrimp' }] },
  { h: 'ぶ', k: 'ブ', r: 'bu', tip: 'B + u. / 清音「ふ」の濁音「ぶ」。', mn: 'Fu + dakuten. / 「ふ」に濁点（゛）をつけた文字。', ex: 'ぶた', exR: 'buta', exEn: 'pig', moreEx: [{ ex: 'ぶどう', exR: 'budō', exEn: 'grapes' }, { ex: 'ぶんか', exR: 'bunka', exEn: 'culture' }] },
  { h: 'べ', k: 'ベ', r: 'be', tip: 'B + e. / 清音「へ」の濁音「べ」。', mn: 'He + dakuten. / 「へ」に濁点（゛）をつけた文字。', ex: 'べんきょう', exR: 'benkyō', exEn: 'study', moreEx: [{ ex: 'べんり', exR: 'benri', exEn: 'convenient' }, { ex: 'ベッド', exR: 'beddo', exEn: 'bed' }] },
  { h: 'ぼ', k: 'ボ', r: 'bo', tip: 'B + o. / 清音「ほ」の濁音「ぼ」。', mn: 'Ho + dakuten. / 「ほ」に濁点（゛）をつけた文字。', ex: 'ぼうし', exR: 'bōshi', exEn: 'hat', moreEx: [{ ex: 'ぼく', exR: 'boku', exEn: 'I (male, casual)' }, { ex: 'ボール', exR: 'bōru', exEn: 'ball' }] },

  { h: 'ぱ', k: 'パ', r: 'pa', tip: 'P + a. / 清音「は」の半濁音「ぱ」。', mn: 'Ha + handakuten (゜). / 「は」に半濁点（゜）をつけた文字。', ex: 'パン', exR: 'pan', exEn: 'bread', moreEx: [{ ex: 'パーティー', exR: 'pātī', exEn: 'party' }, { ex: 'いっぱい', exR: 'ippai', exEn: 'full / a lot' }] },
  { h: 'ぴ', k: 'ピ', r: 'pi', tip: 'P + i. / 清音「ひ」の半濁音「ぴ」。', mn: 'Hi + handakuten. / 「ひ」に半濁点（゜）をつけた文字。', ex: 'ぴかぴか', exR: 'pikapika', exEn: 'sparkling', moreEx: [{ ex: 'ピアノ', exR: 'piano', exEn: 'piano' }, { ex: 'えんぴつ', exR: 'enpitsu', exEn: 'pencil' }] },
  { h: 'ぷ', k: 'プ', r: 'pu', tip: 'P + u. / 清音「ふ」の半濁音「ぷ」。', mn: 'Fu + handakuten. / 「ふ」に半濁点（゜）をつけた文字。', ex: 'てんぷら', exR: 'tenpura', exEn: 'tempura', moreEx: [{ ex: 'プール', exR: 'pūru', exEn: 'swimming pool' }, { ex: 'きっぷ', exR: 'kippu', exEn: 'ticket' }] },
  { h: 'ぺ', k: 'ペ', r: 'pe', tip: 'P + e. / 清音「へ」の半濁音「ぺ」。', mn: 'He + handakuten. / 「へ」に半濁点（゜）をつけた文字。', ex: 'ペン', exR: 'pen', exEn: 'pen', moreEx: [{ ex: 'ページ', exR: 'pēji', exEn: 'page' }, { ex: 'ぺこぺこ', exR: 'pekopeko', exEn: 'very hungry' }] },
  { h: 'ぽ', k: 'ポ', r: 'po', tip: 'P + o. / 清音「ほ」の半濁音「ぽ」。', mn: 'Ho + handakuten. / 「ほ」に半濁点（゜）をつけた文字。', ex: 'さんぽ', exR: 'sanpo', exEn: 'stroll / walk', moreEx: [{ ex: 'ポスト', exR: 'posuto', exEn: 'mailbox / postbox' }, { ex: 'たんぽぽ', exR: 'tanpopo', exEn: 'dandelion' }] }
];

const VOCAB = [
  { id: 'v1', cat: 'greetings', jp: 'おはようございます', reading: 'おはようございます', romaji: 'ohayō gozaimasu', en: 'Good morning (polite)', exJp: '先生、おはようございます。', exReading: 'せんせい、おはようございます。', exRomaji: 'Sensei, ohayō gozaimasu.', exEn: 'Good morning, teacher.' },
  { id: 'v2', cat: 'greetings', jp: 'こんにちは', reading: 'こんにちは', romaji: 'konnichiwa', en: 'Hello / Good afternoon', exJp: 'こんにちは、お元気ですか。', exReading: 'こんにちは、おげんきですか。', exRomaji: 'Konnichiwa, ogenki desu ka.', exEn: 'Hello, how are you?' },
  { id: 'v3', cat: 'greetings', jp: 'こんばんは', reading: 'こんばんは', romaji: 'konbanwa', en: 'Good evening', exJp: 'こんばんは、星がきれいですね。', exReading: 'こんばんは、ほしがきれいですね。', exRomaji: 'Konbanwa, hoshi ga kirei desu ne.', exEn: 'Good evening, the stars are pretty.' },
  { id: 'v4', cat: 'greetings', jp: 'ありがとうございます', reading: 'ありがとうございます', romaji: 'arigatō gozaimasu', en: 'Thank you very much', exJp: 'いつもありがとうございます。', exReading: 'いつもありがとうございます。', exRomaji: 'Itsumo arigatō gozaimasu.', exEn: 'Thank you as always.' },
  { id: 'v5', cat: 'greetings', jp: 'すみません', reading: 'すみません', romaji: 'sumimasen', en: 'Excuse me / I\'m sorry', exJp: 'すみません、駅はどこですか。', exReading: 'すみません、えきはどこですか。', exRomaji: 'Sumimasen, eki wa doko desu ka.', exEn: 'Excuse me, where is the station?' },
  { id: 'v6', cat: 'greetings', jp: 'お願いします', reading: 'おねがいします', romaji: 'onegai shimasu', en: 'Please (requesting)', exJp: 'お水をお願いします。', exReading: 'おみずをおねがいします。', exRomaji: 'Omizu o onegai shimasu.', exEn: 'Water, please.' },
  { id: 'v7', cat: 'greetings', jp: 'さようなら', reading: 'さようなら', romaji: 'sayōnara', en: 'Goodbye', exJp: 'また明日、さようなら。', exReading: 'またあした、さようなら。', exRomaji: 'Mata ashita, sayōnara.', exEn: 'See you tomorrow, goodbye.' },

  { id: 'v8', cat: 'numbers', jp: '一 / 二 / 三', reading: 'いち / に / さん', romaji: 'ichi / ni / san', en: 'One / Two / Three', exJp: 'りんごを三つください。', exReading: 'りんごをみっつください。', exRomaji: 'Ringo o mittsu kudasai.', exEn: 'Please give me three apples.' },
  { id: 'v9', cat: 'numbers', jp: '今日', reading: 'きょう', romaji: 'kyō', en: 'Today', exJp: '今日はいい天気ですね。', exReading: 'きょうはいいてんきですね。', exRomaji: 'Kyō wa ii tenki desu ne.', exEn: 'Today is nice weather, isn\'t it?' },
  { id: 'v10', cat: 'numbers', jp: '明日', reading: 'あした', romaji: 'ashita', en: 'Tomorrow', exJp: '明日は仕事があります。', exReading: 'あしたはしごとがあります。', exRomaji: 'Ashita wa shigoto ga arimasu.', exEn: 'I have work tomorrow.' },
  { id: 'v11', cat: 'numbers', jp: '昨日', reading: 'きのう', romaji: 'kinō', en: 'Yesterday', exJp: '昨日、映画を見ました。', exReading: 'きのう、えいがをみました。', exRomaji: 'Kinō, eiga o mimashita.', exEn: 'I watched a movie yesterday.' },
  { id: 'v12', cat: 'numbers', jp: '時間', reading: 'じかん', romaji: 'jikan', en: 'Time / Hour', exJp: '今、時間がありますか。', exReading: 'いま、じかんがありますか。', exRomaji: 'Ima, jikan ga arimasu ka.', exEn: 'Do you have time right now?' },
  { id: 'v13', cat: 'numbers', jp: '今', reading: 'いま', romaji: 'ima', en: 'Now', exJp: '今、何時ですか。', exReading: 'いま、なんじですか。', exRomaji: 'Ima, nanji desu ka.', exEn: 'What time is it now?' },

  { id: 'v14', cat: 'food', jp: '水', reading: 'みず', romaji: 'mizu', en: 'Water', exJp: '冷たい水を飲みます。', exReading: 'つめたいみずをのみます。', exRomaji: 'Tsumetai mizu o nomimasu.', exEn: 'I drink cold water.' },
  { id: 'v15', cat: 'food', jp: 'お茶', reading: 'おちゃ', romaji: 'ocha', en: 'Green tea / Tea', exJp: '温かいお茶はいかがですか。', exReading: 'あたたかいおちゃはいかがですか。', exRomaji: 'Atatakai ocha wa ikaga desu ka.', exEn: 'Would you like some hot tea?' },
  { id: 'v16', cat: 'food', jp: 'ご飯', reading: 'ごはん', romaji: 'gohan', en: 'Rice / Meal', exJp: '朝ご飯を食べましたか。', exReading: 'あさごはんをたべましたか。', exRomaji: 'Asagohan o tabemashita ka.', exEn: 'Did you eat breakfast?' },
  { id: 'v17', cat: 'food', jp: '美味しい', reading: 'おいしい', romaji: 'oishii', en: 'Delicious', exJp: 'このラーメンはとても美味しいです。', exReading: 'このラーメンはとてもおいしいです。', exRomaji: 'Kono rāmen wa totemo oishii desu.', exEn: 'This ramen is very delicious.' },
  { id: 'v18', cat: 'food', jp: 'コーヒー', reading: 'コーヒー', romaji: 'kōhī', en: 'Coffee', exJp: '毎朝コーヒーを飲みます。', exReading: 'まいあさコーヒーをのみます。', exRomaji: 'Maiasa kōhī o nomimasu.', exEn: 'I drink coffee every morning.' },
  { id: 'v19', cat: 'food', jp: '魚', reading: 'さかな', romaji: 'sakana', en: 'Fish', exJp: '日本の魚は新鮮です。', exReading: 'にほんのさかなはしんせんです。', exRomaji: 'Nihon no sakana wa shinsen desu.', exEn: 'Japanese fish is fresh.' },

  { id: 'v20', cat: 'travel', jp: '駅', reading: 'えき', romaji: 'eki', en: 'Train station', exJp: '東京駅で降ります。', exReading: 'とうきょうえきでおります。', exRomaji: 'Tōkyō-eki de orimasu.', exEn: 'I get off at Tokyo Station.' },
  { id: 'v21', cat: 'travel', jp: '電車', reading: 'でんしゃ', romaji: 'densha', en: 'Train', exJp: '電車で会社に行きます。', exReading: 'でんしゃでかいしゃにいきます。', exRomaji: 'Densha de kaisha ni ikimasu.', exEn: 'I go to the office by train.' },
  { id: 'v22', cat: 'travel', jp: '空港', reading: 'くうこう', romaji: 'kūkō', en: 'Airport', exJp: '空港までバスで行きます。', exReading: 'くうこうまでバスでいきます。', exRomaji: 'Kūkō made basu de ikimasu.', exEn: 'I go to the airport by bus.' },
  { id: 'v23', cat: 'travel', jp: '右 / 左', reading: 'みぎ / ひだり', romaji: 'migi / hidari', en: 'Right / Left', exJp: '次の角を右に曲がってください。', exReading: 'つぎのかどをみぎにまがってください。', exRomaji: 'Tsugi no kado o migi ni magatte kudasai.', exEn: 'Please turn right at the next corner.' },
  { id: 'v24', cat: 'travel', jp: 'ホテル', reading: 'ホテル', romaji: 'hoteru', en: 'Hotel', exJp: 'ホテルの予約をしました。', exReading: 'ホテルのよやくをしました。', exRomaji: 'Hoteru no yoyaku o shimashita.', exEn: 'I made a hotel reservation.' },
  { id: 'v25', cat: 'travel', jp: '地図', reading: 'ちず', romaji: 'chizu', en: 'Map', exJp: '地図を見ながら歩きます。', exReading: 'ちずをみながらあるきます。', exRomaji: 'Chizu o minagara arukimasu.', exEn: 'I walk while looking at the map.' },

  { id: 'v26', cat: 'verbs', jp: '食べる', reading: 'たべる', romaji: 'taberu', en: 'To eat', exJp: '野菜をたくさん食べます。', exReading: 'やさいをたくさんたべます。', exRomaji: 'Yasai o takusan tabemasu.', exEn: 'I eat a lot of vegetables.' },
  { id: 'v27', cat: 'verbs', jp: '飲む', reading: 'のむ', romaji: 'nomu', en: 'To drink', exJp: '牛乳を飲みましょう。', exReading: 'ぎゅうにゅうをのみましょう。', exRomaji: 'Gyūnyū o nomimashō.', exEn: 'Let\'s drink milk.' },
  { id: 'v28', cat: 'verbs', jp: '行く', reading: 'いく', romaji: 'iku', en: 'To go', exJp: '週末に京都へ行きます。', exReading: 'しゅうまつにきょうとへいきます。', exRomaji: 'Shūmatsu ni Kyōto e ikimasu.', exEn: 'I am going to Kyoto on the weekend.' },
  { id: 'v29', cat: 'verbs', jp: '見る', reading: 'みる', romaji: 'miru', en: 'To see / watch', exJp: '日本のアニメを見ます。', exReading: 'にほんのアニメをみます。', exRomaji: 'Nihon no anime o mimasu.', exEn: 'I watch Japanese anime.' },
  { id: 'v30', cat: 'verbs', jp: '聞く', reading: 'きく', romaji: 'kiku', en: 'To listen / ask', exJp: '音楽を聞くのが好きです。', exReading: 'おんがくをきくのがすきです。', exRomaji: 'Ongaku o kiku no ga suki desu.', exEn: 'I like listening to music.' },
  { id: 'v31', cat: 'verbs', jp: '話す', reading: 'はなす', romaji: 'hanasu', en: 'To speak / talk', exJp: '日本語を少しずつ話します。', exReading: 'にほんごをすこしずつはなします。', exRomaji: 'Nihongo o sukoshizutsu hanashimasu.', exEn: 'I speak Japanese little by little.' },
  { id: 'v32', cat: 'verbs', jp: '勉強する', reading: 'べんきょうする', romaji: 'benkyō suru', en: 'To study', exJp: '毎日日本語を勉強しています。', exReading: 'まいにちにほんごをべんきょうしています。', exRomaji: 'Mainichi nihongo o benkyō shite imasu.', exEn: 'I study Japanese every day.' }
];

const GRAMMAR = [
  { pat: 'は (wa)', title: 'Topic Marker (主題助詞)', desc: 'Marks the main topic of the sentence ("As for X..."). / 文の主題（「〜は」）を表します。', exJp: 'わたしは学生です。', exEn: 'I am a student.' },
  { pat: 'を (o)', title: 'Direct Object Marker (目的語助詞)', desc: 'Marks the noun receiving the action of a verb. / 動作の対象（「〜を」）を表します。', exJp: 'りんごを食べます。', exEn: 'I eat an apple.' },
  { pat: 'に (ni)', title: 'Time / Destination / Location (時・場所・方向)', desc: 'Marks specific times, destinations, or where something exists. / 時間・到着点・存在場所を表します。', exJp: '七時に起きます。', exEn: 'I wake up at 7 o\'clock.' },
  { pat: 'で (de)', title: 'Action Location / Means (動作の場所・手段)', desc: 'Marks where an action takes place or the tool/transport used. / 動作が行われる場所や手段・道具を表します。', exJp: '図書館で勉強します。', exEn: 'I study at the library.' },
  { pat: 'も (mo)', title: 'Also / Too (添加「〜も」)', desc: 'Replaces は/が/を to mean "also" or "too". / 「〜もまた」と他のものに加える意味を表します。', exJp: 'わたしも日本人です。', exEn: 'I am also Japanese.' },
  { pat: '〜たいです', title: 'Want to do 〜 (希望の表現)', desc: 'Attach to the verb stem (masu-form minus ます) to express desire. / 動詞のます形語幹につけて希望を表します。', exJp: '日本へ行きたいです。', exEn: 'I want to go to Japan.' },
  { pat: '〜てください', title: 'Please do 〜 (丁寧な依頼)', desc: 'Polite request form using the te-form of a verb. / 動詞のて形につけて丁寧な依頼を表します。', exJp: 'ゆっくり話してください。', exEn: 'Please speak slowly.' }
];
