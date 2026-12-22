import pg from 'pg';
import { pgOptions } from '../config.js';
import { Repository } from './repository.js';
import { InFlight } from '../shared/in-flight.js';

export class Database {
  #publicReads = new InFlight();

  constructor(config) {
    this.pools = Object.fromEntries([
      ['api', config.DATABASE_URL], ['auth', config.AUTH_DATABASE_URL], ['catalog', config.CATALOG_DATABASE_URL],
    ].map(([name, url]) => {
      const options = pgOptions(url);
      if (name === 'api' && config.apiPoolMax) options.max = config.apiPoolMax;
      return [name, new pg.Pool(options)];
    }));
    for (const pool of Object.values(this.pools)) pool.on('error', () => {
      process.stderr.write('Database connection interrupted\n');
    });
  }
  // A single public SELECT already has a consistent snapshot. Use the API pool
  // directly so it releases the connection as soon as that statement finishes.
  publicQuery(callback, sharedKey) {
    const read = () => callback(new Repository(this.pools.api));
    return sharedKey === undefined ? read() : this.#publicReads.run(sharedKey, read);
  }
  async transaction(scope, callback, { readOnly = false } = {}) {
    const client = await this.pools[scope].connect();
    try {
      const begin = readOnly ? 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY' : 'BEGIN';
      await client.query(begin + "; SET LOCAL lock_timeout = '5s'");
      const result = await callback(new Repository(client));
      await client.query('COMMIT');
      if (!readOnly) this.#publicReads.clear();
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally { client.release(); }
  }
  async close() { await Promise.all(Object.values(this.pools).map(pool => pool.end())); }
  async verifyPrivileges() {
    for (const [scope, pool] of Object.entries(this.pools)) {
      const { rows: [role] } = await pool.query(`SELECT
        has_table_privilege(current_user,(SELECT c.oid FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
          WHERE n.nspname='private' AND c.relname='post_details'),'SELECT') AS contacts,
        has_table_privilege(current_user,'app.moderation_actions','UPDATE') AS audit,
        (SELECT rolsuper OR rolbypassrls OR rolcreaterole FROM pg_roles WHERE rolname=current_user) AS elevated,
        has_column_privilege(current_user,(SELECT c.oid FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
          WHERE n.nspname='private' AND c.relname='user_contacts'),'phone_number','SELECT') AS phone,
        has_column_privilege(current_user,(SELECT c.oid FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
          WHERE n.nspname='private' AND c.relname='user_contacts'),'university_email','SELECT') AS email,
        has_table_privilege(current_user,(SELECT c.oid FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
          WHERE n.nspname='private' AND c.relname='school_requests'),'SELECT') AS school`);
      if (role.contacts || role.audit || role.elevated || role.phone ||
        (role.email && scope !== 'auth') || (role.school && scope !== 'catalog')) {
        throw new Error('Runtime database privileges exceed the PA3 boundary');
      }
    }
  }
}
