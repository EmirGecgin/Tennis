/** Kort detayındaki dış bağlantılar: yol tarifi, telefon. */
type Place = { name: string; lat: number; lng: number };

/** iOS'ta Apple Maps, diğerlerinde Google Maps yol tarifi adresi. */
export function directionsUrl(place: Place, os: string): string {
  const destination = `${place.lat},${place.lng}`;
  if (os === 'ios') {
    return `https://maps.apple.com/?daddr=${destination}&q=${encodeURIComponent(place.name)}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}

/** "+902125550000" → "+90 212 555 00 00". Beklenmeyen biçim olduğu gibi döner. */
export function formatPhone(phone: string): string {
  const match = /^\+90(\d{3})(\d{3})(\d{2})(\d{2})$/.exec(phone);
  if (!match) return phone;
  return `+90 ${match.slice(1).join(' ')}`;
}

export function phoneUrl(phone: string): string {
  return `tel:${phone}`;
}

/** "https://www.ornekkulup.com/tenis" → "ornekkulup.com". */
export function displayHost(url: string): string {
  const host = /^https:\/\/([^/?#]+)/.exec(url)?.[1] ?? url;
  return host.replace(/^www\./, '');
}
