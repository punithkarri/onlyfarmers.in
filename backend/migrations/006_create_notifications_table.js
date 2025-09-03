exports.up = function(knex) {
  return knex.schema.createTable('notifications', function(table) {
    table.increments('id').primary();
    table.integer('userId').unsigned().notNullable();
    table.string('title').notNullable();
    table.text('message').notNullable();
    table.enum('type', ['bid_update', 'auction_status', 'payment_status', 'transport_update', 'profile_approval', 'system']).notNullable();
    table.enum('priority', ['low', 'medium', 'high', 'urgent']).defaultTo('medium');
    table.boolean('isRead').defaultTo(false);
    table.json('data').nullable(); // Additional data like auctionId, bidId, etc.
    table.timestamp('readAt').nullable();
    table.timestamps(true, true);
    
    // Foreign keys
    table.foreign('userId').references('id').inTable('users').onDelete('CASCADE');
    
    // Indexes
    table.index(['userId']);
    table.index(['isRead']);
    table.index(['type']);
    table.index(['priority']);
    table.index(['created_at']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('notifications');
};
