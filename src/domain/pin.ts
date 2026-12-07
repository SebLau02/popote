export const PIN_LENGTH = 6;

export const isValidPin = (value: string) => new RegExp(`^\\d{${PIN_LENGTH}}$`).test(value);

/** Code aléatoire à chiffres équiprobables (les octets >= 250 sont rejetés). */
export function generatePin(randomBytes: (count: number) => Uint8Array): string {
  let pin = '';
  while (pin.length < PIN_LENGTH) {
    for (const byte of randomBytes(PIN_LENGTH)) {
      if (byte < 250 && pin.length < PIN_LENGTH) pin += String(byte % 10);
    }
  }
  return pin;
}
