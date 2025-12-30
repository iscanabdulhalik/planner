# Planner - Görev Planlayıcı

Self-hosted görev planlama uygulaması. Günlük görevler, haftalık/aylık hedefler ve e-posta hatırlatıcıları.

## Özellikler

- 📋 Günlük görev yönetimi
- 📊 Haftalık/Aylık hedef takibi  
- ⏰ E-posta hatırlatıcıları (SMTP)
- 🔐 Basit kimlik doğrulama
- 🌙 Koyu/Açık tema
- 📱 Responsive tasarım

## Yerel Kurulum

```bash
cd backend && npm install
npm start
# -> http://localhost:3000
```

## Varsayılan Giriş

- **Kullanıcı:** admin
- **Şifre:** planner123

## Render'a Deploy

### 1. GitHub'a Push

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-repo-url>
git push -u origin main
```

### 2. Render Dashboard

1. [render.com](https://render.com) → New → Web Service
2. GitHub repo'nu bağla
3. Ayarlar:
   - **Build Command:** `cd backend && npm install`
   - **Start Command:** `cd backend && npm start`
   - **Environment:** Node
4. **Disk ekle** (önemli!):
   - Name: `planner-data`
   - Mount Path: `/opt/render/project/src/backend/data`
   - Size: 1 GB
5. Deploy!

> ⚠️ **Disk olmadan veriler kaybolur!** Free plan'da disk ücretlidir ($0.25/GB/ay).

### Alternatif: Blueprint ile

`render.yaml` dosyası hazır. Render Dashboard'da "New → Blueprint" seçip repo'yu bağla.

## SMTP Ayarları

Giriş yaptıktan sonra Ayarlar sayfasından:
- SMTP Host, Port
- SSL/TLS seçeneği
- Kullanıcı/Şifre
- Hatırlatıcı e-posta adresi

## Lisans

MIT
