const {
  Car,
  EntryGate,
  ExitGate,
  HourlyFeeStrategy,
  MockPaymentProcessor,
  ParkingFloor,
  ParkingLot,
  ParkingSpot,
  SpotType,
} = require('./index');

let now = new Date('2026-01-15T10:00:00.000Z');
let nextId = 1;
const floor = new ParkingFloor('F1', [
  new ParkingSpot('F1-M1', SpotType.MOTORCYCLE, 'F1'),
  new ParkingSpot('F1-C1', SpotType.COMPACT, 'F1'),
  new ParkingSpot('F1-L1', SpotType.LARGE, 'F1'),
]);
const parkingLot = new ParkingLot({
  name: 'Central Garage',
  floors: [floor],
  feeStrategy: new HourlyFeeStrategy(),
  paymentProcessor: new MockPaymentProcessor({
    clock: () => now,
    idGenerator: () => `PAY-${nextId++}`,
  }),
  clock: () => now,
  idGenerator: () => `TICKET-${nextId++}`,
});
const entryGate = new EntryGate('ENTRY-1', parkingLot);
const exitGate = new ExitGate('EXIT-1', parkingLot);

const ticket = entryGate.issueTicket(new Car('ABC-123'));
console.log(`Ticket ${ticket.id}: ${ticket.vehicle.licensePlate} parked at ${ticket.spotId}`);
console.log('Availability after entry:', parkingLot.getAvailability());

now = new Date('2026-01-15T11:10:00.000Z');
const payment = exitGate.processExit(ticket.id, 'CARD');
console.log(`Payment: ${payment.amountCents} cents via ${payment.method}`);
console.log('Availability after exit:', parkingLot.getAvailability());
