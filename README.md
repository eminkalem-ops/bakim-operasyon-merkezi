# Bakım Operasyon Merkezi

Bakım operasyonlarını tek merkezden yönetmek için hazırlanmış uçtan uca web uygulaması. Bu sürüm; planlı bakım, arıza bildirimi, iş emri, stok, otonom bakım görevleri ve operasyon raporlarını kapsar.

## Canlı uygulama

[Bakım Operasyon Merkezi'ni aç](https://bakim-operasyon-merkezi.eminkalem.chatgpt.site)

## Özellikler

- Bakım yönetim paneli ve temel performans göstergeleri
- Planlı bakım tanımlama ve zamanı gelen planlardan iş emri oluşturma
- Çağrılı ve çağrısız arıza bildirimi
- Bakımcı PIN'i ile iş emrine müdahale başlatma
- Çözüm, duruş süresi, kullanılan parça ve ek bilgileriyle iş emri tamamlama
- Gerçek tamamlanma tarihine göre bir sonraki bakım tarihini hesaplama
- Stok kartları, kritik stok seviyeleri ve iş emrine bağlı sarf kaydı
- Otonom bakım görevleri ve vardiya bazlı takip
- Ortalama müdahale süresi, plan uyumu ve toplam duruş raporları
- Dosya yolu veya harici depolama adresi üzerinden bakım eki referansı

## Teknoloji

- React 19
- TypeScript
- Vinext
- Cloudflare Workers
- Cloudflare D1 (SQLite)
- Drizzle ORM
- Lucide React

## Kurulum

Gereksinimler:

- Node.js 20 veya üzeri
- npm
- `DB` adıyla tanımlanmış bir Cloudflare D1 binding

```bash
npm install
npm run lint
npm run build
npm run dev
```

İlk veritabanı şeması `drizzle/0000_bakim.sql` dosyasındadır. Uygulamanın API katmanı veri işlemleri için `DB` adlı D1 binding'i kullanır.

## Veri güvenliği

Herkese açık depo yalnızca veritabanı şemasını içerir. Canlı demodaki personel, PIN özeti, iş emri, stok hareketi ve ek yolu kayıtları bilerek kaynak koddan çıkarılmıştır. Kurulumdan sonra kurumunuza ait kullanıcı ve örnek verileri kendi D1 veritabanınızda oluşturun; gerçek PIN veya erişim bilgilerini Git'e eklemeyin.

## Proje yapısı

| Yol | Açıklama |
|---|---|
| `app/` | Sayfalar, stiller ve bakım API rotası |
| `components/` | Ana bakım yönetim arayüzü |
| `db/` | Drizzle veritabanı şeması |
| `drizzle/` | D1/SQLite başlangıç migration'ı |
| `worker/` | Cloudflare Worker giriş noktası |
| `.openai/hosting.json` | Sites yayın yapılandırması |

## Doğrulama

```bash
npm run lint
npm run build
```

## Not

Bu depo, "Bakım Modülü Gereksinim ve Tasarım Dokümanı" doğrultusunda hazırlanmış web uygulaması kaynak kodunu içerir.
