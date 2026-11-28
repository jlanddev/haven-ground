import { supabaseCms as supabase } from './supabase-cms';
import { properties as staticProperties } from '../app/properties/propertiesData';

// Data access for property listings. The static file (propertiesData.js) is the
// permanent fallback and the instant first paint: pages render it immediately,
// then refresh from Supabase. If the database is ever slow or unreachable, the
// static data stays on screen, so the public property pages can never hang or
// break (important: the ad funnel and the site must stay fast).

export { staticProperties };

// Guarantee a safe shape for every listing the UI renders. CMS listings are
// free-form JSON saved from /admin, so a listing can be missing an array or a
// nested object the property page iterates (images, lotTable, documents,
// location.county, etc.). The static entries always have the full shape, so the
// page renders the static fallback fine and then WHITE-SCREENS when the CMS
// refresh swaps in a thinner object (e.g. property.documents.filter on an
// undefined documents). Normalizing here makes that class of crash impossible:
// every array is an array, every nested object exists, values are preserved.
const asArr = (v) => (Array.isArray(v) ? v : []);
const asObj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const asStr = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));
export function normalizeProperty(p) {
  if (!p || typeof p !== 'object') return p;
  const pd = asObj(p.propertyDetails);
  const loc = asObj(pd.location);
  const agent = asObj(p.listingAgent);
  return {
    ...p,
    location: asStr(p.location),
    images: asArr(p.images),
    features: asArr(p.features),
    communityHighlights: asArr(p.communityHighlights),
    lotTable: asArr(p.lotTable),
    documents: asArr(p.documents),
    amenities: asArr(p.amenities),
    boundary: Array.isArray(p.boundary) ? p.boundary : null,
    propertyDetails: {
      ...pd,
      location: {
        ...loc,
        address: asStr(loc.address),
        county: asStr(loc.county),
        parcelId: asStr(loc.parcelId),
        coordinates: loc.coordinates && typeof loc.coordinates === 'object' ? loc.coordinates : null,
      },
      features: asObj(pd.features),
    },
    listingAgent: { ...agent, name: asStr(agent.name), phone: asStr(agent.phone), brokerage: asStr(agent.brokerage) },
  };
}

// PostgREST returns a transient error ("Could not find the table in the schema
// cache", or a network/5xx blip) for a few seconds when its schema cache
// reloads or the project wakes from idle. It recovers on its own, so we retry
// the read before ever falling back to the (possibly stale) static data.
function isTransient(error) {
  if (!error) return false;
  const m = (error.message || '').toLowerCase();
  return error.code === 'PGRST205'
    || m.includes('schema cache')
    || m.includes('fetch') || m.includes('network') || m.includes('timeout')
    || m.includes('502') || m.includes('503') || m.includes('520') || m.includes('econn');
}
async function readWithRetry(build, tries = 5) {
  let res;
  for (let i = 0; i < tries; i++) {
    try { res = await build(); }
    catch (e) { res = { data: null, error: e }; }
    if (!res.error || !isTransient(res.error)) return res;
    await new Promise((r) => setTimeout(r, 400 * (i + 1))); // 400,800,1200,1600ms
  }
  return res;
}

// All published listings, ordered for the listings page. Falls back to static
// only if the CMS truly can't be reached after retries.
export async function fetchProperties() {
  const { data, error } = await readWithRetry(() => supabase
    .from('properties')
    .select('data, sort_order')
    .eq('published', true)
    .order('sort_order', { ascending: true }));
  if (error || !Array.isArray(data) || data.length === 0) return staticProperties.map(normalizeProperty);
  // Keep sort_order on each object so the listings page can order by the admin
  // drag order explicitly (the column is the single source of truth for order).
  return data.map((r) => (r.data ? normalizeProperty({ ...r.data, sort_order: r.sort_order }) : null)).filter(Boolean);
}

// One published listing by slug. Falls back to the static match (or null).
export async function fetchPropertyBySlug(slug) {
  const staticMatch = staticProperties.find((p) => p.slug === slug) || null;
  const { data, error } = await readWithRetry(() => supabase
    .from('properties')
    .select('data')
    .eq('slug', slug)
    .eq('published', true)
    .maybeSingle());
  if (error || !data || !data.data) return staticMatch ? normalizeProperty(staticMatch) : null;
  return normalizeProperty(data.data);
}
