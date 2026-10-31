// Workaround: bakong-khqr's crc16 uses an undeclared variable `c`,
// which throws in strct-mode ES modules. Declaring it globally avoids that.
;(globalThis as any).c = 0

import * as lib from 'bakong-khqr'

const pkg: any = (lib as any).default ?? lib;

export const { IndividualInfo, BakongKHQR, khqrData } = pkg;