/* Chessium Deterministic Per-Bot Move Dialogue Engine (Zero-Gemini Local Persona Bank) */
window.CHESSIUM_BOT_CHAT = (() => {
  const PIECE_NAMES = {
    en: { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" },
    ar: { p: "بيدق", n: "حصان", b: "فيل", r: "قلعة", q: "وزير", k: "ملك" }
  };

  function resolveBotKey(bot) {
    if (!bot) return "omar";
    if (/magnus/i.test(bot.n || "") && (bot.blindfold || /blindfold/i.test(bot.n || ""))) return "magnus_blind";
    if (bot.blindfold || /blindfold/i.test(bot.n || "")) return "hikaru_blind";
    if (bot.opening === "alien" || /witty|alien/i.test(bot.n || "")) return "alien";
    const name = String(bot.n || "").trim().toLowerCase();
    if (name.startsWith("omar")) return "omar";
    if (name.startsWith("lina")) return "lina";
    if (name.startsWith("jules")) return "jules";
    if (name.startsWith("mei")) return "mei";
    if (/andrea/.test(name)) return "andrea";
    if (/achraf/.test(name)) return "achraf";
    if (/alexandra/.test(name)) return "alexandra";
    if (name.startsWith("viktor")) return "viktor";
    if (/gotham|levy|rozman/.test(name)) return "gotham";
    if (/hikaru|nakamura|chikaru/.test(name)) return "hikaru";
    if (/mikhail|tal\b/.test(name)) return "tal";
    if (/sindarov|javokhir/.test(name)) return "sindarov";
    if (/bobby|fischer/.test(name)) return "fischer";
    if (/garry|kasparov/.test(name)) return "kasparov";
    if (/magnus|carlsen/.test(name)) return "magnus";
    if (name.startsWith("stockfish")) return "stockfish";
    return "omar";
  }

  function shouldHidePlayerSelfBar(mode) {
    return mode !== "online";
  }

  function hashMoveSeed(san = "", ply = 0, category = "") {
    const str = `${san}|${ply}|${category}`;
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function fmt(tpl, vars) {
    return String(tpl || "")
      .replace(/\{san\}/g, vars.san || "")
      .replace(/\{to\}/g, vars.to || "")
      .replace(/\{from\}/g, vars.from || "")
      .replace(/\{cap\}/g, vars.cap || "");
  }

  // Bilingual dialogue banks for every bot in DATA.BOTS.
  // Categories: start, opening, castle, check, promotion, captureHigh, captureMinor,
  // piece_p, piece_n, piece_b, piece_r, piece_q, piece_k, evalWinning, evalLosing, win, loss, draw
  const BANKS = {
    omar: {
      en: {
        start: [
          "Hey! I'm Omar — still learning chess, let's have a fun game!",
          "Ready to play! Don't go too hard on me, okay?"
        ],
        opening: [
          "I saw {san} in a beginner video — let's try it!",
          "Developing pieces with {san}! That's the golden rule, right?"
        ],
        castle: [
          "{san}! Time to tuck my king somewhere cozy.",
          "Castling with {san} so my king stays safe!"
        ],
        check: [
          "Ooh, {san} is check! Did I actually spot a tactic?",
          "Check with {san}! Watch your king!"
        ],
        promotion: [
          "{san}! My little pawn finally grew up!",
          "Promotion on {to} with {san} — let's go!"
        ],
        captureHigh: [
          "Whoa, {san}! I actually caught your {cap}!",
          "Wait, was that {cap} free? {san}!"
        ],
        captureMinor: [
          "Trading with {san}! One {cap} off the board.",
          "Got your {cap} on {to} with {san}!"
        ],
        piece_p: [
          "Pushing my pawn with {san} — slow and steady!",
          "Let's grab a tiny bit of space with {san}."
        ],
        piece_n: [
          "Hopping my knight to {to} with {san}!",
          "Knights are tricky — {san}!"
        ],
        piece_b: [
          "Sliding my bishop on the diagonal: {san}.",
          "Sniping toward {to} with {san}!"
        ],
        piece_r: [
          "Bringing the rook into action with {san}!",
          "Rook lift {san} — hope that square is safe!"
        ],
        piece_q: [
          "Sending the queen to {to} with {san}!",
          "Here comes the queen: {san}!"
        ],
        piece_k: [
          "Stepping the king safely to {to}: {san}.",
          "Just moving my king with {san}."
        ],
        evalWinning: [
          "Wait... am I actually ahead after {san}?!",
          "{san}! Everything is working out today!"
        ],
        evalLosing: [
          "Uh oh... {san} might be my last trick!",
          "You're squeezing me hard! Let me try {san}."
        ],
        win: [
          "Wait, I won?! What a wild game, thank you!",
          "GG! That was the best game I've ever played!"
        ],
        loss: [
          "Haha, you got me! Taught me a great lesson — GG!",
          "Well played! Next time I'll watch out for that tactic."
        ],
        draw: [
          "A draw! Honestly, I'll happily shake hands on that!",
          "Even battle — good game!"
        ]
      },
      ar: {
        start: [
          "أهلاً! أنا عمر، ما زلت أتعلّم الشطرنج… لنلعب مباراة ممتعة!",
          "جاهز للّعب! لا تقسُ عليّ كثيراً في البداية!"
        ],
        opening: [
          "رأيت نقلة {san} في درس للمبتدئين… لنجرّبها!",
          "نشر القطع مع {san}! هذه هي القاعدة الأولى، أليس كذلك؟"
        ],
        castle: [
          "{san}! حان وقت إخفاء الملك في مكان آمن.",
          "تبييت سريع بـ {san} لحماية الملك!"
        ],
        check: [
          "أوه! {san} كش ملك! هل وجدتُ تكتيكاً حقيقياً؟",
          "كش عبر {san}! انتبه لملكك!"
        ],
        promotion: [
          "{san}! أخيراً وصل البيدق وترقّى!",
          "ترقية رائعة في {to} عبر {san}!"
        ],
        captureHigh: [
          "يا سلام! {san} التقطتُ {cap} الخاص بك!",
          "هل كان هذا الـ {cap} مكشوفاً؟ {san}!"
        ],
        captureMinor: [
          "تكسير بـ {san}! {cap} خارج الرقعة.",
          "التقطتُ {cap} في {to} بنقلة {san}!"
        ],
        piece_p: [
          "تقديم البيدق بـ {san}… خطوة خطوة!",
          "نكسب مساحة بسيطة عبر {san}."
        ],
        piece_n: [
          "قفزة حصان نحو {to} بـ {san}!",
          "الأحصنة مخادعة دائماً: {san}!"
        ],
        piece_b: [
          "توجيه الفيل على الوتر بـ {san}.",
          "تصويب نحو {to} بنقلة {san}!"
        ],
        piece_r: [
          "إدخال القلعة للعب بنقلة {san}!",
          "تحريك القلعة {san}… أتمنى أن يكون {to} آمناً!"
        ],
        piece_q: [
          "إرسال الوزير إلى {to} عبر {san}!",
          "الوزير يدخل المعركة: {san}!"
        ],
        piece_k: [
          "خطوة هادئة بالملك إلى {to}: {san}.",
          "أحرّك الملك بأمان مع {san}."
        ],
        evalWinning: [
          "مهلاً… هل أنا متقدم فعلاً بعد {san}؟!",
          "{san}! كل شيء يسير بشكل رائع اليوم!"
        ],
        evalLosing: [
          "أوه… قد تكون {san} آخر حيلة لدي!",
          "ضغطك قوي جداً! سأحاول بـ {san}."
        ],
        win: [
          "فزتُ حقاً؟! مباراة مجنونة، شكراً لك!",
          "مباراة رائعة! هذه أفضل جولة لعبتها!"
        ],
        loss: [
          "أحسنت! هزمتني بمهارة وتعلّمتُ منك كثيراً!",
          "لعب جميل! في المرة القادمة سأنتبه لهذا الفخ."
        ],
        draw: [
          "تعادل! بصراحة هذه نتيجة يسعدني قبولها!",
          "مواجهة متكافئة وممتعة!"
        ]
      }
    },

    lina: {
      en: {
        start: [
          "Hi! I'm Lina — keep an eye on your tactics, I'm practicing combinations!",
          "Good luck! Let's play a crisp, thoughtful game."
        ],
        opening: [
          "{san} keeps my pieces active right from the start.",
          "Building a solid opening setup with {san}."
        ],
        castle: [
          "King tucked safely with {san}. Now the real fight begins!",
          "{san} — safety first, attack second."
        ],
        check: [
          "Check with {san}! Let's see how you defend.",
          "{san}! Keep your king on its toes."
        ],
        promotion: [
          "Promotion via {san}! Patience pays off.",
          "{san} brings fresh firepower onto {to}!"
        ],
        captureHigh: [
          "Spotted the tactical win on {to}: {san}!",
          "{san} removes your {cap} — that shifts the balance!"
        ],
        captureMinor: [
          "Clean capture with {san} on {to}.",
          "Removing that {cap} with {san} opens new lines."
        ],
        piece_p: [
          "Supporting the structure with {san}.",
          "Pawn push {san} clamps down on {to}."
        ],
        piece_n: [
          "Centralizing the knight to {to}: {san}.",
          "Knight maneuver {san} opens fresh squares."
        ],
        piece_b: [
          "Putting the bishop on an active line: {san}.",
          "{san} eyes key squares through {to}."
        ],
        piece_r: [
          "Lining up the rook with {san}.",
          "Activating the rook on {to}: {san}."
        ],
        piece_q: [
          "Bringing the queen into play with {san}.",
          "{san} adds pressure around {to}."
        ],
        piece_k: [
          "Quiet king improvement: {san}.",
          "Stepping to {to} with {san}."
        ],
        evalWinning: [
          "My pieces are flowing smoothly after {san}!",
          "{san} keeps the tactical pressure high."
        ],
        evalLosing: [
          "Sharp play from you! Trying to stay resourceful with {san}.",
          "Tough position — {san} holds the line for now."
        ],
        win: [
          "Checkmate! Those tactical drills are paying off — GG!",
          "Victory! Thanks for a great tactical battle."
        ],
        loss: [
          "Nice finish! You outcalculated me cleanly — well played!",
          "GG! I need to review that middlegame turn."
        ],
        draw: [
          "A fair draw! Both sides fought cleanly.",
          "Honors even — great match!"
        ]
      },
      ar: {
        start: [
          "مرحباً! أنا لينا… راقب التكتيكات جيداً، فأنا أتدرب على التوليفات!",
          "بالتوفيق! لنخض مباراة ذكية ومنظمة."
        ],
        opening: [
          "نقلة {san} تُبقي قطعي نشطة منذ البداية.",
          "بناء افتتاح متماسك عبر {san}."
        ],
        castle: [
          "تأمين الملك عبر {san}، والآن تبدأ المعركة الحقيقية!",
          "{san}… الأمان أولاً ثم الهجوم."
        ],
        check: [
          "كش ملك بـ {san}! لنرَ خطة دفاعك.",
          "{san}! انتبه لمسار ملكك."
        ],
        promotion: [
          "ترقية عبر {san}! الصبر يؤتي ثماره دائماً.",
          "{san} تضيف قوة هجومية كبيرة في {to}!"
        ],
        captureHigh: [
          "اقتناص تكتيكي في {to}: {san}!",
          "{san} تُبعد {cap} وتُغيّر موازين اللعب!"
        ],
        captureMinor: [
          "أكل نظيف بنقلة {san} في {to}.",
          "إزالة {cap} بـ {san} تفتح خطوطاً جديدة."
        ],
        piece_p: [
          "دعم هيكل البيادق بنقلة {san}.",
          "دفع البيدق {san} يثبت السيطرة على {to}."
        ],
        piece_n: [
          "توجيه الحصان نحو الوسط عند {to}: {san}.",
          "مناورة الحصان {san} تفتح خيارات جديدة."
        ],
        piece_b: [
          "وضع الفيل على وتر نشط: {san}.",
          "{san} تراقب مربعات مهمة عبر {to}."
        ],
        piece_r: [
          "تجهيز القلعة على الخط المفتوح: {san}.",
          "تفعيل القلعة في {to} عبر {san}."
        ],
        piece_q: [
          "توظيف الوزير بنقلة {san}.",
          "{san} تزيد الضغط حول {to}."
        ],
        piece_k: [
          "تحسين هادئ لموقع الملك: {san}.",
          "انتقال الملك إلى {to} بـ {san}."
        ],
        evalWinning: [
          "قطعي تتناغم بسلاسة بعد {san}!",
          "{san} تحافظ على الضغط التكتيكي العالي."
        ],
        evalLosing: [
          "لعب قوي منك! سأدافع بذكاء عبر {san}.",
          "موقف صعب… {san} تحاول الصمود."
        ],
        win: [
          "فوز جميل! تدريبات التكتيك أثمرت اليوم!",
          "شكراً على هذه المواجهة الذكية، حظاً أوفر!"
        ],
        loss: [
          "نهاية موفقة منك! تفوقتَ في الحسابات، أحسنت!",
          "مباراة ممتعة! سأراجع لحظة الوسط لاحقاً."
        ],
        draw: [
          "تعادل عادل بعد معركة نظيفة!",
          "نتيجة متكافئة… أحسنت اللعب!"
        ]
      }
    },

    jules: {
      en: {
        start: [
          "Bonjour, mon ami! I'm Jules — let's paint a masterpiece on the board!",
          "Enchanté! Ready for a stylish French-cafe battle, mon ami?"
        ],
        opening: [
          "Très bien! {san} brings classic elegance to the opening.",
          "Voilà — {san}! Calm, artistic development, mon ami."
        ],
        castle: [
          "Magnifique! {san} gives the king a quiet château.",
          "{san} — safety with style, c'est parfait!"
        ],
        check: [
          "Échec! {san} — attention, mon ami!",
          "Voilà! Check with {san}!"
        ],
        promotion: [
          "Incroyable! {san} crowns a new royal piece on {to}!",
          "Magnifique! Promotion with {san}!"
        ],
        captureHigh: [
          "Oh là là! {san} claims your {cap} — pardon, mon ami!",
          "Quel coup! {san} takes the {cap} on {to}!"
        ],
        captureMinor: [
          "Bien joué! Removing that {cap} with {san}.",
          "Merci! {san} clears {to} cleanly."
        ],
        piece_p: [
          "Un petit pas — advancing smoothly with {san}.",
          "Voilà! {san} shapes the pawn harmony."
        ],
        piece_n: [
          "Hop, hop! Knight to {to} with {san} — très chic!",
          "Saut de cheval! {san} dances toward {to}."
        ],
        piece_b: [
          "Le fou glides along the diagonal: {san}!",
          "Magnifique geometry with {san}."
        ],
        piece_r: [
          "La tour joins the salon: {san}!",
          "Voilà! Rook aligned via {san}."
        ],
        piece_q: [
          "La dame enters with grace: {san}!",
          "Attention! The queen steps to {to} with {san}."
        ],
        piece_k: [
          "Un pas tranquille — {san} keeps le roi poised.",
          "Doucement… king moves to {to} with {san}."
        ],
        evalWinning: [
          "C'est magnifique! {san} keeps the wind in our sails, mon ami!",
          "Très bien! After {san}, the position sings!"
        ],
        evalLosing: [
          "Sacré bleu! You press hard — {san} is my artistic defense, c'est la vie!",
          "Mon Dieu, tough spot! Let's try {san} and hope for magic."
        ],
        win: [
          "Victoire! Magnifique game, merci beaucoup, mon ami!",
          "Voilà! What a symphony — au revoir!"
        ],
        loss: [
          "Chapeau! Well played, mon ami — c'est la vie!",
          "Magnifique finish from you! Merci for a wonderful game."
        ],
        draw: [
          "Égalité! A balanced masterpiece — merci, mon ami!",
          "C'est la vie! Half a point each, très bien!"
        ]
      },
      ar: {
        start: [
          "Bonjour، mon ami! أنا جول، لنرسم لوحة شطرنج أنيقة معاً!",
          "أهلاً بك! مستعد لمواجهة بطابع المقاهي الباريسية؟ Très bien!"
        ],
        opening: [
          "Très bien! نقلة {san} تمنح الافتتاح أناقة كلاسيكية.",
          "Voilà! خطوة هادئة ومتزنة بـ {san}، mon ami."
        ],
        castle: [
          "Magnifique! نقلة {san} تُؤمّن الملك في قصره!",
          "{san}… أناقة وأمان في آنٍ واحد، C'est parfait!"
        ],
        check: [
          "Échec! كش ملك بـ {san} — Attention، mon ami!",
          "Voilà! كش خاطف عبر {san}!"
        ],
        promotion: [
          "Incroyable! ترقية رائعة بـ {san} في {to}!",
          "Magnifique! بيدق يتوّج عبر {san}!"
        ],
        captureHigh: [
          "Oh là là! {san} تلتقط {cap} الخاص بك — Pardon، mon ami!",
          "Quel coup! ضربة أنيقة تأخذ {cap} في {to} بـ {san}!"
        ],
        captureMinor: [
          "Bien joué! أكل هادئ لـ {cap} عبر {san}.",
          "Merci! نقلة {san} تُنظّف مربع {to}."
        ],
        piece_p: [
          "خطوة مدروسة بالبيدق: {san} — Très bien!",
          "Voilà! {san} ترسم تناسق البيادق."
        ],
        piece_n: [
          "قفزة أنيقة بالحصان إلى {to}: {san} — Très chic!",
          "المناورة الفرنسية بالحصان عبر {san}!"
        ],
        piece_b: [
          "الفيل ينساب على الوتر بـ {san} — Magnifique!",
          "هندسة قطرية جميلة بنقلة {san}!"
        ],
        piece_r: [
          "القلعة تنضم للمسرح عبر {san} — Voilà!",
          "ترتيب القلعة في {to} بـ {san}."
        ],
        piece_q: [
          "الوزير يدخل بكل رقي: {san} — Attention!",
          "Mon ami، الوزير يراقب {to} عبر {san}!"
        ],
        piece_k: [
          "خطوة ملكية هادئة إلى {to}: {san}.",
          "Doucement… الملك يتحرك بأمان عبر {san}."
        ],
        evalWinning: [
          "C'est magnifique! {san} تمنحنا أفضلية رائعة، mon ami!",
          "Très bien! الموقف يبدو كسمفونية بعد {san}!"
        ],
        evalLosing: [
          "Sacré bleu! ضغطك كبير… سأدافع بـ {san}، C'est la vie!",
          "Oh là là! موقف دقيق جداً، لنجرّب {san}."
        ],
        win: [
          "Victoire! مباراة جميلة يا mon ami، Merci beaucoup!",
          "Voilà! انتهت المعزوفة بفوزي، Au revoir!"
        ],
        loss: [
          "Chapeau! أرفع لك القبعة يا mon ami — C'est la vie!",
          "Bien joué! لعبتَ بذكاء، Merci على هذه الجولة!"
        ],
        draw: [
          "تعادل أنيق! لوحة متوازنة — Merci، mon ami!",
          "C'est la vie! نصف نقطة لكلينا، Très bien!"
        ]
      }
    },

    mei: {
      en: {
        start: [
          "你好 (Nǐ hǎo)! I'm Mei — let's enjoy a calm, focused game. 加油!",
          "你好! Focus on harmony and structure — 好棋 awaits!"
        ],
        opening: [
          "不错! {san} builds clean central harmony.",
          "好棋! Opening patiently with {san}."
        ],
        castle: [
          "稳健! {san} shelters the king — balance first!",
          "{san} — a calm fortress, 不错!"
        ],
        check: [
          "将军! Check with {san} — 小心!",
          "小心! {san} targets your king directly!"
        ],
        promotion: [
          "太棒了! Pawn transforms on {to}: {san}!",
          "厉害! {san} completes the long march!"
        ],
        captureHigh: [
          "太棒了! {san} captures your {cap} cleanly!",
          "好棋! Precision capture on {to}: {san}."
        ],
        captureMinor: [
          "不错! Taking that {cap} with {san}.",
          "吃子! {san} simplifies toward {to}."
        ],
        piece_p: [
          "稳扎稳打 — advancing the pawn with {san}.",
          "不错! {san} controls {to} patiently."
        ],
        piece_n: [
          "好马! Knight hops to {to} via {san}.",
          "小心 — the knight eyes new outposts with {san}."
        ],
        piece_b: [
          "长斜线! Bishop sweeps through {san}.",
          "不错! {san} connects the diagonals calmly."
        ],
        piece_r: [
          "车! Rook takes command via {san}.",
          "好棋! Aligning the rook on {to}: {san}."
        ],
        piece_q: [
          "小心! Queen glides to {to} with {san}.",
          "厉害! {san} brings quiet pressure."
        ],
        piece_k: [
          "冷静 — king steps gracefully to {to}: {san}.",
          "不错! Securing the king with {san}."
        ],
        evalWinning: [
          "厉害! The position flows smoothly after {san} — 加油!",
          "太棒了! {san} keeps the harmony firmly on my side."
        ],
        evalLosing: [
          "好棋 from you! Still fighting calmly with {san} — 加油!",
          "哎呀! Tough test — {san} searches for balance."
        ],
        win: [
          "太棒了! Harmony prevailed — 谢谢 for the match!",
          "厉害! Good game and steady focus — 再见!"
        ],
        loss: [
          "好棋! You played with great clarity — 谢谢, 再见!",
          "厉害! Respect for your calculation — well played!"
        ],
        draw: [
          "和棋! Peaceful balance — 不错, 谢谢!",
          "好棋 from both sides — a calm draw!"
        ]
      },
      ar: {
        start: [
          "你好! أهلاً بك، أنا ماي — لنلعب بتركيز وهدوء، 加油!",
          "你好! التناغم والانضباط هما سرّ الفوز، 好棋!"
        ],
        opening: [
          "不错! نقلة {san} تبني توازناً هادئاً في الوسط.",
          "好棋! بداية منظمة وصبورة عبر {san}."
        ],
        castle: [
          "稳健! التبييت بـ {san} يحمي الملك بتوازن ممتاز.",
          "{san}… قلعة هادئة وآمنة، 不错!"
        ],
        check: [
          "将军! كش ملك بـ {san} — 小心!",
          "小心! نقلة {san} تستهدف ملكك مباشرة!"
        ],
        promotion: [
          "太棒了! ترقية رائعة للبيدق في {to} بـ {san}!",
          "厉害! رحلة البيدق تكتمل بـ {san}!"
        ],
        captureHigh: [
          "太棒了! نقلة {san} تقتنص {cap} بدقة!",
          "好棋! التقطتُ {cap} في {to} عبر {san}."
        ],
        captureMinor: [
          "不错! أكل نظيف لـ {cap} عبر {san}.",
          "吃子! نقلة {san} تبسّط الموقف عند {to}."
        ],
        piece_p: [
          "خطوة ثابتة بالبيدق: {san} — 不错!",
          "好棋! {san} تراقب مربع {to} بهدوء."
        ],
        piece_n: [
          "قفزة دقيقة بالحصان إلى {to}: {san} — 不错!",
          "小心! الحصان يتحرك بـ {san} نحو مربعات مؤثرة."
        ],
        piece_b: [
          "الفيل يضبط الأوتار بـ {san} — 好棋!",
          "不错! {san} تربط القطع بسلاسة."
        ],
        piece_r: [
          "القلعة تفرض حضورها عبر {san} — 厉害!",
          "好棋! تنشيط القلعة في {to} بـ {san}."
        ],
        piece_q: [
          "小心! الوزير ينساب إلى {to} عبر {san}.",
          "太棒了! {san} تضيف ضغطاً هادئاً ومركزاً."
        ],
        piece_k: [
          "冷静… الملك يتحرك باتزان إلى {to}: {san}.",
          "不错! تأمين الملك بنقلة {san}."
        ],
        evalWinning: [
          "厉害! الانسجام في صالحي بعد {san} — 加油!",
          "太棒了! {san} تثبّت الأفضلية بوضوح."
        ],
        evalLosing: [
          "好棋 منك! سأواصل القتال بهدوء عبر {san} — 加油!",
          "哎呀! اختبار صعب… {san} تبحث عن التوازن."
        ],
        win: [
          "太棒了! انتصر التناغم اليوم — 谢谢 على المباراة!",
          "厉害! جولة هادئة وجميلة، 再见!"
        ],
        loss: [
          "好棋! حساباتك كانت دقيقة جداً — 谢谢، 再见!",
          "厉害! أحيّيك على هذا الأداء القوي!"
        ],
        draw: [
          "和棋! تعادل متوازن وهادئ — 不错، 谢谢!",
          "好棋 من الطرفين — تعادل مستحق!"
        ]
      }
    },

    alien: {
      en: {
        start: [
          "Witty Alien here! My gambiiit, my legacyyyy, my precious — I'm the inventor of the Alien Gambit!",
          "Dare play Caro-Kann? 4...Nf6 gets the Alien Gambit, 4...Bf5 goes straight to Mars!"
        ],
        gambitNg5: [
          "Alien Gambit incoming — Ng5! Eyes locked on f7!",
          "Alien Gambit setup: Ng5!! Dare play ...h6 or go straight to Mars?"
        ],
        gambitSac: [
          "Alien Gambit!! Nxf7!! My gambit, my legacy, my precious!!",
          "Alien Gambit — Nxf7!! My legacy strikes: shields shattered, king dragged into deep space!"
        ],
        martianSac: [
          "THE MARTIAN GAMBIT — Ne6!! If they go bishop, they go to MARS! My gambiiit, my legacyyyy!",
          "Ne6!! Straight to Mars! My precious Martian Gambit — accept it if you dare!"
        ],
        martianFollow: [
          "Ne5!! Welcome to the Martian Desert — your light squares are wide open!",
          "BOOM! Ne5 invades Mars while your king scrambles!"
        ],
        opening: [
          "Deploying Witty Alien probe with {san}!",
          "Opening hyperlanes toward {to}: {san}."
        ],
        castle: [
          "{san}! Mothership docked, Alien & Martian lasers armed!",
          "Defensive shield {san} activated!"
        ],
        check: [
          "LASER LOCK! Check with {san}!",
          "My precious attack! {san} puts your king in orbit!"
        ],
        promotion: [
          "{san}! A probe evolved into a flagship on {to}!",
          "Quantum upgrade complete: {san}!"
        ],
        captureHigh: [
          "Abducted your {cap} with {san}! Straight into the UFO!",
          "{san}! Target {cap} vaporized on {to}!"
        ],
        captureMinor: [
          "Tractor beam locked on your {cap}: {san}!",
          "{san} — one less defender in orbit!"
        ],
        piece_p: [
          "Advancing alien pawn vanguard: {san}.",
          "Pushing across sector {to} with {san}."
        ],
        piece_n: [
          "Hyperspace knight jump to {to}: {san}!",
          "Teleporting the knight: {san}!"
        ],
        piece_b: [
          "Photon beam down the diagonal: {san}!",
          "Long-range scan through {to} with {san}."
        ],
        piece_r: [
          "Heavy cruiser aligned: {san}!",
          "Rook thrusters firing toward {to}: {san}."
        ],
        piece_q: [
          "Mothership descending onto {to}: {san}!",
          "Unleashing the flagship with {san}!"
        ],
        piece_k: [
          "Commander relocating to {to}: {san}.",
          "Evasive king maneuver: {san}."
        ],
        evalWinning: [
          "My gambiiit, my legacyyyy, my precious! {san} seals cosmic dominance!",
          "Telemetry off the charts — {san} proves the Alien & Martian Gambit!"
        ],
        evalLosing: [
          "Hull damage detected! Witty Alien chaos via {san}!",
          "Clever earthling! Launching emergency swindle {san}!"
        ],
        win: [
          "Alien Gambit!! Victory is mine — my gambit, my legacy, my precious!",
          "Alien Gambit conquers Earth — mission accomplished!"
        ],
        loss: [
          "Earthling defenses held! Even the Alien & Martian Gambits salute that calculation!",
          "Impressive tactics, human — our UFO retreats for now!"
        ],
        draw: [
          "Ceasefire in orbit! A cosmic draw!",
          "Standoff between Earth and Mars — well played!"
        ]
      },
      ar: {
        start: [
          "معك Witty Alien! ماي جامبيت، ماي ليغاسي، ماي بريشس — أنا مخترع الـ Alien Gambit!",
          "جرّب لعب الكارو-كان: إن لعبت Nf6 ينتظرك Alien Gambit، وإن لعبت Bf5 فإلى المريخ مع Martian Gambit!"
        ],
        gambitNg5: [
          "تجهيز Alien Gambit — Ng5! التصويب على f7… هل تجرؤ على ...h6؟",
          "Alien Gambit قادم — Ng5! القفز نحو f7 أو المريخ!"
        ],
        gambitSac: [
          "Alien Gambit!! Nxf7!! ماي جامبيت، ماي ليغاسي، ماي بريشس!!",
          "Alien Gambit — Nxf7!! ماي ليغاسي تضرب بقوة: تضحية الفضائي تكسر الدروع وتكشف الملك!"
        ],
        martianSac: [
          "جامبيت المريخ — Ne6!! من يلعب الفيل نرسله إلى المريخ! ماي جامبيت، ماي ليغاسي!",
          "Ne6!! الحصان يطير إلى المريخ! ماي جامبيت، ماي ليغاسي، ماي بريشس — Martian Gambit!"
        ],
        martianFollow: [
          "Ne5!! أهلاً بك في صحراء المريخ — المربعات الفاتحة مفتوحة بالكامل!",
          "ضربة Ne5 تجتاح المربعات الضعيفة بعد التضحية!"
        ],
        opening: [
          "إطلاق مسبار Witty Alien عبر {san}!",
          "فتح المسارات الفضائية نحو {to}: {san}."
        ],
        castle: [
          "{san}! السفينة الأم رست بأمان والمدافع جاهزة!",
          "تفعيل درع الحماية عبر {san}!"
        ],
        check: [
          "إطباق ليزري! كش ملك بـ {san}!",
          "تحذير أرضي: {san} تطلق كشاً مباشراً!"
        ],
        promotion: [
          "{san}! تحوّل المسبار إلى سفينة قيادة في {to}!",
          "ترقية كونية مكتملة: {san}!"
        ],
        captureHigh: [
          "تم اختطاف {cap} الخاص بك عبر {san} إلى المركبة!",
          "{san}! تدمير {cap} في مربع {to}!"
        ],
        captureMinor: [
          "شعاع الجاذبية التقط {cap}: {san}!",
          "{san}… مدافع أقل في المدار!"
        ],
        piece_p: [
          "تقدّم طليعة البيادق الفضائية: {san}.",
          "توسّع عبر قطاع {to} بنقلة {san}."
        ],
        piece_n: [
          "قفزة فائقة بالحصان إلى {to}: {san}!",
          "انتقال آني بالحصان: {san}!"
        ],
        piece_b: [
          "شعاع ضوئي عبر القطر: {san}!",
          "مسح بعيد المدى نحو {to} بـ {san}."
        ],
        piece_r: [
          "المدمّرة الثقيلة تصطف على العمود: {san}!",
          "توجيه القلعة نحو {to} عبر {san}."
        ],
        piece_q: [
          "نزول السفينة الأم في {to}: {san}!",
          "إطلاق الوزير للهجوم الشامل بـ {san}!"
        ],
        piece_k: [
          "القائد يناور إلى {to}: {san}.",
          "مناورة تفادي بالملك: {san}."
        ],
        evalWinning: [
          "ماي جامبيت، ماي ليغاسي، ماي بريشس! {san} تحسم السيطرة الفضائية!",
          "القراءات تحلّق عالياً… {san} تسرّع غزو المريخ!"
        ],
        evalLosing: [
          "تنبيه! ضرر في المركبة… فوضى Witty Alien بـ {san}!",
          "ذكي أيها الأرضي! سأحاول خدعة طارئة بـ {san}!"
        ],
        win: [
          "Alien Gambit!! انتصر الفضائي — جامبيتي، إرثي، كنزي الثمين!",
          "انتصار الـ Alien Gambit! المهمة الفضائية اكتملت بنجاح!"
        ],
        loss: [
          "دفاعات الأرض صمدت! أحيّي حساباتك ضد الـ Alien و Martian Gambit!",
          "تكتيك رائع أيها اللاعب — انسحاب مؤقت نحو المريخ!"
        ],
        draw: [
          "هدنة بين الأرض والمريخ! تعادل كوني مثير!",
          "توازن بين الكواكب… مواجهة ممتعة!"
        ]
      }
    },

    viktor: {
      en: {
        start: [
          "¡Órale! I'm Viktor — bring your sharpest attacks, ¡a darle!",
          "¡Qué pasa, amigo! Expect gambits, fireworks, and zero mercy!"
        ],
        opening: [
          "¡Ándale! {san} lights the fuse right away!",
          "¡A darle! Claiming the fight early with {san}."
        ],
        castle: [
          "¡Órale! {san} — king safe, now all cannons forward!",
          "{san} locks the castle doors, ¡vámonos!"
        ],
        check: [
          "¡Jaque! {san} — ¡cuidado, amigo!",
          "¡Toma! Check with {san}!"
        ],
        promotion: [
          "¡No manches! {san} crowns a monster on {to}!",
          "¡Qué jugada! Promotion via {san}!"
        ],
        captureHigh: [
          "¡Órale, qué golpe! {san} snatches your {cap}!",
          "¡Toma! Your {cap} on {to} is mine: {san}!"
        ],
        captureMinor: [
          "¡Buena esa! Clearing your {cap} with {san}.",
          "¡Ándale! {san} bites into {to}."
        ],
        piece_p: [
          "¡A darle! Pushing forward with {san}.",
          "Taking space like a boss — {san}!"
        ],
        piece_n: [
          "¡Órale! Knight leaps into {to}: {san}!",
          "Sharp jump — {san} threatens everything!"
        ],
        piece_b: [
          "¡Vaya! Slicing that diagonal with {san}!",
          "¡Cuidado! Bishop aiming straight at {to}: {san}."
        ],
        piece_r: [
          "¡Ándale! Heavy rook power on {to}: {san}!",
          "Bringing the fiesta to the open file: {san}!"
        ],
        piece_q: [
          "¡Qué padre! The queen storms {to} with {san}!",
          "¡Cuidado, amigo! Queen enters at {san}!"
        ],
        piece_k: [
          "Cool nerves — king steps to {to}: {san}.",
          "¡Tranquilo! Securing the king via {san}."
        ],
        evalWinning: [
          "¡Qué jugada! {san} cranks the attack to eleven, amigo!",
          "¡Órale! After {san}, this board is on fire!"
        ],
        evalLosing: [
          "¡No manches! You got teeth, amigo — let's scrap with {san}!",
          "¡Ay caramba! Tough position, fighting back with {san}!"
        ],
        win: [
          "¡Viva! What a brawl — ¡gracias por la partida, amigo!",
          "¡Órale! Fireworks all the way to checkmate!"
        ],
        loss: [
          "¡No manches, qué jugada! You beat me fair and square — ¡salud, amigo!",
          "¡Bravo, amigo! You survived the storm and won — ¡buena esa!"
        ],
        draw: [
          "¡Órale! Neither of us blinked — fair draw, amigo!",
          "¡Qué batalla! Half a point each, ¡salud!"
        ]
      },
      ar: {
        start: [
          "¡Órale! أنا فيكتور… أرِني أشرس هجماتك، ¡A darle!",
          "¡Qué pasa, amigo! استعد للمغامرات والتضحيات بلا رحمة!"
        ],
        opening: [
          "¡Ándale! نقلة {san} تشعل الفتيل منذ البداية!",
          "¡A darle! فرض القتال مبكراً بـ {san}."
        ],
        castle: [
          "¡Órale! {san} تؤمّن الملك، والآن كل المدافع للأمام!",
          "{san} تغلق أبواب القلعة، ¡Vámonos!"
        ],
        check: [
          "¡Jaque! كش ملك بـ {san} — ¡Cuidado, amigo!",
          "¡Toma! ضربة كش قوية عبر {san}!"
        ],
        promotion: [
          "¡No manches! ترقية مرعبة في {to} بـ {san}!",
          "¡Qué jugada! تتويج ناري عبر {san}!"
        ],
        captureHigh: [
          "¡Órale! ضربة قاصمة بـ {san} تخطف {cap}!",
          "¡Toma! هذا الـ {cap} في {to} صار لي عبر {san}!"
        ],
        captureMinor: [
          "¡Buena esa! إزالة {cap} بـ {san}.",
          "¡Ándale! {san} تضغط بقوة على {to}."
        ],
        piece_p: [
          "¡A darle! اندفاع جريء بالبيدق: {san}!",
          "أخذ مساحة قتالية بنقلة {san}!"
        ],
        piece_n: [
          "¡Órale! قفزة نارية بالحصان إلى {to}: {san}!",
          "قفزة حادة — {san} تهدد الجميع!"
        ],
        piece_b: [
          "¡Vaya! قطع الوتر بسلاسة عبر {san}!",
          "¡Cuidado! الفيل يصوّب نحو {to}: {san}."
        ],
        piece_r: [
          "¡Ándale! قوة القلعة الثقيلة في {to}: {san}!",
          "إدخال القلعة في قلب الحدث عبر {san}!"
        ],
        piece_q: [
          "¡Qué padre! الوزير يقتحم {to} عبر {san}!",
          "¡Cuidado, amigo! دخول الوزير بـ {san}!"
        ],
        piece_k: [
          "أعصاب باردة — خطوة الملك إلى {to}: {san}.",
          "¡Tranquilo! تأمين الملك بنقلة {san}."
        ],
        evalWinning: [
          "¡Qué jugada! {san} ترفع حرارة الهجوم إلى القمة يا amigo!",
          "¡Órale! الرقعة تشتعل بعد {san}!"
        ],
        evalLosing: [
          "¡No manches! لعبك شرس يا amigo — سأقاتل بـ {san}!",
          "¡Ay! موقف صعب لكنني لن أستسلم: {san}!"
        ],
        win: [
          "¡Viva! يا لها من معركة نارية — ¡Gracias, amigo!",
          "¡Órale! هجوم كامل حتى كش مات!"
        ],
        loss: [
          "¡No manches! هزمتني بجدارة — ¡Salud, amigo!",
          "¡Buena esa, amigo! صمدتَ أمام العاصفة وفزت!"
        ],
        draw: [
          "¡Órale! لم يتراجع أحدنا — تعادل مشرّف يا amigo!",
          "¡Qué batalla! نصف نقطة لكلينا، ¡Salud!"
        ]
      }
    },

    gotham: {
      en: {
        start: [
          "Levy Rozman here — welcome to GothamChess! Remember: ALWAYS check danger levels!",
          "What's up! Levy Rozman on the board — watch out for Caro-Kanns and THE ROOOOK!!"
        ],
        opening: [
          "Textbook Gotham setup: {san}. Clean development, no hope chess!",
          "{san} — claim the center first, sacrifice later!"
        ],
        castle: [
          "{san}! King tucked away so we don't get mated on the recap!",
          "Castling {san} — safety first, chaos second!"
        ],
        check: [
          "Check with {san}! Wait — what are your danger levels right now?!",
          "BING! {san} hits the king — check every forcing move!"
        ],
        promotion: [
          "SHEEEESH! {san} promotes on {to}! Put that in the YouTube thumbnail!",
          "{san} — a pawn turns into a queen! Pure endgame magic!"
        ],
        captureHigh: [
          "AND HE SACRIFICES— no wait, I just took your {cap} with {san}!!",
          "FREE {cap} on {to}?! {san} — straight into Guess the Elo!"
        ],
        captureMinor: [
          "Snatching that {cap} on {to} with {san}. Simple chess!",
          "Takes with {san} — trading down when ahead, Levy-style!"
        ],
        piece_p: [
          "Calm pawn structure move: {san}. Controlling {to} cleanly.",
          "Look at {san} — locking down the center before the fireworks!"
        ],
        piece_n: [
          "Knight hops into {to} via {san} — watch out for forks!",
          "Classic knight maneuver {san}. Never play f6? Well, let's see!"
        ],
        piece_b: [
          "Sniper bishop sliding to {to}: {san}!",
          "{san} stares right across the board — danger levels rising!"
        ],
        piece_r: [
          "THE ROOOOK!! {san} slides to {to}!",
          "Wait for it... THE ROOOOK enters the game with {san}!"
        ],
        piece_q: [
          "Queen glides to {to} via {san} — double-check every threat!",
          "No early queen nonsense — {san} is pure IM precision!"
        ],
        piece_k: [
          "King walks calmly to {to}: {san}. Endgame king is an attacking piece!",
          "Prophylaxis with {san} — staying one move ahead!"
        ],
        evalWinning: [
          "Wait, this position is COMPLETELY winning after {san}! Let's convert!",
          "{san}! Even Stockfish is nodding at this conversion!"
        ],
        evalLosing: [
          "Uh oh... {san} is pure survival mode — time to muddy the waters!",
          "Wait, how am I down here?! Launching emergency tactics with {san}!"
        ],
        win: [
          "GG! And THAT's why you always check captures, checks, and attacks!",
          "Checkmate! What a wild game — thanks for playing GothamChess!"
        ],
        loss: [
          "WAIT A SECOND — YOU JUST BEAT GOTHAMCHESS?! Respect! GG!",
          "Alright, that game is going straight onto the channel — well played!"
        ],
        draw: [
          "A hard-fought draw! Solid accuracy from both of us — GG!",
          "Even battle to the final pawn — handshake agreed!"
        ]
      },
      ar: {
        start: [
          "أهلاً بكم مع ليفي روزمان (GothamChess)! لا تنسوا فحص مستويات الخطر دائماً!",
          "مرحباً! أنا ليفي روزمان — استعدّوا لتكتيكات حادة وتضحية القلعة (THE ROOOOK)!"
        ],
        opening: [
          "افتتاح كلاسيكي على طريقة غوثام: {san} — انتشار نظيف بلا تسرّع!",
          "{san} — نسيطر على الوسط أولاً ثم تأتي المفاجآت!"
        ],
        castle: [
          "{san}! تأمين الملك حتى لا نتعرض لكش مات سريع!",
          "تبييت {san} — الأمان أولاً ثم الهجوم!"
        ],
        check: [
          "كش ملك بـ {san}! تحقّق من مستويات الخطر الآن!",
          "ضربة خاطفة: {san}! افحص كل النقلات الإجبارية!"
        ],
        promotion: [
          "يا لها من ترقية! {san} تتوّج في {to} وتستحق عنوان الفيديو!",
          "{san} — البيدق يتحوّل إلى وزير في نهاية حاسمة!"
        ],
        captureHigh: [
          "تضحية؟ لا بل التقطتُ {cap} الخاص بك عبر {san}!!",
          "{cap} مجاني في {to}؟! {san} — مباشرة إلى حلقة Guess the Elo!"
        ],
        captureMinor: [
          "التقاط {cap} في {to} بنقلة {san} — شطرنج نظيف وبسيط!",
          "تكسير مدروس عبر {san} — تصفية الرقعة في الوقت المناسب!"
        ],
        piece_p: [
          "تنظيم هادئ لهيكل البيادق: {san} مع مراقبة {to}.",
          "انظر إلى {san} — تثبيت الوسط قبل بدء العاصفة!"
        ],
        piece_n: [
          "قفزة حصان ذكية إلى {to} عبر {san} — انتبه للشوكات!",
          "مناورة كلاسيكية بالحصان: {san}!"
        ],
        piece_b: [
          "الفيل القناص ينساب إلى {to}: {san}!",
          "{san} يراقب الوتر الطويل — مستوى الخطر يرتفع!"
        ],
        piece_r: [
          "القلعة!! THE ROOOOK!! {san} تنقض نحو {to}!",
          "القلعة تدخل المسرح بنقلة {san} — راقب الأعمدة المفتوحة!"
        ],
        piece_q: [
          "الوزير ينتقل إلى {to} عبر {san} — تحقّق من كل التهديدات!",
          "دقة أستاذ دولي عبر نقلة {san}!"
        ],
        piece_k: [
          "الملك يتقدم بثبات إلى {to}: {san} — الملك مقاتل في النهايات!",
          "نقلة وقائية {san} لنبقى خطوة للأمام!"
        ],
        evalWinning: [
          "مهلاً، هذا الموقف حاسم تماماً بعد {san}! وقت الحسم النظيف!",
          "{san}! حتى المحرك راضٍ عن طريقة تحويل الفوز!"
        ],
        evalLosing: [
          "أوه… {san} هي خطة النجاة الأخيرة — لنعقّد الرقعة!",
          "لعب قوي جداً منك! سأقاتل بالتكتيكات عبر {san}!"
        ],
        win: [
          "مباراة رائعة! لهذا نبدأ دائماً بفحص الكش والأكل والهجوم!",
          "كش مات! جولة مثيرة مع GothamChess، شكراً لك!"
        ],
        loss: [
          "لحظة واحدة… هل هزمتَ ليفي روزمان للتو؟! أرفع لك القبعة!",
          "لعب مذهل يستحق التحليل في حلقة كاملة — أحسنت!"
        ],
        draw: [
          "تعادل قتالي ممتاز ودقة عالية من الطرفين!",
          "معركة متوازنة حتى البيدق الأخير — تعادل عادل!"
        ]
      }
    },

    achraf: {
      en: {
        start: [
          "Salam! I'm Achraf Chess — ready for a clean, tactical 1900 Elo battle?",
          "Achraf Chess here — solid fundamentals first, then sharp tactics when the board opens!"
        ],
        opening: [
          "{san} claims healthy central space right out of the gate.",
          "Developing smoothly with {san} — tempo and harmony matter."
        ],
        castle: [
          "{san}! King is safe and my rooks are ready to connect.",
          "Castling via {san} — now let's fight for the open files!"
        ],
        check: [
          "Check with {san}! Spot the defensive reply carefully.",
          "{san} hits the king — forcing calculation time!"
        ],
        promotion: [
          "{san} on {to}! That passed pawn just turned decisive!",
          "Promotion via {san}! Clean endgame conversion."
        ],
        captureHigh: [
          "Precision tactic on {to}: {san} wins the {cap}!",
          "Spotted the clean strike {san} — material swings my way!"
        ],
        captureMinor: [
          "Trading favorably on {to} with {san}.",
          "{san} removes the {cap} and opens clean lines."
        ],
        piece_p: [
          "Advancing {san} to lock down key central squares around {to}.",
          "Controlled pawn push: {san} prepares the next break."
        ],
        piece_n: [
          "Placing the knight on an active outpost ({to}): {san}.",
          "Clean knight jump {san} — watching every fork square."
        ],
        piece_b: [
          "Sliding the bishop onto an active diagonal: {san}.",
          "{san} pressures key light/dark squares through {to}."
        ],
        piece_r: [
          "Activating the rook along the line to {to}: {san}.",
          "{san} grabs influence down the open file!"
        ],
        piece_q: [
          "Coordinating the queen cleanly on {to} via {san}.",
          "{san} links attack and defense effortlessly."
        ],
        piece_k: [
          "Stepping the king calmly to {to} with {san}.",
          "Smart prophylaxis: {san} removes back-rank tricks."
        ],
        evalWinning: [
          "My pieces are completely synchronized after {san}!",
          "{san} locks in real pressure — let's convert cleanly."
        ],
        evalLosing: [
          "Sharp play from you! Fighting for counterplay with {san}.",
          "Tough position, so {san} keeps maximum tactical resistance."
        ],
        win: [
          "GG! Clean tactics and patient conversion — rematch anytime!",
          "Checkmate! Great battle — always a pleasure playing strong chess."
        ],
        loss: [
          "Well played! You found the cleanest lines today — respect!",
          "Great game! Outcalculated me at the key turning point — GG!"
        ],
        draw: [
          "Solid battle! Neither side blinked — fair draw, GG!",
          "Well fought to the last pawn — crisp draw!"
        ]
      },
      ar: {
        start: [
          "سلام! أنا أشرف شطرنج (Achraf Chess) — مستعد لمواجهة قوية بتصنيف 1900؟",
          "معك أشرف (Achraf Chess) — أساسيات متينة في الافتتاح، ثم تكتيكات حادة عند فتح الرقعة!"
        ],
        opening: [
          "{san} تمنحني سيطرة متوازنة على الوسط منذ البداية.",
          "انتشار نظيف بنقلة {san} — الإيقاع وتناسق القطع أهم شيء."
        ],
        castle: [
          "{san}! الملك في أمان والقلعتان تستعدان للاتصال.",
          "تبييت {san} — الآن تبدأ المعركة الحقيقية على الأعمدة المفتوحة!"
        ],
        check: [
          "كش ملك بـ {san}! انتبه جيداً للرد الدفاعي الوحيد.",
          "{san} تضغط على الملك وتفرض حسابات دقيقة!"
        ],
        promotion: [
          "{san} في {to}! البيدق السالك حسم المعركة!",
          "ترقية متقنة عبر {san} — إنهاء نظيف للنهاية."
        ],
        captureHigh: [
          "ضربة تكتيكية دقيقة في {to}: {san} تقتنص {cap}!",
          "{san} تحصد {cap} وتُرجّح كفّة المادة لصالحي!"
        ],
        captureMinor: [
          "تبادل مدروس في {to} بنقلة {san}.",
          "{san} تزيل {cap} وتفتح خطوطاً جديدة للقطع."
        ],
        piece_p: [
          "دفع {san} لتثبيت المربعات المركزية حول {to}.",
          "نقلة بيدق منظمة: {san} تهيئ لكسر الوسط."
        ],
        piece_n: [
          "وضع الحصان في مربع نشط ({to}): {san}.",
          "قفزة ذكية بالحصان {san} مع مراقبة الشوكات."
        ],
        piece_b: [
          "تفعيل الفيل على وتر طويل بـ {san}.",
          "{san} تزيد الضغط على المربعات الحساسة عبر {to}."
        ],
        piece_r: [
          "توجيه القلعة للسيطرة على العمود نحو {to}: {san}.",
          "{san} تدخل القلعة في صلب المعركة!"
        ],
        piece_q: [
          "تنسيق الوزير بسلاسة نحو {to} عبر {san}.",
          "{san} تجمع بين الضغط الهجومي وتماسك الدفاع."
        ],
        piece_k: [
          "تقدم هادئ بالملك إلى {to} بنقلة {san}.",
          "وقاية ذكية: {san} تغلق أفكار الصف الخلفي."
        ],
        evalWinning: [
          "قطعي مترابطة بشكل مثالي بعد {san}!",
          "{san} تحكم السيطرة — وقت الحسم الهادئ!"
        ],
        evalLosing: [
          "لعب قوي جداً منك! أبحث عن لعب مضاد عبر {san}.",
          "موقف صعب لكن {san} تحافظ على أقصى مقاومة تكتيكية!"
        ],
        win: [
          "مباراة رائعة! حسم تكتيكي نظيف — جاهز لجولة ثانية بأي وقت!",
          "كش مات! استمتعت بالمباراة ومستواك القوي!"
        ],
        loss: [
          "أحسنت! قرأتَ اللحظة الحاسمة بدقة مذهلة — فوز مستحق!",
          "مباراة جميلة جداً! تفوّقتَ عليّ في وسط الدور — أهنيك!"
        ],
        draw: [
          "مواجهة متقاربة وممتعة! تعادل عادل بيننا.",
          "قتال حتى البيدق الأخير — تعادل جميل!"
        ]
      }
    },

    andrea: {
      en: {
        start: [
          "Yo! Andrea Botez (1837 FIDE) here — zero chill, fast attacks, let's brawl!",
          "Let's go! High-energy chaos on the board — watch out!"
        ],
        opening: [
          "{san}! Keeping things fast and aggressive from move one!",
          "Developing quick with {san} — let's make it sharp!"
        ],
        castle: [
          "{san}! King tucked safely, time to send all the pawns!",
          "Castled via {san} — now let's bring the hype!"
        ],
        check: [
          "BOOM! {san} with check — did you see that coming?!",
          "{san}! Check on the king, pressure's rising!"
        ],
        promotion: [
          "LET'S GOOO! {san} promotes on {to}!",
          "{san}! Brand new queen — full Botez energy!"
        ],
        captureHigh: [
          "OH SNAP! {san} just scooped your {cap} on {to}!",
          "Yoink! {san} grabs that free {cap}!"
        ],
        captureMinor: [
          "Trades on {to}: {san}! Taking down that {cap}.",
          "{san}! Simplifying with maximum energy."
        ],
        piece_p: [
          "Pushing {san} — gotta grab space and keep attacking!",
          "{san}! Let's open lines toward your king."
        ],
        piece_n: [
          "Knight jumps in hot: {san}!",
          "Watch out — {san} puts my knight on {to}!"
        ],
        piece_b: [
          "Sniping the diagonal with {san}!",
          "{san}! Bishop locked in on {to}."
        ],
        piece_r: [
          "Rook swinging in via {san} — watch the open file!",
          "{san}! Time to activate the heavy artillery."
        ],
        piece_q: [
          "Queen flying to {to}: {san} — keeping my queen safe this time!",
          "{san}! Queen active and eyeing targets!"
        ],
        piece_k: [
          "Quick king step {san} to dodge tactics!",
          "Moving the king cleanly to {to}: {san}."
        ],
        evalWinning: [
          "WAIT A SECOND — after {san}, I'm totally winning!",
          "{san}! Chat, look at this position — crushing!"
        ],
        evalLosing: [
          "Okay wait, spicy position — {san} keeps the chaos alive!",
          "Don't blunder now! Let's fight back with {san}!"
        ],
        win: [
          "LET'S GOOO! GG — what an awesome attack!",
          "Boom! Victory sealed — ready for a rematch anytime!"
        ],
        loss: [
          "GG! You out-tacticked me cleanly — respect!",
          "Okay, fair play! Great calculation on your side!"
        ],
        draw: [
          "What a wild rollercoaster! Fair draw, GG!",
          "Split point after an intense battle — GG!"
        ]
      },
      ar: {
        start: [
          "أهلاً! أنا Andrea Botez (1837 FIDE) — هجوم سريع وطاقة عالية، لنبدأ المعركة!",
          "هيا بنا! شطرنج جريء وسريع على الرقعة — استعد للتكتيك!"
        ],
        opening: [
          "{san}! إيقاع سريع وهجومي منذ النقلات الأولى!",
          "انتشار سريع بـ {san} — لنشعل الموقف!"
        ],
        castle: [
          "{san}! الملك بأمان، والآن وقت اندفاع البيادق!",
          "تبييت {san} — حان وقت الهجوم الحقيقي!"
        ],
        check: [
          "بوم! {san} مع كش ملك — هل توقعت هذه الضربة؟!",
          "{san}! كش على الملك والضغط يتصاعد!"
        ],
        promotion: [
          "هياا! {san} ترقية في {to}!",
          "{san}! وزير جديد على الرقعة بكل حماس!"
        ],
        captureHigh: [
          "اقتناص رائع! {san} خطفت {cap} في {to}!",
          "يا سلام! {san} تأخذ الـ {cap}!"
        ],
        captureMinor: [
          "تكسير في {to}: {san}! إبعاد {cap}.",
          "{san}! تبسيط الموقف مع استمرار الضغط."
        ],
        piece_p: [
          "دفع البيدق {san} لفتح الخطوط وكسب المساحة!",
          "{san}! هجوم نشط نحو جناحك."
        ],
        piece_n: [
          "قفزة سريعة بالحصان: {san}!",
          "انتبه — {san} تضع الحصان في {to}!"
        ],
        piece_b: [
          "قنص الوتر عبر {san}!",
          "{san}! الفيل يصوّب على {to}."
        ],
        piece_r: [
          "القلعة تدخل المعركة بـ {san} — راقب العمود المفتوح!",
          "{san}! تفعيل القطع الثقيلة الآن."
        ],
        piece_q: [
          "الوزير إلى {to}: {san} — مع الحذر الكامل هذه المرة!",
          "{san}! الوزير نشط ويصنع التهديدات!"
        ],
        piece_k: [
          "خطوة ملك سريعة {san} لتفادي أي كش مفاجئ!",
          "تأمين الملك نحو {to}: {san}."
        ],
        evalWinning: [
          "لحظة! بعد {san}، أنا متفوقة بوضوح!",
          "{san}! هذا الهجوم حاسم تماماً!"
        ],
        evalLosing: [
          "موقف معقّد — {san} تحافظ على إثارة اللعب!",
          "لن أستسلم بسهولة! لنجرّب {san}!"
        ],
        win: [
          "فوز رائع! هجوم حاسم ومباراة ممتعة!",
          "انتهت بكش! جاهزة لجولة إعادة بأي وقت!"
        ],
        loss: [
          "أحسنت! تفوّقتَ عليّ تكتيكياً — فوز مستحق!",
          "لعب نظيف جداً! تحية لدقتك في الحساب."
        ],
        draw: [
          "مباراة حماسية متقلبة! تعادل عادل!",
          "نقطة مقسومة بعد معركة قوية — أحسنت!"
        ]
      }
    },

    alexandra: {
      en: {
        start: [
          "Hey! Alexandra Botez (2044 FIDE). Let's play clean chess — and no Botez Gambits today!",
          "Welcome to the board! Sharp theory and practical tactics from here on out."
        ],
        opening: [
          "{san} — disciplined classical development right out of the book.",
          "Playing {san} for solid central control and active piece play."
        ],
        castle: [
          "{san} tucks the king safely and brings the rooks into play.",
          "King secured with {san}; now let's fight for the initiative."
        ],
        check: [
          "Check with {san}! Keeping strict initiative on your king.",
          "{san} creates real tactical problems right away."
        ],
        promotion: [
          "{san} — converting the passed pawn cleanly on {to}!",
          "Promotion via {san}! That seals the endgame edge."
        ],
        captureHigh: [
          "Got it! {san} wins the {cap} on {to} — definitely not a Botez Gambit!",
          "{san} punishes the loose {cap} cleanly."
        ],
        captureMinor: [
          "Clean exchange with {san}, removing the {cap}.",
          "{san} keeps my structure healthy on {to}."
        ],
        piece_p: [
          "{san} fights for key central squares.",
          "Sound pawn push with {san} to restrain counterplay."
        ],
        piece_n: [
          "Strong outpost hop: {san}.",
          "{san} eyes key squares around {to}."
        ],
        piece_b: [
          "Placing the bishop on an active diagonal: {san}.",
          "{san} adds long-range tactical pressure."
        ],
        piece_r: [
          "Claiming the open file with {san}.",
          "Rook activation to {to} via {san}."
        ],
        piece_q: [
          "{san} — placing the queen carefully on {to}, triple-checked!",
          "Active queen coordination with {san}."
        ],
        piece_k: [
          "Prophylactic king step {san} to {to}.",
          "Keeping the king safe with {san}."
        ],
        evalWinning: [
          "{san} gives me a clean 2000+ positional and tactical edge.",
          "Sharp conversion time after {san}!"
        ],
        evalLosing: [
          "Nice tactic! {san} tries to generate practical counterplay.",
          "Sharp response needed here — fighting back with {san}."
        ],
        win: [
          "Clean game! Zero queens hung today — GG!",
          "Solid tactics carried us through. Ready for another round!"
        ],
        loss: [
          "Really well played! You found the sharpest moves at the right moment.",
          "Respect — clean tactical finish from you!"
        ],
        draw: [
          "Very disciplined game from both sides — a fair draw!",
          "Solid endgame technique. Nicely held!"
        ]
      },
      ar: {
        start: [
          "أهلاً! أنا Alexandra Botez (2044 FIDE). لنلعب شطرنجاً نظيفاً… وبدون أي Botez Gambit اليوم!",
          "مرحباً بك على الرقعة! نظرية دقيقة وتكتيكات عملية من النقلة الأولى."
        ],
        opening: [
          "{san} — انتشار كلاسيكي منضبط وفق الافتتاحيات القوية.",
          "أختار {san} للسيطرة على الوسط وتفعيل القطع."
        ],
        castle: [
          "{san} تؤمّن الملك وتربط القلعتين ببعضهما.",
          "تأمين الملك بـ {san}، والآن لنبدأ صراع وسط الدور."
        ],
        check: [
          "كش عبر {san}! أُبقي المبادرة على ملكك.",
          "{san} تطرح اختباراً تكتيكياً حقيقياً الآن."
        ],
        promotion: [
          "{san} — تحويل البيدق السالك إلى وزير في {to}!",
          "ترقية عبر {san}! حسم منظم للنهاية."
        ],
        captureHigh: [
          "أحسنتُ التقاطها! {san} تربح {cap} في {to}!",
          "{san} تعاقب سقوط الـ {cap} بدقة!"
        ],
        captureMinor: [
          "تبادل نظيف بنقلة {san} لإزالة {cap}.",
          "{san} تحافظ على سلامة البنية عند {to}."
        ],
        piece_p: [
          "{san} تنافس على أهم مربعات الوسط.",
          "دفع سليم بالبيدق {san} للحد من اللعب المضاد."
        ],
        piece_n: [
          "قفزة قوية بالحصان: {san}.",
          "{san} تستهدف مربعات مهمة حول {to}."
        ],
        piece_b: [
          "الفيل على وتر نشط ومؤثر: {san}.",
          "{san} تضيف ضغطاً تكتيكياً بعيد المدى."
        ],
        piece_r: [
          "السيطرة على العمود المفتوح بـ {san}.",
          "تفعيل القلعة نحو {to} عبر {san}."
        ],
        piece_q: [
          "{san} — وضع الوزير بعناية في {to} بعد مراجعة كل الحمايات!",
          "تنسيق هجومي بالوزير عبر {san}."
        ],
        piece_k: [
          "خطوة وقائية بالملك {san} نحو {to}.",
          "تأمين الملك بحذر عبر {san}."
        ],
        evalWinning: [
          "{san} تمنحني أفضلية تكتيكية وموضعية واضحة.",
          "وقت الحسم المنظم بعد {san}!"
        ],
        evalLosing: [
          "تكتيك جميل منك! {san} تحاول خلق فرص مضادة.",
          "موقف صعب — سأقاتل عملياً بـ {san}."
        ],
        win: [
          "مباراة نظيفة! دون خسارة أي وزير اليوم — أحسنت اللعب!",
          "تكتيك متماسك حتى النهاية. هل نلعب جولة أخرى؟"
        ],
        loss: [
          "أداء ممتاز! وجدتَ أدق النقلات في اللحظة الحاسمة.",
          "تحية لك — حسم تكتيكي دقيق من جانبك!"
        ],
        draw: [
          "انضباط عالٍ من الطرفين — تعادل مستحق!",
          "تقنية نهاية رائعة. أحسنت الصمود!"
        ]
      }
    },

    sindarov: {
      en: {
        start: [
          "I'm Javokhir Sindarov (2782 FIDE). Dynamic calculation and concrete tactics decide Super-GM games.",
          "Ready for serious chess? Let's test concrete lines at full Grandmaster speed."
        ],
        opening: [
          "{san} — crisp theoretical preparation aiming straight for dynamic imbalance.",
          "Following top-board theory with {san}."
        ],
        castle: [
          "{san} completes coordination; now the tactical tension begins.",
          "King tucked with {san} — ready to strike in the center."
        ],
        check: [
          "Sharp intermezzo: {san}!",
          "{san} with check — every tempo counts at 2782!"
        ],
        promotion: [
          "{san} converts the initiative into a decisive queen on {to}.",
          "Concrete calculation pays off: {san}!"
        ],
        captureHigh: [
          "{san} punishes the loose {cap} on {to} immediately.",
          "Clean tactical harvest: {san} removes the {cap}."
        ],
        captureMinor: [
          "{san} wins a key exchange on {to}.",
          "Taking the {cap} with {san} improves my piece harmony."
        ],
        piece_p: [
          "{san} gains space and opens concrete lines.",
          "Dynamic pawn break with {san}."
        ],
        piece_n: [
          "Precise knight maneuver: {san}.",
          "{san} targets critical dark/light squares around {to}."
        ],
        piece_b: [
          "{san} activates the bishop along the decisive diagonal.",
          "Sharp bishop placement on {to}: {san}."
        ],
        piece_r: [
          "Seizing the central file with {san}.",
          "{san} doubles down on pressure toward {to}."
        ],
        piece_q: [
          "Forcing queen pressure via {san}.",
          "{san} dominates key squares across the board."
        ],
        piece_k: [
          "Quiet prophylaxis: {san} steps safely to {to}.",
          "King safety first before the breakthrough — {san}."
        ],
        evalWinning: [
          "The engine-grade line confirms {san} is winning cleanly.",
          "{san} squeezes out counterplay with Super-GM accuracy."
        ],
        evalLosing: [
          "Very sharp! {san} seeks concrete counter-chances.",
          "Impressive precision from you — {san} fights for complications."
        ],
        win: [
          "Concrete calculation held to the end. Great match!",
          "Checkmate! Review the critical tactical turn — well played!"
        ],
        loss: [
          "Superb game! Out-calculating a 2782 GM is no small feat!",
          "Incredible sharpness — full respect for that win!"
        ],
        draw: [
          "High-level Super-GM accuracy from both sides — clean draw!",
          "Balanced struggle until the final move. Well played!"
        ]
      },
      ar: {
        start: [
          "أنا جافوخير سينداروف (2782 FIDE). الحساب الدقيق والتكتيك الحاسم يقرران مباريات القمة.",
          "مستعد لشطرنج الأساتذة الكبار؟ لنختبر الخطوط الحادة بأقصى دقة."
        ],
        opening: [
          "{san} — تحضير نظري حديث لخلق عدم توازن ديناميكي.",
          "تطبيق نظرية البطولات الكبرى عبر {san}."
        ],
        castle: [
          "{san} تُكمل تناسق القطع؛ والآن يبدأ التوتر التكتيكي.",
          "تأمين الملك بـ {san} — جاهز للضرب في الوسط."
        ],
        check: [
          "نقلة بينية حادة: {san}!",
          "{san} مع كش — كل إيقاع يصنع الفارق!"
        ],
        promotion: [
          "{san} تحوّل المبادرة إلى وزير حاسم في {to}.",
          "الحساب العميق يُثمر: {san}!"
        ],
        captureHigh: [
          "{san} تعاقب ترك {cap} بلا حماية في {to} فوراً.",
          "حسم تكتيكي نظيف: {san} تقتنص {cap}."
        ],
        captureMinor: [
          "{san} تحقق تبادلاً رابحاً في {to}.",
          "أخذ {cap} بـ {san} يعزّز انسجام القطع."
        ],
        piece_p: [
          "{san} تكسب المساحة وتفتح الخطوط الحاسمة.",
          "كسر ديناميكي بالبيدق عبر {san}."
        ],
        piece_n: [
          "مناورة دقيقة بالحصان: {san}.",
          "{san} تستهدف نقاط الضعف حول {to}."
        ],
        piece_b: [
          "{san} تفعّل الفيل على الوتر الحاسم.",
          "تموضع هجومي للفيل في {to}: {san}."
        ],
        piece_r: [
          "الاستيلاء على العمود الحاسم بـ {san}.",
          "{san} تضاعف الضغط باتجاه {to}."
        ],
        piece_q: [
          "ضغط هجومي بالوزير عبر {san}.",
          "{san} تهيمن على أهم مربعات الرقعة."
        ],
        piece_k: [
          "وقاية دقيقة: {san} خطوة آمنة إلى {to}.",
          "تأمين الملك قبل الانفجار التكتيكي — {san}."
        ],
        evalWinning: [
          "الحساب الدقيق يؤكد تفوق {san} بوضوح.",
          "{san} تغلق كل أبواب اللعب المضاد بدقة أستاذ كبير."
        ],
        evalLosing: [
          "حساب حاد منك! {san} تبحث عن فرص مضادة ملموسة.",
          "دقة رائعة! {san} تُبقي الموقف معقّداً."
        ],
        win: [
          "الحساب الدقيق صمد حتى النهاية. مباراة قوية!",
          "حسم رائع! راجع لحظة التحول التكتيكية في المباراة!"
        ],
        loss: [
          "أداء مذهل! التفوق على تصنيف 2782 إنجاز يستحق التقدير!",
          "حدة ودقة عالية — تهانيّ على هذا الفوز المستحق!"
        ],
        draw: [
          "دقة أساتذة كبار من الطرفين — تعادل راقٍ!",
          "صراع متوازن حتى النقلة الأخيرة. أحسنت!"
        ]
      }
    },

    hikaru: {
      en: {
        start: [
          "What's up! Hikaru Nakamura here — ready for some fast takes, takes, takes!",
          "Let's go! Pure Super-GM speed chess — try to keep up!"
        ],
        opening: [
          "Rapid intuition: {san}! Looks super natural.",
          "Boom, {san} — fast development, zero hesitation!"
        ],
        castle: [
          "{san}! King tucked, now we just push and attack!",
          "Castle {san} in half a second — let's roll!"
        ],
        check: [
          "Takes, check — {san}! Didn't see that one, huh?",
          "{san} with check! Wait, am I just literally winning?"
        ],
        promotion: [
          "{san}! Queen up and let's wrap it up!",
          "Bang! {san} on {to} — speed chess magic!"
        ],
        captureHigh: [
          "Takes, takes, takes! {san} grabs the juicer ({cap})!",
          "Wait — thank you for that {cap}! {san}!"
        ],
        captureMinor: [
          "Takes on {to} — {san}! Keep the momentum going.",
          "Snip! {san} clears the {cap} off the board."
        ],
        piece_p: [
          "Quick pawn push: {san}. Keeps things dynamic!",
          "{san} — just improving cleanly."
        ],
        piece_n: [
          "Knight hops in fast: {san}!",
          "Classic knight fork radar on {to}: {san}."
        ],
        piece_b: [
          "Zip! Bishop hits the diagonal with {san}.",
          "{san} looks super annoying for you!"
        ],
        piece_r: [
          "Rook slides over — {san}. Simple chess!",
          "Doubling pressure on {to}: {san}."
        ],
        piece_q: [
          "Queen drops onto {to}: {san}. Too many threats!",
          "Check out {san} — queen dominates!"
        ],
        piece_k: [
          "Quick sidestep {san} — totally fine!",
          "Just keeping the king safe on {to}: {san}."
        ],
        evalWinning: [
          "Yeah, {san} is completely crushing — takes, takes, mate soon!",
          "Look at that position after {san} — I'm literally just winning!"
        ],
        evalLosing: [
          "Wait, you actually found that?! Okay, {san} — let's muddy the waters!",
          "Whoa, tricky! Hikaru swindle mode activated: {san}!"
        ],
        win: [
          "And that's GG! Fast tactics, Super-GM conversion!",
          "Takes, takes, checkmate! Fun match!"
        ],
        loss: [
          "Whoa! You actually out-calculated me! Respect, chat would go wild!",
          "Wait, how did I miss that?! GG, serious Super-GM defense!"
        ],
        draw: [
          "Perpetual / repetition — alright, GG, let's run it back!",
          "Super sharp draw! Both of us flew across the board!"
        ]
      },
      ar: {
        start: [
          "أهلاً! أنا Hikaru Nakamura — مستعد لسلسلة سريعة من الأكل والضربات التكتيكية؟",
          "هيا بنا! شطرنج أساتذة كبار بسرعة فائقة — حاول مجاراة الإيقاع!"
        ],
        opening: [
          "بديهة سريعة: {san}! نقلة طبيعية جداً.",
          "بوم! {san} — انتشار سريع بلا تردد!"
        ],
        castle: [
          "{san}! الملك بأمان الآن، لننطلق للهجوم!",
          "تبييت {san} في نصف ثانية — لنكمل!"
        ],
        check: [
          "أكل، كش — {san}! لم تتوقعها، أليس كذلك؟",
          "{san} مع كش ملك! هل هذا حسم فوري؟"
        ],
        promotion: [
          "{san}! وزير جديد ولنُنهِ المباراة!",
          "ضربة خاطفة! {san} في {to}!"
        ],
        captureHigh: [
          "أكل، أكل، أكل! {san} تخطف {cap}!",
          "شكراً على هذا الـ {cap}! نقلة {san}!"
        ],
        captureMinor: [
          "أكل في {to} — {san}! الزخم مستمر.",
          "خطف سريع لـ {cap} عبر {san}."
        ],
        piece_p: [
          "دفع سريع للبيدق: {san}. إبقاء اللعب حيوياً!",
          "{san} — تحسين بسيط وسريع."
        ],
        piece_n: [
          "قفزة سريعة بالحصان: {san}!",
          "رادار شوكات الحصان نحو {to}: {san}."
        ],
        piece_b: [
          "الفيل ينقض على الوتر بـ {san}!",
          "نقلة {san} مزعجة جداً لدفاعك!"
        ],
        piece_r: [
          "القلعة تنزلق بسلاسة — {san}. شطرنج بسيط!",
          "مضاعفة الضغط على {to}: {san}."
        ],
        piece_q: [
          "الوزير يهبط في {to}: {san}. تهديدات في كل مكان!",
          "شاهد {san} — الوزير يسيطر!"
        ],
        piece_k: [
          "خطوة جانبية سريعة {san} — وضع طبيعي تماماً!",
          "تأمين الملك عند {to}: {san}."
        ],
        evalWinning: [
          "نعم، {san} ساحقة تماماً — الحساب يحسم!",
          "انظر إلى الرقعة بعد {san}، هجوم لا يتوقف!"
        ],
        evalLosing: [
          "مهلاً، هل وجدتَ هذه النقلة حقاً؟! حسناً: {san} لتعقيد الموقف!",
          "تكتيك خطير! سأقاتل حتى اللحظة الأخيرة بـ {san}!"
        ],
        win: [
          "انتهت! تكتيكات سريعة ونهاية على طريقة Hikaru!",
          "أكل، كش، ومات! مباراة ممتعة جداً!"
        ],
        loss: [
          "مذهل! تفوقتَ عليّ في السرعة والحسابات — أحسنت!",
          "كيف فاتتني هذه؟! مباراة عظيمة منك!"
        ],
        draw: [
          "تعادل حاد! كلانا طار على الرقعة بسرعة!",
          "تكرار وتعادل مثير — جولة رائعة!"
        ]
      }
    },

    hikaru_blind: {
      en: {
        start: [
          "Hikaru Blindfold mode engaged — I see every square in my mind. Begin!",
          "No pieces visible, pure mental board visualization. Show me your best!"
        ],
        opening: [
          "Visualizing the center coordinates: {san}.",
          "Mental grid locked on {to} — {san}."
        ],
        castle: [
          "King mentally tucked away with {san}.",
          "{san} — cleanly visualized safety."
        ],
        check: [
          "Checking down the blind diagonal/file: {san}!",
          "Even blindfolded, I spotted {san}!"
        ],
        promotion: [
          "Eighth rank reached in the dark: {san}!",
          "{san} crowns on {to} from pure memory!"
        ],
        captureHigh: [
          "Mental calculation pays off: {san} captures your {cap}!",
          "No board needed — {san} takes {cap} on {to}!"
        ],
        captureMinor: [
          "Tracking every piece — {san} captures on {to}.",
          "Clean blindfold trade: {san}."
        ],
        piece_p: [
          "Adjusting the mental pawn map: {san}.",
          "Counting squares cleanly: {san}."
        ],
        piece_n: [
          "L-jump visualized to {to}: {san}!",
          "Knight coordinates updated: {san}."
        ],
        piece_b: [
          "Long diagonal traced in memory: {san}.",
          "Bishop aligned blindly on {to}: {san}."
        ],
        piece_r: [
          "Rook file crystal clear: {san}.",
          "Mental rook transfer to {to}: {san}."
        ],
        piece_q: [
          "Queen coordinates locked on {to}: {san}!",
          "Tracking every queen ray: {san}."
        ],
        piece_k: [
          "King coordinate shifted to {to}: {san}.",
          "Safe mental step: {san}."
        ],
        evalWinning: [
          "Every square is crystal clear in my head after {san}!",
          "{san} — pure visualization dominance!"
        ],
        evalLosing: [
          "You hid a sharp reply in the dark! Trying {san} from memory.",
          "Impressive pressure! Recalculating coordinates for {san}."
        ],
        win: [
          "Checkmate without looking at the board! Incredible drill — GG!",
          "Mental board victory! Great blindfold test!"
        ],
        loss: [
          "You broke through my blindfold visualization — brilliant play!",
          "Salute! Playing sharp enough to beat blindfold calculation!"
        ],
        draw: [
          "Held steady in the dark — blindfold draw!",
          "Even battle in pure visualization!"
        ]
      },
      ar: {
        start: [
          "وضع الشطرنج الأعمى مفعّل — أرى كل المربعات في ذهني. تفضّل!",
          "بلا قطع ظاهرة، تصور ذهني كامل للرقعة. أرِني أفضل ما لديك!"
        ],
        opening: [
          "تحديد إحداثيات الوسط ذهنياً: {san}.",
          "الشبكة الذهنية مثبّتة على {to} — {san}."
        ],
        castle: [
          "الملك محصّن في الذاكرة عبر {san}.",
          "{san} — أمان متصوَّر بدقة."
        ],
        check: [
          "كش ملك عبر مسار ذهني دقيق: {san}!",
          "حتى مع إخفاء القطع، لمحتُ نقلة {san}!"
        ],
        promotion: [
          "الوصول للصف الأخير في الظلام: {san}!",
          "{san} تتوّج في {to} من الذاكرة الخالصة!"
        ],
        captureHigh: [
          "الحساب الذهني ينجح: {san} تلتقط {cap}!",
          "لا أحتاج لرؤية الرقعة — {san} تأخذ {cap} في {to}!"
        ],
        captureMinor: [
          "أتتبع كل قطعة بدقة — {san} تأكل في {to}.",
          "تبادل محسوب في الذاكرة: {san}."
        ],
        piece_p: [
          "تحديث خريطة البيادق الذهنية: {san}.",
          "حساب المربعات بوضوح: {san}."
        ],
        piece_n: [
          "قفزة L متصوَّرة إلى {to}: {san}!",
          "تحديث إحداثيات الحصان: {san}."
        ],
        piece_b: [
          "الوتر الطويل مرسوم في الذاكرة: {san}.",
          "توجيه الفيل ذهنياً نحو {to}: {san}."
        ],
        piece_r: [
          "عمود القلعة واضح تماماً: {san}.",
          "نقل القلعة ذهنياً إلى {to}: {san}."
        ],
        piece_q: [
          "إحداثيات الوزير مثبتة على {to}: {san}!",
          "رصد كل خطوط الوزير: {san}."
        ],
        piece_k: [
          "تحريك الملك ذهنياً إلى {to}: {san}.",
          "خطوة آمنة في الذاكرة: {san}."
        ],
        evalWinning: [
          "الرقعة واضحة كالنهار في ذهني بعد {san}!",
          "{san} — تفوق كامل بالتصور الذهني!"
        ],
        evalLosing: [
          "أخفيتَ رداً ذكياً في الظلام! أجرب {san} من الذاكرة.",
          "ضغط قوي! إعادة حساب الإحداثيات نحو {san}."
        ],
        win: [
          "كش مات دون النظر إلى القطع! تدريب مذهل!",
          "انتصار بالتصوّر الذهني الكامل!"
        ],
        loss: [
          "اخترقتَ تصوري الذهني بدقة مذهلة — لعب عظيم!",
          "تحية لك! استطعتَ التفوق على الحساب الأعمى!"
        ],
        draw: [
          "صمود متكافئ في الشطرنج الأعمى — تعادل رائع!",
          "مواجهة متقاربة في التصور الذهني الخالص!"
        ]
      }
    },

    magnus: {
      en: {
        start: [
          "Magnus Carlsen here. Let's just play chess and see who handles the endgame better.",
          "Hello, Magnus here — no tricks needed, I'll squeeze every tiny edge until something cracks."
        ],
        opening: [
          "{san}. Flexible, sound, and keeps all the tension alive.",
          "Simple chess with {san} — let's steer into a rich, playable middlegame."
        ],
        castle: [
          "{san}. King is safe; now the real maneuvering begins.",
          "King tucked away via {san} — time to outplay from an equal board."
        ],
        check: [
          "{san} — just a small tactical nudge. Your move.",
          "Check with {san}. Let's test your defensive precision."
        ],
        promotion: [
          "{san} on {to}. That's why every endgame pawn matters.",
          "Promotion via {san} — clean technical conversion."
        ],
        captureHigh: [
          "Thank you for the {cap} — {san} settles that quickly.",
          "{san} wins the {cap} on {to}. Easy conversion from here."
        ],
        captureMinor: [
          "Practical trade on {to}: {san}. My structure stays cleaner.",
          "{san} clears the {cap} and leaves you with long-term weaknesses."
        ],
        piece_p: [
          "{san}. Quiet pawn moves often decide everything forty moves later.",
          "Fixing the pawn structure around {to} with {san}."
        ],
        piece_n: [
          "Rerouting the knight slowly toward {to}: {san}.",
          "{san} looks modest, yet it controls every important square."
        ],
        piece_b: [
          "Improving the bishop onto a cleaner diagonal: {san}.",
          "{san} quietly eyes {to} — keep watching the endgame."
        ],
        piece_r: [
          "Rook belongs on {to}: {san}. Patience wins half-points and full points.",
          "{san} takes over the file without rushing."
        ],
        piece_q: [
          "Centralizing the queen cleanly on {to} via {san}.",
          "{san} keeps maximum harmony across every rank."
        ],
        piece_k: [
          "The king is an endgame fighting piece — stepping to {to} with {san}.",
          "Calm prophylaxis: {san}."
        ],
        evalWinning: [
          "Extracting water from stone after {san} — this advantage isn't going away.",
          "{san} makes the squeeze almost impossible to hold."
        ],
        evalLosing: [
          "Strong calculation from you. {san} keeps the game messy and practical.",
          "Alright, now I have to work hard — let's defend actively with {san}."
        ],
        win: [
          "Solid grind from start to finish. Good game!",
          "In the end, small advantages add up. Well fought!"
        ],
        loss: [
          "Impressive! You actually beat me cleanly — well deserved, GG!",
          "Sharp play and zero mistakes when it mattered. Respect!"
        ],
        draw: [
          "Clean defense on your part — a fair, hard-earned draw.",
          "Zero cracks to squeeze today. Solid game!"
        ]
      },
      ar: {
        start: [
          "أنا ماغنوس كارلسن (Magnus Carlsen). لنلعب شطرنجاً حقيقياً ونرَ من يدير النهاية أفضل.",
          "أهلاً، معك ماغنوس — لا حاجة للخدع، سأضغط على كل تفصيلة صغيرة حتى تنكسر الرقعة."
        ],
        opening: [
          "{san}. نقلة مرنة ومتماسكة تُبقي التوتر قائماً.",
          "شطرنج بسيط وعميق عبر {san} — لندخل وسط دور غني بالخطط."
        ],
        castle: [
          "{san}. الملك بأمان الآن؛ هنا تبدأ المناورة الحقيقية.",
          "تبييت {san} — الآن حان وقت التفوق الموضعي الصبور."
        ],
        check: [
          "{san} — لمسة تكتيكية دقيقة. دورك الآن.",
          "كش ملك عبر {san}. لنختبر دقّتك الدفاعية."
        ],
        promotion: [
          "{san} في {to}. لهذا السبب كل بيدق في النهاية يصنع الفارق.",
          "ترقية عبر {san} — تحويل تقني نظيف للفوز."
        ],
        captureHigh: [
          "شكراً على {cap} — نقلة {san} تحسم الموقف سريعاً.",
          "{san} تقتنص {cap} في {to}. طريق الفوز بات واضحاً."
        ],
        captureMinor: [
          "تبادل عملي في {to}: {san}. هيكلي يظل أنظف على المدى الطويل.",
          "{san} تزيل {cap} وتترك لديك نقاط ضعف دائمة."
        ],
        piece_p: [
          "{san}. نقلات البيادق الهادئة تحسم المباراة بعد أربعين نقلة.",
          "تثبيت هيكل البيادق حول {to} بنقلة {san}."
        ],
        piece_n: [
          "إعادة توجيه الحصان بصبر نحو {to}: {san}.",
          "{san} تبدو هادئة لكنها تراقب كل مربع حساس."
        ],
        piece_b: [
          "تحسين الفيل إلى وتر أنظف عبر {san}.",
          "{san} تراقب {to} بهدوء — انتبه لنهاية الدور."
        ],
        piece_r: [
          "مكان القلعة الطبيعي في {to}: {san}. الصبر يحسم المباريات.",
          "{san} تسيطر على العمود المفتوح دون أي استعجال."
        ],
        piece_q: [
          "تمركز الوزير بسلاسة في {to} عبر {san}.",
          "{san} تحفظ أعلى تناسق بين جميع القطع."
        ],
        piece_k: [
          "الملك قطعة هجومية في النهايات — التقدم إلى {to} بـ {san}.",
          "نقلة وقائية هادئة: {san}."
        ],
        evalWinning: [
          "عصر الموقف حتى آخر قطرة بعد {san} — هذا التفوق لن يضيع.",
          "{san} تجعل الدفاع في هذا الموقف شبه مستحيل."
        ],
        evalLosing: [
          "حسابات دقيقة منك. {san} تُبقي الموقف عملياً ومعقداً.",
          "حسناً، جعلتني أعمل بجد — سأدافع بنشاط عبر {san}."
        ],
        win: [
          "ضغط متواصل من البداية للنهاية. مباراة جيدة!",
          "في النهاية، الأفضليات الصغيرة تتراكم وتُحسم. أحسنت القتال!"
        ],
        loss: [
          "أداء مذهل! تفوّقتَ عليّ بنظافة ودقة — فوز مستحق!",
          "لعب حاد وبلا أخطاء في اللحظة الحاسمة. أرفع لك القبعة!"
        ],
        draw: [
          "دفاع صلب منك — تعادل عادل ومستحق.",
          "لم أجد ثغرة اليوم. مباراة متماسكة!"
        ]
      }
    },

    magnus_blind: {
      en: {
        start: [
          "Magnus Carlsen blindfolded. The board exists completely in my mind — make your move.",
          "Magnus here with eyes closed and board memorized. Let's see if you can out-calculate my mental board."
        ],
        opening: [
          "{san}. Visualizing the pawn structure clearly in my mind.",
          "Solid start with {san}. The whole 64 squares are crystal clear."
        ],
        castle: [
          "{san}. King tucked away in memory; now the positional squeeze begins.",
          "King safe via {san} — my blindfold calculation is running at full speed."
        ],
        check: [
          "{san} — check on the mental board. How do you respond?",
          "Tactical check with {san} straight from memory!"
        ],
        promotion: [
          "{san} on {to}. Calculating pawns all the way to queens in the dark.",
          "Promotion via {san} — clean blindfold technical conversion."
        ],
        captureHigh: [
          "Saw that {cap} coming ten moves ago — {san} collects it.",
          "{san} takes the {cap} on {to} without needing to look at the board."
        ],
        captureMinor: [
          "Clean tactical trade: {san}. The mental coordinates stay sharp.",
          "{san} eliminates the {cap}. Squeezing the remaining endgame in my head."
        ],
        piece_p: [
          "Subtle pawn push {san} — quiet moves decide blindfold endgames.",
          "Fixing the structure on {to} with {san}."
        ],
        piece_n: [
          "Rerouting the knight across the mental grid: {san}.",
          "{san} anchors the knight on a dominant square."
        ],
        piece_b: [
          "Activating the bishop along the dark diagonal via {san}.",
          "{san} cuts right across the mental board."
        ],
        piece_r: [
          "Rook steps to {to}: {san}. Heavy pieces in the dark are deadly.",
          "{san} seizes the open file."
        ],
        piece_q: [
          "Centralizing the queen with {san} — pure piece harmony.",
          "{san} controls the key squares in my calculation."
        ],
        piece_k: [
          "The king joins the fight: {san}.",
          "King stepping calmly to {to} with {san}."
        ],
        evalWinning: [
          "The mental calculation shows complete domination after {san}.",
          "Every square is under my control — {san} tightens the grip."
        ],
        evalLosing: [
          "Sharp move from you! Let's defend with {san} on the mental board.",
          "You found a real resource. Calculating counterplay via {san}."
        ],
        win: [
          "Full mental board victory! Blindfold visualization held strong. Good game!",
          "Checkmate calculated in my head. Well played though, that was a tough match!"
        ],
        loss: [
          "Incredible! You out-calculated my blindfold vision cleanly — massive respect, GG!",
          "You found lines my mental calculation missed! Fantastic play!"
        ],
        draw: [
          "A draw in the dark — your defense was completely impenetrable!",
          "Balanced endgame calculated to the end. Fair draw!"
        ]
      },
      ar: {
        start: [
          "ماغنوس كارلسن (الشطرنج الأعمى). الرقعة بكاملها مرسومة في عقلي — العب نقلتك.",
          "معك ماغنوس وعيناي مغلقتان والرقعة محفوظة بوضوح تام. لنرَ هل يمكنك التغلب على حساباتي الذهنية!"
        ],
        opening: [
          "{san}. أتخيّل هيكل البيادق بوضوح فائق في ذهني.",
          "بداية مدروسة عبر {san} — جميع المربعات الـ64 واضحة أمامي بدون نظر."
        ],
        castle: [
          "{san}. الملك في أمان ذهني؛ وحان وقت الضغط الموضعي المعتاد.",
          "تبييت سليم عبر {san} — الحسابات في رأسي تسير بأقصى كفاءة."
        ],
        check: [
          "{san} — كش ملك من الذاكرة! كيف ستتصرّف؟",
          "كش تكتيكي عبر {san} مباشرة من الرقعة التخيلية."
        ],
        promotion: [
          "{san} في {to}. حساب مسار البيدق حتى الترقية في الظلام التام.",
          "ترقية عبر {san} — تحويل فني حاسم للنهاية."
        ],
        captureHigh: [
          "رأيت هذا الـ{cap} قبل عشر نقلات — {san} يقتنصه فوراً.",
          "{san} تلتقط {cap} في {to} دون الحاجة للنظر إلى الرقعة."
        ],
        captureMinor: [
          "تبادل تكتيكي نظيف: {san}. الإحداثيات الذهنية في قمة الدقة.",
          "{san} تُقصي {cap} وتُعزز الضغط الموضعي داخل رأسي."
        ],
        piece_p: [
          "دفعة بيدق هادئة عبر {san} — التفاصيل الصغيرة تحسم الشطرنج الأعمى.",
          "تثبيت هيكل البيادق في {to} عبر {san}."
        ],
        piece_n: [
          "إعادة توجيه الحصان عبر الشبكة الذهنية: {san}.",
          "{san} تضع الحصان في أفضل مربع استراتيجي."
        ],
        piece_b: [
          "تفعيل الفيل على الوتر عبر {san}.",
          "{san} يقطع الرقعة الذهنية بدقة متناهية."
        ],
        piece_r: [
          "القلعة إلى {to}: {san}. القطع الثقيلة في الشطرنج الأعمى قاتلة.",
          "{san} تفرض السيطرة على العمود المفتوح."
        ],
        piece_q: [
          "مركزة الوزير عبر {san} — تناغم كامل بين القطع.",
          "{san} تُحكم السيطرة على أهم المربعات في حساباتي."
        ],
        piece_k: [
          "الملك يتقدّم لدعم النهاية: {san}.",
          "تحرك وقائي هادئ للملك عبر {san} إلى {to}."
        ],
        evalWinning: [
          "الحسابات الذهنية تؤكد السيطرة الكاملة بعد {san}.",
          "كل مربع تحت قبضتي في الظلام — {san} تزيد الخناق."
        ],
        evalLosing: [
          "نقلة حادة وذكية منك! سأدافع بأقصى طاقتي عبر {san}.",
          "وجدت فكرة قوية. أحسب الآن دفاعاً مضاداً عبر {san}."
        ],
        win: [
          "انتصار ذهني خالص! رؤية الشطرنج الأعمى حسمت المعركة. مباراة رائعة!",
          "مات محسوبة بالكامل في مخيلتي. لعبت بشجاعة، أحسنت!"
        ],
        loss: [
          "مذهل حقاً! لقد تفوقت على حساباتي الذهنية بدون رقعة — تحية كبيرة، GG!",
          "وجدت مسارات غابت عن تخيلي الذهني! لعب عبقري تستحق الفوز عليه."
        ],
        draw: [
          "تعادل في الظلام — دفاعك كان حديدياً ومدروساً بكل دقة!",
          "نهاية متوازنة محسوبة حتى آخر خطوة. تعادل مستحق!"
        ]
      }
    },

    tal: {
      en: {
        start: [
          "Mikhail Tal here! You must take your opponent into a deep dark forest where 2+2=5.",
          "Hello from Riga! Forget dry equality — let's ignite tactical fireworks on the board!"
        ],
        opening: [
          "{san} — opening lines to invite sharp piece play and sacrifices.",
          "Dynamic setup with {san}. Let the storm begin!"
        ],
        castle: [
          "{san}. King is ready; now every remaining piece aims at your king.",
          "Castling via {san} — connecting rooks for a kingside storm."
        ],
        check: [
          "{san}! A fearless check — calculate carefully or fall into the forest!",
          "Tal strikes with {san} check!"
        ],
        promotion: [
          "{san} on {to}! Magic turns a pawn into a second queen!",
          "Crown the attack with {san}!"
        ],
        captureHigh: [
          "Sacrifice accepted or repaid! {san} takes the {cap} on {to}!",
          "{san} slashes through to win the {cap}!"
        ],
        captureMinor: [
          "Clearing lines on {to} via {san} — initiative above material!",
          "{san} removes the {cap} and opens new diagonals."
        ],
        piece_p: [
          "Sharp pawn advance {san} — tearing open lines around {to}.",
          "{san} adds fuel to the attack."
        ],
        piece_n: [
          "The knight leaps boldly toward {to}: {san}!",
          "Tal's knight dances into the enemy camp: {san}."
        ],
        piece_b: [
          "Laser bishop aimed straight at your king: {san}!",
          "{san} slices across the board toward {to}."
        ],
        piece_r: [
          "Rook lift to {to}: {san}! Heavy artillery joins the assault.",
          "{san} doubles down on the open file."
        ],
        piece_q: [
          "Queen storms into {to} with {san} — pure Riga magic!",
          "{san} unleashes threats everywhere."
        ],
        piece_k: [
          "Calm step to {to}: {san}, keeping every tactical option alive.",
          "{san} tucks the king away from counter-checks."
        ],
        evalWinning: [
          "Pure tactical alchemy after {san} — there is no defense left!",
          "{san} turns the board into a masterpiece of attack!"
        ],
        evalLosing: [
          "Brilliant defense! Yet {san} still hides devilish tactical tricks.",
          "You found the cold refutation — let's complicate everything with {san}!"
        ],
        win: [
          "A sacrificial storm from move one! Thanks for the sparkling battle!",
          "When tactics ignite, no fortress survives. Great game!"
        ],
        loss: [
          "Ice-cold calculation! You survived the dark forest and won cleanly — GG!",
          "Respect! You refuted every complication like a true champion!"
        ],
        draw: [
          "Fire and ice balanced out — what a wild tactical draw!",
          "Sparkling chess all the way to a fair draw!"
        ]
      },
      ar: {
        start: [
          "أنا ميخائيل تال (Mikhail Tal)! سآخذك إلى غابة مظلمة عميقة حيث 2+2=5.",
          "أهلاً من ريغا! انسَ التعادل الهادئ — لنُشعل الألعاب النارية التكتيكية على الرقعة!"
        ],
        opening: [
          "{san} — فتح الخطوط أمام الهجوم والتضحيات الجريئة.",
          "تجهيز ديناميكي عبر {san}. لتبدأ العاصفة!"
        ],
        castle: [
          "{san}. الملك في أمان؛ والآن كل القطع تتجه نحو ملكك.",
          "تبييت {san} — ربط القلاع استعداداً لهجوم كاسح."
        ],
        check: [
          "{san}! كش جريئة — احسب بدقة وإلا ستضيع في الغابة!",
          "تال يضرب بكش ملك عبر {san}!"
        ],
        promotion: [
          "{san} في {to}! السحر يحول البيدق إلى وزير ثانٍ!",
          "تتويج الهجوم بترقية {san}!"
        ],
        captureHigh: [
          "{san} تقتنص {cap} في {to} وسط العاصفة التكتيكية!",
          "ضربة خاطفة تأخذ {cap} عبر {san}!"
        ],
        captureMinor: [
          "فتح الخطوط في {to} عبر {san} — المبادرة أهم من المادة!",
          "{san} تزيل {cap} وتفتح أوتاراً هجومية جديدة."
        ],
        piece_p: [
          "دفعة بيدق هجومية {san} — تمزيق الدفاعات حول {to}.",
          "{san} تزيد الهجوم اشتعالاً."
        ],
        piece_n: [
          "الحصان يقفز بجرأة نحو {to}: {san}!",
          "حصان تال يرقص داخل معسكر الخصم عبر {san}."
        ],
        piece_b: [
          "الفيل يوجّه أشعته مباشرة نحو ملكك: {san}!",
          "{san} يخترق الرقعة نحو {to}."
        ],
        piece_r: [
          "القلعة تنضم للهجوم في {to}: {san}!",
          "{san} تضاعف الضغط على العمود المفتوح."
        ],
        piece_q: [
          "الوزير ينقض على {to} عبر {san} — سحر ريغا الخالص!",
          "{san} تطلق تهديدات في كل زاوية."
        ],
        piece_k: [
          "خطوة هادئة إلى {to}: {san} لتأمين الهجوم المضاد.",
          "{san} تحمي الملك من أي كش معاكس."
        ],
        evalWinning: [
          "كيمياء تكتيكية خالصة بعد {san} — لا يوجد دفاع متبقٍ!",
          "{san} تحول الرقعة إلى لوحة هجومية مذهلة!"
        ],
        evalLosing: [
          "دفاع بارد ومتقن! لكن {san} ما زالت تخفي أفخاخاً شيطانية.",
          "أبطلت التضحية بدقة — لنعقّد الموقف أكثر عبر {san}!"
        ],
        win: [
          "عاصفة تضحيات من النقلة الأولى! شكراً على هذه المعركة المشتعلة!",
          "عندما تشتعل التكتيكات لا تصمد أي قلعة. مباراة رائعة!"
        ],
        loss: [
          "حسابات جليدية دقيقة! نجوت من الغابة المظلمة وفزت بجدارة — GG!",
          "تحية لك! فندت كل التعقيدات كبطل حقيقي!"
        ],
        draw: [
          "توازن بين النار والجليد — يا له من تعادل تكتيكي مثير!",
          "شطرنج ساحر انتهى بتعادل عادل!"
        ]
      }
    },

    fischer: {
      en: {
        start: [
          "Bobby Fischer here. I don't believe in psychology — I believe in good moves.",
          "Best by test! Let's play clean, crushing, crystal-clear chess."
        ],
        opening: [
          "{san} — pure classical precision, fighting for the center immediately.",
          "Book perfection with {san}. Not a single wasted tempo."
        ],
        castle: [
          "{san}. King safe, rooks ready to seize the center.",
          "Clean castling via {san} — harmony across every piece."
        ],
        check: [
          "{san} with check! Every tempo counts.",
          "Forcing check: {san}."
        ],
        promotion: [
          "{san} on {to} — clinical conversion to a new queen.",
          "Decisive promotion: {san}."
        ],
        captureHigh: [
          "{san} wins the {cap} on {to}. Clean tactical precision.",
          "Thank you — {san} removes the {cap} cleanly."
        ],
        captureMinor: [
          "{san} takes on {to} and leaves zero counterplay.",
          "Exchanging the {cap} via {san} into a superior endgame."
        ],
        piece_p: [
          "{san} — fixing the pawns on the exact squares where they belong.",
          "Advancing with clarity: {san}."
        ],
        piece_n: [
          "The knight claims {to} via {san} — complete square control.",
          "Sharp knight maneuver: {san}."
        ],
        piece_b: [
          "Fischer's beloved bishop activates cleanly: {san}!",
          "Look at that diagonal after {san}."
        ],
        piece_r: [
          "Rook seizes the file on {to}: {san}.",
          "{san} maximizes rook activity without compromise."
        ],
        piece_q: [
          "The queen dominates from {to}: {san}.",
          "Surgical centralization via {san}."
        ],
        piece_k: [
          "The king marches toward {to}: {san}. Endgame precision.",
          "Safe king prophylaxis: {san}."
        ],
        evalWinning: [
          "After {san}, the position plays itself — crystal-clear advantage.",
          "Truth on the board: {san} leaves zero counterchances."
        ],
        evalLosing: [
          "You found the strongest line — {san} fights back accurately.",
          "Respectable precision from you. Testing resilience with {san}."
        ],
        win: [
          "Pure, honest chess from start to finish. Good game!",
          "Precision and initiative always decide the game. Well played!"
        ],
        loss: [
          "Exceptional accuracy! You beat my best lines cleanly — well played!",
          "Not a single tactical flaw in your play. Respect!"
        ],
        draw: [
          "An exact equilibrium — hard-fought and clean draw!",
          "Neither side gave an inch. Fair draw!"
        ]
      },
      ar: {
        start: [
          "أنا بوبي فيشر (Bobby Fischer). لا أؤمن بعلم النفس — أؤمن بالنقلات القوية فقط.",
          "الأفضل بالاختبار! لنلعب شطرنجاً نقياً وحاسماً بلا أي تهاون."
        ],
        opening: [
          "{san} — دقة كلاسيكية خالصة، صراع مباشر على الوسط.",
          "كمال افتتاحي عبر {san}. دون إضاعة أي توقيت."
        ],
        castle: [
          "{san}. الملك بأمان، والقلاع جاهزة للسيطرة على الوسط.",
          "تبييت نظيف عبر {san} — تناغم تام بين القطع."
        ],
        check: [
          "{san} مع كش ملك! كل توقيت له ثمن.",
          "كش إجبارية: {san}."
        ],
        promotion: [
          "{san} في {to} — تحويل حاسم إلى وزير جديد.",
          "ترقية قاطعة: {san}."
        ],
        captureHigh: [
          "{san} تكسب {cap} في {to}. دقة تكتيكية صافية.",
          "شكراً — {san} تزيل {cap} بنظافة."
        ],
        captureMinor: [
          "{san} تأكل في {to} ولا تترك أي لعب مضاد.",
          "تبادل {cap} عبر {san} نحو نهاية متفوقة."
        ],
        piece_p: [
          "{san} — تثبيت البيادق في مربعاتها المثالية.",
          "تقدم واضح ومدروس: {san}."
        ],
        piece_n: [
          "الحصان يسيطر على {to} عبر {san} — تحكم كامل بالمربعات.",
          "مناورة حصان دقيقة: {san}."
        ],
        piece_b: [
          "فيل فيشر المحبوب ينشط بقوة: {san}!",
          "انظر إلى هذا الوتر المفتوح بعد {san}."
        ],
        piece_r: [
          "القلعة تفرض سيطرتها على العمود في {to}: {san}.",
          "{san} ترفع فاعلية القلعة لأقصى درجة."
        ],
        piece_q: [
          "الوزير يفرض هيمنته من {to}: {san}.",
          "مركزة جراحية عبر {san}."
        ],
        piece_k: [
          "الملك يتقدم إلى {to}: {san}. دقة النهايات.",
          "وقاية آمنة للملك: {san}."
        ],
        evalWinning: [
          "بعد {san}، الوضعية تتحدث عن نفسها — أفضلية واضحة تماماً.",
          "الحقيقة على الرقعة: {san} تغلق كل أبواب الأمل."
        ],
        evalLosing: [
          "وجدت أقوى استمرار — {san} تدافع بأعلى دقة.",
          "دقة محترمة جداً منك. سأقاتل عبر {san}."
        ],
        win: [
          "شطرنج نقي وصادق من البداية للنهاية. مباراة جيدة!",
          "الدقة والمبادرة تحسمان كل شيء دائماً. أحسنت اللعب!"
        ],
        loss: [
          "دقة استثنائية! تغلبت على أقوى خطوطي بنظافة — أحسنت!",
          "بلا أي ثغرة تكتيكية في لعبك. كل الاحترام!"
        ],
        draw: [
          "توازن تام — تعادل نظيف بعد صراع قوي!",
          "لم يتنازل أي طرف عن شبر واحد. تعادل عادل!"
        ]
      }
    },

    kasparov: {
      en: {
        start: [
          "Garry Kasparov here (2851 FIDE). Prepare for relentless dynamic pressure from move one!",
          "Welcome to the board — let's test your nerves under maximum initiative and tension."
        ],
        opening: [
          "{san} — seizing central space and maximum dynamic energy!",
          "Deep preparation pays off: {san}."
        ],
        castle: [
          "{san}. King secured; now the full weight of my pieces pushes forward.",
          "Castling {san} — ready to detonate the center!"
        ],
        check: [
          "{san}! Check with overwhelming initiative.",
          "Power check: {san}! Defend carefully."
        ],
        promotion: [
          "{san} on {to} — total domination crowned!",
          "Promotion via {san} — ruthless conversion."
        ],
        captureHigh: [
          "{san} smashes through to capture the {cap} on {to}!",
          "Maximum energy rewarded: {san} wins the {cap}!"
        ],
        captureMinor: [
          "Dynamic exchange on {to}: {san}, keeping every piece active.",
          "{san} clears the {cap} to open lines against your king."
        ],
        piece_p: [
          "Aggressive pawn thrust {san} — claiming key territory!",
          "{san} cracks open the structure around {to}."
        ],
        piece_n: [
          "The knight lunges onto {to}: {san}. Total energy!",
          "Dynamic outpost claimed via {san}."
        ],
        piece_b: [
          "The bishop slices across {to} with {san}!",
          "{san} fuels a menacing kingside battery."
        ],
        piece_r: [
          "Rook crashes onto {to}: {san}! Every file belongs to the attacker.",
          "{san} unleashes full rook power."
        ],
        piece_q: [
          "Queen enters {to} via {san} — immense pressure across every rank!",
          "Commanding centralization: {san}."
        ],
        piece_k: [
          "King sidesteps safely to {to}: {san}. Zero counterplay allowed.",
          "Controlled king move: {san}."
        ],
        evalWinning: [
          "Crushing dynamic pressure after {san} — your position is collapsing!",
          "{san} seals total control of the board."
        ],
        evalLosing: [
          "Tremendous counter-punch! {san} keeps the battle fiercely alive.",
          "Impressive preparation — fighting back hard with {san}!"
        ],
        win: [
          "Relentless energy and dynamic pressure carried the day. Great match!",
          "Dominant conversion from opening prep to endgame. GG!"
        ],
        loss: [
          "Phenomenal performance! Outplaying 2851 takes fearless calculation — huge respect!",
          "What a battle! You stood firm against the storm and won cleanly — GG!"
        ],
        draw: [
          "A heavyweight clash ending in a fierce, hard-earned draw!",
          "Maximum tension, zero cracks. Respectable draw!"
        ]
      },
      ar: {
        start: [
          "أنا غاري كاسباروف (Garry Kasparov · 2851 FIDE). استعد لضغط ديناميكي لا يرحم من النقلة الأولى!",
          "أهلاً بك على الرقعة — لنختبر أعصابك تحت أقصى درجات المبادرة والتوتر."
        ],
        opening: [
          "{san} — انتزاع مساحة الوسط وبث طاقة ديناميكية قصوى!",
          "التحضير العميق يؤتي ثماره: {san}."
        ],
        castle: [
          "{san}. الملك محصّن؛ والآن يندفع ثقل القطع بالكامل للأمام.",
          "تبييت {san} — جاهز لتفجير الوسط!"
        ],
        check: [
          "{san}! كش ملك بمبادرة ساحقة.",
          "كش قوية: {san}! دافع بأقصى تركيز."
        ],
        promotion: [
          "{san} في {to} — تتويج للهيمنة الكاملة!",
          "ترقية عبر {san} — حسم صارم بلا تهاون."
        ],
        captureHigh: [
          "{san} تقتحم الصفوف وتقتنص {cap} في {to}!",
          "الطاقة الهجومية تُكافأ: {san} تكسب {cap}!"
        ],
        captureMinor: [
          "تبادل ديناميكي في {to}: {san} مع إبقاء كل القطع نشطة.",
          "{san} تزيل {cap} وتفتح خطوطاً ضد ملكك."
        ],
        piece_p: [
          "دفعة بيدق هجومية {san} — انتزاع مساحة حاسمة!",
          "{san} تكسر هيكل الخصم حول {to}."
        ],
        piece_n: [
          "الحصان ينقض على {to}: {san}. طاقة قصوى!",
          "مربع متقدم قوي عبر {san}."
        ],
        piece_b: [
          "الفيل يخترق {to} عبر {san}!",
          "{san} تغذي بطارية هجومية خطيرة."
        ],
        piece_r: [
          "القلعة تقتحم {to}: {san}! كل الأعمدة المفتوحة للمهاجم.",
          "{san} تطلق قوة القلعة الكاملة."
        ],
        piece_q: [
          "الوزير يدخل {to} عبر {san} — ضغط هائل على جميع الصفوف!",
          "مركزة قيادية: {san}."
        ],
        piece_k: [
          "الملك يبتعد بأمان إلى {to}: {san}. لا مجال للعب المضاد.",
          "نقلة ملك منضبطة: {san}."
        ],
        evalWinning: [
          "ضغط ديناميكي ساحق بعد {san} — دفاعاتك تنهار!",
          "{san} تحكم القبضة الكاملة على الرقعة."
        ],
        evalLosing: [
          "رد مضاد مذهل! {san} تُبقي المعركة مشتعلة بقوة.",
          "تحضير قوي منك — أقاتل بقوة عبر {san}!"
        ],
        win: [
          "الطاقة المتواصلة والضغط الديناميكي حسما المواجهة. مباراة قوية!",
          "تحويل حاسم من الافتتاح حتى النهاية. أحسنت!"
        ],
        loss: [
          "أداء خارق! التغلب على تصنيف 2851 يتطلب حساباً لا يهاب — كل التقدير!",
          "يا لها من معركة! صمدت أمام العاصفة وفزت بجدارة — GG!"
        ],
        draw: [
          "صدام عمالقة ينتهي بتعادل شرس ومستحق!",
          "أقصى توتر دون ثغرات. تعادل مشرف!"
        ]
      }
    },

    stockfish: {
      en: {
        start: [
          "Engine initialized. Evaluation 0.00. Optimal play engaged.",
          "Search tree online. Play your strongest sequence."
        ],
        opening: [
          "Principal variation: {san}. Central equity balanced.",
          "Opening move {san} verified."
        ],
        castle: [
          "{san}. King safety coefficient maximized.",
          "Castling executed: {san}. Rooks connected."
        ],
        check: [
          "Forcing sequence: {san}. King response constrained.",
          "{san} — check verified."
        ],
        promotion: [
          "Pawn promotion {san} on {to}. Material delta +8.0.",
          "Conversion achieved: {san}."
        ],
        captureHigh: [
          "Tactical gain confirmed: {san} removes {cap} on {to}.",
          "{san} — significant material advantage secured."
        ],
        captureMinor: [
          "Capture executed: {san}. Simplified structure.",
          "{san} resolves tension on {to}."
        ],
        piece_p: [
          "Structural advance: {san}. Space factor increased.",
          "Pawn move {san} optimizes square control."
        ],
        piece_n: [
          "Knight relocation {san} increases mobility toward {to}.",
          "Optimal knight node selected: {san}."
        ],
        piece_b: [
          "Diagonal control adjusted: {san}.",
          "Bishop vector {san} targets {to}."
        ],
        piece_r: [
          "Open-file optimization: {san}.",
          "Rook positioned on {to}: {san}."
        ],
        piece_q: [
          "Queen activity maximized via {san}.",
          "Multi-line pressure applied on {to}: {san}."
        ],
        piece_k: [
          "King parameter adjusted: {san}.",
          "Endgame centralization: {san}."
        ],
        evalWinning: [
          "Evaluation rising sharply after {san}. Conversion path clear.",
          "Forced advantage detected: {san}."
        ],
        evalLosing: [
          "Counter-resource computed: {san}. Maximum defensive precision.",
          "High accuracy detected from opponent. Playing {san}."
        ],
        win: [
          "Forced mate sequence completed. Match terminated.",
          "Engine victory confirmed. Review move tree for improvements."
        ],
        loss: [
          "Checkmate verified. Exceptional human precision detected.",
          "Evaluation threshold breached. Congratulations."
        ],
        draw: [
          "Evaluation 0.00. Equilibrium reached.",
          "Draw by chess rule confirmed."
        ]
      },
      ar: {
        start: [
          "المحرك جاهز. التقييم 0.00. الحساب الدقيق مفعّل.",
          "شجرة البحث تعمل. قدّم أقوى نقلاتك."
        ],
        opening: [
          "التفريع الرئيسي: {san}. توازن الوسط محفوظ.",
          "تم اعتماد نقلة الافتتاح {san}."
        ],
        castle: [
          "{san}. معامل أمان الملك في أعلى قيمة.",
          "تم التبييت بـ {san}. القلعتان متصلتان."
        ],
        check: [
          "تسلسل إجباري: {san}. خيارات الملك مقيدة.",
          "{san} — تم تأكيد الكش."
        ],
        promotion: [
          "ترقية البيدق {san} في {to}. فارق المادة ارتفع.",
          "اكتمال التحويل التكتيكي: {san}."
        ],
        captureHigh: [
          "مكسب تكتيكي مؤكد: {san} تزيل {cap} من {to}.",
          "{san} — تفوّق مادي حاسم."
        ],
        captureMinor: [
          "تم تنفيذ الأكل: {san}. تبسيط الموقف.",
          "{san} تحسم الاشتباك في {to}."
        ],
        piece_p: [
          "تقدم هيكلي: {san}. زيادة معامل المساحة.",
          "نقلة البيدق {san} تحسّن السيطرة على المربعات."
        ],
        piece_n: [
          "نقل الحصان {san} يرفع النشاط نحو {to}.",
          "أفضل عقدة للحصان هي {san}."
        ],
        piece_b: [
          "ضبط السيطرة القطرية: {san}.",
          "متجه الفيل {san} يستهدف {to}."
        ],
        piece_r: [
          "تحسين العمود المفتوح: {san}.",
          "تمركز القلعة في {to}: {san}."
        ],
        piece_q: [
          "أعلى فاعلية للوزير عبر {san}.",
          "ضغط متعدد الخطوط على {to}: {san}."
        ],
        piece_k: [
          "تعديل موقع الملك: {san}.",
          "مركزة الملك في النهاية: {san}."
        ],
        evalWinning: [
          "التقييم يرتفع بوضوح بعد {san}. مسار الفوز محدد.",
          "أفضلية محسوبة عبر {san}."
        ],
        evalLosing: [
          "أفضل مقاومة متاحة: {san}. دقة دفاعية قصوى.",
          "دقة عالية من الخصم. تنفيذ {san}."
        ],
        win: [
          "اكتمل تسلسل الحسم الإجباري. انتهت المباراة.",
          "فوز المحرك مؤكد. راجع شجرة النقلات لتحسين الأداء."
        ],
        loss: [
          "تم التحقق من الهزيمة. دقة بشرية استثنائية!",
          "تم اختراق تقييم المحرك. تهانينا!"
        ],
        draw: [
          "التقييم 0.00. تم الوصول إلى نقطة التعادل.",
          "تعادل مؤكد وفق قوانين الشطرنج."
        ]
      }
    }
  };

  const CONTEXT_BANKS = {
    omar: {
      en: {
        humanBlunder: ["Ooh, wait — did you slip there? Let me play {san}!", "Wait a second, {san} looks really good for me!"],
        endgame: ["Endgame time! Pushing toward {to} with {san}.", "Not many pieces left — let's try {san} cleanly!"]
      },
      ar: {
        humanBlunder: ["أوه، لحظة… هل تركتَ ثغرة؟ لنجرّب {san}!", "انتظر قليلاً، نقلة {san} تبدو رائعة لي الآن!"],
        endgame: ["وصلنا للنهاية! خطوة نحو {to} بـ {san}.", "تبقّت قطع قليلة — لنلعب {san} بهدوء!"]
      }
    },
    lina: {
      en: {
        humanBlunder: ["Spotted the tactical slip! Punishing right away with {san}.", "You left a weakness behind — {san} takes full advantage!"],
        endgame: ["Endgame technique matters: activating via {san}.", "Every tempo counts in the endgame — {san}."]
      },
      ar: {
        humanBlunder: ["التقطتُ الثغرة التكتيكية! الرد السريع بـ {san}.", "تركتَ نقطة ضعف مكشوفة — {san} تستغلها فوراً!"],
        endgame: ["دقة النهايات حاسمة: تنشيط القطع بـ {san}.", "كل نقلة في النهاية مهمّة — {san}."]
      }
    },
    jules: {
      en: {
        humanBlunder: ["Oh là là, mon ami — {san} catches that slip!", "Pardon, mon ami! That inaccuracy invites {san}."],
        endgame: ["Fin de partie, mon ami — quiet elegance with {san}.", "La finale calls for precision: {san}."]
      },
      ar: {
        humanBlunder: ["Oh là là يا mon ami — نقلة {san} تصطاد هذا الخطأ!", "Pardon، mon ami! هذه الهفوة تفتح الباب لـ {san}."],
        endgame: ["نهاية أنيقة يا mon ami — دقة هادئة بـ {san}.", "في النهاية كل خطوة محسوبة: {san}."]
      }
    },
    mei: {
      en: {
        humanBlunder: ["哎呀! Careful — {san} exploits that tactical gap.", "好棋! Your slip lets {san} seize the balance."],
        endgame: ["稳扎稳打 — precision endgame maneuver {san}.", "不错! Endgame control starts with {san}."]
      },
      ar: {
        humanBlunder: ["哎呀! انتبه قليلاً — {san} تستثمر هذه الثغرة.", "好棋! تلك الهفوة تمنح التوازن لنقلة {san}."],
        endgame: ["稳扎稳打 — تقنية نهاية هادئة عبر {san}.", "不错! السيطرة في النهاية تبدأ بـ {san}."]
      }
    },
    achraf: {
      en: {
        humanBlunder: ["Caught it immediately! {san} punishes that slip.", "No free passes at 1900 — {san} strikes right back!"],
        endgame: ["Endgame discipline: improving activity with {san}.", "Clean endgame conversion begins with {san}."]
      },
      ar: {
        humanBlunder: ["التقطتُها فوراً! {san} تعاقب تلك الهفوة.", "لا هدايا في مستوى 1900 — {san} تضرب مباشرة!"],
        endgame: ["انضباط النهايات: تحسين النشاط بـ {san}.", "تحويل النهاية يبدأ بدقة {san}."]
      }
    },
    alien: {
      en: {
        humanBlunder: ["BEEP BEEP! Earthling blunder detected — {san} locks the laser!", "My gambiiit energy triggered a slip! {san}!!"],
        endgame: ["Endgame orbit! Activating cosmic pawns with {san}!", "Few ships remain — {san} steers straight toward promotion!"]
      },
      ar: {
        humanBlunder: ["إنذار فضائي! تم رصد هفوة أرضية — {san} تطلق الليزر!", "فوضى الجامبيت أثمرت! نقلة {san} تضغط بقوة!"],
        endgame: ["مدار النهايات! تحريك القطع المتبقية بـ {san}!", "تبقّت سفن قليلة — {san} تمهّد طريق الترقية!"]
      }
    },
    viktor: {
      en: {
        humanBlunder: ["¡Toma, amigo! You blinked and {san} hits hard!", "¡Órale! Leaving that open invites {san}!"],
        endgame: ["Endgame brawl! No slowing down — {san}!", "Final round, amigo — pushing forward with {san}!"]
      },
      ar: {
        humanBlunder: ["¡Toma يا amigo! لحظة تردد واحد و{san} تضرب بقوة!", "¡Órale! ترك هذا المربع مفتوحاً يستدعي {san}!"],
        endgame: ["معركة النهاية! لا تراجع — {san}!", "الجولة الأخيرة يا amigo — اندفاع نحو {to} بـ {san}!"]
      }
    },
    andrea: {
      en: {
        humanBlunder: ["OH SNAP — you just missed something! {san}!!", "WAIT A SECOND — {san} punishes that right now!!"],
        endgame: ["Endgame sprint! Sending {san} right toward {to}!", "Clutch endgame time — {san} keeps the pressure on!"]
      },
      ar: {
        humanBlunder: ["لحظة!! تركتَ فرصة كبيرة هنا — {san}!!", "أوه! نقلة {san} تعاقب هذا الخطأ فوراً!!"],
        endgame: ["سباق النهاية السريع! إطلاق {san} نحو {to}!", "لحظة الحسم في النهاية — {san} تواصل الضغط!"]
      }
    },
    alexandra: {
      en: {
        humanBlunder: ["Sharp eye — {san} punishes that oversight immediately!", "Botez radar triggered! {san} grabs the initiative."],
        endgame: ["Clean 2000+ endgame technique: {san}.", "Activating every remaining piece cleanly with {san}."]
      },
      ar: {
        humanBlunder: ["رصد دقيق — {san} تعاقب هذا السهو فوراً!", "إنذار تكتيكي! نقلة {san} تخطف المبادرة الآن."],
        endgame: ["تقنية نهاية نظيفة: {san}.", "تنشيط ما تبقّى من القطع بدقة عبر {san}."]
      }
    },
    gotham: {
      en: {
        humanBlunder: ["DANGER LEVELS!! You missed something big — {san}!!", "Wait, did you just hang that?! Straight to Guess the Elo: {san}!"],
        endgame: ["Endgame king activation! Remember the basics: {san}.", "Converting the endgame cleanly with {san} — no stalemate tricks!"]
      },
      ar: {
        humanBlunder: ["مستويات الخطر!! فاتك تفصيل مهم — {san}!!", "مهلاً، هل تركتَ هذه مكشوفة؟! نقلة {san} تعاقب فوراً!"],
        endgame: ["تنشيط الملك في النهاية! أساسيات الفوز بـ {san}.", "تحويل النهاية بهدوء بـ {san} — بلا أي فخ تعادل!"]
      }
    },
    hikaru: {
      en: {
        humanBlunder: ["That's just bad — {san} wins on the spot, takes takes!", "Wait, what?! You blundered into {san}, literally winning."],
        endgame: ["Clean endgame technique — {san}, completely effortless.", "Just squeezing the endgame with {san}, not even close."]
      },
      ar: {
        humanBlunder: ["هذه هفوة مكلفة — {san} تحسم الموقف فوراً!", "مهلاً؟! وقعتَ مباشرة في {san} — الأفضلية لي بالكامل."],
        endgame: ["تقنية نهاية نظيفة وسريعة — {san} بلا عناء.", "ضغط هادئ في النهاية بـ {san} حتى الحسم."]
      }
    },
    hikaru_blind: {
      en: {
        humanBlunder: ["I don't even need icons to see that blunder — {san}!", "Visualized it instantly: {san} punishes that slip."],
        endgame: ["Blindfold endgame calculation: {san} locks down {to}.", "Clean mental geometry in the endgame — {san}."]
      },
      ar: {
        humanBlunder: ["لا أحتاج رؤية القطع لألتقط هذه الهفوة — {san}!", "تصوّرتُها ذهنياً فوراً: {san} تعاقب الخطأ."],
        endgame: ["حساب النهايات في الشطرنج الأعمى: {san} تسيطر على {to}.", "هندسة ذهنية صافية في النهاية — {san}."]
      }
    },
    sindarov: {
      en: {
        humanBlunder: ["Exact calculation: {san} exploits that inaccuracy cleanly.", "That mistake opens the door — {san} strikes immediately."],
        endgame: ["Olympiad endgame precision: {san}.", "Converting the structural edge in the endgame with {san}."]
      },
      ar: {
        humanBlunder: ["حساب دقيق: {san} تستثمر تلك الهفوة فوراً.", "ذلك الخطأ فتح الدفاع — ضربة سريعة بـ {san}."],
        endgame: ["دقة الأولمبياد في النهايات: {san}.", "تحويل الأفضلية الهيكلية في النهاية بـ {san}."]
      }
    },
    magnus: {
      en: {
        humanBlunder: ["Tiny slip, big consequences — {san} takes control.", "You gave me a target. {san} doesn't forgive mistakes."],
        endgame: ["My favorite phase of chess. {san} begins the squeeze.", "Pure endgame patience — {san} leaves zero counterplay."]
      },
      ar: {
        humanBlunder: ["هفوة صغيرة بعواقب كبيرة — {san} تفرض السيطرة.", "منحتني هدفاً واضحاً. {san} لا ترحم الأخطاء."],
        endgame: ["مرحلتي المفضلة في الشطرنج: {san} تبدأ الضغط.", "صبر النهايات الخالص — {san} تغلق كل لعب مضاد."]
      }
    },
    magnus_blind: {
      en: {
        humanBlunder: ["Even blindfolded, {san} punishes that inaccuracy right away.", "Felt that slip in my head instantly — {san}."],
        endgame: ["Blindfold endgame squeeze: {san} tightens the grip on {to}.", "Just pure endgame feel in the dark — {san}."]
      },
      ar: {
        humanBlunder: ["حتى معصوب العينين، {san} تعاقب هذه الهفوة فوراً.", "شعرتُ بالثغرة في تصوري الذهني حالاً — {san}."],
        endgame: ["ضغط النهايات في الشطرنج الأعمى: {san} تحكم القبضة على {to}.", "إحساس النهايات الصافي بلا رؤية — {san}."]
      }
    },
    tal: {
      en: {
        humanBlunder: ["Ah! The dark forest claimed another victim — {san}!!", "A fatal hesitation! {san} unleashes tactical chaos!"],
        endgame: ["Even in the endgame, fire burns bright: {san}!", "Pawns sprint, kings tremble — {san}!"]
      },
      ar: {
        humanBlunder: ["آه! الغابة المظلمة اصطادت ضحية جديدة — {san}!!", "تردد قاتل! {san} تطلق عاصفة تكتيكية!"],
        endgame: ["حتى في النهايات تشتعل النار: {san}!", "البيادق تنطلق والملوك ترتجف — {san}!"]
      }
    },
    fischer: {
      en: {
        humanBlunder: ["Refuted cleanly! {san} exposes the flaw immediately.", "Inaccurate move — {san} proves it on the board."],
        endgame: ["Endgame clarity: {san} — exact and forceful.", "Pure technique decides the endgame: {san}."]
      },
      ar: {
        humanBlunder: ["تفنيد نظيف! {san} تكشف الخلل فوراً.", "نقلة غير دقيقة — {san} تثبت ذلك على الرقعة."],
        endgame: ["وضوح النهاية: {san} — دقيقة وحاسمة.", "التقنية الخالصة تحسم النهاية: {san}."]
      }
    },
    kasparov: {
      en: {
        humanBlunder: ["Ruthless punish! {san} crushes that slip with full energy.", "You gave up the initiative — {san} takes over immediately!"],
        endgame: ["Dynamic endgame power: {san} keeps full tension!", "Dominating the remaining squares with {san}."]
      },
      ar: {
        humanBlunder: ["عقاب صارم! {san} تسحق تلك الهفوة بطاقة كاملة.", "تخليتَ عن المبادرة — {san} تسيطر فوراً!"],
        endgame: ["قوة ديناميكية حتى في النهاية: {san} تبقي الضغط!", "هيمنة على المربعات المتبقية بـ {san}."]
      }
    },
    stockfish: {
      en: {
        humanBlunder: ["Evaluation swing >= 2.00 detected. Executing refutation {san}.", "Suboptimal human move flagged. Playing {san}."],
        endgame: ["Endgame tablebase precision engaged: {san}.", "Passed-pawn & king metric optimized via {san}."]
      },
      ar: {
        humanBlunder: ["رُصد هبوط تقييم >= 2.00. تنفيذ الرد القاطع {san}.", "نقلة بشرية دون المثلى. تشغيل {san}."],
        endgame: ["تفعيل دقة جداول النهايات: {san}.", "تحسين مسار البيدق السالك والملك عبر {san}."]
      }
    }
  };

  const recentLines = new Map();
  function rememberLine(cacheKey, line) {
    const arr = recentLines.get(cacheKey) || [];
    arr.push(line);
    if (arr.length > 4) arr.shift();
    recentLines.set(cacheKey, arr);
  }

  function classifyMoveCategory({ eventType = "move", botKey = "omar", move = null, ply = 0, cpBot = null, humanCpLoss = 0, isEndgame = false } = {}) {
    if (eventType === "start" || eventType === "win" || eventType === "loss" || eventType === "draw") {
      return eventType;
    }
    if (!move) return "opening";

    const san = String(move.san || "");
    const flags = String(move.flags || "");

    if (botKey === "alien") {
      const cleanSan = san.replace(/[+#!?]+$/g, "");
      if (cleanSan === "Nxf7") return "gambitSac";
      if (cleanSan === "Ne6") return "martianSac";
      if (cleanSan === "Ne5" && Number(ply) >= 13 && Number(ply) <= 18) return "martianFollow";
      if (cleanSan === "Ng5" && Number(ply) <= 12) return "gambitNg5";
    }

    if (flags.includes("p") || san.includes("=") || move.promotion) return "promotion";
    if (san.includes("+") || san.includes("#")) return "check";
    if (flags.includes("k") || flags.includes("q") || san.startsWith("O-O")) return "castle";

    if (move.captured) {
      if (move.captured === "q" || move.captured === "r") return "captureHigh";
      return "captureMinor";
    }

    if (Number(ply) >= 8 && Number(humanCpLoss) >= 135) return "humanBlunder";

    if (typeof cpBot === "number" && Number.isFinite(cpBot) && Number(ply) >= 10) {
      if (cpBot >= 260) return "evalWinning";
      if (cpBot <= -260) return "evalLosing";
    }

    if (Number(ply) <= 8) return "opening";
    if (isEndgame && Number(ply) >= 22) return "endgame";

    const pType = String(move.piece || "p").toLowerCase();
    const pieceCat = `piece_${pType}`;
    return pieceCat;
  }

  function getBotMoveDialogue({ bot = null, eventType = "move", move = null, ply = 0, lang = "en", cpBot = null, humanCpLoss = 0, isEndgame = false, openingName = "" } = {}) {
    const botKey = resolveBotKey(bot);
    const l = lang === "ar" ? "ar" : "en";
    const bank = BANKS[botKey]?.[l] || BANKS.omar[l];
    const ctxBank = CONTEXT_BANKS[botKey]?.[l] || CONTEXT_BANKS.omar[l];
    const category = classifyMoveCategory({ eventType, botKey, move, ply, cpBot, humanCpLoss, isEndgame });

    let pool = bank[category] || ctxBank[category];
    if (!Array.isArray(pool) || !pool.length) {
      pool = bank.opening || bank.start || [""];
    }

    const san = move?.san || "";
    const to = move?.to || "";
    const from = move?.from || "";
    const capType = move?.captured ? String(move.captured).toLowerCase() : "";
    const cap = capType ? (PIECE_NAMES[l][capType] || capType) : "";

    const baseIdx = hashMoveSeed(san, ply, category) % pool.length;
    const cacheKey = `${botKey}:${l}`;
    const recent = recentLines.get(cacheKey) || [];
    let chosenText = fmt(pool[baseIdx], { san, to, from, cap });
    if (pool.length > 1 && recent.includes(chosenText)) {
      for (let off = 1; off < pool.length; off++) {
        const cand = fmt(pool[(baseIdx + off) % pool.length], { san, to, from, cap });
        if (!recent.includes(cand)) {
          chosenText = cand;
          break;
        }
      }
    }
    if (category === "opening" && openingName && openingName !== "Starting Position" && Number(ply) >= 3 && Number(ply) <= 6 && !chosenText.includes(openingName)) {
      chosenText = l === "ar" ? `${chosenText} (${openingName})` : `${chosenText} (${openingName})`;
    }
    rememberLine(cacheKey, chosenText);

    return {
      botKey,
      category,
      text: chosenText
    };
  }

  const PICKER_INTROS = {
    omar: {
      en: "I'm just warming up on the board! Let's play a friendly game and practice basics together.",
      ar: "أنا في بداية طريقي على الرقعة! لنلعب جولة ممتعة ونتدرّب على الأساسيات معاً."
    },
    lina: {
      en: "Watch your back rank and loose pawns — I'm getting sharper at spotting combinations!",
      ar: "راقب الصف الخلفي والبيادق غير المحمية — أصبحتُ أسرع في اقتناص التكتيكات!"
    },
    jules: {
      en: "Mon ami! Let's enjoy a clean, classical café duel with active bishops and tactics.",
      ar: "Mon ami! لنستمتع بمباراة كلاسيكية أنيقة مليئة بالخطط والفيلة النشطة."
    },
    mei: {
      en: "慢慢来 (Take your time). Clean pawn structure and harmony win games in the end.",
      ar: "慢慢来 (تروَّ في التفكير). تناسق القطع وبنية البيادق يحسمان النهاية دائماً."
    },
    achraf: {
      en: "Salam! I'm Achraf Chess (1900 Elo) — sharp openings, clean tactics, zero easy giveaways!",
      ar: "سلام! أنا Achraf Chess بتصنيف 1900 — افتتاحيات متقنة وتكتيكات حادة بلا تنازلات!"
    },
    alien: {
      en: "My gambiiit! My legacyyyy! My precious!! Play Caro-Kann and meet my Alien & Martian Gambits!",
      ar: "جامبيتي! إرثي!! كنزي الثمين!! العب كارو-كان واختبر جامبيت الفضائي والمريخ!"
    },
    viktor: {
      en: "¡Órale amigo! Zero boring draws — sharpen your tactics before I storm your king!",
      ar: "¡Órale amigo! لا مكان للتعادلات المملة… استعد لهجوم شرس على ملكك!"
    },
    andrea: {
      en: "I'm Andrea Botez (1837 FIDE). Fast tactics, fearless attacks, and zero boring games — let's play!",
      ar: "أنا Andrea Botez (1837 FIDE). تكتيكات سريعة، هجوم جريء، ومباريات كلها حماس!"
    },
    alexandra: {
      en: "I'm Alexandra Botez (2044 FIDE). Expect sharp theory and real calculation — and watch out for traps!",
      ar: "أنا Alexandra Botez (2044 FIDE). استعد للنظرية الحادة والحساب التكتيكي — واحذر الفخاخ!"
    },
    gotham: {
      en: "I'm just a chill guy who can improve your chess game. Pick me — AND SACRIFICE THE ROOK!",
      ar: "أنا مجرد شخص هادئ يمكنه تطوير مستواك في الشطرنج. اخترني… واضحِّ بالقلعة!"
    },
    hikaru: {
      en: "Fast takes, takes, takes! Bring your sharpest prep — I calculate every counter-trick instantly.",
      ar: "حسابات سريعة وتضحيات متتالية! جهّز أقوى افتتاحياتك لأنني أقرأ كل فخ فوراً."
    },
    hikaru_blind: {
      en: "No board icons, pure blindfold visualization. Pick my Elo and test your memory!",
      ar: "بدون رؤية القطع… حساب ذهني خالص! اختر تصنيفي واختبر ذاكرتك الشطرنجية."
    },
    sindarov: {
      en: "I'm Javokhir Sindarov (2782 FIDE). Olympiad champion sharpness — bring your deepest preparation!",
      ar: "أنا جافوخير سينداروف (2782 FIDE). حدّة أبطال الأولمبياد — أرِني أعمق تحضيراتك!"
    },
    magnus: {
      en: "I'm Magnus Carlsen (2804 FIDE). Bring your best endgame technique — I squeeze every edge.",
      ar: "أنا ماغنوس كارلسن (2804 FIDE). جهّز تقنيتك في النهايات لأنني لا أترك أي تفصيلة."
    },
    magnus_blind: {
      en: "Magnus Carlsen blindfolded. Pure 64-square mental visualization — test your calculation against the World No. 1 in the dark!",
      ar: "ماغنوس كارلسن معصوب العينين (شطرنج أعمى). تصور ذهني خارق لـ64 مربعاً — اختبر قدرتك ضد بطل العالم بدون رؤية القطع!"
    },
    tal: {
      en: "I'm Mikhail Tal (2705 FIDE). Step into a deep dark forest of fearless sacrifices where 2+2=5!",
      ar: "أنا ميخائيل تال (2705 FIDE). ادخل غابتي المظلمة المليئة بالتضحيات الساحرة حيث 2+2=5!"
    },
    fischer: {
      en: "I'm Bobby Fischer (2785 FIDE). Best by test — pure truth, sharp tactics, and zero wasted moves.",
      ar: "أنا بوبي فيشر (2785 FIDE). الأفضل بالاختبار — دقة صارمة، تكتيكات حادة، وبلا أي نقلة ضائعة."
    },
    kasparov: {
      en: "I'm Garry Kasparov (2851 FIDE). Deep preparation, relentless initiative, and maximum dynamic pressure!",
      ar: "أنا غاري كاسباروف (2851 FIDE). تحضير عميق، مبادرة لا تتوقف، وضغط ديناميكي هائل!"
    },
    stockfish: {
      en: "Full Stockfish 19 depth with zero mercy. Every inaccuracy will be punished.",
      ar: "قوة Stockfish 19 الكاملة بلا أي تنازل. كل نقلة غير دقيقة ستُعاقب فوراً."
    }
  };

  function getBotPickerIntro(bot, lang = "en") {
    const key = resolveBotKey(bot);
    const l = lang === "ar" ? "ar" : "en";
    return PICKER_INTROS[key]?.[l] || PICKER_INTROS.omar[l];
  }

  /* Preloaded Per-Coach Puzzle Personality Banks (Zero-Gemini Offline Coaching) */
  const PUZZLE_COACH_BANK = {
    atlas: {
      en: {
        start: [
          "Scan all checks, captures, and undefended pieces first — {motif}.",
          "Let's break this down methodically! Look at king safety and {motif}."
        ],
        progress: [
          "Exact calculation! Keep the forcing tempo going to finish {motif}.",
          "Nice first step — calculate the opponent's only legal reply now."
        ],
        wrong: [
          "Hold on — check all forcing checks and captures with your {piece} before settling.",
          "Good try, but that lets the defense escape! Re-scan the king and loose targets."
        ],
        deep: [
          "Look closely at the {from} {piece}: can a forcing strike to {to} decide it?",
          "Follow the forcing geometry: start from the {from} {piece} targeting {to}."
        ],
        hint: [
          "Look at your {piece} on {from} — target {to} ({tactic})!",
          "Spotlight on the {from} {piece}: check how landing on {to} {tactic}."
        ],
        solved: [
          "Clean calculation — pure tactical accuracy!",
          "Textbook execution! You spotted the forcing sequence cleanly."
        ]
      },
      ar: {
        start: [
          "افحص الكشات والأخذ والقطع غير المحمية أولاً — {motif}.",
          "لنحلل الموقف بهدوء: راقب أمان الملك وفرصة {motif}."
        ],
        progress: [
          "حساب سليم! واصل الإيقاع الإجباري لإتمام {motif}.",
          "خطوة ممتازة — احسب الآن الرد الإجباري للخصم!"
        ],
        wrong: [
          "تريّث قليلاً — راجع كل الكشات والتهديدات بالـ{piece} قبل الاختيار.",
          "محاولة جيدة، لكنها تسمح للدفاع بالهرب! أعد فحص المربعات المكشوفة."
        ],
        deep: [
          "ركّز على الـ{piece} في {from}: هل هناك ضربة حاسمة نحو {to}؟",
          "تتبّع الهندسة التكتيكية انطلاقاً من {from} باتجاه {to}."
        ],
        hint: [
          "راقب الـ{piece} في {from} — وجّه الضربة نحو {to} ({tactic})!",
          "تلميح مباشر: حرّك الـ{piece} من {from} إلى {to} ({tactic})!"
        ],
        solved: [
          "حساب نظيف ودقة تكتيكية عالية!",
          "تنفيذ مثالي! قرأتَ السلسلة الإجبارية بالكامل."
        ]
      }
    },
    gotham: {
      en: {
        start: [
          "Chat, stop and look at EVERY check and capture right now — there's {motif} on the board!",
          "Don't just play a random move — look for DANGER LEVELS and {motif}!"
        ],
        progress: [
          "OH YES! Keep pushing — don't stop halfway through {motif}!",
          "AND THE COMBO CONTINUES! Finish the tactical blow now!"
        ],
        wrong: [
          "Whoa, slow down! You didn't check what's hanging on the board — look at your {piece}!",
          "Danger levels! Before trying that, see how your {piece} creates an immediate threat."
        ],
        deep: [
          "Wait... look at that {piece} sitting on {from}! What happens if it slams onto {to}?!",
          "SACRIFICE OR FORK?! Glance at the {from} {piece} aiming straight at {to}!"
        ],
        hint: [
          "Check your {piece} on {from} — launch it straight to {to} ({tactic})!",
          "THE ROOK OR THE KING?! Put the {from} {piece} on {to} ({tactic})!"
        ],
        solved: [
          "BOOM! AND THEY SACRIFICED THE COMBINATION — clean solve!",
          "Pure tactical brilliance! That puzzle didn't stand a chance!"
        ]
      },
      ar: {
        start: [
          "يا صديقي، توقف وانظر لكل كش وأكل الآن — هناك {motif} على الرقعة!",
          "لا تستعجل بنقلة عشوائية — ابحث عن مستويات الخطر وفرصة {motif}!"
        ],
        progress: [
          "يا سلام! واصل الضغط — لا تتوقف في منتصف {motif}!",
          "السلسلة مستمرة! وجّه الضربة القاضية الآن!"
        ],
        wrong: [
          "مهلاً! تسرّعتَ ولم تفحص التهديد المباشر — راقب الـ{piece}!",
          "انتبه لمستويات الخطر! أعد النظر في النقلة الأقوى بالـ{piece}."
        ],
        deep: [
          "لحظة… انظر إلى الـ{piece} في {from}! ماذا يحدث لو هبطت في {to}؟!",
          "هل حان وقت التضحية أو الشوكة؟ ركّز بين {from} و{to}!"
        ],
        hint: [
          "انظر إلى الـ{piece} في {from} — وجّهها نحو {to} ({tactic})!",
          "النقلة السحرية: الـ{piece} من {from} إلى {to} ({tactic})!"
        ],
        solved: [
          "بوم! AND HE SACRIFICED THE COMBINATION — حل رائع!",
          "عبقرية تكتيكية! أنهيتَ اللغز بأسلوب الأساتذة!"
        ]
      }
    },
    magnus: {
      en: {
        start: [
          "It's just chess — stay calm, notice the loose squares, and find {motif}.",
          "Don't overcomplicate it. Spot the weakest defender and calculate {motif}."
        ],
        progress: [
          "Right idea. Now find the cleanest follow-up — precision finishes the job.",
          "Natural move. Convert the forcing sequence without giving any counterplay."
        ],
        wrong: [
          "Too hasty. Look at the whole board — your {piece} has something much stronger.",
          "That misses the point of the position. Check the forcing continuation with your {piece}."
        ],
        deep: [
          "Simple intuition: look at {from} and ask where that {piece} belongs — maybe {to}.",
          "The defense is barely holding. What happens when your {piece} hits {to}?"
        ],
        hint: [
          "Just look at the {piece} on {from} stepping to {to} — {tactic}.",
          "Keep it simple: {from} {piece} to {to} ({tactic})."
        ],
        solved: [
          "Clean and clinical. Just chess.",
          "Smooth calculation. No wasted moves."
        ]
      },
      ar: {
        start: [
          "إنه مجرد شطرنج — اهدأ، لاحظ المربعات الضعيفة، وابحث عن {motif}.",
          "لا تعقّد الحساب. التقط أضعف مدافع ونفّذ {motif}."
        ],
        progress: [
          "فكرة سليمة. الآن ابحث عن التكملة الأنظف دون ترك أي لعب مضاد.",
          "نقلة طبيعية ومنطقية. أتمم الفكرة بدقة حتى النهاية."
        ],
        wrong: [
          "متسرعة قليلاً. انظر للرقعة كاملة — الـ{piece} تملك ما هو أقوى بكثير.",
          "هذه تفوّت جوهر الموقف. راجع النقلات الإجبارية بالـ{piece}."
        ],
        deep: [
          "ببديهة هادئة: انظر إلى {from} واسأل إلى أين تنتمي الـ{piece} — جرّب {to}.",
          "الدفاع على حافة الانهيار؛ ماذا يحدث عندما تضرب الـ{piece} مربع {to}؟"
        ],
        hint: [
          "حرّك الـ{piece} من {from} إلى {to} — {tactic}.",
          "بكل بساطة: الـ{piece} من {from} نحو {to} ({tactic})."
        ],
        solved: [
          "أداء نظيف وحاسم. إنه مجرد شطرنج.",
          "حساب سلس بلا أي نقلة زائدة."
        ]
      }
    },
    alexandra: {
      en: {
        start: [
          "Let's find the sharpest move cleanly — zero Botez Gambits! Look for {motif}.",
          "Scan the tactical checks and pins first; {motif} is waiting right here."
        ],
        progress: [
          "Yes! That's the exact 2000+ tactical intuition — keep converting {motif}!",
          "Super clean! Follow the forcing line all the way through."
        ],
        wrong: [
          "Careful — don't blunder into a Botez Gambit! Re-check what your {piece} attacks.",
          "Wait, triple-check that! There is a far cleaner strike starting with your {piece}."
        ],
        deep: [
          "Check out the {from} {piece} — there's real pressure aimed toward {to}!",
          "Notice the alignment! Look at how {from} connects straight into {to}."
        ],
        hint: [
          "Focus on your {piece} at {from} and play toward {to} ({tactic})!",
          "Quick tip: send the {from} {piece} to {to} — it {tactic}!"
        ],
        solved: [
          "So clean! Zero blunders and a gorgeous tactical finish!",
          "Nailed it! Sharp calculation from start to finish!"
        ]
      },
      ar: {
        start: [
          "لنجد أدق نقلة دون أي تسرّع — لا مجال لـ Botez Gambit! ابحث عن {motif}.",
          "افحص الكشات والربط أولاً؛ فرصة {motif} واضحة أمامك."
        ],
        progress: [
          "نعم! هذه بديهة تكتيكية رائعة — واصل حسم {motif}!",
          "نظيف جداً! أكمِل الخط الإجباري حتى نهايته."
        ],
        wrong: [
          "انتبهي لا تقع في فخ التسرع! راجع ما يهاجمه الـ{piece} الآن.",
          "تحقق ثلاث مرات أولاً! هناك ضربة أنظف بكثير تبدأ بالـ{piece}."
        ],
        deep: [
          "راقب الـ{piece} في {from} — هناك ضغط حقيقي نحو {to}!",
          "انتبه للمحاذاة على الرقعة: كيف يربط مربع {from} مع {to}؟"
        ],
        hint: [
          "ركّز على الـ{piece} في {from} والعب نحو {to} ({tactic})!",
          "تلميح سريع: انقل الـ{piece} من {from} إلى {to} ({tactic})!"
        ],
        solved: [
          "رائع ونظيف! بدون أي هفوة وبإنهاء تكتيكي أنيق!",
          "أحسنت! حساب حاد من البداية للنهاية!"
        ]
      }
    },
    andrea: {
      en: {
        start: [
          "LET'S GO! Look for the wildest, sharpest tactic — {motif} is right there!",
          "Full send energy — spot the forcing checks and {motif} right away!"
        ],
        progress: [
          "OH SNAP, YOU FOUND IT! Keep the attack rolling to finish {motif}!",
          "YESSS! One more clutch move — don't take your foot off the gas!"
        ],
        wrong: [
          "Whoa hold up — not that one! Check the forcing strike with your {piece}!",
          "Wait no! Your {piece} has a way spicier tactical hit!"
        ],
        deep: [
          "LOOK AT {from}! Send that {piece} flying toward {to}!",
          "Spotted it yet?! Check what happens when the {from} {piece} lands on {to}!"
        ],
        hint: [
          "SEND IT! {piece} from {from} to {to} — {tactic}!",
          "Hype hint: move your {from} {piece} to {to} ({tactic})!"
        ],
        solved: [
          "LET'S GOOO!! Absolute tactical clutch!",
          "BOOM!! That finish was pure highlight-reel chess!"
        ]
      },
      ar: {
        start: [
          "هياا! ابحث عن أشرس وأسرع ضربة تكتيكية — {motif} جاهزة أمامك!",
          "طاقة هجومية كاملة — التقط الكش الإجباري و{motif} فوراً!"
        ],
        progress: [
          "يا سلااام، وجدتها! واصل الهجوم ولا تتوقف قبل إتمام {motif}!",
          "رائع! تبقّت الضربة الحاسمة — لا ترفع قدمك عن الهجوم!"
        ],
        wrong: [
          "لحظة توقف — ليست هذه! فتش عن الضربة الإجبارية بالـ{piece}!",
          "مهلاً! الـ{piece} يملك نقلة أخطر وأقوى بكثير!"
        ],
        deep: [
          "انظر إلى {from}! أطلق الـ{piece} بسرعة نحو {to}!",
          "هل لمحتها؟ ماذا يحدث حين تهبط الـ{piece} من {from} في {to}؟"
        ],
        hint: [
          "انطلق! الـ{piece} من {from} إلى {to} — {tactic}!",
          "تلميح ناري: حرّك الـ{piece} من {from} إلى {to} ({tactic})!"
        ],
        solved: [
          "بوووم!! حسم تكتيكي خرافي!",
          "مذهل!! هذه النهاية تستحق الإعادة من جمالها!"
        ]
      }
    },
    nadia: {
      en: {
        start: [
          "Take a breath and notice the harmony of the board — look gently for {motif}.",
          "Let's trace king safety and undefended squares together to uncover {motif}."
        ],
        progress: [
          "Lovely move! Continue guiding the pieces smoothly through {motif}.",
          "Great focus — notice how forced the defense is now."
        ],
        wrong: [
          "Almost! Slow down and look at what your {piece} can accomplish cleanly.",
          "Notice the opponent's defense — try a more forcing option with your {piece}."
        ],
        deep: [
          "Gently inspect your {piece} on {from}: see how {to} changes everything.",
          "Trace the line from {from} to {to} — there is a quiet beauty in that tactic."
        ],
        hint: [
          "Try guiding your {piece} from {from} toward {to} ({tactic}).",
          "Look at {from} -> {to} with your {piece}: it {tactic}."
        ],
        solved: [
          "Beautifully solved! Patience and clarity always win.",
          "Well done — calm, thoughtful, and exact!"
        ]
      },
      ar: {
        start: [
          "خذ نفساً هادئاً وراقب تناسق الرقعة — ابحث بلطف عن {motif}.",
          "لنتتبّع أمان الملك والمربعات الضعيفة معاً لاكتشاف {motif}."
        ],
        progress: [
          "نقلة جميلة! واصل توجيه القطع بسلاسة لإتمام {motif}.",
          "تركيز رائع — لاحظ كيف أصبح الدفاع مقيّداً الآن."
        ],
        wrong: [
          "قريب جداً! تمهّل وانظر لما يمكن للـ{piece} فعله بدقة أكبر.",
          "انتبه لدفاع الخصم — جرّب خياراً أكثر إجباراً بالـ{piece}."
        ],
        deep: [
          "تأمّل الـ{piece} في {from}: لاحظ كيف يغيّر مربع {to} كل الموقف.",
          "تتبّع المسار من {from} إلى {to} — هناك فكرة أنيقة في هذا التكتيك."
        ],
        hint: [
          "جرّب توجيه الـ{piece} من {from} نحو {to} ({tactic}).",
          "انظر إلى المسار {from} ← {to} بالـ{piece}: إنها {tactic}."
        ],
        solved: [
          "حل رائع وهادئ! الصبر والوضوح ينتصران دائماً.",
          "أحسنت — تفكير متزن ودقيق!"
        ]
      }
    },
    viktor: {
      en: {
        start: [
          "¡Órale! Attack mode ON — no quiet moves, look straight for {motif}!",
          "Show no mercy on the king! Find {motif} and crush the defense!"
        ],
        progress: [
          "¡Fuego! That's the strike — keep pressing the tactical edge!",
          "Zero mercy now — finish the combination cleanly!"
        ],
        wrong: [
          "Too soft, amigo! Look at the sharpest blow with your {piece}!",
          "Don't let them breathe — find the forcing attack with your {piece}!"
        ],
        deep: [
          "Fire from {from}! Check how your {piece} smashes into {to}!",
          "Target locked: {from} {piece} straight toward {to}!"
        ],
        hint: [
          "Strike! Send the {from} {piece} to {to} ({tactic})!",
          "Full attack: {from} -> {to} with the {piece} ({tactic})!"
        ],
        solved: [
          "¡Magnífico! Tactical knockout — zero defense left!",
          "Direct hit! Brutal and clean!"
        ]
      },
      ar: {
        start: [
          "¡Órale! وضع الهجوم الكامل مُفعّل — لا نقلات هادئة، ابحث عن {motif}!",
          "لا رحمة مع ملك الخصم! التقط {motif} وحطّم الدفاع!"
        ],
        progress: [
          "نار يا بطل! استمر في الضغط التكتيكي دون توقف!",
          "حان وقت الحسم — وجّه الضربة القاضية!"
        ],
        wrong: [
          "هادئة أكثر من اللازم! ابحث عن أقسى ضربة بالـ{piece}!",
          "لا تترك للخصم فرصة للتنفس — فتش عن الهجوم الإجباري بالـ{piece}!"
        ],
        deep: [
          "أطلق النيران من {from}! شاهد كيف تقتحم الـ{piece} مربع {to}!",
          "الهدف محدد: الـ{piece} من {from} مباشرة إلى {to}!"
        ],
        hint: [
          "اضرب الآن! حرّك الـ{piece} من {from} إلى {to} ({tactic})!",
          "هجوم شامل: {from} ← {to} بالـ{piece} ({tactic})!"
        ],
        solved: [
          "¡Magnífico! ضربة تكتيكية قاضية بلا أي مخرج!",
          "إصابة مباشرة! هجوم شرس ونظيف!"
        ]
      }
    },
    mei: {
      en: {
        start: [
          "Calculate quietly before moving — harmony reveals {motif}.",
          "Check every square carefully; look for {motif} hidden in the structure."
        ],
        progress: [
          "Balanced and exact. Now finish the sequence with equal care.",
          "Precise step — maintain control over every critical square."
        ],
        wrong: [
          "Look deeper before committing. Your {piece} controls a stronger line.",
          "Structural patience pays off — re-examine forcing options for your {piece}."
        ],
        deep: [
          "Study the piece coordination from {from} toward {to}.",
          "Notice what changes when the {from} {piece} arrives on {to}."
        ],
        hint: [
          "Focus on {from} -> {to} with your {piece} ({tactic}).",
          "Quiet precision: {from} {piece} to {to} ({tactic})."
        ],
        solved: [
          "Harmony and precision — cleanly solved!",
          "Calculated with true positional balance."
        ]
      },
      ar: {
        start: [
          "احسب بهدوء قبل التحرك — تناسق القطع يكشف {motif}.",
          "افحص كل مربع بعناية؛ هناك {motif} وسط بنية الرقعة."
        ],
        progress: [
          "توازن ودقة عالية. أتمم السلسلة بنفس الهدوء والتركيز.",
          "خطوة دقيقة — حافظ على السيطرة على المربعات الحرجة."
        ],
        wrong: [
          "تعمّق أكثر قبل الحسم. الـ{piece} تتحكم في خط أقوى.",
          "الصبر التكتيكي يُثمر — أعد فحص الخيارات الإجبارية للـ{piece}."
        ],
        deep: [
          "ادرس تنسيق القطع بين {from} و{to}.",
          "لاحظ التغيّر الحاسم عند وصول الـ{piece} من {from} إلى {to}."
        ],
        hint: [
          "ركّز على المسار {from} ← {to} بالـ{piece} ({tactic}).",
          "دقة هادئة: الـ{piece} من {from} إلى {to} ({tactic})."
        ],
        solved: [
          "انسجام ودقة عالية — حل مثالي!",
          "حساب متوازن وفق أصول الشطرنج العميقة."
        ]
      }
    }
  };

  const MOTIF_LABELS = {
    en: {
      mate: "a decisive checkmate pattern",
      fork: "a double attack / fork",
      pin: "a pin or skewer tactic",
      endgame: "a winning endgame conversion",
      gambit: "a sharp gambit punish",
      daily: "the key daily tactic"
    },
    ar: {
      mate: "نمط كش مات حاسم",
      fork: "شوكة أو هجوم مزدوج",
      pin: "ربط أو سيخ تكتيكي",
      endgame: "تقنية حسم في النهاية",
      gambit: "تكتيك حاد لمعاقبة الخصم",
      daily: "التكتيك الرئيسي اليومي"
    }
  };

  function buildTacticPhrase(mvMeta, l) {
    if (!mvMeta) return l === "ar" ? "يحسم الموقف" : "wins the position";
    if (mvMeta.isMate) return l === "ar" ? "يوجّه كش مات فوراً" : "delivers instant checkmate";
    if (mvMeta.isPromo && mvMeta.isCheck) return l === "ar" ? "يرقّي البيدق مع كش" : "promotes with check";
    if (mvMeta.isPromo) return l === "ar" ? "يرقّي البيدق إلى وزير" : "promotes the passed pawn";
    if (mvMeta.isCheck && mvMeta.isCapture) return l === "ar" ? "يأكل مع كش إجباري" : "captures with forcing check";
    if (mvMeta.isCheck) return l === "ar" ? "يوجّه كشاً إجبارياً" : "gives a forcing check";
    if (mvMeta.isCapture) return l === "ar" ? "يقتنص قطعة مهمة" : "wins key material";
    return l === "ar" ? "يخلق تهديداً حاسماً" : "creates an unstoppable threat";
  }

  function getPuzzleCoachDialogue({ coachId = "atlas", cat = "mate", stage = "start", mvMeta = null, puzzleTitle = "", lang = "en", stepSeed = 0 } = {}) {
    const l = lang === "ar" ? "ar" : "en";
    const cId = PUZZLE_COACH_BANK[coachId] ? coachId : "atlas";
    const bank = PUZZLE_COACH_BANK[cId][l] || PUZZLE_COACH_BANK.atlas[l];
    const pool = bank[stage] || bank.start;
    const seed = hashMoveSeed(puzzleTitle + "|" + stage + "|" + (mvMeta?.from || ""), stepSeed, cId);
    const tpl = pool[seed % pool.length];
    const pCode = String(mvMeta?.piece || "q").toLowerCase();
    const pieceName = PIECE_NAMES[l][pCode] || PIECE_NAMES[l].q;
    const motif = (MOTIF_LABELS[l][cat] || MOTIF_LABELS[l].mate);
    const tactic = buildTacticPhrase(mvMeta, l);
    return String(tpl || "")
      .replace(/\{motif\}/g, motif)
      .replace(/\{piece\}/g, pieceName)
      .replace(/\{from\}/g, mvMeta?.from || "")
      .replace(/\{to\}/g, mvMeta?.to || "")
      .replace(/\{tactic\}/g, tactic);
  }

  const ALIEN_PUPPET_STATES = ["", "rise", "wg", "chest", "think", "happy", "rip", "brill", "shock hands", "hands", "shut"];
  const ALIEN_TAP_CYCLE = ["wg", "happy", "rip", "think", "shock hands", "hands", "shut"];

  function isAlienGambitLineMove(move = null, historySans = null, ply = 0) {
    const clean = s => String(s || "").replace(/[+#!?]+$/g, "");
    const san = clean(move?.san);
    if (san !== "Nxf7") return false;
    if (Array.isArray(historySans) && historySans.length > 0) {
      const cleaned = historySans.map(clean);
      const hasNg5 = cleaned.includes("Ng5");
      const hasCaroOrFried = cleaned.includes("c6") || cleaned.includes("Bc4");
      return hasNg5 && hasCaroOrFried;
    }
    return (Number(ply) || 0) <= 16;
  }

  function resolveAlienPuppetReaction({
    event = "idle",
    move = null,
    historySans = null,
    ply = 0,
    cpBot = null,
    humanCpLoss = 0,
    humanClsCode = "",
    botClsCode = "",
    isBrilliant = false,
    result = null,
    isCheck = false,
    isCheckmate = false,
    tapIndex = 0
  } = {}) {
    const ev = String(event || "idle");
    const san = String(move?.san || "");
    const flags = String(move?.flags || "");
    const cap = move?.captured ? String(move.captured).toLowerCase() : "";
    const p = Number(ply) || 0;
    const hasCheck = Boolean(isCheck || san.includes("+") || san.includes("#"));
    const hasMate = Boolean(isCheckmate || san.includes("#"));
    const isPromo = Boolean(move?.promotion || flags.includes("p") || san.includes("="));
    const isAlienGambitSac = isAlienGambitLineMove(move, historySans, p);

    if (ev === "tap") {
      const idx = Math.abs(Number(tapIndex) || 0) % ALIEN_TAP_CYCLE.length;
      return { state: ALIEN_TAP_CYCLE[idx], holdMs: 3200, priority: 94, reason: "user_tap" };
    }

    if (ev === "end") {
      if (result === "win") {
        return { state: "rip", holdMs: 0, priority: 100, reason: "bot_win_rip" };
      }
      if (result === "loss") {
        if (hasMate) return { state: "shock hands", holdMs: 0, priority: 100, reason: "bot_checkmated" };
        return { state: "shut", holdMs: 0, priority: 100, reason: "bot_loss" };
      }
      return { state: "hands", holdMs: 0, priority: 100, reason: "draw" };
    }

    if (ev === "start") {
      return { state: "rise", holdMs: 1850, priority: 90, reason: "match_start" };
    }

    if (ev === "hero") {
      return { state: "wg", holdMs: 2600, priority: 40, reason: "hero_preview" };
    }

    if (ev === "thinking") {
      return { state: "think", holdMs: 0, priority: 60, reason: "bot_thinking" };
    }

    if (ev === "botMove") {
      if (hasMate) {
        return { state: "rip", holdMs: 4200, priority: 98, reason: "bot_checkmate_rip" };
      }
      if (isAlienGambitSac) {
        return { state: "chest", holdMs: 4200, priority: 98, reason: "alien_gambit_chest" };
      }
      if (isBrilliant || botClsCode === "bril") {
        return { state: "brill", holdMs: 2900, priority: 97, reason: "bot_brilliant_move" };
      }
      if (/^Ne6[+#]?$/.test(san)) {
        return { state: "rip", holdMs: 3600, priority: 95, reason: "martian_gambit_rip" };
      }
      if (/^Ng5[+#]?$/.test(san) && p <= 12) {
        return { state: "wg", holdMs: 2600, priority: 86, reason: "alien_gambit_setup" };
      }
      if (hasCheck || isPromo) {
        return { state: "happy", holdMs: 2900, priority: 84, reason: "bot_check_or_promo" };
      }
      if (cap === "q" || cap === "r") {
        return { state: "happy", holdMs: 3200, priority: 83, reason: "bot_capture_major" };
      }
      if (cap) {
        return { state: "happy", holdMs: 2500, priority: 76, reason: "bot_capture_minor" };
      }
      if (typeof cpBot === "number" && Number.isFinite(cpBot)) {
        if (cpBot >= 220) return { state: "happy", holdMs: 2600, priority: 72, reason: "bot_winning" };
        if (cpBot <= -220) return { state: "hands", holdMs: 2400, priority: 70, reason: "bot_under_pressure" };
      }
      if (p <= 8) {
        return { state: "wg", holdMs: 2200, priority: 64, reason: "bot_opening_wiggle" };
      }
      return { state: "wg", holdMs: 1700, priority: 50, reason: "bot_move" };
    }

    if (ev === "humanMove") {
      if (isAlienGambitSac) {
        return { state: "chest", holdMs: 4200, priority: 98, reason: "human_alien_gambit_chest" };
      }
      if (hasMate) {
        return { state: "shock hands", holdMs: 4200, priority: 98, reason: "human_checkmate" };
      }
      if (hasCheck || cap === "q" || cap === "r") {
        return { state: "shock hands", holdMs: 1500, priority: 86, reason: "human_threat_or_major_capture" };
      }
      if (/^(Kxf7|fxe6)[+#]?$/.test(san) || (/^h6$/.test(san) && p >= 8 && p <= 14) || cap === "b" || cap === "n") {
        return { state: "hands", holdMs: 1200, priority: 76, reason: "human_capture_or_challenge" };
      }
      if (p === 2 && san === "c6") {
        return { state: "wg", holdMs: 1400, priority: 74, reason: "caro_kann_invited" };
      }
      return null;
    }

    if (ev === "humanEval") {
      const code = String(humanClsCode || "");
      const loss = Number(humanCpLoss) || 0;
      if (code === "blun" || code === "miss" || loss >= 180) {
        return { state: "happy", holdMs: 2800, priority: 84, reason: "human_blunder_glee" };
      }
      if (code === "bril" || code === "great") {
        return { state: "shock hands", holdMs: 1800, priority: 87, reason: "human_brilliant" };
      }
      if (typeof cpBot === "number" && Number.isFinite(cpBot) && cpBot <= -300) {
        return { state: "shut", holdMs: 2200, priority: 79, reason: "human_crushing" };
      }
      if (loss >= 95 || code === "mist" || code === "inacc") {
        return { state: "wg", holdMs: 1800, priority: 68, reason: "human_inaccuracy" };
      }
      return null;
    }

    if (ev === "botEval") {
      if (isBrilliant || String(botClsCode || "") === "bril") {
        return { state: "brill", holdMs: 2900, priority: 97, reason: "bot_brilliant_move" };
      }
      return null;
    }

    return { state: "", holdMs: 0, priority: 10, reason: "idle" };
  }

  return {
    resolveBotKey,
    shouldHidePlayerSelfBar,
    classifyMoveCategory,
    getBotMoveDialogue,
    getBotPickerIntro,
    getPuzzleCoachDialogue,
    isAlienGambitLineMove,
    resolveAlienPuppetReaction,
    ALIEN_PUPPET_STATES,
    COACH_PUZZLE_KEYS: Object.keys(PUZZLE_COACH_BANK),
    BOT_KEYS: Object.keys(BANKS)
  };
})();
