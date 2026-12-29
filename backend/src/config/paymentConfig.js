const rawUpiId = process.env.UPI_ID?.trim() || '';
const rawQrImageUrl = process.env.UPI_QR_IMAGE_URL?.trim() || '';
const rawPaymentLink = process.env.UPI_PAYMENT_LINK?.trim() || '';

const upiId = /^[A-Za-z0-9._-]{2,256}@[A-Za-z0-9.-]{2,64}$/.test(rawUpiId) ? rawUpiId : null;
let qrImageUrl = null;
try {
  const url = new URL(rawQrImageUrl);
  const hasSensitiveQuery = [...url.searchParams.keys()].some((key) => /(token|secret|password|credential|api[_-]?key|signature|auth)/i.test(key));
  if (url.protocol === 'https:' && !url.username && !url.password && !hasSensitiveQuery) qrImageUrl = url.toString();
} catch {}

let paymentLink = null;
try {
  const url = new URL(rawPaymentLink);
  if (url.protocol === 'upi:' && url.hostname === 'pay' && /^[A-Za-z0-9._-]{2,256}@[A-Za-z0-9.-]{2,64}$/.test(url.searchParams.get('pa') || '')) paymentLink = url.toString();
} catch {}

function getOwnerPaymentConfig(amount, buildingName) {
  let link = paymentLink;
  if (!link && upiId) {
    const query = new URLSearchParams({
      pa: upiId,
      pn: process.env.UPI_PAYEE_NAME?.trim() || 'RentEase',
      am: Number(amount).toFixed(2),
      cu: 'INR',
      tn: `Building registration: ${buildingName}`,
    });
    link = `upi://pay?${query.toString()}`;
  }
  if (link) {
    try {
      const url = new URL(link);
      url.searchParams.set('am', Number(amount).toFixed(2));
      url.searchParams.set('cu', 'INR');
      url.searchParams.set('tn', `Building registration: ${buildingName}`);
      link = url.toString();
    } catch { link = null; }
  }
  const instructions = process.env.UPI_PAYMENT_INSTRUCTIONS?.trim() || null;
  return {
    configured: Boolean(upiId || qrImageUrl || link),
    upi_id: upiId,
    qr_image_url: qrImageUrl,
    payment_link: link,
    instructions,
  };
}

module.exports = { getOwnerPaymentConfig };
