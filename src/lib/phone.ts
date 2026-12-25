/**
 * Normalise a Nigerian mobile number to international digits without a plus.
 * Accepted inputs: 0803 123 4567, 803 123 4567, +234 803 123 4567, 2348031234567.
 * Returns e.g. "2348031234567", or null when the number is not a valid Nigerian mobile.
 */
export function normalizeNigerianPhone(input: string): string | null {
  let digits = input.replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)

  let local: string
  if (digits.startsWith('234')) {
    local = digits.slice(3)
    // Tolerate a trunk zero after the country code: 234 0803 ...
    if (local.length === 11 && local.startsWith('0')) local = local.slice(1)
  } else if (digits.startsWith('0')) {
    local = digits.slice(1)
  } else {
    local = digits
  }

  // Nigerian mobile numbers are 10 digits after the trunk zero: 070x, 071x,
  // 080x, 081x, 090x and 091x. Landlines are intentionally rejected.
  if (!/^[789][01]\d{8}$/.test(local)) return null
  return `234${local}`
}

/** Format stored digits (2348031234567) for display: +234 803 123 4567. */
export function formatPhoneDisplay(number: string): string {
  if (!/^234\d{10}$/.test(number)) return number
  return `+234 ${number.slice(3, 6)} ${number.slice(6, 9)} ${number.slice(9)}`
}
