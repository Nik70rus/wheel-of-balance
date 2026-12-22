// Тексты режимов, вопросы теста и тексты сравнения на трёх языках.
// В каждой сфере 4 утверждения. r: true — обратный вопрос (балл переворачивается).
// Ответ 1..5 пересчитывается в шкалу 1..10: 1 + (среднее − 1) × 9 / 4.

window.QUESTION_KEYS = {
  health: [false, false, false, true],
  career: [false, false, false, true],
  finance: [false, false, false, true],
  family: [false, false, false, true],
  love: [false, false, false, true],
  friends: [false, false, false, true],
  growth: [false, false, false, true],
  leisure: [false, false, false, true]
};

Object.assign(I18N.ru, {
  donateBtn: '⭐ Поблагодарить автора',
  donateText: 'Если тест был полезен, отправьте автору звёзды Telegram. Это добровольная благодарность.',
  donateCustomPh: 'Своё количество: 1–10 000',
  donateBad: 'Нужно целое число от 1 до 10 000.',
  donateLoading: 'Готовим оплату…',
  donateThanks: '💛 Спасибо за поддержку!',
  donateFail: 'Не удалось открыть оплату. Попробуйте ещё раз через минуту.',
  saveImageHint: 'Нажмите на картинку и удерживайте, чтобы сохранить её.',
  chooseMode: 'Выберите формат',
  modes: {
    scale: { title: 'Оценка по шкале', text: 'Быстро оцените каждую сферу от 1 до 10 по ощущениям.', time: '≈ 2 минуты' },
    test: { title: 'Тест с вопросами', text: 'Ответьте на 32 вопроса, и колесо построится по ответам.', time: '≈ 7 минут' },
    both: { title: 'Шкала + тест: сверка', text: 'Сначала оцените сферы сами, затем пройдите тест и сравните ожидания с реальностью.', time: '≈ 9 минут' }
  },
  modeNames: { scale: 'Шкала', test: 'Тест', both: 'Шкала + тест' },
  scaleTitleBoth: 'Шаг 1. Как вы оцениваете сферы сейчас?',
  scaleHintBoth: 'Поставьте оценку по ощущениям. Потом сравним её с результатами теста.',
  testTitle: 'Насколько эти утверждения про вас?',
  testHint: 'Отвечайте про последние 2–3 месяца.',
  likert: ['Совсем не так', 'Скорее не так', 'Отчасти', 'Скорее так', 'Полностью так'],
  stepOf: 'Шаг {n} из {total}',
  next: 'Далее',
  back: 'Назад',
  answerAll: 'Ответьте на все вопросы этой сферы.',
  legendSelf: 'Ваша оценка',
  legendTest: 'Результат теста',
  averageSelf: 'Средняя оценка',
  averageTest: 'Средний по тесту',
  compareTitle: 'Ожидания и реальность',
  compareIntro: 'Сравнение вашей оценки с результатом теста. Разница больше 1,5 балла заметна.',
  colSphere: 'Сфера',
  colSelf: 'Оценка',
  colTest: 'Тест',
  colDiff: 'Разница',
  overTitle: 'Вы оценили выше, чем показал тест',
  overText: 'Возможно, здесь есть то, что не хочется замечать. Посмотрите на ответы внимательнее.',
  underTitle: 'Вы оценили ниже, чем показал тест',
  underText: 'Здесь дела, похоже, лучше, чем вам кажется. Это ресурс, на который можно опереться.',
  matchText: 'Ваши ожидания почти полностью совпадают с результатами теста. Вы хорошо себя чувствуете и понимаете.',
  questions: {
    health: [
      'Я высыпаюсь и просыпаюсь с энергией.',
      'Я регулярно двигаюсь: спорт, прогулки, зарядка.',
      'Я питаюсь так, что чувствую себя хорошо.',
      'Я часто чувствую усталость, боль или недомогание.'
    ],
    career: [
      'Моя работа мне интересна и даёт ощущение смысла.',
      'Я понимаю, как буду расти профессионально в ближайший год.',
      'Мой труд ценят, и я получаю за него признание.',
      'К концу рабочей недели я чувствую себя выжатым(ой).'
    ],
    finance: [
      'Моего дохода хватает на нужное без постоянного стресса.',
      'У меня есть сбережения на непредвиденные расходы.',
      'Я понимаю, куда уходят мои деньги.',
      'Мысли о деньгах часто вызывают у меня тревогу.'
    ],
    family: [
      'Я провожу с семьёй столько времени, сколько хочу.',
      'В семье я чувствую поддержку и понимание.',
      'Я могу открыто говорить с близкими о важном.',
      'Отношения в семье часто бывают напряжёнными.'
    ],
    love: [
      'Я чувствую, что меня любят и ценят.',
      'Мне хватает тепла, внимания и романтики.',
      'Рядом с близким человеком я могу быть собой.',
      'Мне не хватает близости и понимания в личных отношениях.'
    ],
    friends: [
      'Есть люди, к которым я могу обратиться в трудную минуту.',
      'Я регулярно общаюсь с друзьями.',
      'Моё окружение вдохновляет и поддерживает меня.',
      'Мне часто бывает одиноко.'
    ],
    growth: [
      'Я регулярно учусь чему-то новому.',
      'У меня есть цели, которые меня вдохновляют.',
      'Я понимаю себя лучше, чем год назад.',
      'Я чувствую, что застрял(а) на месте.'
    ],
    leisure: [
      'У меня есть время на то, что приносит радость.',
      'Я умею отдыхать без чувства вины.',
      'У меня есть хобби или увлечения, которым я уделяю время.',
      'Я давно не отдыхал(а) по-настоящему.'
    ]
  }
});

Object.assign(I18N.en, {
  donateBtn: '⭐ Thank the author',
  donateText: 'If the test was useful, send the author Telegram Stars. It is a voluntary thank-you.',
  donateCustomPh: 'Custom amount: 1–10,000',
  donateBad: 'Please enter a whole number from 1 to 10,000.',
  donateLoading: 'Preparing payment…',
  donateThanks: '💛 Thank you for your support!',
  donateFail: 'Could not open the payment. Please try again in a minute.',
  saveImageHint: 'Press and hold the image to save it.',
  chooseMode: 'Choose a format',
  modes: {
    scale: { title: 'Rate on a scale', text: 'Quickly rate each area from 1 to 10 based on how you feel.', time: '≈ 2 minutes' },
    test: { title: 'Take the test', text: 'Answer 32 questions and your wheel is built from your answers.', time: '≈ 7 minutes' },
    both: { title: 'Scale + test: compare', text: 'Rate the areas yourself first, then take the test and compare expectations with reality.', time: '≈ 9 minutes' }
  },
  modeNames: { scale: 'Scale', test: 'Test', both: 'Scale + test' },
  scaleTitleBoth: 'Step 1. How would you rate each area right now?',
  scaleHintBoth: 'Go with your gut. We will compare this with your test result.',
  testTitle: 'How true are these statements for you?',
  testHint: 'Think about the last 2–3 months.',
  likert: ['Not at all', 'Rather not', 'Partly', 'Mostly', 'Completely'],
  stepOf: 'Step {n} of {total}',
  next: 'Next',
  back: 'Back',
  answerAll: 'Please answer all questions in this area.',
  legendSelf: 'Your rating',
  legendTest: 'Test result',
  averageSelf: 'Average rating',
  averageTest: 'Test average',
  compareTitle: 'Expectations vs reality',
  compareIntro: 'Your own rating compared with the test result. A gap of more than 1.5 points is significant.',
  colSphere: 'Area',
  colSelf: 'Rating',
  colTest: 'Test',
  colDiff: 'Gap',
  overTitle: 'You rated higher than the test showed',
  overText: 'There may be something here you would rather not notice. Take a closer look at your answers.',
  underTitle: 'You rated lower than the test showed',
  underText: 'Things here seem better than you think. This is a strength you can rely on.',
  matchText: 'Your expectations closely match your test results. You know yourself well.',
  questions: {
    health: [
      'I get enough sleep and wake up with energy.',
      'I move regularly: sport, walks, exercise.',
      'I eat in a way that makes me feel good.',
      'I often feel tired, in pain or unwell.'
    ],
    career: [
      'My work is interesting and gives me a sense of purpose.',
      'I know how I will grow professionally over the next year.',
      'My work is valued and I get recognition for it.',
      'By the end of the work week I feel drained.'
    ],
    finance: [
      'My income covers what I need without constant stress.',
      'I have savings for unexpected expenses.',
      'I know where my money goes.',
      'Thinking about money often makes me anxious.'
    ],
    family: [
      'I spend as much time with my family as I want.',
      'I feel supported and understood in my family.',
      'I can talk openly with my family about important things.',
      'Family relationships are often tense.'
    ],
    love: [
      'I feel loved and appreciated.',
      'I have enough warmth, attention and romance.',
      'I can be myself with the person close to me.',
      'I lack closeness and understanding in my personal relationships.'
    ],
    friends: [
      'There are people I can turn to in hard times.',
      'I keep in touch with friends regularly.',
      'The people around me inspire and support me.',
      'I often feel lonely.'
    ],
    growth: [
      'I regularly learn something new.',
      'I have goals that inspire me.',
      'I understand myself better than a year ago.',
      'I feel stuck.'
    ],
    leisure: [
      'I have time for things that bring me joy.',
      'I can rest without feeling guilty.',
      'I have hobbies that I make time for.',
      'I have not had a real rest in a long time.'
    ]
  }
});

Object.assign(I18N.kk, {
  donateBtn: '⭐ Авторға алғыс айту',
  donateText: 'Тест пайдалы болса, авторға Telegram жұлдыздарын жіберіңіз. Бұл ерікті алғыс.',
  donateCustomPh: 'Өз саныңыз: 1–10 000',
  donateBad: '1-ден 10 000-ға дейінгі бүтін сан керек.',
  donateLoading: 'Төлем дайындалуда…',
  donateThanks: '💛 Қолдауыңызға рахмет!',
  donateFail: 'Төлемді ашу мүмкін болмады. Бір минуттан кейін қайталап көріңіз.',
  saveImageHint: 'Суретті сақтау үшін оны басып, ұстап тұрыңыз.',
  chooseMode: 'Форматты таңдаңыз',
  modes: {
    scale: { title: 'Шкала бойынша бағалау', text: 'Әр саланы сезіміңіз бойынша 1-ден 10-ға дейін тез бағалаңыз.', time: '≈ 2 минут' },
    test: { title: 'Сұрақтары бар тест', text: '32 сұраққа жауап беріңіз, дөңгелек жауаптарыңыз бойынша құрылады.', time: '≈ 7 минут' },
    both: { title: 'Шкала + тест: салыстыру', text: 'Алдымен салаларды өзіңіз бағалаңыз, содан кейін тесттен өтіп, күткеніңізді шындықпен салыстырыңыз.', time: '≈ 9 минут' }
  },
  modeNames: { scale: 'Шкала', test: 'Тест', both: 'Шкала + тест' },
  scaleTitleBoth: '1-қадам. Салаларды қазір қалай бағалайсыз?',
  scaleHintBoth: 'Сезіміңіз бойынша баға қойыңыз. Кейін оны тест нәтижесімен салыстырамыз.',
  testTitle: 'Бұл тұжырымдар сізге қаншалықты сәйкес келеді?',
  testHint: 'Соңғы 2–3 айды ойлап жауап беріңіз.',
  likert: ['Мүлдем олай емес', 'Олай емес сияқты', 'Ішінара', 'Солай сияқты', 'Толығымен солай'],
  stepOf: '{total} қадамның {n}-сі',
  next: 'Әрі қарай',
  back: 'Артқа',
  answerAll: 'Осы саладағы барлық сұраққа жауап беріңіз.',
  legendSelf: 'Сіздің бағаңыз',
  legendTest: 'Тест нәтижесі',
  averageSelf: 'Орташа баға',
  averageTest: 'Тест бойынша орташа',
  compareTitle: 'Күткен мен шындық',
  compareIntro: 'Сіздің бағаңыз бен тест нәтижесін салыстыру. 1,5 балдан асатын айырмашылық маңызды.',
  colSphere: 'Сала',
  colSelf: 'Баға',
  colTest: 'Тест',
  colDiff: 'Айырма',
  overTitle: 'Сіз тест көрсеткеннен жоғары бағаладыңыз',
  overText: 'Мүмкін, мұнда байқағыңыз келмейтін нәрсе бар. Жауаптарыңызға мұқият қараңыз.',
  underTitle: 'Сіз тест көрсеткеннен төмен бағаладыңыз',
  underText: 'Мұнда жағдай сіз ойлағаннан жақсы сияқты. Бұл сүйенуге болатын ресурс.',
  matchText: 'Сіздің күткеніңіз тест нәтижелерімен толықтай дерлік сәйкес келеді. Сіз өзіңізді жақсы түсінесіз.',
  questions: {
    health: [
      'Мен жақсы ұйықтап, қуатты болып оянамын.',
      'Мен үнемі қозғаламын: спорт, серуен, жаттығу.',
      'Мен өзімді жақсы сезінетіндей тамақтанамын.',
      'Мен жиі шаршап, ауырып немесе сырқаттанып жүремін.'
    ],
    career: [
      'Жұмысым маған қызықты және мағына береді.',
      'Алдағы бір жылда кәсіби тұрғыда қалай өсетінімді түсінемін.',
      'Еңбегім бағаланады және мен мойындау аламын.',
      'Жұмыс аптасының соңында мен әбден шаршаймын.'
    ],
    finance: [
      'Табысым тұрақты күйзеліссіз қажеттіліктерге жетеді.',
      'Күтпеген шығындарға жинағым бар.',
      'Ақшамның қайда кететінін түсінемін.',
      'Ақша туралы ойлар мені жиі алаңдатады.'
    ],
    family: [
      'Отбасыммен қалағанымша уақыт өткіземін.',
      'Отбасымда қолдау мен түсіністік сезінемін.',
      'Жақындарыммен маңызды нәрселер туралы ашық сөйлесе аламын.',
      'Отбасындағы қарым-қатынас жиі шиеленісті болады.'
    ],
    love: [
      'Мені жақсы көретінін және бағалайтынын сезінемін.',
      'Маған жылулық, назар және романтика жеткілікті.',
      'Жақын адамымның қасында өзім бола аламын.',
      'Жеке қарым-қатынаста жақындық пен түсіністік жетіспейді.'
    ],
    friends: [
      'Қиын сәтте жүгіне алатын адамдарым бар.',
      'Достарыммен үнемі араласамын.',
      'Айналамдағы адамдар мені шабыттандырып, қолдайды.',
      'Мен жиі жалғыздық сезінемін.'
    ],
    growth: [
      'Мен үнемі жаңа нәрсе үйренемін.',
      'Мені шабыттандыратын мақсаттарым бар.',
      'Өзімді бір жыл бұрынғыдан жақсырақ түсінемін.',
      'Бір орында тұрып қалғандай сезінемін.'
    ],
    leisure: [
      'Қуаныш сыйлайтын нәрселерге уақытым бар.',
      'Кінә сезімінсіз демала аламын.',
      'Уақыт бөлетін хоббиім немесе әуестігім бар.',
      'Көптен бері шынайы демалмадым.'
    ]
  }
});
