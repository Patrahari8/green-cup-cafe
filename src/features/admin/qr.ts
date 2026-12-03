import QRCode from 'qrcode';

/** QR as an SVG string (crisp when printed at any size). */
export function qrSvg(url: string): Promise<string> {
  return QRCode.toString(url, { type: 'svg', errorCorrectionLevel: 'M', margin: 1, color: { dark: '#1e1b17', light: '#ffffff' } });
}

export function qrPngDataUrl(url: string): Promise<string> {
  return QRCode.toDataURL(url, { errorCorrectionLevel: 'M', margin: 2, width: 1024 });
}
