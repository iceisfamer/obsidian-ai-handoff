import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveSkills, skillFolder } from '../src/skills.ts';
import { buildTurn, articleHash } from '../src/conversation.ts';

test('loads complete skills in mention order once, cleans only matching labels', async () => {
  const paths: string[] = [];
  const result = await resolveSkills('请翻译 @article-translator，再按 @审稿人 检查 @article-translator @missing', 'Skills', async path => {
    paths.push(path); return path.endsWith('missing.md') ? undefined : '# 规则\n\n完整内容\n';
  });
  assert.deepEqual(paths, ['Skills/article-translator.md', 'Skills/审稿人.md', 'Skills/missing.md']);
  assert.deepEqual(result.skills.map(s => s.name), ['article-translator', '审稿人']);
  assert.equal(result.skills[0].content, '# 规则\n\n完整内容\n');
  assert.ok(!result.question.includes('@article-translator'));
  assert.ok(result.question.includes('@missing'));
  assert.deepEqual(result.unavailable, ['missing']);
});
test('new and edited files work on subsequent sends without a cache or registry', async () => {
  const files: Record<string, string> = {};
  const reader = async (path: string) => files[path];
  assert.equal((await resolveSkills('@article-reviewer', 'Skills', reader)).question, '@article-reviewer');
  files['Skills/article-reviewer.md'] = '只输出审核通过';
  const added = await resolveSkills('@article-reviewer', 'Skills', reader);
  assert.equal(added.skills[0].content, '只输出审核通过');
  assert.match(added.question, /按本轮/);
  files['Skills/article-reviewer.md'] = '新版规则';
  assert.equal((await resolveSkills('@article-reviewer', 'Skills', reader)).skills[0].content, '新版规则');
});
test('missing, empty and unreadable skills preserve the question and never interrupt', async () => {
  for (const reader of [async () => undefined, async () => '  ', async () => { throw new Error('unreadable'); }]) {
    const r = await resolveSkills('分析 @missing', 'Skills', reader);
    assert.equal(r.question, '分析 @missing'); assert.equal(r.skills.length, 0);
  }
});
test('email and URL handles are not skills; folder traversal is not read', async () => {
  let reads = 0;
  const reader = async () => { reads++; return '规则'; };
  const input = 'me@example.com https://example.org/@person @../secret @name.md';
  assert.equal((await resolveSkills(input, 'Skills', reader)).question, input);
  assert.equal(reads, 0);
  await resolveSkills('@test', '../Private', reader); assert.equal(reads, 0);
  assert.equal(skillFolder('/tmp'), undefined);
  assert.equal(skillFolder('知识/技能/'), '知识/技能');
  assert.equal((await resolveSkills('@test', '知识/技能', reader)).skills[0].path, '知识/技能/test.md');
});
test('skill requests resend exact full Markdown including frontmatter and both image syntaxes', () => {
  const article = { path: 'article.md', title: 'Article', text: '---\ntitle: Original\nauthor: Ada\nsource: https://example.org/article\n---\n# Original\n\nOpening.\n\n![Chart](images/chart.png)\n\nDetails.\n\n![[photo.png|300]]\n\nFinal detail.' };
  const skill = { name: 'article-translator', path: 'Skills/article-translator.md', content: '完整翻译，保留图片。' };
  const result = buildTurn(article, '翻译全文', undefined, articleHash(article), [skill]);
  assert.ok(result.prompt.includes(article.text));
  assert.ok(result.prompt.indexOf('<skill_instructions') < result.prompt.indexOf('<article>'));
  assert.ok(result.prompt.includes(skill.content));
  assert.match(buildTurn(article, '普通问题', undefined, result.hash).prompt, /本轮没有调用 Skill/);
});
