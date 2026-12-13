// Тексты сайта на трёх языках. Чтобы поправить перевод, меняйте строки здесь.
// Ключи сфер (health, career, ...) менять нельзя: они используются в таблице.

window.SPHERES = ['health', 'career', 'finance', 'family', 'love', 'friends', 'growth', 'leisure'];

window.SPHERE_COLORS = {
  health: '#4CAF8E',
  career: '#3E7CB1',
  finance: '#E0A526',
  family: '#E06C5A',
  love: '#D65A8D',
  friends: '#8C6BC8',
  growth: '#2BA3B8',
  leisure: '#8BB04A'
};

window.LANGS = {
  en: 'EN',
  kk: 'ҚАЗ',
  ru: 'РУС'
};

window.I18N = {
  ru: {
    htmlLang: 'ru',
    title: 'Колесо баланса',
    tagline: 'Оцените 8 сфер своей жизни и посмотрите, где сейчас больше всего энергии, а где её не хватает.',
    introPoints: [
      'Оценивайте честно, как есть сегодня, а не как хотелось бы.',
      'В конце вы получите колесо, советы и сможете скачать результат.'
    ],
    start: 'Начать',
    stepRate: 'Оцените каждую сферу',
    stepRateHint: 'Передвиньте ползунок: 1 — совсем плохо, 10 — лучше и быть не может.',
    stepAbout: 'О вас',
    stepAboutHint: 'Все поля необязательные. Они помогут, если вы захотите обсудить результат с коучем.',
    name: 'Имя',
    email: 'Email',
    age: 'Возраст',
    consent: 'Я согласен(на) на обработку моих персональных данных в соответствии с',
    consentLink: 'политикой конфиденциальности',
    consentRequired: 'Чтобы сохранить результат, отметьте согласие на обработку данных.',
    emailInvalid: 'Проверьте адрес email.',
    ageInvalid: 'Возраст должен быть числом от 5 до 120.',
    submit: 'Показать результат',
    resultTitle: 'Ваше колесо баланса',
    average: 'Средний балл',
    scores: 'Оценки по сферам',
    tipsTitle: 'На что обратить внимание',
    tipsIntro: 'Сферы с самыми низкими оценками. Маленькие шаги здесь дадут больше всего.',
    balancedTitle: 'Колесо выглядит ровным',
    balancedText: 'Разница между сферами небольшая. Выберите одну сферу, которую хочется поднять на 1 балл за ближайший месяц.',
    downloadPng: 'Скачать картинку',
    downloadPdf: 'Скачать PDF',
    retake: 'Пройти заново',
    saving: 'Сохраняем результат…',
    saved: 'Результат сохранён.',
    saveError: 'Не удалось сохранить результат, но вы можете скачать его.',
    date: 'Дата',
    footer: 'Колесо баланса',
    privacy: 'Политика конфиденциальности',
    admin: 'Админка',
    spheres: {
      health: { name: 'Здоровье', hint: 'Самочувствие, энергия, сон, питание, спорт.' },
      career: { name: 'Карьера и работа', hint: 'Удовлетворённость работой, развитие, смысл.' },
      finance: { name: 'Финансы', hint: 'Доход, сбережения, ощущение финансовой безопасности.' },
      family: { name: 'Семья', hint: 'Отношения с родителями, детьми, близкими.' },
      love: { name: 'Любовь и отношения', hint: 'Партнёрство, близость, романтика.' },
      friends: { name: 'Друзья и окружение', hint: 'Поддержка, общение, люди рядом.' },
      growth: { name: 'Личностный рост', hint: 'Обучение, новые навыки, самопознание.' },
      leisure: { name: 'Отдых и хобби', hint: 'Восстановление, увлечения, радость.' }
    },
    tips: {
      health: [
        'Выберите одну привычку на 2 недели: ложиться спать на 30 минут раньше или гулять 20 минут в день.',
        'Запишитесь на плановый осмотр, который давно откладываете.',
        'Пейте воду и добавьте овощи хотя бы в один приём пищи каждый день.'
      ],
      career: [
        'Запишите, что в работе даёт вам энергию, а что её забирает. Поищите, как добавить первого.',
        'Поставьте одну профессиональную цель на 3 месяца и разбейте её на недельные шаги.',
        'Поговорите с руководителем или наставником о своём развитии.'
      ],
      finance: [
        'Месяц записывайте все траты, чтобы увидеть реальную картину.',
        'Откладывайте фиксированный процент дохода сразу в день зарплаты, даже 5%.',
        'Соберите подушку безопасности хотя бы на 1 месяц расходов.'
      ],
      family: [
        'Запланируйте регулярное время с семьёй без телефонов, например ужин раз в неделю.',
        'Позвоните близкому человеку, с которым давно не говорили.',
        'Скажите родным, за что вы им благодарны.'
      ],
      love: [
        'Устройте свидание или вечер только вдвоём в ближайшие 2 недели.',
        'Спросите партнёра, что для него сейчас важно, и просто выслушайте.',
        'Если вы в поиске, найдите новые места и сообщества, где можно знакомиться.'
      ],
      friends: [
        'Напишите трём друзьям, по которым соскучились, и договоритесь о встрече.',
        'Найдите клуб, курс или сообщество по интересам.',
        'Подумайте, общение с кем забирает силы, и уделите ему меньше времени.'
      ],
      growth: [
        'Выберите одну книгу или курс и уделяйте им 15 минут в день.',
        'Ведите дневник: 5 минут вечером о том, что узнали и чему научились.',
        'Попробуйте за месяц что-то совершенно новое для себя.'
      ],
      leisure: [
        'Внесите отдых в календарь так же, как рабочие встречи.',
        'Вспомните хобби, которое раньше радовало, и уделите ему час на этой неделе.',
        'Устройте себе день без экранов или хотя бы вечер.'
      ]
    }
  },

  en: {
    htmlLang: 'en',
    title: 'Wheel of Balance',
    tagline: 'Rate 8 areas of your life and see where you have plenty of energy and where it is missing.',
    introPoints: [
      'Be honest: rate how things are today, not how you wish they were.',
      'At the end you get your wheel, tips and a downloadable result.'
    ],
    start: 'Start',
    stepRate: 'Rate each area',
    stepRateHint: 'Move the slider: 1 means very poor, 10 means it could not be better.',
    stepAbout: 'About you',
    stepAboutHint: 'All fields are optional. They help if you want to discuss your result with a coach.',
    name: 'Name',
    email: 'Email',
    age: 'Age',
    consent: 'I agree to the processing of my personal data in accordance with the',
    consentLink: 'privacy policy',
    consentRequired: 'To save your result, please tick the consent box.',
    emailInvalid: 'Please check your email address.',
    ageInvalid: 'Age must be a number from 5 to 120.',
    submit: 'Show my result',
    resultTitle: 'Your Wheel of Balance',
    average: 'Average score',
    scores: 'Scores by area',
    tipsTitle: 'Where to focus',
    tipsIntro: 'These are your lowest-rated areas. Small steps here will make the biggest difference.',
    balancedTitle: 'Your wheel looks even',
    balancedText: 'The difference between areas is small. Pick one area you would like to raise by 1 point over the next month.',
    downloadPng: 'Download image',
    downloadPdf: 'Download PDF',
    retake: 'Start over',
    saving: 'Saving your result…',
    saved: 'Your result has been saved.',
    saveError: 'We could not save your result, but you can still download it.',
    date: 'Date',
    footer: 'Wheel of Balance',
    privacy: 'Privacy policy',
    admin: 'Admin',
    spheres: {
      health: { name: 'Health', hint: 'Wellbeing, energy, sleep, nutrition, exercise.' },
      career: { name: 'Career & Work', hint: 'Job satisfaction, growth, sense of purpose.' },
      finance: { name: 'Finances', hint: 'Income, savings, feeling financially secure.' },
      family: { name: 'Family', hint: 'Relationships with parents, children, relatives.' },
      love: { name: 'Love & Relationships', hint: 'Partnership, intimacy, romance.' },
      friends: { name: 'Friends & Social life', hint: 'Support, connection, people around you.' },
      growth: { name: 'Personal growth', hint: 'Learning, new skills, self-discovery.' },
      leisure: { name: 'Rest & Hobbies', hint: 'Recovery, hobbies, joy.' }
    },
    tips: {
      health: [
        'Pick one habit for 2 weeks: go to bed 30 minutes earlier or walk 20 minutes a day.',
        'Book the check-up you have been putting off.',
        'Drink enough water and add vegetables to at least one meal every day.'
      ],
      career: [
        'Write down what at work gives you energy and what drains it. Look for ways to do more of the first.',
        'Set one professional goal for the next 3 months and break it into weekly steps.',
        'Talk to your manager or a mentor about your development.'
      ],
      finance: [
        'Track every expense for a month to see the real picture.',
        'Save a fixed share of your income on payday, even 5%.',
        'Build an emergency fund that covers at least 1 month of expenses.'
      ],
      family: [
        'Schedule regular phone-free family time, for example a weekly dinner.',
        'Call a relative you have not spoken to in a while.',
        'Tell your family what you are grateful to them for.'
      ],
      love: [
        'Plan a date or an evening just for the two of you in the next 2 weeks.',
        'Ask your partner what matters to them right now, and simply listen.',
        'If you are single, try new places and communities where you can meet people.'
      ],
      friends: [
        'Message three friends you miss and arrange to meet.',
        'Find a club, class or community around something you enjoy.',
        'Notice which relationships drain you, and give them less of your time.'
      ],
      growth: [
        'Choose one book or course and give it 15 minutes a day.',
        'Keep a journal: 5 minutes each evening on what you learned.',
        'Try something completely new to you this month.'
      ],
      leisure: [
        'Put rest in your calendar the same way you schedule meetings.',
        'Return to a hobby that used to make you happy and give it an hour this week.',
        'Have a screen-free day, or at least a screen-free evening.'
      ]
    }
  },

  kk: {
    htmlLang: 'kk',
    title: 'Өмір теңгерімі дөңгелегі',
    tagline: 'Өміріңіздің 8 саласын бағалап, қай жерде күш-қуат мол, ал қай жерде жетіспейтінін көріңіз.',
    introPoints: [
      'Шынайы бағалаңыз: қалағаныңызды емес, бүгінгі жағдайды белгілеңіз.',
      'Соңында дөңгелек пен кеңестер аласыз, нәтижені жүктеп алуға болады.'
    ],
    start: 'Бастау',
    stepRate: 'Әр саланы бағалаңыз',
    stepRateHint: 'Жүгірткіні жылжытыңыз: 1 — өте нашар, 10 — бұдан артық болуы мүмкін емес.',
    stepAbout: 'Өзіңіз туралы',
    stepAboutHint: 'Барлық өрістер міндетті емес. Нәтижені коучпен талқылағыңыз келсе, олар көмектеседі.',
    name: 'Аты',
    email: 'Email',
    age: 'Жасы',
    consent: 'Мен дербес деректерімді өңдеуге келісемін, келесі құжатқа сәйкес:',
    consentLink: 'құпиялылық саясаты',
    consentRequired: 'Нәтижені сақтау үшін деректерді өңдеуге келісім белгісін қойыңыз.',
    emailInvalid: 'Email мекенжайын тексеріңіз.',
    ageInvalid: 'Жас 5-тен 120-ға дейінгі сан болуы керек.',
    submit: 'Нәтижені көрсету',
    resultTitle: 'Сіздің теңгерім дөңгелегіңіз',
    average: 'Орташа балл',
    scores: 'Салалар бойынша бағалар',
    tipsTitle: 'Неге назар аудару керек',
    tipsIntro: 'Бұл ең төмен бағаланған салалар. Осы жердегі шағын қадамдар ең үлкен нәтиже береді.',
    balancedTitle: 'Дөңгелек біркелкі көрінеді',
    balancedText: 'Салалар арасындағы айырмашылық аз. Келесі айда 1 баллға көтергіңіз келетін бір саланы таңдаңыз.',
    downloadPng: 'Суретті жүктеу',
    downloadPdf: 'PDF жүктеу',
    retake: 'Қайта өту',
    saving: 'Нәтиже сақталуда…',
    saved: 'Нәтиже сақталды.',
    saveError: 'Нәтижені сақтау мүмкін болмады, бірақ оны жүктеп алуға болады.',
    date: 'Күні',
    footer: 'Өмір теңгерімі дөңгелегі',
    privacy: 'Құпиялылық саясаты',
    admin: 'Әкімші',
    spheres: {
      health: { name: 'Денсаулық', hint: 'Көңіл-күй, қуат, ұйқы, тамақтану, спорт.' },
      career: { name: 'Мансап және жұмыс', hint: 'Жұмысқа қанағаттану, даму, мағына.' },
      finance: { name: 'Қаржы', hint: 'Табыс, жинақ, қаржылық қауіпсіздік сезімі.' },
      family: { name: 'Отбасы', hint: 'Ата-анамен, балалармен, туыстармен қарым-қатынас.' },
      love: { name: 'Махаббат және қарым-қатынас', hint: 'Серіктестік, жақындық, романтика.' },
      friends: { name: 'Достар және орта', hint: 'Қолдау, қарым-қатынас, айналаңыздағы адамдар.' },
      growth: { name: 'Жеке даму', hint: 'Оқу, жаңа дағдылар, өзін-өзі тану.' },
      leisure: { name: 'Демалыс және хобби', hint: 'Күш жинау, қызығушылықтар, қуаныш.' }
    },
    tips: {
      health: [
        '2 аптаға бір әдет таңдаңыз: 30 минут ертерек ұйықтау немесе күніне 20 минут серуендеу.',
        'Көптен бері кейінге қалдырып жүрген медициналық тексеруге жазылыңыз.',
        'Жеткілікті су ішіп, күн сайын кемінде бір тамаққа көкөніс қосыңыз.'
      ],
      career: [
        'Жұмыста сізге не қуат беретінін және нені алатынын жазып алыңыз. Біріншісін көбейту жолын іздеңіз.',
        'Алдағы 3 айға бір кәсіби мақсат қойып, оны апталық қадамдарға бөліңіз.',
        'Өз дамуыңыз туралы басшыңызбен немесе тәлімгермен сөйлесіңіз.'
      ],
      finance: [
        'Нақты жағдайды көру үшін бір ай бойы барлық шығынды жазып отырыңыз.',
        'Жалақы күні табыстың белгілі бір үлесін, тіпті 5%-ын болса да, бірден жинаққа салыңыз.',
        'Кемінде 1 айлық шығынға жететін қауіпсіздік қорын жинаңыз.'
      ],
      family: [
        'Отбасымен телефонсыз тұрақты уақыт жоспарлаңыз, мысалы, аптасына бір рет кешкі ас.',
        'Көптен бері сөйлеспеген жақыныңызға қоңырау шалыңыз.',
        'Туыстарыңызға не үшін алғыс айтатыныңызды айтыңыз.'
      ],
      love: [
        'Алдағы 2 аптада кездесу немесе тек екеуіңізге арналған кеш ұйымдастырыңыз.',
        'Серігіңізден қазір ол үшін не маңызды екенін сұрап, жай ғана тыңдаңыз.',
        'Егер жар іздеп жүрсеңіз, жаңа адамдармен танысуға болатын жаңа орындар мен қауымдастықтарды табыңыз.'
      ],
      friends: [
        'Сағынған үш досыңызға жазып, кездесуге келісіңіз.',
        'Қызығушылығыңыз бойынша клуб, курс немесе қауымдастық табыңыз.',
        'Қандай қарым-қатынас күшіңізді алатынын байқап, оған аз уақыт бөліңіз.'
      ],
      growth: [
        'Бір кітап немесе курс таңдап, оған күніне 15 минут бөліңіз.',
        'Күнделік жүргізіңіз: кешке 5 минут не білгеніңіз туралы жазыңыз.',
        'Осы айда өзіңіз үшін мүлдем жаңа нәрсені байқап көріңіз.'
      ],
      leisure: [
        'Демалысты жұмыс кездесулері сияқты күнтізбеге енгізіңіз.',
        'Бұрын қуаныш сыйлаған хоббиіңізді еске алып, осы аптада оған бір сағат бөліңіз.',
        'Экрансыз бір күн, ең болмаса бір кеш өткізіңіз.'
      ]
    }
  }
};
