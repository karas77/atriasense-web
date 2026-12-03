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
