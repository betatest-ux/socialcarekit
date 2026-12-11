import type { APIRoute } from 'astro';
import { courses, shuffle } from '../lib/courses';

/**
 * Answer key for the course assessments, read only by the Worker (env.ASSETS) to mark
 * the assessment and issue certificates. The Worker answers 404 to anyone who asks for
 * this address directly (run_worker_first in wrangler.jsonc), so it is never public.
 */
export const GET: APIRoute = async () => {
  const key: Record<string, unknown> = {};
  for (const c of await courses()) {
    key[c.id] = {
      title: c.data.title, version: c.data.version, hours: c.data.hours, pass_mark: c.data.pass_mark,
      answers: c.data.assessment.map((q) => shuffle(q).right),
    };
  }
  return new Response(JSON.stringify(key), { headers: { 'Content-Type': 'application/json' } });
};
