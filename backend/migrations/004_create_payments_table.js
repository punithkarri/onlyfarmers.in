exports.up = function(knex) {
  return knex.schema.createTable('payments', function(table) {
    table.increments('id').primary();
    table.integer('auctionId').unsigned().notNullable();
    table.integer('buyerId').unsigned().notNullable();
    table.integer('farmerId').unsigned().notNullable();
    table.decimal('amount', 15, 2).notNullable();
    table.enum('type', ['escrow_deposit', 'auction_payment', 'transport_payment', 'refund']).notNullable();
    table.enum('status', ['pending', 'processing', 'completed', 'failed', 'refunded']).defaultTo('pending');
    table.enum('method', ['bank_transfer', 'upi', 'card', 'wallet']).notNullable();
    table.string('transactionId').nullable();
    table.string('paymentGatewayResponse').nullable();
    table.text('notes').nullable();
    table.timestamp('processedAt').nullable();
    table.timestamps(true, true);
    
    // Foreign keys
    table.foreign('auctionId').references('id').inTable('auctions').onDelete('CASCADE');
    table.foreign('buyerId').references('id').inTable('users').onDelete('CASCADE');
    table.foreign('farmerId').references('id').inTable('users').onDelete('CASCADE');
    
    // Indexes
    table.index(['auctionId']);
    table.index(['buyerId']);
    table.index(['farmerId']);
    table.index(['status']);
    table.index(['type']);
    table.index(['transactionId']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('payments');
};
