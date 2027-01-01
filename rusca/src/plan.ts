// A2, B1 ve B2'nin ders planı. Bu bölümlerin dersleri henüz yazılmadı; uygulama bunu açıkça söyler.
export type Unit = { t: string; can: string; gram: string };
export const PLAN: Record<"A2" | "B1" | "B2", { words: string; aim: string; units: Unit[] }> = {
  A2: { words: "1.300", aim: "Tanıdık günlük durumlarda işini görmek", units: [
    { t: "Dün, bugün, yarın", can: "Ne yaptığını ve ne yapacağını anlat", gram: "Bitmiş ve bitmemiş fiil, gelecek zaman" },
    { t: "Ev ve komşular", can: "Ev tarif et, komşudan bir şey rica et", gram: "“-de” ve “-den” hâlleri, çoğullar" },
    { t: "Doktorda", can: "Randevu al, şikâyetini anlat, tavsiyeyi anla", gram: "нужно, можно, нельзя; “-e” hâli" },
    { t: "Davet ve sofra", can: "Davet et, kabul et, kibarca reddet", gram: "“ile” hâli, давай(те)" },
    { t: "Banka, posta, telefon hattı", can: "Form doldur, hat al, para çek", gram: "“-in” hâli, miktar bildirme" },
    { t: "Otel ve yolculuk", can: "Yer ayırt, oda sorununu anlat", gram: "ходить ve ездить, yön ekleri" },
    { t: "İnsanları anlatmak", can: "Birinin görünüşünü ve huyunu tarif et", gram: "Sıfatların hâlleri, karşılaştırma" },
    { t: "Hava, tatil, boş zaman", can: "Plan yap, öner, fikir sor", gram: "если, когда, потому что" } ] },
  B1: { words: "2.300", aim: "Konuşmayı başlatmak, sürdürmek ve bitirmek", units: [
    { t: "İş hayatı", can: "İşini anlat, iş görüşmesine gir", gram: "Fiil görünüşü, derinlemesine" },
    { t: "Hikâye anlatmak", can: "Başından geçen bir olayı sırayla aktar", gram: "Zaman bağlaçları, dolaylı anlatım" },
    { t: "Git, gel, uğra, çık", can: "Karışık bir güzergâhı anlat", gram: "Ön ekli hareket fiilleri" },
    { t: "Ev kiralamak", can: "İlan anla, şartları konuş", gram: "который ile yan cümle" },
    { t: "Sorun çözmek", can: "Şikâyet et, iade iste, çözüm öner", gram: "чтобы, dilek kipi" },
    { t: "Fikrini söylemek", can: "Katıl, karşı çık, gerekçe göster", gram: "Görüş kalıpları, kısa sıfatlar" },
    { t: "Haber ve film", can: "Ana fikri yakala, özetle", gram: "Etken ve edilgen yapıya giriş" } ] },
  B2: { words: "5.000", aim: "Doğal hızda konuşmak, fikrini savunmak", units: [
    { t: "Tartışmak ve ikna etmek", can: "Görüşünü savun, karşı görüşe yanıt ver", gram: "Karşıtlık ve ödünleme bağlaçları" },
    { t: "Toplantı ve pazarlık", can: "Teklif ver, şart öne sür, uzlaş", gram: "Resmî ve gündelik üslup farkı" },
    { t: "Resmî yazışma", can: "Dilekçe ve iş mektubu yaz", gram: "Kalıp ifadeler, edilgen yapı" },
    { t: "Hızlı konuşmayı anlamak", can: "Yutulan heceleri, argoyu yakala", gram: "Konuşma dili, küçültme ekleri" },
    { t: "Deyimler ve mizah", can: "Şakayı, imayı ve deyimi anla", gram: "Deyimler, söz dizimi vurgusu" },
    { t: "Haber, podcast, kitap", can: "Uzun metni izle, yorumla", gram: "Sıfat-fiil ve zarf-fiil" } ] },
};
