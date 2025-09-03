exports.up = function(knex) {
  return knex.schema.createTable('bids', function(table) {
    table.increments('id').primary();
    table.integer('auctionId').unsigned().notNullable();
    table.integer('bidderId').unsigned().notNullable();
    table.decimal('amount', 15, 2).notNullable();
    table.decimal('quantity', 10, 2).notNullable();
    table.enum('status', ['active', 'outbid', 'winning', 'cancelled']).defaultTo('active');
    table.timestamp('bidTime').defaultTo(knex.fn.now());
    table.text('notes').nullable();
    table.timestamps(true, true);
    
    // Foreign keys
    table.foreign('auctionId').references('id').inTable('auctions').onDelete('CASCADE');
    table.foreign('bidderId').references('id').inTable('users').onDelete('CASCADE');
    
    // Indexes
    table.index(['auctionId']);
    table.index(['bidderId']);
    table.index(['status']);
    table.index(['bidTime']);
    table.index(['amount']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('bids');
};
