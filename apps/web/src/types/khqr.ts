export type KHQRResponse = {
  status: {
    code: number;
    errorCode: number | null;
    message: string | null;
  }
  data: { qr: string; md5: string } | null;
}

export type QRResult =
  | { ok: true; qr: string; md5: string }
  | { ok: false; error: string; };