// Every count shown in copy comes from here, worked out from the content itself,
// so numbers on the site can't drift from what is actually published.
//
// SEO settings in the editor (src/data/seo.json) can use these placeholders in a
// title or description, and they are filled in when the site is built:
//   {tools} {templates} {guides} {rights} {courses} {acronyms} {premium_docs} {premium_tools}
// {tools} and {templates} count only the free ones (not those set as premium under Data → Premium access).
// Add "_word" for words up to twenty, e.g. {tools_word} → "twenty-one" is "21", {courses_word} → "five".
// Add "_Word" for a capital first letter, e.g. {tools_Word}.
import acronyms from '../data/acronyms.json';
import { tools, freeToolCount, isPremiumTool } from './tools';
import { premiumAccess } from './premium-access.mjs';
import { articles, templates } from './content';
import { courses } from './courses';
import { totalCount } from './premium';
import { numberWord, ucfirst } from './util';

export async function siteCounts(): Promise<Record<string, number>> {
  return {
    tools: freeToolCount(),
    templates: (await templates()).filter((t) => !premiumAccess().templates.includes(t.id)).length,
    premium_tools: Object.keys(tools).filter(isPremiumTool).length,
    guides: (await articles('guides')).length,
    rights: (await articles('rights')).length,
    courses: (await courses()).length,
    acronyms: Array.isArray(acronyms) ? acronyms.length : Object.keys(acronyms).length,
    premium_docs: totalCount('bespoke'),
  };
}

/** Replaces {name}, {name_word} and {name_Word} placeholders with the live counts. Unknown names are left alone. */
export function fillCounts(text: string | undefined, counts: Record<string, number>): string | undefined {
  if (!text) return text;
  return text.replace(/\{([a-z_]+?)(_word|_Word)?\}/g, (m, name, form) => {
    if (!(name in counts)) return m;
    const n = counts[name];
    if (!form) return String(n);
    return form === '_Word' ? ucfirst(numberWord(n)) : numberWord(n);
  });
}
