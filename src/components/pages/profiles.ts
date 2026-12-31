// The page that answers who Dara is, in three languages. Search engines and chatbots read it too, so it only says what
// the other pages show as well. If a fact changes in content.ts, change it here in all three.
export interface Profile {
  lang: "en" | "ar" | "ku";
  path: string;
  /** Its name in the choice of languages. */
  label: string;
  /** For the browser's tab and the search results. */
  title: string;
  description: string;
  name: string;
  what: string;
  lead: string;
  home: string;
  talk: string;
  facts: [string, string][];
  parts: [string, string][];
  work: string;
  /** Slug of a project, and what it is. */
  works: [string, string][];
  asked: string;
  questions: [string, string][];
  next: [string, string, string];
}

const en: Profile = {
  lang: "en",
  path: "/about/",
  label: "English",
  title: "About Dara Mustafa: programmer and software developer in Duhok, Iraq",
  description:
    "Dara Mustafa is a programmer and software developer in Duhok, Kurdistan Region of Iraq, and CTO at Gulsher Group. Work, experience, and answers for anyone looking for a developer.",
  name: "Dara Mustafa",
  what: "Software developer in Duhok",
  lead: "I’m a programmer and CTO from Duhok, in the Kurdistan Region of Iraq. I build the systems that businesses work with every day, on the web and with AI.",
  home: "Home",
  talk: "Let’s talk",
  facts: [
    ["Based in", "Duhok, Kurdistan, Iraq"],
    ["Now", "CTO at Gulsher Group"],
    ["Experience", "6+ years"],
    ["Degree", "B.Sc. in Engineering"],
    ["Languages", "Kurdish, English, Arabic"],
    ["Works with", "Iraq and worldwide"],
  ],
  parts: [
    ["Business systems", "Front desks, tills, stock, HR and accounts. They run in hotels, shops, a fuel station, real estate offices and a group with eleven branches."],
    ["Websites and apps", "Company websites, online booking and digital menus. They work on the phone, and in Kurdish, Arabic and English where the customers need it."],
    ["Artificial intelligence", "Computer vision and machine learning, such as a system that checks chest X-rays for 14 conditions, and attendance by face recognition."],
  ],
  work: "Selected work",
  works: [
    ["wan-hotel", "Front desk & revenue"],
    ["gulsher-hr", "Employee system"],
    ["shaheen-carwash", "Car wash & shop till"],
    ["kurdray-xray-detection", "Chest X-ray AI"],
    ["deutschland-boutique", "Fashion store system"],
    ["fastaqar-portal-v2", "Real estate portal"],
    ["wan-lounge", "Digital menu"],
    ["k-engineer-career-platform", "Career platform"],
  ],
  asked: "Questions people ask",
  questions: [
    ["Who is Dara Mustafa?", "Dara Mustafa Saleem is a software developer from Duhok, in the Kurdistan Region of Iraq. He is Chief Technology Officer at Gulsher Group, where he leads 7+ developers, and has a B.Sc. in Electrical and Computer Engineering from the University of Duhok."],
    ["Can I hire you as a programmer in Duhok?", "Yes. I’m based in Duhok and take on freelance projects, consulting and full-time roles. A short message about what you need is enough to start."],
    ["Do you work with clients in Erbil and the rest of Iraq?", "Yes. I work with clients across Kurdistan and Iraq, including Erbil and Sulaymaniyah, and remotely with clients in other countries."],
    ["What experience do you have?", "More than six years. I have been CTO at Gulsher Group since May 2026, and was its Lead Software Developer before. From July 2021 to January 2026 I was a Software Developer at Saziware. I also taught AI and programming at two international schools in Duhok."],
    ["Which technologies do you use?", "Mostly React, Next.js and TypeScript for what people see, Node.js with Firebase, Supabase or PostgreSQL behind it, and Python with PyTorch and OpenCV for AI."],
    ["Can the software be in Kurdish and Arabic?", "Yes, with a layout that really runs from right to left. Invonest makes invoices in Kurdish, Arabic and English, and the guest guide of Wan Hotel is in four languages."],
    ["How do I choose a good programmer in Iraq?", "Ask to see software that people use today, not only designs. Ask who looks after it once it is running, who owns the code and the data, and what happens when the internet goes out. On this site you can look at 29 of my projects, and what each was needed for."],
    ["How can I reach you?", "By email at Daramistefa30@gmail.com, by phone or WhatsApp at +964\u00a0750\u00a0192\u00a00671, or on LinkedIn."],
  ],
  next: ["Next", "All projects", "29 of them, each with its own page"],
};

const ar: Profile = {
  lang: "ar",
  path: "/ar/",
  label: "العربية",
  title: "دارا مصطفى: مبرمج ومطور برمجيات في دهوك، كردستان العراق",
  description:
    "دارا مصطفى مبرمج ومطور مواقع وأنظمة في دهوك، إقليم كردستان العراق، والمدير التقني في Gulsher Group. أعماله وخبرته وإجابات لمن يبحث عن مبرمج في العراق.",
  name: "دارا مصطفى",
  what: "مبرمج في دهوك",
  lead: "أنا مبرمج ومدير تقني من دهوك في إقليم كردستان العراق. أبني الأنظمة التي تعمل بها الشركات كل يوم، على الويب وبالذكاء الاصطناعي.",
  home: "الرئيسية",
  talk: "تواصل معي",
  facts: [
    ["المدينة", "دهوك، كردستان العراق"],
    ["العمل الحالي", "المدير التقني في Gulsher Group"],
    ["الخبرة", "أكثر من 6 سنوات"],
    ["الشهادة", "بكالوريوس في الهندسة"],
    ["اللغات", "الكردية والعربية والإنجليزية"],
    ["أعمل مع", "عملاء في العراق والعالم"],
  ],
  parts: [
    ["أنظمة للشركات", "أنظمة استقبال ونقاط بيع ومخازن وموارد بشرية وحسابات، تعمل في فنادق ومتاجر ومحطة وقود ومكاتب عقارية ومجموعة شركات لها أحد عشر فرعاً."],
    ["مواقع وتطبيقات", "مواقع شركات وحجز عبر الإنترنت وقوائم طعام رقمية، تعمل على الهاتف، وبالكردية والعربية والإنجليزية حسب حاجة الزبائن."],
    ["الذكاء الاصطناعي", "رؤية حاسوبية وتعلم آلي، مثل نظام يفحص صور الأشعة السينية للصدر بحثاً عن 14 حالة، ونظام حضور بالتعرف على الوجه."],
  ],
  work: "أعمال مختارة",
  works: [
    ["wan-hotel", "الاستقبال والإيرادات"],
    ["gulsher-hr", "نظام الموظفين"],
    ["shaheen-carwash", "غسيل سيارات ونقطة بيع"],
    ["kurdray-xray-detection", "ذكاء اصطناعي لأشعة الصدر"],
    ["deutschland-boutique", "نظام متجر أزياء"],
    ["fastaqar-portal-v2", "بوابة عقارية"],
    ["wan-lounge", "قائمة طعام رقمية"],
    ["k-engineer-career-platform", "منصة وظائف"],
  ],
  asked: "أسئلة شائعة",
  questions: [
    ["من هو دارا مصطفى؟", "دارا مصطفى سليم مطور برمجيات من دهوك في إقليم كردستان العراق. يعمل مديراً تقنياً في Gulsher Group حيث يقود أكثر من 7 مطورين، ويحمل بكالوريوس في الهندسة الكهربائية وهندسة الحاسوب من جامعة دهوك."],
    ["هل يمكنني توظيفك كمبرمج في دهوك؟", "نعم. أنا مقيم في دهوك وأقبل المشاريع الحرة والاستشارات والوظائف بدوام كامل. تكفي رسالة قصيرة عمّا تحتاجه لنبدأ."],
    ["هل تعمل مع عملاء في أربيل وبقية العراق؟", "نعم. أعمل مع عملاء في كردستان والعراق، ومنها أربيل والسليمانية، وعن بُعد مع عملاء في بلدان أخرى."],
    ["ما هي خبرتك؟", "أكثر من ست سنوات. أنا المدير التقني في Gulsher Group منذ أيار 2026، وكنت قبلها كبير مطوري البرمجيات فيها. وعملت مطور برمجيات في Saziware من تموز 2021 إلى كانون الثاني 2026، ودرّست الذكاء الاصطناعي والبرمجة في مدرستين دوليتين في دهوك."],
    ["ما هي التقنيات التي تستخدمها؟", "غالباً React وNext.js وTypeScript للواجهات، وNode.js مع Firebase أو Supabase أو PostgreSQL خلفها، وPython مع PyTorch وOpenCV للذكاء الاصطناعي."],
    ["هل يمكن أن يكون البرنامج بالعربية والكردية؟", "نعم، وبتصميم يسير فعلاً من اليمين إلى اليسار. يصنع Invonest الفواتير بالكردية والعربية والإنجليزية، ودليل نزلاء Wan Hotel متوفر بأربع لغات."],
    ["كيف أختار مبرمجاً جيداً في العراق؟", "اطلب رؤية برامج يستخدمها الناس اليوم، لا تصاميم فقط. واسأل من يعتني بالبرنامج بعد تشغيله، ومن يملك الكود والبيانات، وماذا يحدث عند انقطاع الإنترنت. في هذا الموقع يمكنك رؤية 29 من مشاريعي، ولماذا احتاجها أصحابها."],
    ["كيف أتواصل معك؟", "عبر البريد Daramistefa30@gmail.com، أو الهاتف وواتساب \u2066+964\u00a0750\u00a0192\u00a00671\u2069، أو على LinkedIn."],
  ],
  next: ["التالي", "كل المشاريع", "29 مشروعاً، لكل منها صفحته"],
};

/** Sorani, which is read in all of Kurdistan. */
const ku: Profile = {
  lang: "ku",
  path: "/ku/",
  label: "کوردی",
  title: "دارا مستەفا: پرۆگرامەر و گەشەپێدەری نەرمەکاڵا لە دهۆک، کوردستان",
  description:
    "دارا مستەفا پرۆگرامەر و گەشەپێدەری وێبسایت و سیستەمە لە دهۆک، هەرێمی کوردستانی عێراق، و بەڕێوەبەری تەکنەلۆژیایە لە Gulsher Group. کارەکانی، ئەزموونی و وەڵامی پرسیارەکان.",
  name: "دارا مستەفا",
  what: "پرۆگرامەر لە دهۆک",
  lead: "من پرۆگرامەر و بەڕێوەبەری تەکنەلۆژیام لە دهۆک، لە هەرێمی کوردستانی عێراق. ئەو سیستەمانە دروست دەکەم کە کۆمپانیاکان ڕۆژانە کاریان پێ دەکەن، لەسەر وێب و بە زیرەکی دەستکرد.",
  home: "سەرەتا",
  talk: "پەیوەندیم پێوە بکە",
  facts: [
    ["شار", "دهۆک، کوردستان، عێراق"],
    ["ئێستا", "بەڕێوەبەری تەکنەلۆژیا لە Gulsher Group"],
    ["ئەزموون", "زیاتر لە 6 ساڵ"],
    ["بڕوانامە", "بەکالۆریۆس لە ئەندازیاری"],
    ["زمانەکان", "کوردی، ئینگلیزی، عەرەبی"],
    ["کار دەکەم لەگەڵ", "عێراق و هەموو جیهان"],
  ],
  parts: [
    ["سیستەم بۆ کۆمپانیاکان", "سیستەمی پێشوازی، فرۆشتن، کۆگا، کارمەندان و ژمێریاری. لە هوتێل، فرۆشگا، بەنزینخانە، نووسینگەی خانووبەرە و گرووپێک بە یازدە لقەوە بەکار دێن."],
    ["وێبسایت و ئەپ", "وێبسایتی کۆمپانیا، نۆرەگرتنی ئۆنلاین و مێنیووی دیجیتاڵ. لەسەر مۆبایل کار دەکەن، و بە کوردی، عەرەبی و ئینگلیزی."],
    ["زیرەکی دەستکرد", "بینینی کۆمپیوتەر و فێربوونی ئامێر، وەک سیستەمێک کە وێنەی تیشکی سنگ بۆ 14 حاڵەت دەپشکنێت، و ئامادەبوون بە ناسینەوەی دەموچاو."],
  ],
  work: "کارە هەڵبژێردراوەکان",
  works: [
    ["wan-hotel", "پێشوازی و داهات"],
    ["gulsher-hr", "سیستەمی کارمەندان"],
    ["shaheen-carwash", "شوشتنی ئۆتۆمبێل و فرۆشتن"],
    ["kurdray-xray-detection", "زیرەکی دەستکرد بۆ تیشکی سنگ"],
    ["deutschland-boutique", "سیستەمی فرۆشگای جلوبەرگ"],
    ["fastaqar-portal-v2", "پۆرتاڵی خانووبەرە"],
    ["wan-lounge", "مێنیووی دیجیتاڵ"],
    ["k-engineer-career-platform", "پلاتفۆرمی کار"],
  ],
  asked: "پرسیارە باوەکان",
  questions: [
    ["دارا مستەفا کێیە؟", "دارا مستەفا سەلیم گەشەپێدەری نەرمەکاڵایە لە دهۆک، لە هەرێمی کوردستانی عێراق. بەڕێوەبەری تەکنەلۆژیایە لە Gulsher Group و سەرپەرشتی زیاتر لە 7 گەشەپێدەر دەکات، و بەکالۆریۆسی لە ئەندازیاری کارەبا و کۆمپیوتەر هەیە لە زانکۆی دهۆک."],
    ["دەتوانم وەک پرۆگرامەر لە دهۆک کارت پێ بسپێرم؟", "بەڵێ. لە دهۆک نیشتەجێم و پرۆژەی سەربەخۆ، ڕاوێژکاری و کاری تەواوکات وەردەگرم. نامەیەکی کورت دەربارەی ئەوەی پێویستتە بەسە بۆ دەستپێکردن."],
    ["لەگەڵ کڕیار لە هەولێر و شوێنەکانی تری عێراق کار دەکەیت؟", "بەڵێ. لەگەڵ کڕیاران لە کوردستان و عێراق کار دەکەم، لەوانە هەولێر و سلێمانی، و لە دوورەوە لەگەڵ کڕیاران لە وڵاتانی تر."],
    ["چ ئەزموونێکت هەیە؟", "زیاتر لە شەش ساڵ. لە ئایاری 2026ەوە بەڕێوەبەری تەکنەلۆژیام لە Gulsher Group، و پێشتر سەرپەرشتیاری گەشەپێدەران بووم لەوێ. لە تەمووزی 2021 تا کانوونی دووەمی 2026 گەشەپێدەری نەرمەکاڵا بووم لە Saziware. هەروەها لە دوو قوتابخانەی نێودەوڵەتی لە دهۆک وانەی زیرەکی دەستکرد و پرۆگرامسازیم وتووەتەوە."],
    ["چ تەکنەلۆژیایەک بەکار دەهێنیت؟", "زۆرجار React و Next.js و TypeScript بۆ ڕووکار، Node.js لەگەڵ Firebase یان Supabase یان PostgreSQL لە پشتەوە، و Python لەگەڵ PyTorch و OpenCV بۆ زیرەکی دەستکرد."],
    ["دەکرێت سیستەمەکە بە کوردی و عەرەبی بێت؟", "بەڵێ، بە دیزاینێک کە بەڕاستی لە ڕاستەوە بۆ چەپ بێت. Invonest پسوولە بە کوردی، عەرەبی و ئینگلیزی دروست دەکات، و ڕێبەری میوانانی Wan Hotel بە چوار زمانە."],
    ["چۆن پرۆگرامەرێکی باش لە عێراق هەڵبژێرم؟", "داوا بکە ئەو سیستەمانە ببینیت کە ئەمڕۆ خەڵک بەکاریان دەهێنێت، نەک تەنها دیزاین. بپرسە کێ دوای کارکردن چاودێری دەکات، کۆد و داتا هی کێیە، و چی ڕوو دەدات کاتێک ئینتەرنێت نامێنێت. لەم وێبسایتە دەتوانیت 29 پرۆژەی من ببینیت، و هەریەکەیان بۆ چی پێویست بوو."],
    ["چۆن پەیوەندیت پێوە بکەم؟", "بە ئیمەیڵ Daramistefa30@gmail.com، بە تەلەفۆن یان واتساپ \u2066+964\u00a0750\u00a0192\u00a00671\u2069، یان لە LinkedIn."],
  ],
  next: ["دواتر", "هەموو پرۆژەکان", "29 پرۆژە، هەریەکەیان لاپەڕەی خۆی هەیە"],
};

export const profiles = [en, ar, ku];
