// Every visible string lives here. ru is the reference dictionary: en and tr
// must define the same keys, otherwise the merge below would silently show
// Russian text to English or Turkish players.
const ru={
 aimGuide:['Тапни по пушке','нужного цвета'],parkGuide:['Пушки ждут на парковке.','Оставь место!'],skip:'Пропустить',
 lockedGun:n=>'Сначала убери '+n+' '+(n%100>=11 && n%100<=14?'кубиков':n%10===1?'кубик':[2,3,4].includes(n%10)?'кубика':'кубиков'),
 beltFull:'Конвейер полон',pairWait:'Обе пушки должны быть впереди',pairSpace:'Для пары нужны 2 места',launchWait:'Подожди немного',noTarget:'Нет открытых кубиков этого цвета',
 endlessLocked:'Откроется после ур. 10',endlessUnlocked:'Открыт Бесконечный поток!',
 campaign:'Кампания',endless:'Бесконечный',stream:'Бесконечный поток',unlockEndless:'После ур. 10',
 wave:n=>'Волна '+n,best:n=>'Рекорд: '+n,waveWin:n=>'Волна '+n+' пройдена!',
 newBest:n=>'Новый рекорд: '+n,restartRun:'Начать заново (Волна 1)',
 saveWave:'Спасти волну (+1 слот)',clearWave:'Очистить 2 слота',
 motifs:['Медальон','Герб','Маска','Звездолёт','Кристалл','Мандала'],
 adTitle:'Проверка рекламы',adWait:'Награда после просмотра',cancel:'Отменить',noAd:'Реклама сейчас недоступна',
 rescue:'Спасти уровень (+1 слот)',clear:'Вернуть 2 пушки в очередь',
 title:'Блок Бум',level:'Уровень',hard:'Сложный',cubes:'Кубики',belt:'Конвейер',
 buffer:'Парковка',queue:'Очередь',powers:'Бустеры',map:'Карта уровней',sound:'Звук',reset:'Заново',
 hint:'Подсказка',extra:'+1 слот',shuffle:'Перемешать',magnet:'Магнит',
 pick:'Выберите любую пушку в очереди',wait:'Дождитесь конца круга',none:'Решение не найдено. Попробуйте перемешать.',
 noMoves:'Нет доступных ходов',goals:'Цели',
 magnetNone:'В очереди нет глубокой пушки',magnetPark:'Магнит берёт пушки только из очереди',
 win:'Отлично!',done:'Все картины собраны!',lost:'Парковка заполнена',next:'Дальше',retry:'Ещё раз',close:'Закрыть',
 chapters:['Старт','Вкусняшки','Животные','Приключения','Техника','Фэнтези','Легенды'],
 names:'Сердце|Яблоко|Звезда|Уточка|Котик|Гриб|Вишня|Цветок|Алмаз|Кубок|Пицца|Бургер|Пончик|Мороженое|Арбуз|Суши|Торт|Кружка кофе|Клубника|Кекс|Лиса|Панда|Лягушка|Пингвин|Сова|Пчела|Осьминог|Рыбка|Зайчик|Попугай|Ракета|Замок|Корона|Дракон|Робот|Призрак|Меч|Сундук|Планета|Маяк|Машинка|Паровоз|Корабль|Самолёт|Вертолёт|Велосипед|Трактор|Подлодка|Автобус|Спутник|Зелье|Шляпа мага|Щит|Феникс|Единорог|Кристалл|Книга магии|Ключ-артефакт|Кубок огня|Портал|Самурай|Пиратский флаг|Пирамида|Сфинкс|Кракен|Комета|Трон|Фея|Вулкан|Золотой дракон'.split('|')
}
const en={
 hint:'Hint',extra:'+1 slot',shuffle:'Shuffle',magnet:'Magnet',goals:'Goals',
 title:'Block Boom',aimGuide:['Tap a cannon that','matches the blocks'],parkGuide:['Cannons park here.','Keep a slot free!'],skip:'Skip',
 lockedGun:n=>'Clear '+n+' more '+(n===1?'block':'blocks'),beltFull:'Conveyor full',
 pairWait:'Both cannons must be in front',pairSpace:'A pair needs 2 free slots',launchWait:'Wait a moment',noTarget:'No exposed blocks of this color',
 endlessLocked:'Unlocks after level 10',endlessUnlocked:'Endless Stream unlocked!',
 campaign:'Campaign',endless:'Endless',stream:'Endless Stream',unlockEndless:'After level 10',
 wave:n=>'Wave '+n,best:n=>'Best: '+n,waveWin:n=>'Wave '+n+' cleared!',
 newBest:n=>'New best: '+n,restartRun:'Restart (Wave 1)',
 saveWave:'Save wave (+1 slot)',clearWave:'Free 2 slots',
 motifs:['Medallion','Crest','Mask','Starship','Crystal','Mandala'],
 adTitle:'Ad preview',adWait:'Reward after the ad',cancel:'Cancel',noAd:'No ads available right now',
 rescue:'Save level (+1 slot)',clear:'Return 2 cannons to queue',
 level:'Level',hard:'Hard',cubes:'Blocks',belt:'Conveyor',
 buffer:'Parking',queue:'Queue',powers:'Boosters',map:'Level map',sound:'Sound',reset:'Restart',
 pick:'Pick any cannon in the queue',wait:'Wait for the lap to end',none:'No solution found. Try a shuffle.',
 noMoves:'No available moves',
 magnetNone:'No deep cannon in the queue',magnetPark:'Magnet takes cannons from the queue only',
 win:'Great!',done:'All pictures done!',lost:'Parking is full',next:'Next',retry:'Again',close:'Close',
 chapters:['Start','Treats','Animals','Adventure','Machines','Fantasy','Legends'],
 names:'Heart|Apple|Star|Duckling|Kitty|Mushroom|Cherry|Flower|Gem|Trophy|Pizza|Burger|Donut|Ice Cream|Watermelon|Sushi|Cake|Coffee Mug|Strawberry|Cupcake|Fox|Panda|Frog|Penguin|Owl|Bee|Octopus|Fish|Bunny|Parrot|Rocket|Castle|Crown|Dragon|Robot|Ghost|Sword|Chest|Planet|Lighthouse|Car|Train|Ship|Plane|Helicopter|Bike|Tractor|Sub|Bus|Satellite|Potion|Wizard Hat|Shield|Phoenix|Unicorn|Crystal|Spell Book|Artifact Key|Fire Cup|Portal|Samurai|Pirate Flag|Pyramid|Sphinx|Kraken|Comet|Throne|Fairy|Volcano|Golden Dragon'.split('|')
}
const tr={
 hint:'İpucu',extra:'+1 yuva',shuffle:'Karıştır',magnet:'Mıknatıs',goals:'Hedefler',
 title:'Blok Bum',aimGuide:['Bloklarla aynı renkteki','topa dokun'],parkGuide:['Toplar parkta bekler.','Bir yer boş bırak!'],skip:'Atla',
 lockedGun:n=>'Önce '+n+' blok temizle',beltFull:'Bant dolu',
 pairWait:'İki top da önde olmalı',pairSpace:'İkili için 2 boş yer gerekli',launchWait:'Biraz bekle',noTarget:'Bu renkte açık blok yok',
 endlessLocked:'Seviye 10 sonrası açılır',endlessUnlocked:'Sonsuz Akış açıldı!',
 campaign:'Kampanya',endless:'Sonsuz',stream:'Sonsuz Akış',unlockEndless:'Seviye 10 sonrası',
 wave:n=>'Dalga '+n,best:n=>'Rekor: '+n,waveWin:n=>'Dalga '+n+' tamamlandı!',
 newBest:n=>'Yeni rekor: '+n,restartRun:'Baştan başla (Dalga 1)',
 saveWave:'Dalgayı kurtar (+1 yuva)',clearWave:'2 yuvayı boşalt',
 motifs:['Madalyon','Arma','Maske','Yıldız Gemisi','Kristal','Mandala'],
 adTitle:'Reklam kontrolü',adWait:'Ödül reklamdan sonra',cancel:'İptal',noAd:'Şu anda reklam yok',
 rescue:'Seviyeyi kurtar (+1 yuva)',clear:'2 topu kuyruğa geri ver',
 level:'Seviye',hard:'Zor',cubes:'Bloklar',belt:'Bant',
 buffer:'Park',queue:'Kuyruk',powers:'Güçler',map:'Harita',sound:'Ses',reset:'Baştan',
 pick:'Kuyruktan istediğin topu seç',wait:'Turu bekle',none:'Çözüm yok. Karıştırmayı dene.',
 noMoves:'Uygun hamle yok',
 magnetNone:'Kuyrukta derin top yok',magnetPark:'Mıknatıs topu sadece kuyruktan alır',
 win:'Harika!',done:'Tüm resimler tamam!',lost:'Park doldu',next:'Sonraki',retry:'Tekrar',close:'Kapat',
 chapters:['Başlangıç','Lezzetler','Hayvanlar','Macera','Araçlar','Fantastik','Efsaneler'],
 names:'Kalp|Elma|Yıldız|Ördek|Kedicik|Mantar|Kiraz|Çiçek|Elmas|Kupa|Pizza|Hamburger|Donut|Dondurma|Karpuz|Suşi|Pasta|Kahve Fincanı|Çilek|Kek|Tilki|Panda|Kurbağa|Penguen|Baykuş|Arı|Ahtapot|Balık|Tavşan|Papağan|Roket|Kale|Taç|Ejderha|Robot|Hayalet|Kılıç|Sandık|Gezegen|Deniz Feneri|Araba|Lokomotif|Gemi|Uçak|Helikopter|Bisiklet|Traktör|Denizaltı|Otobüs|Uydu|İksir|Büyücü Şapkası|Kalkan|Anka Kuşu|Tek Boynuz|Kristal|Büyü Kitabı|Tılsımlı Anahtar|Ateş Kupası|Portal|Samuray|Korsan Bayrağı|Piramit|Sfenks|Kraken|Komet|Taht|Peri|Volkan|Altın Ejderha'.split('|')
}
const dictionaries={ru,en,tr}
export const LANGS=['ru','en','tr']
export function normalizeLang(lang){
 const code=typeof lang==='string'?lang.toLowerCase().split(/[-_]/)[0]:''
 return LANGS.includes(code)?code:'ru'
}
const cyrillic=/[А-Яа-яЁё]/
export function hasCyrillic(value){
 if(typeof value==='string')return cyrillic.test(value)
 if(Array.isArray(value))return value.some(hasCyrillic)
 return false
}
// Reference check for tests: missing keys, untranslated copies of ru and any
// Cyrillic that would leak into a non-Russian build.
export function auditLocale(lang){
 const code=normalizeLang(lang),dict=dictionaries[code]||{},keys=Object.keys(ru)
 const scalars=keys.filter(key=>typeof ru[key]!=='object' || Array.isArray(ru[key]))
 return {
  lang:code,keys:scalars.length,
  missing:keys.filter(key=>!(key in dict)),
  copied:keys.filter(key=>dict[key]===ru[key]),
  cyrillic:keys.filter(key=>hasCyrillic(dict[key])),
  names:(dict.names||[]).length,chapters:(dict.chapters||[]).length,motifs:(dict.motifs||[]).length
 }
}
export function localize(lang){
 const code=normalizeLang(lang)
 const strings={...ru,...dictionaries[code],lang:code}
 if(typeof document!=='undefined')document.title=strings.title
 return strings
}
