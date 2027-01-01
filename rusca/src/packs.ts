// Günlük hayat için A1 kelime paketleri. Biçim: rusça|türkçe|cinsiyet
export const PACKS: { id: string; tr: string; words: string }[] = [
{ id: "p1", tr: "Yiyecek ve içecek", words: `ма'сло|yağ, tereyağı|n
яйцо'|yumurta|n
рис|pirinç|m
карто'фель|patates|m
помидо'р|domates|m
огуре'ц|salatalık|m
лук|soğan|m
морко'вь|havuç|f
колбаса'|sucuk, salam|f
сала'т|salata|m
пиро'г|börek, turta|m
моро'женое|dondurma|n
шокола'д|çikolata|m
апельси'н|portakal|m
бана'н|muz|m
ви'шня|vişne|f
пи'во|bira|n
вино'|şarap|n
за'втрак|kahvaltı|m
обе'д|öğle yemeği|m
у'жин|akşam yemeği|m` },
{ id: "p2", tr: "Sofra ve mutfak", words: `таре'лка|tabak|f
ча'шка|fincan|f
стака'н|su bardağı|m
ло'жка|kaşık|f
ви'лка|çatal|f
нож|bıçak|m
буты'лка|şişe|f
стол|masa|m
стул|sandalye|m
ку'хня|mutfak|f
холоди'льник|buzdolabı|m
салфе'тка|peçete|f
пе'рец|biber|m` },
{ id: "p3", tr: "Ev ve eşyalar", words: `ко'мната|oda|f
спа'льня|yatak odası|f
ва'нная|banyo|f
дверь|kapı|f
стена'|duvar|f
пол|yer, zemin|m
крова'ть|yatak, karyola|f
дива'н|kanepe|m
шкаф|dolap|m
ла'мпа|lamba|f
зе'ркало|ayna|n
ковёр|halı|m
лифт|asansör|m
эта'ж|kat|m
ле'стница|merdiven|f
сосе'д|komşu (erkek)|m
мы'ло|sabun|n
полоте'нце|havlu|n` },
{ id: "p4", tr: "Giyim", words: `оде'жда|giysi|f
руба'шка|gömlek|f
футбо'лка|tişört|f
брю'ки|pantolon
джи'нсы|kot pantolon
пла'тье|elbise|n
ку'ртка|mont|f
пальто'|palto|n
сви'тер|kazak|m
ша'пка|bere, şapka|f
шарф|atkı|m
перча'тки|eldiven (çift)
носки'|çorap (çift)
о'бувь|ayakkabı (genel)|f
сапоги'|çizme (çift)
разме'р|beden, numara|m
очки'|gözlük
часы'|kol saati` },
{ id: "p5", tr: "Vücut ve sağlık", words: `рука'|el, kol|f
нога'|ayak, bacak|f
глаз|göz|m
у'хо|kulak|n
рот|ağız|m
го'рло|boğaz|n
спина'|sırt|f
се'рдце|kalp|n
лицо'|yüz (surat)|n
во'лосы|saç
температу'ра|ateş, sıcaklık|f
ка'шель|öksürük|m
просту'да|soğuk algınlığı|f
аллерги'я|alerji|f
табле'тка|hap|f
реце'пт|reçete; yemek tarifi|m
больно'й|hasta (erkek)|m
здоро'вье|sağlık|n` },
{ id: "p6", tr: "İnsanlar ve meslekler", words: `челове'к|insan, kişi|m
мужчи'на|erkek, adam|m
же'нщина|kadın|f
ребёнок|çocuk|m
друг|arkadaş (erkek)|m
подру'га|arkadaş (kadın)|f
ба'бушка|büyükanne|f
де'душка|büyükbaba|m
роди'тели|anne baba, ebeveyn
учи'тель|öğretmen|m
инжене'р|mühendis|m
продаве'ц|satıcı|m
официа'нт|garson (erkek)|m
води'тель|sürücü|m
по'вар|aşçı|m
медсестра'|hemşire|f
нача'льник|müdür, patron|m
колле'га|iş arkadaşı` },
{ id: "p7", tr: "Ulaşım ve seyahat", words: `остано'вка|durak|f
ме'сто|yer; koltuk|n
ваго'н|vagon|m
бага'ж|bagaj|m
рейс|sefer, uçuş|m
по'чта|postane, posta|f
мост|köprü|m
пло'щадь|meydan|f
парк|park|m
теа'тр|tiyatro|m
це'рковь|kilise|f
мече'ть|cami|f
ры'нок|pazar yeri|m
но'мер|numara; otel odası|m
а'дрес|adres|m
ви'за|vize|f
грани'ца|sınır|f
мо'ре|deniz|n
о'стров|ada|m` },
{ id: "p8", tr: "En sık fiiller", words: `де'лать|yapmak
говори'ть|konuşmak, söylemek
ду'мать|düşünmek
чита'ть|okumak
писа'ть|yazmak
слу'шать|dinlemek
смотре'ть|izlemek, bakmak
ждать|beklemek
спать|uyumak
есть|yemek (fiil)
пить|içmek
гото'вить|yemek pişirmek; hazırlamak
покупа'ть|satın almak
плати'ть|ödemek
спра'шивать|sormak
отвеча'ть|cevap vermek
помога'ть|yardım etmek
учи'ть|öğrenmek, ezberlemek
отдыха'ть|dinlenmek
открыва'ть|açmak
закрыва'ть|kapatmak
звони'ть|telefon etmek
иска'ть|aramak (bir şeyi)` },
{ id: "p9", tr: "Zıt sıfatlar ve zarflar", words: `плохо'й|kötü (eril)
дорого'й|pahalı; değerli
дешёвый|ucuz (sıfat)
горя'чий|sıcak (yiyecek, eşya)
холо'дный|soğuk (sıfat)
бы'стро|hızlı
ра'но|erken
по'здно|geç
мно'го|çok (miktar)
ма'ло|az
легко'|kolay, hafifçe
тру'дно|zor
интере'сно|ilginç
ску'чно|sıkıcı
ве'село|eğlenceli, neşeli
ва'жно|önemli
свобо'дный|boş, serbest
за'нятый|meşgul; dolu` },
{ id: "p10", tr: "Renkler", words: `цвет|renk|m
си'ний|lacivert, koyu mavi
голубо'й|açık mavi
зелёный|yeşil
жёлтый|sarı
ора'нжевый|turuncu
ро'зовый|pembe
се'рый|gri
кори'чневый|kahverengi
фиоле'товый|mor` },
{ id: "p11", tr: "Sayılar: 11 ve sonrası", words: `оди'ннадцать|on bir
двена'дцать|on iki
трина'дцать|on üç
четы'рнадцать|on dört
пятна'дцать|on beş
шестна'дцать|on altı
семна'дцать|on yedi
восемна'дцать|on sekiz
девятна'дцать|on dokuz
со'рок|kırk
шестьдеся'т|altmış
се'мьдесят|yetmiş
во'семьдесят|seksen
девяно'сто|doksan
две'сти|iki yüz
три'ста|üç yüz
пятьсо'т|beş yüz` },
{ id: "p12", tr: "Aylar ve mevsimler", words: `янва'рь|ocak|m
февра'ль|şubat|m
март|mart|m
апре'ль|nisan|m
май|mayıs|m
ию'нь|haziran|m
ию'ль|temmuz|m
а'вгуст|ağustos|m
сентя'брь|eylül|m
октя'брь|ekim|m
ноя'брь|kasım|m
дека'брь|aralık|m
весна'|ilkbahar|f
о'сень|sonbahar|f
ме'сяц|ay (30 gün)|m
год|yıl|m
ночь|gece|f
мину'та|dakika|f
пра'здник|bayram, kutlama|m` },
{ id: "p13", tr: "Telefon, iş ve günlük işler", words: `рабо'та|iş|f
о'фис|ofis|m
встре'ча|buluşma, toplantı|f
компью'тер|bilgisayar|m
интерне'т|internet|m
паро'ль|şifre|m
сообще'ние|mesaj|n
заря'дка|şarj aleti|f
докуме'нт|belge|m
де'ньги|para
цена'|fiyat|f
ски'дка|indirim|f
чек|fiş; çek|m
о'чередь|sıra, kuyruk|f
ру'чка|tükenmez kalem|f
бума'га|kâğıt|f
вопро'с|soru|m
отве'т|cevap|m
оши'бка|hata|f
пробле'ма|sorun|f` },
{ id: "p14", tr: "Bağlaçlar ve soru kelimeleri", words: `и|ve
и'ли|ya da
но|ama
потому' что|çünkü
когда'|ne zaman
почему'|neden
како'й|nasıl, hangi (eril)
то'же|de, da (o da)
ещё|daha, hâlâ
уже'|artık, çoktan
то'лько|yalnız, sadece
всегда'|her zaman
никогда'|asla
ча'сто|sık sık
иногда'|bazen
пото'м|sonra
о'чень|çok (derece)
мо'жет быть|belki
коне'чно|tabii ki
сли'шком|fazla, aşırı` },
];
