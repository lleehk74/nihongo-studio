const KANA_BASIC = [
  { h: 'あ', k: 'ア', r: 'a', tip: 'Like "a" in "father".', mn: 'An apple with a stem and leaf.', ex: 'あめ', exR: 'ame', exEn: 'rain / candy' },
  { h: 'い', k: 'イ', r: 'i', tip: 'Like "ee" in "feet".', mn: 'Two eels swimming side by side.', ex: 'いぬ', exR: 'inu', exEn: 'dog' },
  { h: 'う', k: 'ウ', r: 'u', tip: 'Like "oo" in "food", lips relaxed.', mn: 'A sideways smiling mouth.', ex: 'うみ', exR: 'umi', exEn: 'sea / ocean' },
  { h: 'え', k: 'エ', r: 'e', tip: 'Like "e" in "bet".', mn: 'An energetic dancer.', ex: 'えき', exR: 'eki', exEn: 'train station' },
  { h: 'お', k: 'オ', r: 'o', tip: 'Like "o" in "more".', mn: 'A golfer swinging at a ball.', ex: 'おちゃ', exR: 'ocha', exEn: 'tea' },

  { h: 'か', k: 'カ', r: 'ka', tip: 'K + a.', mn: 'A sharp katana blade cutting.', ex: 'かさ', exR: 'kasa', exEn: 'umbrella' },
  { h: 'き', k: 'キ', r: 'ki', tip: 'K + i.', mn: 'Looks like an old-fashioned key.', ex: 'き', exR: 'ki', exEn: 'tree' },
  { h: 'く', k: 'ク', r: 'ku', tip: 'K + u.', mn: 'The beak of a cuckoo bird.', ex: 'くつ', exR: 'kutsu', exEn: 'shoes' },
  { h: 'け', k: 'ケ', r: 'ke', tip: 'K + e.', mn: 'A wooden keg on its side.', ex: 'けさ', exR: 'kesa', exEn: 'this morning' },
  { h: 'こ', k: 'コ', r: 'ko', tip: 'K + o.', mn: 'Two koi fish swimming.', ex: 'こえ', exR: 'koe', exEn: 'voice' },

  { h: 'さ', k: 'サ', r: 'sa', tip: 'S + a.', mn: 'A person sitting in a saddle.', ex: 'さくら', exR: 'sakura', exEn: 'cherry blossom' },
  { h: 'し', k: 'シ', r: 'shi', tip: 'Like "she".', mn: 'A shepherd\'s hook.', ex: 'しろ', exR: 'shiro', exEn: 'white / castle' },
  { h: 'す', k: 'ス', r: 'su', tip: 'S + u.', mn: 'A swing looping around.', ex: 'すし', exR: 'sushi', exEn: 'sushi' },
  { h: 'せ', k: 'セ', r: 'se', tip: 'S + e.', mn: 'A mouth saying something.', ex: 'せかい', exR: 'sekai', exEn: 'world' },
  { h: 'そ', k: 'ソ', r: 'so', tip: 'S + o.', mn: 'A sewing stitch zig-zag.', ex: 'そら', exR: 'sora', exEn: 'sky' },

  { h: 'た', k: 'タ', r: 'ta', tip: 'T + a.', mn: 'Looks like the letters "ta".', ex: 'たまご', exR: 'tamago', exEn: 'egg' },
  { h: 'ち', k: 'チ', r: 'chi', tip: 'Like "chee" in "cheese".', mn: 'A cheerleader\'s pom-pom.', ex: 'ちず', exR: 'chizu', exEn: 'map' },
  { h: 'つ', k: 'ツ', r: 'tsu', tip: 'Like "ts" in "cats" + u.', mn: 'A curling tsunami wave.', ex: 'つき', exR: 'tsuki', exEn: 'moon' },
  { h: 'て', k: 'テ', r: 'te', tip: 'T + e.', mn: 'A dog\'s wagging tail.', ex: 'てがみ', exR: 'tegami', exEn: 'letter' },
  { h: 'と', k: 'ト', r: 'to', tip: 'T + o.', mn: 'A toe with a thorn in it.', ex: 'とり', exR: 'tori', exEn: 'bird' },

  { h: 'な', k: 'ナ', r: 'na', tip: 'N + a.', mn: 'A knot tied in a rope.', ex: 'なつ', exR: 'natsu', exEn: 'summer' },
  { h: 'に', k: 'ニ', r: 'ni', tip: 'N + i.', mn: 'A needle and thread.', ex: 'にほん', exR: 'nihon', exEn: 'Japan' },
  { h: 'ぬ', k: 'ヌ', r: 'nu', tip: 'N + u.', mn: 'Swirling noodles.', ex: 'ぬの', exR: 'nuno', exEn: 'cloth' },
  { h: 'ね', k: 'ネ', r: 'ne', tip: 'N + e.', mn: 'A cat (neko) curled by a pole.', ex: 'ねこ', exR: 'neko', exEn: 'cat' },
  { h: 'の', k: 'ノ', r: 'no', tip: 'N + o.', mn: 'A "No" sign.', ex: 'のり', exR: 'nori', exEn: 'seaweed' },

  { h: 'は', k: 'ハ', r: 'ha', tip: 'H + a (pronounced "wa" as a particle).', mn: 'Looks like the letter "H" with a hat.', ex: 'はな', exR: 'hana', exEn: 'flower' },
  { h: 'ひ', k: 'ヒ', r: 'hi', tip: 'Like "he".', mn: 'A big smiling "hee-hee" mouth.', ex: 'ひと', exR: 'hito', exEn: 'person' },
  { h: 'ふ', k: 'フ', r: 'fu', tip: 'Soft "f/h" blowing air.', mn: 'Mount Fuji.', ex: 'ふゆ', exR: 'fuyu', exEn: 'winter' },
  { h: 'へ', k: 'ヘ', r: 'he', tip: 'H + e (pronounced "e" as a particle).', mn: 'A mountain peak.', ex: 'へや', exR: 'heya', exEn: 'room' },
  { h: 'ほ', k: 'ホ', r: 'ho', tip: 'H + o.', mn: 'A house with a chimney.', ex: 'ほん', exR: 'hon', exEn: 'book' },

  { h: 'ま', k: 'マ', r: 'ma', tip: 'M + a.', mn: 'A mast with two sails.', ex: 'まち', exR: 'machi', exEn: 'town' },
  { h: 'み', k: 'ミ', r: 'mi', tip: 'M + i.', mn: 'Looks like a fancy number 21.', ex: 'みず', exR: 'mizu', exEn: 'water' },
  { h: 'む', k: 'ム', r: 'mu', tip: 'M + u.', mn: 'A cow saying "moo".', ex: 'むし', exR: 'mushi', exEn: 'insect' },
  { h: 'め', k: 'メ', r: 'me', tip: 'M + e.', mn: 'A swirling eye (me).', ex: 'め', exR: 'me', exEn: 'eye' },
  { h: 'も', k: 'モ', r: 'mo', tip: 'M + o.', mn: 'A fishing hook catching more fish.', ex: 'もり', exR: 'mori', exEn: 'forest' },

  { h: 'や', k: 'ヤ', r: 'ya', tip: 'Y + a.', mn: 'A yak\'s horns.', ex: 'やま', exR: 'yama', exEn: 'mountain' },
  null,
  { h: 'ゆ', k: 'ユ', r: 'yu', tip: 'Like "you".', mn: 'A U-turn sign.', ex: 'ゆき', exR: 'yuki', exEn: 'snow' },
  null,
  { h: 'よ', k: 'ヨ', r: 'yo', tip: 'Y + o.', mn: 'A yo-yo hanging down.', ex: 'よる', exR: 'yoru', exEn: 'night' },

  { h: 'ら', k: 'ラ', r: 'ra', tip: 'Soft tap R/L + a.', mn: 'A rabbit sitting up.', ex: 'らいねん', exR: 'rainen', exEn: 'next year' },
  { h: 'り', k: 'リ', r: 'ri', tip: 'Soft tap R/L + i.', mn: 'Two reeds growing.', ex: 'りんご', exR: 'ringo', exEn: 'apple' },
  { h: 'る', k: 'ル', r: 'ru', tip: 'Soft tap R/L + u.', mn: 'A loop-the-loop route.', ex: 'るす', exR: 'rusu', exEn: 'away from home' },
  { h: 'れ', k: 'レ', r: 're', tip: 'Soft tap R/L + e.', mn: 'A reindeer\'s antlers.', ex: 'れきし', exR: 'rekishi', exEn: 'history' },
  { h: 'ろ', k: 'ロ', r: 'ro', tip: 'Soft tap R/L + o.', mn: 'A winding road.', ex: 'ろく', exR: 'roku', exEn: 'six' },

  { h: 'わ', k: 'ワ', r: 'wa', tip: 'W + a.', mn: 'A wasp flying in a circle.', ex: 'わたし', exR: 'watashi', exEn: 'I / me' },
  null,
  null,
  null,
  { h: 'を', k: 'ヲ', r: 'wo', tip: 'Usually pronounced "o" (object particle).', mn: 'A person leaping over a hurdle.', ex: 'ほんをよむ', exR: 'hon o yomu', exEn: 'read a book' },

  { h: 'ん', k: 'ン', r: 'n', tip: 'Syllabic "n" (or "m" before b/p/m).', mn: 'Looks just like a cursive "n".', ex: 'にほん', exR: 'nihon', exEn: 'Japan' },
  null, null, null, null
];

const KANA_DAKUTEN = [
  { h: 'が', k: 'ガ', r: 'ga', tip: 'Hard G + a.', mn: 'Ka + dakuten (゛) voices K to G.', ex: 'がっこう', exR: 'gakkō', exEn: 'school' },
  { h: 'ぎ', k: 'ギ', r: 'gi', tip: 'Hard G + i.', mn: 'Ki + dakuten.', ex: 'ぎんこう', exR: 'ginkō', exEn: 'bank' },
  { h: 'ぐ', k: 'グ', r: 'gu', tip: 'Hard G + u.', mn: 'Ku + dakuten.', ex: 'ぐあい', exR: 'guai', exEn: 'condition' },
  { h: 'げ', k: 'ゲ', r: 'ge', tip: 'Hard G + e.', mn: 'Ke + dakuten.', ex: 'げんき', exR: 'genki', exEn: 'healthy / energetic' },
  { h: 'ご', k: 'ゴ', r: 'go', tip: 'Hard G + o.', mn: 'Ko + dakuten.', ex: 'ごはん', exR: 'gohan', exEn: 'rice / meal' },

  { h: 'ざ', k: 'ザ', r: 'za', tip: 'Z + a.', mn: 'Sa + dakuten.', ex: 'ざっし', exR: 'zasshi', exEn: 'magazine' },
  { h: 'じ', k: 'ジ', r: 'ji', tip: 'Like "jee" in "jeep".', mn: 'Shi + dakuten.', ex: 'じかん', exR: 'jikan', exEn: 'time' },
  { h: 'ず', k: 'ズ', r: 'zu', tip: 'Z + u.', mn: 'Su + dakuten.', ex: 'ちず', exR: 'chizu', exEn: 'map' },
  { h: 'ぜ', k: 'ゼ', r: 'ze', tip: 'Z + e.', mn: 'Se + dakuten.', ex: 'ぜんぶ', exR: 'zenbu', exEn: 'all / everything' },
  { h: 'ぞ', k: 'ゾ', r: 'zo', tip: 'Z + o.', mn: 'So + dakuten.', ex: 'ぞう', exR: 'zō', exEn: 'elephant' },

  { h: 'だ', k: 'ダ', r: 'da', tip: 'D + a.', mn: 'Ta + dakuten.', ex: 'だいがく', exR: 'daigaku', exEn: 'university' },
  { h: 'ぢ', k: 'ヂ', r: 'ji', tip: 'Pronounced like "ji" (rare).', mn: 'Chi + dakuten.', ex: 'はなぢ', exR: 'hanaji', exEn: 'nosebleed' },
  { h: 'づ', k: 'ヅ', r: 'zu', tip: 'Pronounced like "zu" (rare).', mn: 'Tsu + dakuten.', ex: 'つづく', exR: 'tsuzuku', exEn: 'to continue' },
  { h: 'で', k: 'デ', r: 'de', tip: 'D + e.', mn: 'Te + dakuten.', ex: 'でんわ', exR: 'denwa', exEn: 'telephone' },
  { h: 'ど', k: 'ド', r: 'do', tip: 'D + o.', mn: 'To + dakuten.', ex: 'どこ', exR: 'doko', exEn: 'where' },

  { h: 'ば', k: 'バ', r: 'ba', tip: 'B + a.', mn: 'Ha + dakuten.', ex: 'ばしょ', exR: 'basho', exEn: 'place' },
  { h: 'び', k: 'ビ', r: 'bi', tip: 'B + i.', mn: 'Hi + dakuten.', ex: 'びょういん', exR: 'byōin', exEn: 'hospital' },
  { h: 'ぶ', k: 'ブ', r: 'bu', tip: 'B + u.', mn: 'Fu + dakuten.', ex: 'ぶた', exR: 'buta', exEn: 'pig' },
  { h: 'べ', k: 'ベ', r: 'be', tip: 'B + e.', mn: 'He + dakuten.', ex: 'べんきょう', exR: 'benkyō', exEn: 'study' },
  { h: 'ぼ', k: 'ボ', r: 'bo', tip: 'B + o.', mn: 'Ho + dakuten.', ex: 'ぼうし', exR: 'bōshi', exEn: 'hat' },

  { h: 'ぱ', k: 'パ', r: 'pa', tip: 'P + a.', mn: 'Ha + handakuten (゜).', ex: 'パン', exR: 'pan', exEn: 'bread' },
  { h: 'ぴ', k: 'ピ', r: 'pi', tip: 'P + i.', mn: 'Hi + handakuten.', ex: 'ぴかぴか', exR: 'pikapika', exEn: 'sparkling' },
  { h: 'ぷ', k: 'プ', r: 'pu', tip: 'P + u.', mn: 'Fu + handakuten.', ex: 'てんぷら', exR: 'tenpura', exEn: 'tempura' },
  { h: 'ぺ', k: 'ペ', r: 'pe', tip: 'P + e.', mn: 'He + handakuten.', ex: 'ペン', exR: 'pen', exEn: 'pen' },
  { h: 'ぽ', k: 'ポ', r: 'po', tip: 'P + o.', mn: 'Ho + handakuten.', ex: 'さんぽ', exR: 'sanpo', exEn: 'stroll / walk' }
];

const VOCAB = [
  { id: 'v1', cat: 'greetings', jp: 'おはようございます', reading: 'おはようございます', romaji: 'ohayō gozaimasu', en: 'Good morning (polite)', exJp: '先生、おはようございます。', exEn: 'Good morning, teacher.' },
  { id: 'v2', cat: 'greetings', jp: 'こんにちは', reading: 'こんにちは', romaji: 'konnichiwa', en: 'Hello / Good afternoon', exJp: 'こんにちは、お元気ですか。', exEn: 'Hello, how are you?' },
  { id: 'v3', cat: 'greetings', jp: 'こんばんは', reading: 'こんばんは', romaji: 'konbanwa', en: 'Good evening', exJp: 'こんばんは、星がきれいですね。', exEn: 'Good evening, the stars are pretty.' },
  { id: 'v4', cat: 'greetings', jp: 'ありがとうございます', reading: 'ありがとうございます', romaji: 'arigatō gozaimasu', en: 'Thank you very much', exJp: 'いつもありがとうございます。', exEn: 'Thank you as always.' },
  { id: 'v5', cat: 'greetings', jp: 'すみません', reading: 'すみません', romaji: 'sumimasen', en: 'Excuse me / I\'m sorry', exJp: 'すみません、駅はどこですか。', exEn: 'Excuse me, where is the station?' },
  { id: 'v6', cat: 'greetings', jp: 'お願いします', reading: 'おねがいします', romaji: 'onegai shimasu', en: 'Please (requesting)', exJp: 'お水をお願いします。', exEn: 'Water, please.' },
  { id: 'v7', cat: 'greetings', jp: 'さようなら', reading: 'さようなら', romaji: 'sayōnara', en: 'Goodbye', exJp: 'また明日、さようなら。', exEn: 'See you tomorrow, goodbye.' },

  { id: 'v8', cat: 'numbers', jp: '一 / 二 / 三', reading: 'いち / に / さん', romaji: 'ichi / ni / san', en: 'One / Two / Three', exJp: 'りんごを三つください。', exEn: 'Please give me three apples.' },
  { id: 'v9', cat: 'numbers', jp: '今日', reading: 'きょう', romaji: 'kyō', en: 'Today', exJp: '今日はいい天気ですね。', exEn: 'Today is nice weather, isn\'t it?' },
  { id: 'v10', cat: 'numbers', jp: '明日', reading: 'あした', romaji: 'ashita', en: 'Tomorrow', exJp: '明日は仕事があります。', exEn: 'I have work tomorrow.' },
  { id: 'v11', cat: 'numbers', jp: '昨日', reading: 'きのう', romaji: 'kinō', en: 'Yesterday', exJp: '昨日、映画を見ました。', exEn: 'I watched a movie yesterday.' },
  { id: 'v12', cat: 'numbers', jp: '時間', reading: 'じかん', romaji: 'jikan', en: 'Time / Hour', exJp: '今、時間がありますか。', exEn: 'Do you have time right now?' },
  { id: 'v13', cat: 'numbers', jp: '今', reading: 'いま', romaji: 'ima', en: 'Now', exJp: '今、何時ですか。', exEn: 'What time is it now?' },

  { id: 'v14', cat: 'food', jp: '水', reading: 'みず', romaji: 'mizu', en: 'Water', exJp: '冷たい水を飲みます。', exEn: 'I drink cold water.' },
  { id: 'v15', cat: 'food', jp: 'お茶', reading: 'おちゃ', romaji: 'ocha', en: 'Green tea / Tea', exJp: '温かいお茶はいかがですか。', exEn: 'Would you like some hot tea?' },
  { id: 'v16', cat: 'food', jp: 'ご飯', reading: 'ごはん', romaji: 'gohan', en: 'Rice / Meal', exJp: '朝ご飯を食べましたか。', exEn: 'Did you eat breakfast?' },
  { id: 'v17', cat: 'food', jp: '美味しい', reading: 'おいしい', romaji: 'oishii', en: 'Delicious', exJp: 'このラーメンはとても美味しいです。', exEn: 'This ramen is very delicious.' },
  { id: 'v18', cat: 'food', jp: 'コーヒー', reading: 'コーヒー', romaji: 'kōhī', en: 'Coffee', exJp: '毎朝コーヒーを飲みます。', exEn: 'I drink coffee every morning.' },
  { id: 'v19', cat: 'food', jp: '魚', reading: 'さかな', romaji: 'sakana', en: 'Fish', exJp: '日本の魚は新鮮です。', exEn: 'Japanese fish is fresh.' },

  { id: 'v20', cat: 'travel', jp: '駅', reading: 'えき', romaji: 'eki', en: 'Train station', exJp: '東京駅で降ります。', exEn: 'I get off at Tokyo Station.' },
  { id: 'v21', cat: 'travel', jp: '電車', reading: 'でんしゃ', romaji: 'densha', en: 'Train', exJp: '電車で会社に行きます。', exEn: 'I go to the office by train.' },
  { id: 'v22', cat: 'travel', jp: '空港', reading: 'くうこう', romaji: 'kūkō', en: 'Airport', exJp: '空港までバスで行きます。', exEn: 'I go to the airport by bus.' },
  { id: 'v23', cat: 'travel', jp: '右 / 左', reading: 'みぎ / ひだり', romaji: 'migi / hidari', en: 'Right / Left', exJp: '次の角を右に曲がってください。', exEn: 'Please turn right at the next corner.' },
  { id: 'v24', cat: 'travel', jp: 'ホテル', reading: 'ホテル', romaji: 'hoteru', en: 'Hotel', exJp: 'ホテルの予約をしました。', exEn: 'I made a hotel reservation.' },
  { id: 'v25', cat: 'travel', jp: '地図', reading: 'ちず', romaji: 'chizu', en: 'Map', exJp: '地図を見ながら歩きます。', exEn: 'I walk while looking at the map.' },

  { id: 'v26', cat: 'verbs', jp: '食べる', reading: 'たべる', romaji: 'taberu', en: 'To eat', exJp: '野菜をたくさん食べます。', exEn: 'I eat a lot of vegetables.' },
  { id: 'v27', cat: 'verbs', jp: '飲む', reading: 'のむ', romaji: 'nomu', en: 'To drink', exJp: '牛乳を飲みましょう。', exEn: 'Let\'s drink milk.' },
  { id: 'v28', cat: 'verbs', jp: '行く', reading: 'いく', romaji: 'iku', en: 'To go', exJp: '週末に京都へ行きます。', exEn: 'I am going to Kyoto on the weekend.' },
  { id: 'v29', cat: 'verbs', jp: '見る', reading: 'みる', romaji: 'miru', en: 'To see / watch', exJp: '日本のアニメを見ます。', exEn: 'I watch Japanese anime.' },
  { id: 'v30', cat: 'verbs', jp: '聞く', reading: 'きく', romaji: 'kiku', en: 'To listen / ask', exJp: '音楽を聞くのが好きです。', exEn: 'I like listening to music.' },
  { id: 'v31', cat: 'verbs', jp: '話す', reading: 'はなす', romaji: 'hanasu', en: 'To speak / talk', exJp: '日本語を少しずつ話します。', exEn: 'I speak Japanese little by little.' },
  { id: 'v32', cat: 'verbs', jp: '勉強する', reading: 'べんきょうする', romaji: 'benkyō suru', en: 'To study', exJp: '毎日日本語を勉強しています。', exEn: 'I study Japanese every day.' }
];

const GRAMMAR = [
  { pat: 'は (wa)', title: 'Topic Marker', desc: 'Marks the main topic of the sentence ("As for X...").', exJp: 'わたしは学生です。', exEn: 'I am a student.' },
  { pat: 'を (o)', title: 'Direct Object Marker', desc: 'Marks the noun receiving the action of a verb.', exJp: 'りんごを食べます。', exEn: 'I eat an apple.' },
  { pat: 'に (ni)', title: 'Time / Destination / Location', desc: 'Marks specific times, destinations, or where something exists.', exJp: '七時に起きます。', exEn: 'I wake up at 7 o\'clock.' },
  { pat: 'で (de)', title: 'Action Location / Means', desc: 'Marks where an action takes place or the tool/transport used.', exJp: '図書館で勉強します。', exEn: 'I study at the library.' },
  { pat: 'も (mo)', title: 'Also / Too', desc: 'Replaces は/が/を to mean "also" or "too".', exJp: 'わたしも日本人です。', exEn: 'I am also Japanese.' },
  { pat: '〜たいです', title: 'Want to do 〜', desc: 'Attach to the verb stem (masu-form minus ます) to express desire.', exJp: '日本へ行きたいです。', exEn: 'I want to go to Japan.' },
  { pat: '〜てください', title: 'Please do 〜', desc: 'Polite request form using the te-form of a verb.', exJp: 'ゆっくり話してください。', exEn: 'Please speak slowly.' }
];
