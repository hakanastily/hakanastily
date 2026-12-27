// Lokalde açıldığında otomatik yerel sunucuya, canlı sitede Render sunucusuna bağlanır.
const isLocal =
  location.hostname === 'localhost' ||
  location.hostname === '127.0.0.1' ||
  location.protocol === 'file:';

window.FLIXTOPIA_SUNUCU = isLocal
  ? 'http://localhost:8080'
  : 'https://flixtopia.onrender.com';

// Açılışta kapalı özellikler: meslek oyunları, görevler, etkinlik penceresi. Açmak için false yap.
window.FLIXTOPIA_KAPALI = true;
