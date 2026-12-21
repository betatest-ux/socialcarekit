import data from '../data/people.json';
import { SITE } from './util';

/**
 * Named authors and reviewers (editor: Data → People). Only real people the owner has added,
 * with their real credentials; pages show a byline only when one is set, and say nothing otherwise.
 */
export interface Person { id: string; name: string; credentials?: string; role?: string; bio?: string; url?: string }
const people = ((data as { people: Person[] }).people ?? []).filter((p) => p?.id?.trim() && p?.name?.trim());

export const person = (id?: string): Person | undefined => (id ? people.find((p) => p.id === id) : undefined);
export const allPeople = () => people;

/** schema.org Person for structured data. */
export function personSchema(p: Person): object {
  return {
    '@type': 'Person',
    name: p.name,
    ...(p.role || p.credentials ? { jobTitle: [p.role, p.credentials].filter(Boolean).join(', ') } : {}),
    ...(p.bio ? { description: p.bio } : {}),
    url: p.url || `${SITE}/about/#${p.id}`,
  };
}

/** "Jane Smith, RN (Adult)" */
export const nameWithCredentials = (p: Person) => (p.credentials ? `${p.name}, ${p.credentials}` : p.name);
