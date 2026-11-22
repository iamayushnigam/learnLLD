const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  BestFitSpotAllocationStrategy,
  Car,
  HourlyFeeStrategy,
  MockPaymentProcessor,
  Motorcycle,
  ParkingFloor,
  ParkingFullError,
  ParkingLot,
  ParkingSpot,
  PaymentFailedError,
  SpotType,
  TicketAlreadyClosedError,
  TicketNotFoundError,
  TicketStatus,
  Truck,
  ValidationError,
} = require('../src');

function createLot({
  spots = [
    new ParkingSpot('F1-M1', SpotType.MOTORCYCLE, 'F1'),
    new ParkingSpot('F1-C1', SpotType.COMPACT, 'F1'),
    new ParkingSpot('F1-L1', SpotType.LARGE, 'F1'),
  ],
  rates = { MOTORCYCLE: 200, CAR: 500, TRUCK: 1000 },
  graceMinutes = 0,
  shouldSucceed = () => true,
  startAt = '2026-01-01T10:00:00.000Z',
  spotAllocationStrategy = new BestFitSpotAllocationStrategy(),
  feeStrategy = new HourlyFeeStrategy({ hourlyRatesCents: rates, graceMinutes }),
} = {}) {
  let now = new Date(startAt);
  let id = 0;
  const lot = new ParkingLot({
    name: 'Test Garage',
    floors: [new ParkingFloor('F1', spots)],
    spotAllocationStrategy,
    feeStrategy,
    paymentProcessor: new MockPaymentProcessor({
      shouldSucceed,
      clock: () => now,
      idGenerator: () => `PAY-${++id}`,
    }),
    clock: () => now,
    idGenerator: () => `TICKET-${++id}`,
  });
  return {
    lot,
    setTime: (value) => {
      now = new Date(value);
    },
  };
}

test('allocates the smallest compatible spot and normalizes the plate', () => {
  const { lot } = createLot();
  const ticket = lot.park(new Car('  abc-123  '));

  assert.equal(ticket.spotId, 'F1-C1');
  assert.equal(ticket.vehicle.licensePlate, 'ABC-123');
  assert.equal(lot.getAvailability().occupied, 1);
});

test('motorcycles can use larger spots and trucks can use only large spots', () => {
  const { lot } = createLot({
    spots: [
      new ParkingSpot('F1-C1', SpotType.COMPACT, 'F1'),
      new ParkingSpot('F1-L1', SpotType.LARGE, 'F1'),
    ],
  });

  assert.equal(lot.park(new Motorcycle('M-1')).spotId, 'F1-C1');
  assert.equal(lot.park(new Truck('T-1')).spotId, 'F1-L1');
});

test('rejects a vehicle when no compatible spot is available without changing state', () => {
  const { lot } = createLot({
    spots: [new ParkingSpot('F1-M1', SpotType.MOTORCYCLE, 'F1')],
  });

  assert.throws(() => lot.park(new Car('C-1')), ParkingFullError);
  assert.deepEqual(lot.getAvailability(), {
    total: 1,
    available: 1,
    occupied: 0,
    byFloor: [{ floorId: 'F1', total: 1, available: 1, occupied: 0 }],
  });
});

test('rejects an allocation strategy that returns a spot outside this lot', () => {
  const { lot } = createLot({
    spotAllocationStrategy: {
      findSpot: () => new ParkingSpot('OUTSIDE', SpotType.COMPACT, 'OTHER'),
    },
  });

  assert.throws(() => lot.park(new Car('C-1')), ValidationError);
  assert.equal(lot.getAvailability().occupied, 0);
});

test('charges rounded-up hours and releases the spot after successful payment', () => {
  const { lot, setTime } = createLot();
  const ticket = lot.park(new Car('C-1'));
  setTime('2026-01-01T11:01:00.000Z');

  const payment = lot.unpark(ticket.id, 'CARD');

  assert.equal(payment.amountCents, 1000);
  assert.equal(ticket.totalFeeCents, 1000);
  assert.equal(ticket.status, TicketStatus.CLOSED);
  assert.equal(lot.getAvailability().available, 3);
});

test('rejects an invalid fee before payment or releasing the spot', () => {
  const { lot } = createLot({ feeStrategy: { calculateFee: () => -1 } });
  const ticket = lot.park(new Car('C-1'));

  assert.throws(() => lot.unpark(ticket.id, 'CARD'), ValidationError);
  assert.equal(ticket.status, TicketStatus.ACTIVE);
  assert.equal(lot.getAvailability().occupied, 1);
});

test('applies grace period and allows a free exit without contacting payment processor', () => {
  let paymentCalls = 0;
  const { lot, setTime } = createLot({
    graceMinutes: 15,
    shouldSucceed: () => {
      paymentCalls += 1;
      return true;
    },
  });
  const ticket = lot.park(new Car('C-1'));
  setTime('2026-01-01T10:15:00.000Z');

  assert.equal(lot.unpark(ticket.id, 'CASH'), null);
  assert.equal(ticket.totalFeeCents, 0);
  assert.equal(paymentCalls, 0);
});

test('failed payment is recorded but leaves the ticket active and spot occupied', () => {
  const { lot, setTime } = createLot({ shouldSucceed: () => false });
  const ticket = lot.park(new Car('C-1'));
  setTime('2026-01-01T10:30:00.000Z');

  assert.throws(
    () => lot.unpark(ticket.id, 'UPI'),
    (error) => error instanceof PaymentFailedError && error.payment.amountCents === 500,
  );
  assert.equal(ticket.status, TicketStatus.ACTIVE);
  assert.equal(ticket.payments.length, 1);
  assert.equal(lot.getAvailability().occupied, 1);
});

test('rejects unknown and already-closed tickets', () => {
  const { lot, setTime } = createLot();
  assert.throws(() => lot.unpark('missing', 'CASH'), TicketNotFoundError);

  const ticket = lot.park(new Motorcycle('M-1'));
  setTime('2026-01-01T10:30:00.000Z');
  lot.unpark(ticket.id, 'CASH');
  assert.throws(() => lot.unpark(ticket.id, 'CASH'), TicketAlreadyClosedError);
});

test('rejects exit timestamps before ticket issue time', () => {
  const { lot, setTime } = createLot();
  const ticket = lot.park(new Car('C-1'));
  setTime('2026-01-01T09:59:00.000Z');

  assert.throws(() => lot.unpark(ticket.id, 'CARD'), ValidationError);
  assert.equal(ticket.status, TicketStatus.ACTIVE);
  assert.equal(lot.getAvailability().occupied, 1);
});
