/**
 * Shared selection stars for the Common Power picking page (/cc-herron-color).
 *
 * GET  /api/cc-select            -> { selections: [{ image, name }, ...] }
 * POST /api/cc-select            toggle one star
 *   { image: "PP-MHC-00001", name: "Jane", on: true | false }
 *
 * NO login (the page is public/unlisted). Trust-based: a handful of named
 * collaborators pick together; anyone with the link could in principle add or
 * remove a star. Image numbers are format-validated so the endpoint can't be
 * used to write arbitrary rows.
 */
import type { APIRoute } from 'astro';
import { listCpSelections, addCpSelection, removeCpSelection } from '../../lib/airtableWrite';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

// PP-MHC-##### or a 7-digit Herron image number.
const VALID_IMAGE = /^(PP-MHC-\d{5}|\d{7})$/;

export const GET: APIRoute = async () => {
  try {
    return json({ selections: await listCpSelections() });
  } catch (e) {
    console.error('cc-select GET:', e);
    return json({ error: 'Could not load selections.' }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  let body: any;
  try {
    const raw = await request.text();
    if (raw.length > 2_000) return json({ error: 'Too large.' }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: 'Invalid request.' }, 400);
  }

  const image = String(body.image ?? '').trim();
  const name = String(body.name ?? '').trim().slice(0, 60);
  const on = body.on === true;

  if (!VALID_IMAGE.test(image)) return json({ error: 'Unknown image.' }, 400);
  if (!name) return json({ error: 'A name is required.' }, 400);

  try {
    if (on) await addCpSelection(image, name);
    else await removeCpSelection(image, name);
    return json({ ok: true });
  } catch (e) {
    console.error('cc-select POST:', e);
    return json({ error: 'Could not save your selection.' }, 500);
  }
};
