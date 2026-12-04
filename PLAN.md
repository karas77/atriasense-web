# AtriaSense tek sayfa ürün sitesi — Plan ve son durum

Durum: **tamamlandı (2026-12-02)**. Üretim sunucusu: `npx next start -p 3300`.

## Amaç
AtriaLens (altyazı gözlüğü) ve Atria Attention (uyarı saati/bilekliği) için, kaydırmayla
oynayan tek bir ürün hikâyesi etrafında kurulmuş, TR/EN iki dilli tek sayfa site.
Eski site (`C:\Users\arasa\atriasense-web`) yalnız okundu; içerik, logolar, form ve
sitenin sonu (slogan geçişi → iletişim → altbilgi) oradan birebir taşındı.

## Yığın
- Next.js 16.4 (App Router, Turbopack) + TypeScript + Tailwind 4.
- GSAP 3 + ScrollTrigger + `@gsap/react`, Lenis (lerp 0.09, GSAP ticker'a bağlı).
- Eski siteden birebir taşınanlar için shadcn (base-ui) bileşenleri, `motion`, `lucide-react`.
- Doğrulama: `playwright-core` (devDependency) + kurulu Edge.

## Dosya yapısı (öne çıkanlar)
- `src/app/page.tsx` — bölüm sırası.
- `src/app/globals.css` — eski sitenin stilleri (token'lar, menü, Neden varız, Kurumlar,
  lacivert→bej geçiş, iletişim, altbilgi). `src/app/story.css` — yeni bölümler
  (ürün hikâyesi, galeri, ışık kutusu, imleç izi).
- `src/lib/story-timeline.ts` — kaydırma zaman çizelgesi (tek yerden ayarlanır).
- `src/lib/frame-player.ts` — kare yükleyici + tuval çizici.
- `src/components/sections/product-story.tsx` — hero + sabitlenmiş kare dizisi.
- `src/components/sections/gallery.tsx` — "Ürünler" galerisi + `<dialog>` ışık kutusu.
- `src/components/cursor-trail.tsx` — ATRIA deseni imleç izi.
- `about.tsx`, `partners.tsx`, `color-transition.tsx`, `contact.tsx`, `site-header.tsx`,
  `pixelated-heading.tsx`, `ui/*`, `lib/checker-transition.ts` — eski siteden kopya.
- `scripts/build-frames.sh` — videodan kare dizileri; `scripts/build-gallery.py` —
  galeri görselleri; `scripts/verify.mjs`, `scripts/verify-interactions.mjs` — tarayıcı testleri.

## Varlıklar
- Kaynak: `atria_birlesik.mp4` (265 kare, 24 fps). Sağ/alttaki silik "Kling AI" filigran
  izi `crop=1824:1026:0:0` ile atılır (16:9 korunur).
- Masaüstü `public/seq/d/0000-0264.webp` 1600x900 (4.7 MB); mobil `public/seq/m/…`
  960x540, yine 265 kare (3.0 MB).
- **Ara kare kararı:** `minterpolate` ile 48 fps denendi; hızlı dönüşte (sap/menteşe) belirgin
  blok bozulmaları çıktı → kullanılmadı. Bunun yerine tuvalde iki komşu kare kaydırma
  konumuna göre karıştırılır (ek indirme yok); kaydırma durunca 140 ms sonra en yakın tam
  kareye oturur, böylece duran ekranda hayalet görüntü kalmaz.
- Hareketsiz görseller `public/img/still-{lens-front,lens-ready,watch}.webp` (poster +
  reduced-motion). Galeri `public/gallery/<id>-{640,1280}.webp` + `-1280.avif` (676 KB).

## Sayfa akışı
1. **Ürün hikâyesi (`#top`, kağıt #FBFAF7)** — 100svh `position: sticky` sahne, uzun iz
   (masaüstü 1000vh, mobil 860vh). Tek ScrollTrigger (`start "top top"`, `end "bottom bottom"`)
   ilerlemesi kareyi ve metinleri sürer (memo-mind ilkesi; pin yerine sticky → Lenis ile
   pin-spacer sıçraması yok).

   | İlerleme | Olay |
   |---|---|
   | 0.00–0.05 | Hero ("Konuşmayı gör. / Anın içinde kal.") kare 0 üstünde; 0.004–0.04 arası söner |
   | 0.05–0.47 | Gözlük döner (kare 0→144). Başlık + 01–04 (masaüstü dört köşede birikir: 0.08/0.17/0.26/0.35; mobil altta tek tek) |
   | 0.445–0.47 | Gözlük metinleri birlikte söner |
   | 0.47–0.56 | Bekleme: arka görünüm + yeşil "Ready for AtriaSense?" |
   | 0.56–0.85 | Merceğe giriş, saat belirir, halka %100'e dolar (kare 144→264) |
   | 0.80–0.84 | "Atria Attention · Önemli sesler, bileğinde." |
   | 0.86–0.96 | Saat sabit; 01–04 bilgileri sırayla (masaüstü iki yan sütun, mobil 2x2 ızgara) |

   Metin girişi smoothstep, 56px (mobil 34px) yükselme.
   Geometri: yatayda cover (kenardan kenara); şarj sırasında (kare 196→246) saat %20 geri
   çekilir ki yan sütunlara taşmasın (saat zemini düz kağıt, kenar görünmez). Dikeyde gerçek
   cover gözlüğü burun köprüsüne kırpacağı için genişlik 1.18× çizilir, merceğe giriş
   karelerinde (144→158) tam cover'a büyür, saatte 0.2 orana ve %38 merkeze döner.
2. **Ürünler galerisi (`#urunler`)** — 11 fotoğraf, süzgeç (Tümü / AtriaLens / Atria
   Attention), bento ızgara, `<dialog>` ışık kutusu (Esc, ← →, odak hapsi, odak geri döner).
3. **Neden varız** (lacivert, eski site) 4. **Kurumlar** (lacivert cam kartlar, eski site)
5. **Lacivert → bej geçiş** + slogan (eski siteyle aynı) 6. **İletişim/talep formu + SSS +
   altbilgi** (eski siteyle aynı; `POST https://atriasense.com/api/waitlist`).

## Menü
Ürünler → galeri (`#urunler`), Hakkımızda → `#hakkimizda`, İletişim → `#iletisim`; eski
sitenin damalı geçişiyle kaydırır. Logo → `#top`.

## Erişilebilirlik
Anlamsal başlıklar (h1 hero, h2 ürün başlıkları, h3 özellikler), alt metinler TR/EN, atlama
bağlantısı (`#main`), görünür odak, ≥44px hedefler, reduced-motion'da sabitleme/tuval yok →
hareketsiz görseller + tüm metin; imleç izi yalnız `pointer: fine`, `aria-hidden`.
İngilizce büyük harf marka adlarına `lang="en"` (ATRİALENS hatası giderildi).

## Doğrulama (2026-12-02)
- `npm run lint` temiz, `npx tsc --noEmit` temiz, `npm run build` geçti.
- Edge 1440x900, 390x844 (DPR 2), reduced-motion: 13 hikâye konumu + 6 bölüm + geri kaydırma
  (0.7, 0.3, 0) ekran görüntüsü; konsol hatası yok. Işık kutusu klavye testi geçti.

## Açık konular
- Video kaynağı ~1152px netlikte; 1440+ ekranlarda kareler hafif yumuşak. Daha net bir
  render gelirse `scripts/build-frames.sh` yeniden çalıştırılır.
- Galeride eski bileklik konsepti (iki siyah bant) ve sarı-yeşil çerçeve konsepti var;
  ürün yönü değiştiyse çıkarılabilir (`content.ts` → `galleryBase`).
- Gözlük metinleri saha kullanımında doğrulanmalı (teknik değer yok, yön iddiası yok).

---

## Revizyon 1 (2026-12-03, Aras geri bildirimi)

Plan → uygulama:

1. **İmleç izi (ATRIA deseni)**
   a) Kutuların/metnin üstüne çizilmesin: tuval yine en üstte (multiply) ama her karede
      izin kapladığı alanla kesişen metin satırları (Range.getClientRects, satır satır) ve
      kendi zemini olan kutular (galeri kartları, süzgeç ve diğer düğmeler, form kartı,
      menü, cam kurum kartları, açık diyalog, input/textarea/select) `destination-out` ile
      boşaltılır. Desen içeriğin arkasında, sayfa zemininde yaşıyormuş gibi görünür.
      Ölçüm yalnız iz alanıyla kesişen öğelerde yapılır; iz sönünce döngü durur.
   b) Düz daire yerine dağınık leke: her adımda rastgele kaydırılmış, farklı yarıçap ve
      saydamlıkta 3 leke + kenarda 3 küçük serpinti; gradyan ara durağı da rastgele.
2. **Hero tek satır**: "Konuşmayı gör. Anın içinde kal." tek metin, tek ağırlık,
   ≥700px'de `nowrap`; yalnız dar telefonda kendiliğinden sarar. Boyut clamp(1.875rem, 4vw, 4.25rem).
3. **Gözlük çerçeveleme**: `scripts/measure-frames.py` her karenin ürün sınır kutusunu
   ölçüp (gözlük 0-144, saat 185-264 ayrı yumuşatılır) `src/lib/frame-bounds.json`'a yazar.
   `frameRect` her karede kaynağı öteleyip ölçekler: ürün kutusunun merkezi ekranın
   ortasına (yatay %50, dikey %55; mobil %47) oturur, yüksekliği sabit (ekranın %25'i;
   mobil %20), genişliği en fazla %40 (mobil %86). Böylece gözlük büyümez, sağa kaymaz ve
   köşe metinlerine (sütunlar %28'den dışarıda) hiç değmez. Kaynak çerçevenin kenarları
   dört yönde kağıt rengine yumuşatılır; zemin yine kenardan kenara. Kare 144→152'de
   merceğe giriş için orijinal cover çerçevesine geçilir; push-in eskisi gibi büyür.
   Saat (kare 168→188 geçiş) de aynı yöntemle ortalanır: yükseklik %62 / genişlik ≤%32
   (mobil %38 / ≤%68, dikey merkez %40) → bilgi sütunlarıyla çakışmaz.
   Dönüş biterken (kare 138→144, metinler sönerken) gözlük bekleme boyutuna büyür
   (yükseklik %36 / genişlik ≤%50; mobil %26 / ≤%94) ki HUD yazısı okunsun.
   Poster görseli kare 0'ın aynı geometrisinde (CSS yaklaşık, JS kesin) → kayma yok.
4. **Saat bilgileri şarj sırasında**: push fazı 0.56–0.90'a uzatıldı (120 kare);
   başlık 0.655–0.685 (≈kare 178), 01–04: 0.70/0.74/0.78/0.82 (+0.025 giriş) →
   ≈kare 247'de (halka ~%95) hepsi görünür; 0.90–1.00 kısa bekleme.

### Revizyon 1 doğrulama (2026-12-03)
- `tsc`, `lint`, `build` temiz; Edge 1440x900 + 390x844 + reduced-motion, 20 hikâye konumu,
  konsol hatası yok. Gözlük her karede ortada ve metin sütunlarının dışında; saat bilgileri
  şarj %41 → %85 arasında beliriyor, %100'de hepsi görünür. İmleç izi metin satırlarında,
  kartlarda, form kartında ve üründe boşalıyor (trail-*.png).
- Ek: ürün hikâyesindeki gözlük/saat kutusu da (tuvaldeki ürün) izden hariç tutulur.
- Mobilde hero 390px'te dengeli sarar ("Konuşmayı gör. / Anın içinde kal.") — tek satıra
  sığması için yazı 22px altına inmesi gerekirdi.

### Revizyon 1b — kare zemini = sayfa zemini (2026-12-03)
- Sorun: kare zemini (≈252,250,248, kareden kareye ±2 ve hafif gradyan) + tarayıcının
  WebP YUV çözümü (≈249,250,247) sayfa renginden (251,250,247) 1-2 seviye farklıydı;
  küçültülüp ortalanan karenin kutusu seçiliyordu.
- Çözüm 1 (derleme): `scripts/flatten-frames.py` her karede kenar şeritlerinin zemin
  medyanını ölçer, kareyi farkı kadar kaydırır, zemine yakın pikselleri (fark < 4) tam
  #FBFAF7'ye çeker, 4-16 arasını yumuşak karıştırır. `build-frames.sh` artık PNG → düzleştir →
  WebP yolunu izliyor (masaüstü 4.5 MB, mobil 2.9 MB; hareketsiz görseller de aynı).
- Çözüm 2 (çalışma anı): FramePlayer her kare yüklendiğinde tarayıcının çözdüğü zemin
  rengini örnekler; çizimde kalan farkı "lighter"/"multiply" dolgusuyla kapatır.
- Kenar yumuşatma %3'e indi (geniş yumuşatma saat kayışını soldurdu).
- Ölçüm (shots-r1d): 40px hücrelerde zemin ortalaması #FBFAF7'den en fazla 0.2-0.9
  seviye (masaüstü/mobil; yalnız merceğe giriş bulanık karelerinde içerik nedeniyle ≈2).

---

## Revizyon 2 (2026-12-03)

### Araştırma (ayrıntı: IkinciBeyin/knowledge/concepts/apple-airpods-site-analizi.md ve kgunes-site-analizi.md ek bölümü)
- Apple AirPods Pro: SF Pro Display/Text, başlıklar 600 ağırlık; 96/56/28/24/21/17/12 ölçeği,
  negatif tracking büyük boyutta (-0.015em), gövde 17px/-0.022em; ikincil metin #6e6e73;
  hap butonlar 12×22; 980/692/%87.5 genişlik; bölüm boşluğu 80-160px; AnimSystem
  keyframe'leri `t - 100vh` → `b`, sınıf + 400ms ease-in-out opaklık, .3s cubic-bezier(0,0,.5,1).
- kgunes: markalar dalgası `y = 18 sin d + 11 sin 2d`, `rot = 2.4 cos d + 1.5 cos 2d`,
  kaydırma ofseti `−progress·loop·1.8` + quickTo 0.35s; şeride geçişte iki satır karşı
  yönlerden (x ±42, y 28) gri→fildişi, scrub .32. Pikselli başlık algoritması not edildi
  (bizdeki PixelatedHeading korunuyor).

### Plan
1. **Tipografi (tüm site):** font yığını `-apple-system, BlinkMacSystemFont, "SF Pro Display"/"SF Pro Text",
   Inter (next/font), Helvetica Neue…`; SF dosyası kopyalanmaz. Display 600 ağırlık, tracking
   -0.015/-0.01/-0.005em, gövde 17px/1.47/-0.022em; etiketler (eski mono büyük harf) 17-21px/600
   cümle düzeni. Türkçe: display satır yüksekliği ≥ 1.06 korunur.
2. **Kağıt → lacivert geçişi** (`ink-transition.tsx`): Neden varız'dan önce 160svh bölüm,
   yapışkan sahne; alttan yükselen lacivert "mürekkep" katmanı (üst kenarı kgunes kağıt
   gradyanının tersi) yPercent 65 → −40 scrub; ortada amblem belirir; menü teması kağıt yarı
   saydamlık noktasında koyuya geçer. Mevcut lacivert→bej geçişin aynası.
3. **Neden varız → Kurumlar geçişi** (kgunes): Kurumlar başlığı iki satırlık ifade; satırlar
   karşı yönlerden (x ±42px, y 28px) kayarken soluk griden fildişine döner (scrub .32,
   top 90% → top 48%); "Kurumlar /" etiketi; şerit 18svh aşağıda.
4. **Dalga şeridi:** CSS marquee yerine JS: iki kopya, döngü genişliği, zaman (yavaş akış) +
   kaydırma ofseti (quickTo 0.35s), her kartta kgunes dalga formülü (y ve dönüş), ekran dışı
   kartlar gizli; fareyle sürükleme + atalet; sürüklemeden sonra tıklama yutulur; klavye
   odağında kart görünür konuma kayar; hover/odakta akış durur. Reduced-motion: sabit sıra.
5. **Liquid glass** (`lib/liquid-glass.ts`, `components/liquid-glass.tsx`, `app/glass.css`):
   `.lg` sınıfı; her öğe boyutu için yuvarlatılmış dikdörtgen SDF'den canvas ile bükme haritası
   (kenara yaklaştıkça artan, içe doğru örnekleme = mercek), SVG filtre: hafif blur →
   3 × feDisplacementMap (R/G/B farklı ölçek = renk ayrışması) → screen birleştirme →
   doygunluk; `backdrop-filter: url(#lg-…)` yalnız Chromium'da (UA brands ile tespit),
   diğerlerinde `blur + saturate` cam. Kenar parlaması (specular) için gradyan çerçeve
   (mask-composite) + iç gölgeler; derinlik gölgesi. Varyantlar: açık, lacivert tonlu,
   lime tonlu, koyu (lacivert zeminde). Uygulananlar: üst menü (yüzen kapsül), ürün 01-04
   kartları (gözlük + saat), kurum kartları, butonlar (Talep bırak, dil, menü, süzgeçler,
   form gönder, ışık kutusu ve diyalog düğmeleri). `prefers-reduced-transparency` → düz
   zemin; kontrast AA (ton saydamlığı hesaplı).
6. **Doğrulama:** 1440x900 + 390x844 ekran görüntüleri, geri kaydırma, sabit sahnede kare
   süreleri (rAF aralıkları, glass açık/kapalı karşılaştırma).

### Revizyon 2 sonuç (2026-12-03)
- Uygulandı: Apple tipografisi (SF yığını + Inter yedeği, 600 başlık, -0.015/-0.01/-0.005em,
  gövde 17px/1.47/-0.022em, etiketler 17-21px/600 cümle düzeni) tüm sitede; kağıt→lacivert
  `InkTransition` (160svh, mürekkep yPercent 65→−40, amblem); Kurumlar'da kgunes geçiş
  satırları + dalga şeridi (akış 38px/sn, kaydırma ×1.8, sürükleme/atalet, klavye odağı
  ortalar, reduced-motion sabit sıra); liquid glass (`.lg`) menü kapsülü, ürün kartları,
  kurum kartları, butonlar, süzgeçler, ışık kutusu düğmeleri.
- Performans (Edge headless, 1440x900, hikâye boyunca tekerlek kaydırma):
  ilk sürüm her `.lg`'de SVG kırılma → ort 20.7 ms, p95 41.7 ms (takılma).
  Ölçümle bulunan maliyet: ürün kartları (8 adet, arka plan her karede değişiyor).
  Çözüm: ürün kartları `data-lg-svg="off"` (bulanık cam + kenar parlaması; arkaları düz
  kağıt olduğundan kırılma zaten görünmez), menü `data-lg-quality="lite"` (tek bükme).
  Son: ort 8.2 ms (122 fps), p95 13.9 ms; glass kapalı 7.3/7.4 ms. CPU ×4 yavaşlatmada
  ort 13.6 ms, p95 34.7 ms (glass kapalı ×4: 10.8 / 27.8 ms).
- Yerel git deposu açıldı (uzak yok): Revizyon 2 öncesi anlık görüntü + sonuç commit'i.

## Revizyon 3 (2026-12-03) — Aras 1920x922 Edge geri bildirimi
Test boyutları artık her zaman: 1920x1080, 1920x922, 1440x900, 1440x800, 390x844
(`scripts/verify-sizes.mjs`).
- Galeri: eski konsept görseller (sarı-yeşil çerçeve, eski bileklik) çıkarıldı → 9 fotoğraf.
- Kurumlar metni onaylandı.
- Kağıt→lacivert geçiş: yapışkan sahne kaldırıldı; bölüm 85svh, mürekkep bölüm ekrana
  girerken (top bottom → top top) yükselir. Amblem ortada mürekkeple belirir
  (top 55%'ten), bölüm yukarı kayarken menüye ulaşmadan küçülüp söner (top −35%'te 0).
  Boş lacivert ekran ve menü altına giren amblem giderildi.
- Açık dikdörtgen: Neden varız zeminindeki lime radial parıltı (85% 20%, yarıçap 40%)
  bölümün üst kenarına değip kesiliyordu; parıltı 82% 48%'e, 45%×32%'ye alındı.
- Saat kartları: masaüstünde mutlak `top` değerleri yerine 3 sütunlu ızgara
  (sol kartlar | saat | sağ kartlar), satır arası boşluk, kartlar alta yaslı → hiçbir
  yükseklikte üst üste binmez. Kart dolgusu, numara, başlık ve metin boyutu
  `min(vw, svh)` clamp'leriyle ekran yüksekliğine göre küçülür (800px'te de sığıyor).
- Cam kartlardaki açık yatay şerit: ::after içindeki elips parıltının kenarıydı; yumuşak
  dikey gradyanla değiştirildi, ürün kartlarında parıltı hafifletildi.

## Revizyon 4 (2026-12-04)
- **Kağıt → lacivert (kök neden):** Amblem bölümün içinde normal akışta duruyordu; bölüm
  yukarı kaydıkça amblem de menünün altına giriyor, altında bölümün kalan lacivert yarısı +
  About üst boşluğu (~550px) boş kalıyordu. Çözüm: amblem `position: fixed` ile ekran
  ortasına sabit (menünün altına giremez); tek ScrollTrigger ile giriş (bölüm "top 35%" →
  "top top") ve çıkış (About "top bottom" → "top 45%") hesaplanır, içerik ortaya varmadan
  söner; geri kaydırmada tersine oynar. Mürekkep bölümü 100svh, yapışkan değil;
  gradyanı ürün hikâyesinin sonuna taşabilir (`clip-path: inset(-100svh 0 -1px)`).
  About üst boşluğu `clamp(4rem,10svh,7rem)`'e indi.
- **Sağdaki açık parıltı:** About zeminindeki lime radial gradyan tamamen kaldırıldı (düz lacivert,
  1920x922'de örneklenen pikseller 6,32,69).
- **"Pikselli başlık çakışması":** 1920x922'de gerçek tekerlek kaydırmasıyla 9 ofsette
  yeniden üretildi. Çakışan çift görüntü, başlığın yüzen menü kapsülünün arkasından geçerken
  cam kırılmasıyla görünmesiydi (ve koordinatör sayfasında yan yana kareler). Menü tonu
  koyuda 0.78, açıkta 0.74 yapıldı, kırılma gücü 0.6, bulanıklık 3 → arkadaki yazı ikinci
  görüntü gibi okunmuyor. Ayrıca pikselli başlık taban çizgisi font metrikleriyle (ascent/
  descent) CSS'le aynı hesaplanıyor, harf aralığı uygulanıyor, oynatma başında ve boyut
  değişince yeniden ölçülüyor.
- **Galeri kaldırıldı:** bileşen, CSS, `public/gallery`, `build-gallery.py`, içerik tipleri.
  "Ürünler" menüsü ürün hikâyesinin başına (`#urunler` artık hikâye bölümü) gider; logo da.
- **Sonun rengi:** `--ivory` = `--on-navy` = #FBFAF7; kağıt geçişi, başlık gradyanı, iletişim,
  altbilgi, diyalog ve mobil menü artık sitenin üstüyle aynı kırık beyaz.
- **Form cam:** kart `lg lg--card` (arkasında yumuşak lime/mavi ışık, kırılma açık), alanlar
  `lg lg--field` (bulanık cam, iç kenar çizgisi, odakta 2px lacivert outline, hata
  durumunda kırmızı iç çizgi).
- Doğrulama: 1920x922 (ileri 9 ofset + geri 5 ofset), 1920x1080, 1440x900, 390x844.
