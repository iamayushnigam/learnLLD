const SeatType = Object.freeze({
  STANDARD: 'STANDARD',
  PREMIUM: 'PREMIUM',
  RECLINER: 'RECLINER',
});

const ShowSeatStatus = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  HELD: 'HELD',
  BOOKED: 'BOOKED',
});

const BookingStatus = Object.freeze({
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED',
});

const PaymentStatus = Object.freeze({
  APPROVED: 'APPROVED',
  DECLINED: 'DECLINED',
});

module.exports = { BookingStatus, PaymentStatus, SeatType, ShowSeatStatus };
