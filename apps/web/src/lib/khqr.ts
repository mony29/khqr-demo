/* eslint-disable @typescript-eslint/no-explicit-any */
// Workaround: bakong-khqr's crc16 uses an undeclared variable `c`,
// which throws in strct-mode ES modules. Declaring it globally avoids that.
;(globalThis as any).c = 0

import * as lib from 'bakong-khqr'

const pkg: any = (lib as any).default ?? lib;

export const { IndividualInfo, BakongKHQR, khqrData } = pkg;

// CRC-16/CCITT-FALSE: poly 0x1021, init 0xFFFF
export function crc16(input: string): string {
  let crc = 0xffff
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

export function isCrcValid(qr: string): boolean {
  return qr.slice(-4) === crc16(qr.slice(0, -4))
}