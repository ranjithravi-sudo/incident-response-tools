const { pool } = require('../config/db');

async function seed() {
  const client = await pool.connect();
  try {
    await client.query(`
      INSERT INTO teams (id, name, slack_channel_id) VALUES
        ('a0000000-0000-0000-0000-000000000001', 'Platform Engineering', 'C001'),
        ('a0000000-0000-0000-0000-000000000002', 'Security Team', 'C002'),
        ('a0000000-0000-0000-0000-000000000003', 'SRE', 'C003')
      ON CONFLICT (id) DO NOTHING;
    `);
    await client.query(`
      INSERT INTO escalation_rules (severity, sla_minutes, escalate_to_team_id) VALUES
        ('P0', 5, 'a0000000-0000-0000-0000-000000000001'),
        ('P1', 15, 'a0000000-0000-0000-0000-000000000001'),
        ('P2', 60, 'a0000000-0000-0000-0000-000000000002'),
        ('P3', 240, 'a0000000-0000-0000-0000-000000000003'),
        ('P4', 480, 'a0000000-0000-0000-0000-000000000003')
      ON CONFLICT (severity) DO UPDATE SET sla_minutes = EXCLUDED.sla_minutes;
    `);
    console.log('Seed data inserted.');
  } catch (err) {
    console.error('Seed error:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
