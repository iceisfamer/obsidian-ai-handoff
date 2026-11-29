export interface LocalSkill { name: string; path: string; content: string }
export interface SkillResolution { question: string; skills: LocalSkill[]; unavailable: string[] }

// Do not interpret email addresses, URL handles, or partial dotted names as skills.
const mentions = /(?<![\w\u4e00-\u9fff/@.-])@([\w\u4e00-\u9fff-]+)(?![\w\u4e00-\u9fff/.@-])/g;

export function skillFolder(value = 'Skills'): string | undefined {
  const path = value.trim().replace(/\\/g, '/').replace(/\/+$/, '') || 'Skills';
  if (path.startsWith('/') || path.includes(':') || path.split('/').some(part => !part || part === '.' || part === '..')) return;
  return path;
}

/** The caller reads with Vault API. No cache: edits and new skills apply on the next send. */
export async function resolveSkills(input: string, folder: string, read: (path: string) => Promise<string | undefined>): Promise<SkillResolution> {
  const matches = [...input.matchAll(mentions)];
  const names = [...new Set(matches.map(match => match[1]))];
  const base = skillFolder(folder), skills: LocalSkill[] = [], unavailable: string[] = [];
  for (const name of names) {
    const path = `${base ?? 'Skills'}/${name}.md`;
    try {
      const content = base ? await read(path) : undefined;
      if (content?.trim()) skills.push({ name, path, content });
      else unavailable.push(name);
    } catch { unavailable.push(name); }
  }
  const loaded = new Set(skills.map(skill => skill.name));
  // Retain unknown mentions verbatim; only successfully loaded labels are removed.
  const question = input.replace(mentions, (tag: string, name: string) => loaded.has(name) ? '' : tag).trim();
  return { question: question || (skills.length ? '请按本轮调用的 Skill 规则处理当前文章。' : input), skills, unavailable };
}
