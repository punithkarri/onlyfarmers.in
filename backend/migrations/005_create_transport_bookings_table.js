exports.up = function(knex) {
  return knex.schema.createTable('transport_bookings', function(table) {
    table.increments('id').primary();
    table.integer('auctionId').unsigned().notNullable();
    table.integer('requesterId').unsigned().notNullable();
    table.enum('transportType', ['truck', 'mini_truck', 'tractor', 'tempo', 'pickup']).notNullable();
    table.string('vehicleNumber').nullable();
    table.string('driverName').nullable();
    table.string('driverPhone').nullable();
    table.text('pickupLocation').notNullable();
    table.text('deliveryLocation').notNullable();
    table.decimal('distance', 8, 2).nullable();
    table.decimal('estimatedCost', 10, 2).nullable();
    table.decimal('actualCost', 10, 2).nullable();
    table.enum('status', ['requested', 'approved', 'assigned', 'in_transit', 'delivered', 'cancelled']).defaultTo('requested');
    table.timestamp('requestedDate').defaultTo(knex.fn.now());
    table.timestamp('scheduledDate').nullable();
    table.timestamp('actualPickupTime').nullable();
    table.timestamp('actualDeliveryTime').nullable();
    table.text('notes').nullable();
    table.timestamps(true, true);
    
    // Foreign keys
    table.foreign('auctionId').references('id').inTable('auctions').onDelete('CASCADE');
    table.foreign('requesterId').references('id').inTable('users').onDelete('CASCADE');
    
    // Indexes
    table.index(['auctionId']);
    table.index(['requesterId']);
    table.index(['status']);
    table.index(['transportType']);
    table.index(['scheduledDate']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('transport_bookings');
};
