exports.up = function(knex) {
  return knex.schema.createTable('users', function(table) {
    table.increments('id').primary();
    table.string('email').unique().notNullable();
    table.string('password').notNullable();
    table.string('firstName').notNullable();
    table.string('lastName').notNullable();
    table.string('phone').notNullable();
    table.enum('role', ['farmer', 'buyer', 'admin', 'super_admin']).notNullable();
    table.boolean('isActive').defaultTo(true);
    table.boolean('profileApproved').defaultTo(false);
    table.decimal('escrowBalance', 15, 2).defaultTo(0);
    table.text('profileImage').nullable();
    table.text('address').nullable();
    table.string('city').nullable();
    table.string('state').nullable();
    table.string('pincode').nullable();
    table.text('bio').nullable();
    table.json('verificationDocuments').nullable();
    table.timestamp('lastLogin').nullable();
    table.timestamps(true, true);
    
    // Indexes
    table.index(['email']);
    table.index(['role']);
    table.index(['isActive']);
    table.index(['profileApproved']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('users');
};
