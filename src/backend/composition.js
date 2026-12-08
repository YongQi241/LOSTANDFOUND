import { Database } from './repositories/database.js';
import { SupabaseAuth, SupabaseStorage } from './adapters/supabase.js';
import { MailAdapter } from './adapters/mail.js';
import { AuthService } from './services/auth.js';
import { MediaService } from './services/media.js';
import { PostService } from './services/posts.js';
import { ClaimService } from './services/claims.js';
import { ContactService } from './services/contact.js';
import { ModerationService } from './services/moderation.js';
import { CatalogService } from './services/catalog.js';
import { IntegrationService } from './services/integrations.js';
import { NotificationService } from './services/notifications.js';

export function compose(config, injected = {}) {
  const db = injected.db || new Database(config);
  const provider = injected.provider || new SupabaseAuth(config);
  const storage = injected.storage || new SupabaseStorage(config);
  const mail = injected.mail || new MailAdapter();
  const media = new MediaService(db, storage);
  const integrations = new IntegrationService(db, provider, storage, mail);
  return {
    db, auth: new AuthService(db, provider), media, integrations,
    posts: new PostService(db, media), claims: new ClaimService(db, media), contact: new ContactService(db),
    moderation: new ModerationService(db, integrations), catalog: new CatalogService(db, integrations),
    notifications: new NotificationService(db),
  };
}
