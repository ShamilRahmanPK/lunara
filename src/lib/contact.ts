import { formatPhone, normalizePhone } from './phone';

/**
 * The phone numbers to print on legal pages: the WhatsApp number, plus the calling number from Settings
 * when it is filled in and is a different number.
 */
export function contactNumbers(whatsappNumber: string, callPhone?: string): { whatsapp: string; call?: string } {
  const whatsapp = formatPhone(whatsappNumber);
  const normalised = callPhone ? normalizePhone(callPhone) : null;
  if (!normalised || normalised === whatsappNumber) return { whatsapp };
  return { whatsapp, call: formatPhone(normalised) };
}
