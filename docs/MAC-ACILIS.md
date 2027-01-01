# Zero Book'u Mac'te açmak

1. `.dmg` dosyasını çift tıkla. Açılan pencerede **Zero Book**'u **Applications** klasörüne sürükle.
2. Uygulamalar klasöründen Zero Book'u çift tıkla. macOS "doğrulanamadı" der, çünkü uygulamanın Apple imzası henüz yok. Mesajı kapat. "Çöp Sepetine Taşı"ya basma.
3. **Sistem Ayarları → Gizlilik ve Güvenlik** sayfasında aşağı in. "Zero Book engellendi" yazısının yanındaki **Yine de Aç**'a bas, parolanı gir.

macOS 14 ve daha eskisinde kısa yol: uygulamaya sağ tıkla, **Aç**, sonra yine **Aç**.

Bunu bir kez yaparsın. Sonraki açılışlarda soru gelmez. Terminal gerekmez.

- En az macOS 13. Apple işlemcili Mac için `arm64`, Intel ya da bilmiyorsan `universal` dosyası.
- İlk açılışta poligon biraz bekletir, çünkü çizim kodu ekran kartı için hazırlanır. İkincisi kısadır.
- Tam ekrandan çıkmak: Ctrl+Cmd+F. Trackpad'de tetik: Boşluk'u basılı tut. Tuşu Ayarlar'dan değiştirebilirsin.
- Kaydın: `~/Library/Application Support/ZeroBook/save.json`. Yeni sürümü üstüne kopyalarsan kaydın kalır.
- Bir sorun olursa menüden **Yardım → Kayıt Klasörünü Aç**, içindeki `zerobook.log` dosyasını gönder.

The same in English: see "Without a certificate" in `RELEASE.md`.
