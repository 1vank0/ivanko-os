import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const port = 19091;
const api = `http://127.0.0.1:${port}`;
const dbPath = join(root, 'data/phase1-test-content.sqlite');

async function request(path, { token, method = 'GET', body } = {}) {
  const res = await fetch(`${api}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  assert.equal(res.ok, true, `${method} ${path}: ${JSON.stringify(data)}`);
  return data;
}

async function waitForHealth(child) {
  const started = Date.now();
  while (Date.now() - started < 8000) {
    if (child.exitCode !== null) throw new Error(`API exited early with ${child.exitCode}`);
    try {
      const health = await request('/health');
      if (health.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error('API did not become healthy');
}

test('SEO/content/social workflows write durable records', async (t) => {
  rmSync(dbPath, { force: true });
  const child = spawn(process.execPath, ['apps/api/src/server.mjs'], {
    cwd: root,
    env: { ...process.env, PORT: String(port), IVANKO_DB_PATH: dbPath },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  t.after(() => child.kill());
  await waitForHealth(child);

  await request('/api/auth/bootstrap-owner', { method: 'POST', body: { email: 'content-smoke@example.com', password: 'test-password', name: 'Ivan', organizationName: 'IVANKO OS Test', organizationSlug: 'ivanko-os-test' } });
  const login = await request('/api/auth/login', { method: 'POST', body: { email: 'content-smoke@example.com', password: 'test-password' } });
  const division = await request('/api/divisions', { token: login.token, method: 'POST', body: { name: 'Capital Upfitters', slug: 'capital-upfitters' } });

  const seo = await request('/api/seo/pages', { token: login.token, method: 'POST', body: { division_id: division.id, page_type: 'city', title: 'Van Shelving Rockville MD', slug: 'van-shelving-rockville-md', target_keyword: 'van shelving Rockville MD', city: 'Rockville' } });
  const blog = await request('/api/content/blog-plan', { token: login.token, method: 'POST', body: { division_id: division.id, title: 'Fleet Van Shelving Guide', slug: 'fleet-van-shelving-guide', draft_markdown: '# Draft' } });
  const social = await request('/api/content/social-posts', { token: login.token, method: 'POST', body: { division_id: division.id, channel: 'google_business_profile', draft_text: 'Draft only. Approval required.' } });
  const approvals = await request('/api/approvals?status=pending', { token: login.token });
  await request(`/api/approvals/${social.approval.id}/decision`, { token: login.token, method: 'PATCH', body: { action: 'approve', decision_notes: 'Smoke test approval sync.' } });
  const socialPosts = await request('/api/content/social-posts', { token: login.token });
  const activity = await request('/api/activity', { token: login.token });

  assert.match(seo.id, /^seo_/);
  assert.equal(seo.status, 'pending_approval');
  assert.match(seo.approval.id, /^apv_/);
  assert.match(blog.post.id, /^blog_/);
  assert.equal(blog.post.status, 'pending_approval');
  assert.match(blog.approval.id, /^apv_/);
  assert.match(blog.calendar.id, /^cal_/);
  assert.match(social.id, /^soc_/);
  assert.equal(social.status, 'pending_approval');
  assert.match(social.approval.id, /^apv_/);
  assert.equal(approvals.length, 3);
  assert.equal(socialPosts.find((post) => post.id === social.id)?.status, 'approved');
  assert.equal(activity.some((event) => event.event_type === 'seo_page_created'), true);
  assert.equal(activity.some((event) => event.event_type === 'blog_plan_created'), true);
  assert.equal(activity.some((event) => event.event_type === 'social_post_generated'), true);
  assert.equal(activity.some((event) => event.event_type === 'social_post_approved'), true);
});
