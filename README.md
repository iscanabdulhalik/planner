# Planner - Görev Planlayıcı

Self-hosted görev planlama uygulaması. Günlük görevler, haftalık/aylık hedefler ve e-posta hatırlatıcıları.

## Özellikler

- 📋 Günlük görev yönetimi
- 📊 Haftalık/Aylık hedef takibi  
- ⏰ E-posta hatırlatıcıları (SMTP)
- 🔐 Basit kimlik doğrulama
- 🌙 Koyu/Açık tema
- 📱 Responsive tasarım

## Kurulum

```bash
# Bağımlılıkları yükle
cd backend && npm install

# Sunucuyu başlat
npm start
# -> http://localhost:3000
```

## Varsayılan Giriş

- **Kullanıcı:** admin
- **Şifre:** planner123

Ayarlar sayfasından değiştirebilirsiniz.

## SMTP Ayarları

Ayarlar sayfasından SMTP bilgilerinizi girin:
- Host, Port
- SSL/TLS veya STARTTLS
- Kullanıcı adı/şifre (opsiyonel)
- Hatırlatıcı e-posta adresi

## ⚠️ Vercel Dağıtımı

> **Önemli:** Vercel serverless ortamıdır ve SQLite kalıcı depolama desteklemez. Her deploy'da veriler sıfırlanır.

Kalıcı veri için alternatifler:
1. **VPS/Sunucu:** DigitalOcean, Hetzner, vb. üzerinde self-host
2. **Railway/Render:** Kalıcı disk desteği var
3. **Veritabanı değişikliği:** PostgreSQL (Supabase, Neon) veya MongoDB Atlas

### VPS Kurulumu (Önerilen)

```bash
# Sunucuya klonla
git clone <repo> && cd planner

# Bağımlılıkları yükle
cd backend && npm install

# PM2 ile başlat (production)
npm install -g pm2
pm2 start server.js --name planner
pm2 save
```

## Lisans

MIT
