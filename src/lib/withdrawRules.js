// Mêmes règles que server/config.js : le serveur les applique, l'interface les annonce.
export const WITHDRAW_MIN = 5000
export const WITHDRAW_FEE_RATE = 0.1
export const WITHDRAW_OPEN_HOUR = 9
export const WITHDRAW_CLOSE_HOUR = 14
export const WITHDRAW_PROCESSING_HOURS = 72

export function withdrawFee(amount) {
  return Math.round(amount * WITHDRAW_FEE_RATE)
}

export function madagascarHour(date = new Date()) {
  return Number(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Indian/Antananarivo',
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(date))
}

export function isWithdrawWindowOpen(date = new Date()) {
  const hour = madagascarHour(date)
  return hour >= WITHDRAW_OPEN_HOUR && hour < WITHDRAW_CLOSE_HOUR
}
