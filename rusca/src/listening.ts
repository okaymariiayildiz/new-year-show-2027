// Dinleme metinleri: "A: " ve "B: " konuşanlar. "? soru|doğru|yanlış;yanlış"
export const LISTENING: Record<string, { title: string; text: string }> = {
b1: { title: "Apartman girişinde", text: `A: До'брое у'тро!|Günaydın!
B: Здра'вствуйте! Как дела'?|Merhaba! Nasılsınız?
A: Спаси'бо, хорошо'. Ко'фе?|Teşekkürler, iyi. Kahve?
B: Нет, спаси'бо. До свида'ния!|Hayır, teşekkürler. Görüşmek üzere!
? Kahve teklifine ne cevap veriyor?|Kabul etmiyor|Kabul ediyor;Çay istiyor
? Konuşma günün hangi saatinde geçiyor?|Sabah|Akşam;Gece` },
b2: { title: "Kursta ilk gün", text: `A: Здра'вствуйте! Меня' зову'т О'льга.|Merhaba! Benim adım Olga.
B: О'чень прия'тно! Меня' зову'т Мура'т.|Memnun oldum! Benim adım Murat.
A: Отку'да вы, Мура'т?|Nerelisiniz Murat?
B: Я из Ту'рции, из Стамбу'ла. А вы?|Türkiye'denim, İstanbul'dan. Ya siz?
A: Я из Москвы'.|Ben Moskova'danım.
? Olga nereli?|Moskovalı|İstanbullu;Türkiyeli
? Aralarındaki hitap nasıl?|Resmî, “siz” ile|Samimi, “sen” ile;Hiç hitap etmiyorlar` },
b3: { title: "Fotoğraftaki kişiler", text: `A: Кто э'то?|Bu kim?
B: Э'то Ива'н. Он студе'нт.|Bu İvan. O öğrenci.
A: А э'то А'нна? Она' врач?|Peki bu Anna mı? O doktor mu?
B: Да, э'то А'нна. Но она' не врач. Она' то'же студе'нтка.|Evet, bu Anna. Ama doktor değil. O da öğrenci.
? Anna ne iş yapıyor?|Öğrenci|Doktor;Turist
? İvan kim?|Öğrenci|Doktor;Anna'nın kardeşi` },
b4: { title: "Otel odasında telaş", text: `A: Где мой па'спорт?|Pasaportum nerede?
B: Вот он. А где моя' су'мка?|İşte burada. Peki benim çantam nerede?
A: Су'мка там. А э'то что? Мой телефо'н?|Çanta orada. Peki bu ne? Benim telefonum mu?
B: Нет, э'то мой телефо'н.|Hayır, bu benim telefonum.
? İlk konuşan neyi arıyor?|Pasaportunu|Çantasını;Kitabını
? Telefon kimin?|İkinci konuşanın|İlk konuşanın;Otelin` },
b5: { title: "Telefon numarası", text: `A: Ско'лько вам лет?|Kaç yaşındasınız?
B: Мне три'дцать лет.|Otuz yaşındayım.
A: А ваш но'мер телефо'на?|Peki telefon numaranız?
B: Два, пять, семь, ноль, де'вять.|İki, beş, yedi, sıfır, dokuz.
? Kaç yaşında?|30|20;13
? Numara hangisi?|2 5 7 0 9|2 5 8 0 9;2 6 7 0 10` },
b6: { title: "Aile sohbeti", text: `A: У вас есть де'ти?|Çocuklarınız var mı?
B: Да, у меня' есть сын и дочь.|Evet, bir oğlum ve bir kızım var.
A: Ско'лько им лет?|Kaç yaşındalar?
B: Сы'ну семь лет, а до'чери четы'ре го'да.|Oğlum yedi, kızım dört yaşında.
? Kaç çocuğu var?|İki|Bir;Yedi
? Kızı kaç yaşında?|Dört|Yedi;Beş` },
c1: { title: "Kafede iki kişi", text: `A: Здра'вствуйте! Мо'жно ко'фе с молоко'м?|Merhaba! Sütlü kahve alabilir miyim?
B: Да, коне'чно. С са'харом?|Evet, tabii. Şekerli mi?
A: Нет, без са'хара. И во'ду, пожа'луйста.|Hayır, şekersiz. Bir de su, lütfen.
B: Хорошо'. Э'то всё?|Tamam. Hepsi bu mu?
A: Да, спаси'бо.|Evet, teşekkürler.
? Kahvesini nasıl istiyor?|Sütlü ve şekersiz|Sütlü ve şekerli;Sütsüz ve şekersiz
? Kahveden başka ne istiyor?|Su|Çay;Hesap` },
c2: { title: "Pazarda", text: `A: Ско'лько сто'ит сыр?|Peynir ne kadar?
B: Пятьсо'т рубле'й.|Beş yüz ruble.
A: О'чень до'рого! А ры'ба?|Çok pahalı! Ya balık?
B: Ры'ба три'ста рубле'й.|Balık üç yüz ruble.
A: Хорошо', ры'бу, пожа'луйста. Мо'жно ка'ртой?|Tamam, balık lütfen. Kartla olur mu?
B: Извини'те, то'лько нали'чные.|Affedersiniz, yalnız nakit.
? Ne alıyor?|Balık|Peynir;İkisini de
? Nasıl ödeyebilir?|Yalnız nakit|Yalnız kart;Kart ya da nakit` },
c3: { title: "Otel nerede?", text: `A: Извини'те, где гости'ница «Москва'»?|Affedersiniz, “Moskova” oteli nerede?
B: Иди'те пря'мо, а пото'м напра'во.|Düz gidin, sonra sağa.
A: Э'то далеко'?|Uzak mı?
B: Нет, бли'зко. Де'сять мину'т.|Hayır, yakın. On dakika.
? Hangi yöne dönecek?|Sağa|Sola;Hiç dönmeyecek
? Ne kadar sürer?|On dakika|İki dakika;Yarım saat` },
c4: { title: "Uçakta tanışma", text: `A: Вы живёте в Москве'?|Moskova'da mı yaşıyorsunuz?
B: Нет, я живу' в Каза'ни. А вы?|Hayır, Kazan'da yaşıyorum. Ya siz?
A: Я живу' в Стамбу'ле. Я рабо'таю в шко'ле.|İstanbul'da yaşıyorum. Bir okulda çalışıyorum.
B: А я рабо'таю до'ма.|Ben de evde çalışıyorum.
? Kim okulda çalışıyor?|İstanbul'da yaşayan|Kazan'da yaşayan;İkisi de
? Kazan'da yaşayan nerede çalışıyor?|Evde|Bankada;Okulda` },
c5: { title: "Telefonda anlaşmak", text: `A: Алло'! Здра'вствуйте!|Alo! Merhaba!
B: Здра'вствуйте! Извини'те, я пло'хо понима'ю по-ру'сски.|Merhaba! Affedersiniz, Rusçayı iyi anlamıyorum.
A: Вы говори'те по-туре'цки?|Türkçe konuşuyor musunuz?
B: Да, и немно'го по-англи'йски.|Evet, biraz da İngilizce.
A: Хорошо'. Я говорю' ме'дленно.|Tamam. Yavaş konuşuyorum.
? Arayan kişi nasıl yardımcı oluyor?|Yavaş konuşuyor|Türkçe konuşuyor;Telefonu kapatıyor
? İkinci kişi hangi dili “biraz” biliyor?|İngilizceyi|Türkçeyi;Hiçbirini` },
c6: { title: "Ne yiyelim?", text: `A: Что ты хо'чешь? Мя'со и'ли ры'бу?|Ne istersin? Et mi balık mı?
B: Я не ем мя'со. Я хочу' ры'бу и фру'кты.|Et yemiyorum. Balık ve meyve istiyorum.
A: А я люблю' пельме'ни!|Ben de mantı severim!
B: А что ты пьёшь?|Peki ne içiyorsun?
A: То'лько во'ду.|Sadece su.
? Kim et yemiyor?|İkinci konuşan|İlk konuşan;İkisi de
? İlk konuşan ne içiyor?|Su|Çay;Meyve suyu` },
d1: { title: "Buluşma saati", text: `A: Кото'рый час?|Saat kaç?
B: Сейча'с четы'ре часа'.|Şimdi saat dört.
A: Фильм сего'дня в семь часо'в?|Film bugün saat yedide mi?
B: Нет, за'втра. Сего'дня ве'чером я рабо'таю.|Hayır, yarın. Bu akşam çalışıyorum.
? Şimdi saat kaç?|Dört|Yedi;Beş
? Film ne zaman?|Yarın|Bu akşam;Dün akşam` },
d2: { title: "Ne zaman gelebilirsin?", text: `A: Ты рабо'таешь в пя'тницу?|Cuma günü çalışıyor musun?
B: Да, в пя'тницу рабо'таю. А в суббо'ту у меня' выходно'й.|Evet, cuma çalışıyorum. Ama cumartesi tatilim var.
A: Отли'чно! В суббо'ту в музе'й?|Harika! Cumartesi müzeye mi?
B: В суббо'ту музе'й закры'т. Дава'й в воскресе'нье!|Cumartesi müze kapalı. Pazar günü gidelim!
? Müzeye hangi gün gidecekler?|Pazar|Cumartesi;Cuma
? Cumartesi neden olmuyor?|Müze kapalı|Çalışıyor;Tren yok` },
d3: { title: "Yolda karşılaşma", text: `A: Приве'т! Куда' ты идёшь?|Selam! Nereye gidiyorsun?
B: Я иду' домо'й. А ты?|Eve gidiyorum. Ya sen?
A: Я е'ду на вокза'л. Мой по'езд в во'семь часо'в.|Gara gidiyorum. Trenim saat sekizde.
B: Ты е'дешь на такси'?|Taksiyle mi gidiyorsun?
A: Нет, на авто'бусе. Такси' до'рого.|Hayır, otobüsle. Taksi pahalı.
? Gara nasıl gidiyor?|Otobüsle|Taksiyle;Yürüyerek
? Tren saat kaçta?|Sekizde|Yedide;Dokuzda` },
d4: { title: "Yeni ev", text: `A: Кака'я у вас кварти'ра?|Eviniz nasıl bir daire?
B: Ма'ленькая, но о'чень краси'вая. И бе'лая ку'хня.|Küçük ama çok güzel. Mutfağı da beyaz.
A: Дом но'вый?|Bina yeni mi?
B: Нет, дом ста'рый.|Hayır, bina eski.
? Daire nasıl?|Küçük ve güzel|Büyük ve yeni;Büyük ve eski
? Bina nasıl?|Eski|Yeni;Beyaz` },
d5: { title: "Hava raporu", text: `A: Кака'я за'втра пого'да?|Yarın hava nasıl?
B: В Москве' хо'лодно, идёт снег.|Moskova'da soğuk, kar yağıyor.
A: А в Со'чи?|Ya Soçi'de?
B: В Со'чи тепло', но идёт дождь.|Soçi'de ılık ama yağmur yağıyor.
? Kar nerede yağıyor?|Moskova'da|Soçi'de;İkisinde de
? Soçi'de hava nasıl?|Ilık ve yağmurlu|Soğuk ve karlı;Sıcak ve güneşli` },
d6: { title: "Hafta sonu nasıldı?", text: `A: Где ты была' в суббо'ту, А'нна?|Cumartesi neredeydin Anna?
B: В суббо'ту я рабо'тала. А в воскресе'нье была' до'ма.|Cumartesi çalıştım. Pazar günü ise evdeydim.
A: Что ты де'лала?|Ne yaptın?
B: Смотре'ла ста'рый фильм. А ты?|Eski bir film izledim. Ya sen?
A: А я был в музе'е.|Ben müzedeydim.
? Anna cumartesi ne yaptı?|Çalıştı|Film izledi;Müzeye gitti
? Anna ile konuşan kişi kim?|Bir erkek|Bir kadın;Anlaşılmıyor` },
d7: { title: "112'yi aramak", text: `A: Алло', помоги'те! Мне пло'хо!|Alo, yardım edin! Kötüyüm!
B: Что у вас боли'т?|Nereniz ağrıyor?
A: У меня' боли'т живо'т.|Karnım ağrıyor.
B: Где вы сейча'с?|Şu an neredesiniz?
A: Я в гости'нице, у'лица Ле'нина, дом пять.|Oteldeyim, Lenin Sokağı, 5 numara.
? Neresi ağrıyor?|Karnı|Başı;Dişi
? Nerede?|Otelde|Hastanede;Evde` },
};
