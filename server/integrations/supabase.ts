/**
 * Server-side Supabase integration adapter (placeholder scaffold).
 *
 * Production integration plan:
 * - Install `@supabase/supabase-js` on the server.
 * - Read SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY strictly from process.env.
 * - Map tables: `references`, `production_plans`, `shift_allocations`,
 *   `customer_programs`, `materials`, `bom_items`, `knowledge_documents`.
 */

export interface SupabaseIntegrationStatus {
  configured: boolean;
  mode: 'demo' | 'live';
  urlConfigured: boolean;
  serviceKeyConfigured: boolean;
  plannedTables: string[];
}

export function getSupabaseStatus(): SupabaseIntegrationStatus {
  const urlConfigured = Boolean(
    process.env.SUPABASE_URL && !process.env.SUPABASE_URL.includes('your-project-ref')
  );
  const serviceKeyConfigured = Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes('your-supabase')
  );

  return {
    configured: urlConfigured && serviceKeyConfigured,
    mode: 'demo',
    urlConfigured,
    serviceKeyConfigured,
    plannedTables: [
      'production_weeks',
      'references_catalog',
      'shift_allocations',
      'customer_programs',
      'materials_inventory',
      'bom_structures',
      'knowledge_documents',
    ],
  };
}
