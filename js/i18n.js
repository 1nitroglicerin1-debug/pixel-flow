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
 noMoves:'Нет доступных ходов',
 win:'Отлично!',done:'Все картины собраны!',lost:'Парковка заполнена',next:'Дальше',retry:'Ещё раз',close:'Закрыть',
 chapters:['Старт','Вкусняшки','Животные','Приключения','Техника','Фэнтези','Легенды'],
 names:'Сердце|Яблоко|Звезда|Уточка|Котик|Гриб|Вишня|Цветок|Алмаз|Кубок|Пицца|Бургер|Пончик|Мороженое|Арбуз|Суши|Торт|Кружка кофе|Клубника|Кекс|Лиса|Панда|Лягушка|Пингвин|Сова|Пчела|Осьминог|Рыбка|Зайчик|Попугай|Ракета|Замок|Корона|Дракон|Робот|Призрак|Меч|Сундук|Планета|Маяк|Машинка|Паровоз|Корабль|Самолёт|Вертолёт|Велосипед|Трактор|Подлодка|Автобус|Спутник|Зелье|Шляпа мага|Щит|Феникс|Единорог|Кристалл|Книга магии|Ключ-артефакт|Кубок огня|Портал|Самурай|Пиратский флаг|Пирамида|Сфинкс|Кракен|Комета|Трон|Фея|Вулкан|Золотой дракон'.split('|')
}
const dictionaries={ru,
 en:{
  hint:'Hint',extra:'+1 slot',shuffle:'Shuffle',magnet:'Magnet',
  title:'Block Boom',aimGuide:['Tap a cannon that','matches the blocks'],parkGuide:['Cannons park here.','Keep a slot free!'],skip:'Skip',
  lockedGun:n=>'Clear '+n+' more '+(n===1?'block':'blocks'),beltFull:'Conveyor full',
  pairWait:'Both cannons must be in front',pairSpace:'A pair needs 2 free slots',launchWait:'Wait a moment',noTarget:'No exposed blocks of this color',
  noMoves:'No available moves'
 },
 tr:{
  hint:'İpucu',extra:'+1 yuva',shuffle:'Karıştır',magnet:'Mıknatıs',
  title:'Blok Bum',aimGuide:['Bloklarla aynı renkteki','topa dokun'],parkGuide:['Toplar parkta bekler.','Bir yer boş bırak!'],skip:'Atla',
  lockedGun:n=>'Önce '+n+' blok temizle',beltFull:'Bant dolu',
  pairWait:'İki top da önde olmalı',pairSpace:'İkili için 2 boş yer gerekli',launchWait:'Biraz bekle',noTarget:'Bu renkte açık blok yok',
  noMoves:'Uygun hamle yok'
 }
}
export function localize(lang){
 const strings={...ru,...dictionaries[lang],lang}
 if(typeof document!=='undefined')document.title=strings.title
 return strings
}
