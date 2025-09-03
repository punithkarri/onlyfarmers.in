exports.up = function(knex) {
  return knex.schema.createTable('auctions', function(table) {
    table.increments('id').primary();
    table.integer('farmerId').unsigned().notNullable();
    table.string('title').notNullable();
    table.text('description').notNullable();
    table.enum('category', ['agricultural_produce', 'livestock']).notNullable();
    table.enum('subcategory', [
      'grains', 'vegetables', 'fruits', 'spices', 'flowers',
      'cows', 'buffaloes', 'goats', 'sheep', 'poultry', 'pigs', 'horses'
    ]).notNullable();
    table.decimal('startingPrice', 15, 2).notNullable();
    table.decimal('reservePrice', 15, 2).nullable();
    table.decimal('currentBid', 15, 2).nullable();
    table.integer('quantity').notNullable();
    table.string('unit').notNullable(); // kg, quintal, piece, etc.
    table.enum('status', [
      'draft', 'active', 'paused', 'completed', 'cancelled'
    ]).defaultTo('draft');
    table.enum('paymentStage', [
      'bidding', 'harvesting', 'loading', 'billing', 'in_transit', 'delivery'
    ]).defaultTo('bidding');
    table.timestamp('startTime').notNullable();
    table.timestamp('endTime').notNullable();
    table.integer('winningBidId').unsigned().nullable();
    table.integer('transportBookingId').unsigned().nullable();
    table.json('images').nullable();
    table.text('location').nullable();
    table.string('qualityGrade').nullable();
    table.boolean('isOrganic').defaultTo(false);
    table.text('harvestDate').nullable();
    table.text('storageConditions').nullable();
    table.timestamps(true, true);
    
    // Foreign keys
    table.foreign('farmerId').references('id').inTable('users').onDelete('CASCADE');
    table.foreign('winningBidId').references('id').inTable('bids').onDelete('SET NULL');
    table.foreign('transportBookingId').references('id').inTable('transport_bookings').onDelete('SET NULL');
    
    // Indexes
    table.index(['farmerId']);
    table.index(['status']);
    table.index(['category']);
    table.index(['startTime']);
    table.index(['endTime']);
    table.index(['paymentStage']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('auctions');
};
