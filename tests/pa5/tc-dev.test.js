// Exercise the PA4 routes directly and cross-check the routes used by the frontend.
import { afterAll, expect, jest, test } from '@jest/globals';
import { randomUUID, createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import request from 'supertest';
import sharp from 'sharp';
import { fixture } from '../helpers/database.js';
import { lostInput } from '../helpers/unit.js';

const url = new URL(process.env.TEST_DATABASE_URL || 'postgres://invalid/');
if (url.hostname !== '127.0.0.1' || url.pathname !== '/lostandfound_test' || url.search ||
    process.env.PA5_DISPOSABLE !== 'yes') throw new Error('Use a disposable PostgreSQL cluster on loopback only.');

const report = { started: new Date().toISOString(), node: process.version, cases: {}, routeChecks: {} };
const stepCounts = [7,6,10,10,10,8,9,6,7,6,6,7,10,8,11,8,5,8];
const pad = n => String(n).padStart(2, '0');
let f, reader, log;
const rows = async (sql, params = []) => (await reader.query(sql, params)).rows;
const one = async (sql, params) => (await rows(sql, params))[0];
const http = (method, path, user = 'owner') => {
  const req = request(f.app)[method](path);
  return user === 'guest' ? req : req.auth(f.token(user), { type: 'bearer' });
};
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const code = res => res.status + (res.body.error ? ' ' + res.body.error.code : '');
function check(step, ok, detail) {
  const key = pad(step);
  if (!log[key]) log[key] = { pass: true, observations: [] };
  log[key].pass &&= Boolean(ok);
  log[key].observations.push(detail);
}
function scenario(number, name, run) {
  const id = 'TC-DEV-' + pad(number);
  test(id + ' ' + name, async () => {
    log = report.cases[id] = {};
    f = await fixture();
    reader = await f.engine.connect(); // Held separately from all Express transactions.
    try {
      report.postgres = (await one('SHOW server_version')).server_version;
      await run();
      const incomplete = Array.from({ length: stepCounts[number - 1] }, (_, i) => pad(i + 1)).filter(key => !log[key]?.pass);
      expect(incomplete.map(step => ({ step, ...log[step] }))).toEqual([]);
    } finally {
      reader.release();
      await f.close();
    }
  }, 90000);
}
afterAll(async () => {
  await mkdir('artifacts', { recursive: true });
  report.finished = new Date().toISOString();
  await writeFile('artifacts/tc-dev.json', JSON.stringify(report, null, 2) + '\n');
});

const pixel = sharp({ create: { width: 64, height: 64, channels: 3, background: '#007777' } });
const jpg = await pixel.clone().jpeg().toBuffer();
const png = await pixel.clone().png().toBuffer();
const lost = (title = 'Mẫu kiểm thử') => ({ ...lostInput(), title, incident_at: new Date(Date.now() - 86400000).toISOString() });
const found = title => ({ ...lost(title), post_type: 'FOUND', verification_question: 'Vật có đặc điểm gì?' });
function sendPost(input, files = [], user = 'owner', id) {
  const req = http(id ? 'put' : 'post', id ? '/posts/' + id : '/posts', user);
  if (!files.length) return req.send(input);
  req.field('payload', JSON.stringify(input));
  for (const bytes of files) req.attach('images', bytes, bytes === png ? 'test.png' : 'test.jpg');
  return req;
}
async function create(input = lost()) {
  const res = await sendPost(input, input.post_type === 'FOUND' ? [jpg] : []);
  expect(res.status).toBe(201);
  return res.body.data.post_id;
}
const submit = (id, user = 'claimant') => http('post', '/posts/' + id + '/claims', user)
  .send({ security_answer: 'Màu xanh', claim_message: 'Gần cổng trường' });
async function pending(id, user) {
  const res = await submit(id, user);
  expect(res.status).toBe(201);
  expect(res.body.data.status).toBe('PENDING');
  return res.body.data.claim_id;
}
const decide = (id, action = 'ACCEPT') => http('post', '/claims/' + id + '/decision').send({ action });
const acceptClaim = id => http('post', '/claims/' + id + '/accept');
const flag = (id, user) => http('post', '/posts/' + id + '/reports', user).send({ reason: 'SPAM' });
const search = q => http('get', '/posts', 'guest').query({ q });
const claims = id => rows('SELECT * FROM app.claims WHERE post_id=$1 ORDER BY claim_id', [id]);
const getPost = id => one('SELECT * FROM app.posts WHERE post_id=$1', [id]);
const notices = id => rows('SELECT * FROM app.notifications WHERE post_id=$1 ORDER BY notification_id', [id]);
const decisions = async id => (await notices(id)).filter(n => n.event_type === 'CLAIM_DECIDED');
async function snapshot(id, { ignoreTitleChange = false } = {}) {
  const post = await getPost(id);
  if (ignoreTitleChange) {
    delete post.title;
    delete post.updated_at;
    delete post.search_vector;
  }
  return hash([post, await claims(id), await notices(id),
    await rows('SELECT * FROM private.post_details WHERE post_id=$1', [id]),
    await rows('SELECT * FROM app.post_images WHERE post_id=$1 ORDER BY position', [id]), [...f.storageObjects.keys()].sort()]);
}
async function counts() {
  const r = await one(`SELECT (SELECT count(*) FROM app.posts) p,(SELECT count(*) FROM app.post_images) i,
    (SELECT count(*) FROM private.post_details) d`);
  return [r.p,r.i,r.d,f.storageObjects.size].join('/');
}
const unchanged = (a,b) => a === b ? 'giữ nguyên' : 'đã đổi';

// Only the identity provider and delivery are simulated. The HTTP handler and profile transaction are real.
function setupRegistration() {
  f.services.auth.provider.register = async ({ email }) => {
    const id = randomUUID();
    await reader.query('INSERT INTO auth.users(id,email) VALUES ($1,$2)', [id,email]);
    return { id, email };
  };
  f.services.auth.provider.resend = async () => {};
}
const userCounts = () => one(`SELECT (SELECT count(*)::int FROM auth.users) identities,
  (SELECT count(*)::int FROM app.users) profiles,(SELECT count(*)::int FROM private.user_contacts) contacts`);
const delta = (a,b) => Object.keys(a).map(key => b[key] - a[key]).join('/');
const address = name => name + '@student.hcmus.edu.vn';
function register(email, full_name = 'Sinh viên thử', length = 9, match = true) {
  const password = 'Aa1!' + randomUUID().slice(0,length-4);
  return http('post','/auth/register','guest').send({ email, full_name, password, confirm_password: match ? password : password + 'x' });
}

scenario(1, 'Đăng ký và miền trường', async () => {
  setupRegistration();
  const start = await userCounts();
  const approved = await one("SELECT count(*)::int n FROM app.university_domains d JOIN app.universities u USING(university_id) WHERE domain='student.hcmus.edu.vn' AND u.status='APPROVED'");
  check(1, approved.n === 1 && start.profiles > 0, 'Một miền hợp lệ, ' + start.profiles + ' hồ sơ ban đầu.');
  const valid = await register(address('tc01'));
  const diff = delta(start, await userCounts());
  const account = await one('SELECT is_verified FROM app.users WHERE user_id=$1', [valid.body.data?.user_id]);
  check(2, valid.status === 201 && valid.body.data.verification_required && account?.is_verified === false && diff === '1/1/1',
    code(valid) + ', chờ xác minh, tăng Auth/hồ sơ/liên hệ ' + diff);
  for (const [step,name,email,status] of [[3,'',address('blank'),422],[4,'   ',address('space'),422],
    [5,'Hợp lệ','tc01@example.invalid',422],[6,'Hợp lệ',address('tc01'),409]]) {
    const before = await userCounts();
    const res = await register(email,name);
    check(step, res.status === status, code(res));
    const change = delta(before, await userCounts());
    check(7, change === '0/0/0', 'Bước ' + step + ' tăng ' + change);
  }
});

scenario(2, 'Biên mật khẩu', async () => {
  setupRegistration();
  const start = await userCounts();
  const emails = [7,8,9,10].map(n => address('boundary' + n));
  check(1, new Set(emails).size === 4 && !(await one('SELECT 1 FROM private.user_contacts WHERE university_email=ANY($1)',[emails])), '4 địa chỉ mới khác nhau.');
  for (const [i,length] of [7,8,9,10].entries()) {
    const res = await register(emails[i], 'Hợp lệ', length, i !== 3);
    const valid = i === 1 || i === 2;
    check(i+2, res.status === (valid ? 201 : 422), (i === 3 ? 'Xác nhận khác' : length + ' ký tự') + ' → ' + code(res));
    const exists = await one('SELECT 1 FROM private.user_contacts WHERE university_email=$1',[emails[i]]);
    check(6, Boolean(exists) === valid, 'Lượt ' + (i+1) + (exists ? ' có hồ sơ' : ' không tạo'));
  }
  const diff = delta(start, await userCounts());
  check(6, diff === '2/2/2', 'Tăng ' + diff);
});

scenario(3, 'Ràng buộc bài đăng', async () => {
  const input = found('Đối chứng TC03');
  const good = await sendPost(input,[jpg]);
  check(1, good.status === 201 && await counts() === '1/1/1/1', code(good) + ', bài/ảnh/liên hệ/tệp ' + await counts());
  const hidden = randomUUID();
  await reader.query("INSERT INTO app.categories(category_id,name,is_active) VALUES ($1,'Ẩn TC03',false)",[hidden]);
  const invalid = [[2,'post_type','BAD'],...[ 'post_type','title','campus_id','category_id','incident_at','contact'].map(k => [3,k]),
    [4,'title',''],[5,'title','a'.repeat(201)],[6,'campus_id',randomUUID()],[7,'category_id',randomUUID()],
    [8,'category_id',hidden],[9,'verification_question']];
  for (const [step,field,value] of invalid) {
    const response = await sendPost({ ...input, [field]: value },[jpg]);
    const error = step <= 5 ? 'VALIDATION_ERROR' : step === 9 ? 'FOUND_FIELDS' : 'RULE_VIOLATION';
    check(step, response.status === 422 && response.body.error?.code === error, field + ' → ' + code(response));
    const current = await counts();
    check(10, current === '1/1/1/1', step + '/' + field + ' = ' + current);
  }
});

scenario(4, 'LOST và FOUND không ảnh', async () => {
  const a = lost('TC04A Ví xanh'), b = found('TC04B Ví đen');
  const ok = await one(`SELECT app.user_can_interact($1) AND EXISTS(SELECT 1 FROM app.campuses WHERE campus_id=$2 AND is_active)
    AND EXISTS(SELECT 1 FROM app.categories WHERE category_id=$3 AND is_active) ok`, [f.ids.owner,a.campus_id,a.category_id]);
  check(1, ok.ok, 'Chủ đủ quyền, cơ sở và danh mục hoạt động, sự việc hôm qua.');
  const ra = await sendPost(a);
  const id = ra.body.data?.post_id;
  check(2, ra.status === 201 && id, code(ra) + ' · A ' + id);
  const rb = await sendPost(b);
  check(3, rb.status === 422 && rb.body.error.code === 'IMAGE_COUNT', code(rb));
  const complete = async (pid, input, n) => {
    const data = await one(`SELECT p.status,p.owner_id,p.post_type,d.contact_value,
      (SELECT count(*)::int FROM app.post_images WHERE post_id=p.post_id) images
      FROM app.posts p JOIN private.post_details d USING(post_id) WHERE p.post_id=$1`, [pid]);
    return data.status === 'ACTIVE' && data.owner_id === f.ids.owner && data.post_type === input.post_type &&
      data.contact_value === input.contact.value && data.images === n;
  };
  check(4, await complete(id,a,0), 'A ACTIVE, đúng chủ và liên hệ, không ảnh.');
  const first = await counts();
  check(5, first === '1/0/1/0' && !(await one('SELECT 1 FROM app.posts WHERE title=$1',[b.title])), 'Bài/ảnh/liên hệ/tệp ' + first);
  const sa = await search(a.title), sb = await search(b.title);
  check(6, sa.body.data.length === 1 && sa.body.data[0].post_id === id && !sb.body.data.length, 'Kết quả A/B ' + sa.body.data.length + '/' + sb.body.data.length);
  const own = await http('get','/me/posts');
  check(7, own.body.data.length === 1 && own.body.data[0].post_id === id, 'Bài của tôi có ' + own.body.data.length + ' bài.');
  const retry = await sendPost(b,[jpg]);
  check(8, retry.status === 201, code(retry) + ' · B ' + retry.body.data?.post_id);
  check(9, await complete(retry.body.data.post_id,b,1) && await counts() === '2/1/2/1', 'B ACTIVE, 1 JPG, đúng chủ và liên hệ.');
  const all = await http('get','/posts','guest');
  check(10, ![ra,rb,sa,sb,own,retry,all].some(r => /contact_value|contact_kind|university_email|0901234567/.test(r.text)), 'Đã kiểm tra 7 phản hồi, tách dữ liệu cho ca kế tiếp.');
});

// Legal JPEG comments give byte-exact inputs while preserving a fully decodable image.
function sizedJpeg(size) {
  const parts = [jpg.subarray(0,2)];
  for (let left = size - jpg.length; left > 0;) {
    const length = left > 65537 ? Math.min(65537, left-4) : left;
    const part = Buffer.alloc(length,65);
    part.writeUInt16BE(0xfffe,0);
    part.writeUInt16BE(length-2,2);
    parts.push(part);
    left -= length;
  }
  return Buffer.concat([...parts, jpg.subarray(2)]);
}

scenario(5, 'Số ảnh, định dạng, biên 5 MiB', async () => {
  const input = found('Cùng một bài TC05');
  const max = 5*1024*1024;
  const sizes = [max-1,max,max+1];
  const exact = sizes.map(sizedJpeg);
  const pixels = await Promise.all(exact.map(b => sharp(b).raw().toBuffer()));
  check(1, exact.every((b,i) => b.length === sizes[i] && pixels[i].equals(pixels[0])), 'Ba JPEG giải mã giống nhau, chỉ khác số byte.');
  const cases = [[2,'JPG',[jpg],true],[3,'PNG',[png],true],[4,'5 ảnh',Array(5).fill(jpg),true],
    [5,'6 ảnh',Array(6).fill(jpg),false],...exact.map((buf,i) => [6+i,buf.length + ' byte',[buf],i < 2]),
    [9,'JPG giả',[Buffer.from('not a photo')],false]];
  for (const [step,label,files,valid] of cases) {
    const before = await counts();
    const res = await sendPost(input, files);
    const after = await counts();
    const dbImages = res.status === 201 ? (await one('SELECT count(*)::int n FROM app.post_images WHERE post_id=$1',[res.body.data.post_id])).n : 0;
    const ok = valid ? res.status === 201 && dbImages === files.length : [413,422].includes(res.status);
    check(step, ok, label + ' → ' + code(res) + ', lưu ' + dbImages + ' ảnh');
    if (res.status !== 201) check(10, before === after, label + ' ' + unchanged(before,after));
  }
});

scenario(6, 'Liên hệ và giờ máy chủ', async () => {
  const time = Date.now()-3000;
  const fixed = jest.spyOn(Date, 'now').mockReturnValue(time);
  try {
    check(1, Date.now() === time, 'T = ' + new Date(time).toISOString());
    const input = { ...lost(),incident_at:new Date(time-10000).toISOString() };
    const cases = [['PHONE','0901234567'],['PHONE','0901x'],['EMAIL','test@example.invalid'],['EMAIL','bad-email']];
    for (const [i,[kind,value]] of cases.entries()) {
      const res = await sendPost({ ...input,contact:{kind,value} });
      check(i+2, res.status === (i % 2 === 0 ? 201 : 422), kind + ' → ' + code(res));
    }
    for (const sec of [-1,0,1]) {
      const res = await sendPost({ ...input,incident_at:new Date(time+sec*1000).toISOString() });
      check(7+sec, res.status === (sec === 1 ? 422 : 201), 'T ' + (sec > 0 ? '+' : '') + sec + 's → ' + code(res));
    }
  } finally { fixed.mockRestore(); }
});

scenario(7, 'Lọc ngày theo UTC+7', async () => {
  const day = Date.parse('2026-10-10T00:00:00+07:00');
  const ids = [];
  for (const seconds of [-1,0,86399,86400,172799,172800])
    ids.push(await create({ ...lost('Mốc ' + seconds), incident_at:new Date(day+seconds*1000).toISOString() }));
  check(1, ids.length === 6, '6 mốc quanh 10–11/10/2026, UTC+7.');
  const filter = (start_date,end_date) => http('get','/posts','guest').query({start_date,end_date});
  const same = (await filter('2026-10-10','2026-10-10')).body.data;
  const matches = same.map(p => ids.indexOf(p.post_id)).sort();
  for (const [step,index,expected] of [[2,1,true],[3,2,true],[4,0,false],[5,3,false]]) {
    check(step, matches.includes(index) === expected, 'Mốc #' + index + (matches.includes(index) ? ' có' : ' bị loại'));
  }
  const both = (await filter('2026-10-10','2026-10-11')).body.data.map(p => ids.indexOf(p.post_id)).sort();
  check(6, both.join() === '1,2,3,4', 'Mốc được trả ' + both.join());
  check(7, same.length === 2 && same.every(p => Date.parse(p.created_at) > day+86400000), 'Có ' + same.length + ' bài tạo sau ngày sự việc.');
  for (const [step,from,to] of [[8,'2026-02-30','2026-03-01'],[9,'2026-10-11','2026-10-10']]) {
    const res = await filter(from,to);
    check(step, res.status === 422, code(res));
  }
});

scenario(8, 'Quyền tạo bài', async () => {
  const before = await counts();
  check(1, before === '0/0/0/0', 'Bài/ảnh/liên hệ/tệp ban đầu ' + before);
  for (const [i,user] of ['guest','unverified','banned'].entries()) {
    const res = await sendPost(found(),[jpg],user);
    check(i+2,res.status === (i ? 403 : 401),code(res));
    check(5,await counts() === before, user + ' ' + await counts());
  }
  const valid = await sendPost(found(),[jpg]);
  check(6,valid.status === 201 && await counts() === '1/1/1/1',code(valid));
});

scenario(9, 'Chỉ chủ bài được sửa và xóa', async () => {
  const form = found('TC09 bản gốc');
  const id = await create(form);
  await pending(id);
  const before = await snapshot(id);
  const title = 'TC09 tiêu đề mới';
  check(1, (await getPost(id)).status === 'ACTIVE' && (await claims(id))[0].status === 'PENDING',
    'FOUND ACTIVE, 1 PENDING, ảnh và liên hệ. Băm trạng thái ' + before.slice(0,12));
  const path = '/posts/' + id;
  const patch = await http('patch',path,'second').send({title});
  check(2, patch.status === 403, 'PATCH của B → ' + code(patch) + ' (yêu cầu 403)');
  check(3, await snapshot(id) === before, 'Sau PATCH ' + unchanged(before,await snapshot(id)));
  const put = await sendPost({...form,title},[jpg],'second',id);
  check(3, put.status === 403 && await snapshot(id) === before, 'Đối chứng PUT của B → ' + code(put) + ', dữ liệu ' + unchanged(before,await snapshot(id)));
  const del = await http('delete',path,'second');
  check(4, del.status === 403, 'DELETE của B → ' + code(del));
  check(5, await snapshot(id) === before, 'Sau DELETE ' + unchanged(before,await snapshot(id)));
  const original = await snapshot(id, { ignoreTitleChange: true });
  const own = await http('patch',path).send({title});
  const preserved = original === await snapshot(id, { ignoreTitleChange: true });
  check(6, own.status === 200 && own.body.data.title === title && (await getPost(id)).title === title && preserved,
    'PATCH của A → ' + code(own) + ', giữ nguyên dữ liệu khác ' + (preserved ? '✓' : '✗'));
  const updated = await sendPost({...form,title},[jpg],'owner',id);
  const state = await getPost(id);
  check(6, updated.status === 200 && state.title === title && state.status === 'ACTIVE' && (await claims(id))[0].status === 'PENDING',
    'Đối chứng PUT của A → ' + code(updated) + ', ' + state.status + '/' + (await claims(id))[0].status);
  const restore = await sendPost(form,[jpg],'owner',id);
  check(7, restore.status === 200 && (await getPost(id)).title === form.title, 'Khôi phục tiêu đề gốc. Chỉ ghi kết quả so sánh.');
});

scenario(10, 'Tự Claim, trùng và gửi lại', async () => {
  const id = await create();
  check(1,(await getPost(id)).status === 'ACTIVE','Bài mới ACTIVE.');
  const self = await submit(id,'owner');
  check(2,[403,422].includes(self.status) && !(await claims(id)).length,code(self));
  const first = await pending(id);
  check(3,(await claims(id)).length === 1,'201, 1 PENDING.');
  const duplicate = await submit(id);
  const list = await claims(id);
  check(4,duplicate.status === 409 && list.length === 1 && list[0].status === 'PENDING',code(duplicate) + ', ' + list.length + ' Claim.');
  const reject = await decide(first,'REJECT');
  check(5,reject.status === 200 && (await claims(id))[0].status === 'REJECTED' && (await getPost(id)).status === 'ACTIVE',
    code(reject) + ', REJECTED/ACTIVE.');
  const again = await pending(id);
  const after = await claims(id);
  check(6,again !== first && after.length === 2 && after.find(c => c.claim_id === first)?.status === 'REJECTED',
    '201, ID khác, trạng thái ' + after.map(c => c.status).sort().join('/'));
});

// Only pause the two API write transactions. Authentication, reads and the SQL functions are unchanged.
async function simultaneous(requests) {
  const transaction = f.db.transaction;
  const pids = [];
  const gate = Promise.withResolvers();
  let overlap;
  f.db.transaction = function(scope, work, options) {
    if (scope !== 'api' || options?.readOnly) return transaction(scope, work, options);
    return transaction(scope, async repo => {
      const {pid} = await repo.one('SELECT pg_backend_pid() pid');
      pids.push(pid);
      await gate.promise;
      return work(repo);
    },options);
  };
  const responses = Promise.all(requests);
  try {
    const timeout = Date.now() + 6000;
    while (pids.length < 2 && Date.now() < timeout) await delay(10);
    overlap = (await one(`SELECT count(*)::int n FROM pg_stat_activity
      WHERE pid=ANY($1::int[]) AND xact_start IS NOT NULL AND datname=current_database()`,[pids])).n;
  } finally {
    gate.resolve();
    f.db.transaction = transaction;
  }
  return { responses: await responses, pids, overlap, restored: f.db.transaction === transaction };
}
scenario(11, 'Trùng yêu cầu đồng thời', async () => {
  const id = await create();
  check(1,!(await claims(id)).length,'Bài ACTIVE chưa có Claim.');
  const { responses, pids, overlap, restored } = await simultaneous([submit(id), submit(id)]);
  check(2,pids.length === 2,'Hai transaction cùng tài khoản, giữ tại điểm đồng bộ trước ghi.');
  check(3,overlap === 2 && new Set(pids).size === 2,'PID ' + pids.join('/') + ', số transaction cùng mở ' + overlap);
  check(4,responses.map(r=>r.status).sort().join() === '201,409',responses.map(code).join(' và '));
  const list = await claims(id);
  check(5,list.length === 1 && list[0].status === 'PENDING' && list[0].claimant_id === f.ids.claimant, list.length + ' Claim ' + list[0]?.status);
  check(6,restored,'Đã gỡ điểm đồng bộ, tạo CSDL mẫu mới cho ca sau.');
});

async function pair() {
  const id = await create(found('Hai yêu cầu'));
  return { id, a:await pending(id), b:await pending(id,'second') };
}
async function stateFor({id,a,b}) {
  const list = await claims(id);
  return [(await getPost(id)).status,...[a,b].map(k=>list.find(c=>c.claim_id===k)?.status)].join('/');
}
async function correctNotices(id) {
  const list = await claims(id), inbox = await decisions(id);
  return inbox.length === 2 && list.length === 2 && list.every(c => inbox.some(n => n.claim_id === c.claim_id &&
    n.recipient_id === c.claimant_id && n.message_code === 'CLAIM_' + c.status));
}
scenario(12, 'Chấp nhận và quyền liên hệ', async () => {
  const data = await pair();
  const {id,a,b} = data;
  check(1,await stateFor(data) === 'ACTIVE/PENDING/PENDING', await stateFor(data));
  const accept = await decide(a);
  report.routeChecks['POST /claims/:id/decision (ACCEPT)'] = code(accept);
  check(2,accept.status === 200,code(accept));
  const state = await stateFor(data);
  check(3,(await getPost(id)).status === 'RESOLVED',state);
  const list = await claims(id);
  check(4,list.filter(c => c.status === 'ACCEPTED').length === 1 && list.find(c => c.claim_id === a).status === 'ACCEPTED','A là Claim được nhận duy nhất.');
  check(5,list.filter(c => c.status === 'PENDING').length === 0 && list.find(c => c.claim_id === b).status === 'REJECTED','B bị từ chối, hết PENDING.');
  for (const [who,path,expected] of [['owner','/claims/'+a,200],['claimant','/posts/'+id,200],['owner','/claims/'+b,403],
    ['second','/posts/'+id,403],['reporter1','/posts/'+id,403],['admin','/posts/'+id,403],['guest','/posts/'+id,401]]) {
    const r = await http('get',path+'/contact',who);
    check(6,r.status === expected && Boolean(r.body.data?.contact_value) === (expected===200),who + ' ' + path.split('/')[1] + ' → ' + r.status);
  }
  check(7,await correctNotices(id),'FR-09 có ' + (await decisions(id)).length + ' quyết định, đối chiếu theo người nhận và Claim.');
});

scenario(13, 'Rollback khi quyết định và khi ghi thông báo', async () => {
  const data = await pair();
  const { id, a } = data;
  const before = await snapshot(id);
  check(1,await stateFor(data) === 'ACTIVE/PENDING/PENDING',await stateFor(data) + ', băm ' + before.slice(0,12));
  const transaction = f.db.transaction;
  let inside, response, outside, sqlstate;
  const readerPid = (await one('SELECT pg_backend_pid() pid')).pid;
  // No mocked updates. The transaction wrapper must catch the real PostgreSQL fault.
  f.db.transaction = (scope,work,options) => {
    if (scope !== 'api' || options?.readOnly) return transaction(scope,work,options);
    return transaction(scope, async repo => {
      const result = await work(repo);
      inside = await repo.one(`SELECT pg_backend_pid() pid,p.status,
        count(*) FILTER (WHERE c.status='ACCEPTED')::int accepted,
        count(*) FILTER (WHERE c.status='REJECTED')::int rejected
        FROM app.posts p JOIN app.claims c USING(post_id) WHERE p.post_id=$1 GROUP BY p.status`,[id]);
      outside = await stateFor(data);
      try { await repo.one('SELECT 1/0'); }
      catch (error) { sqlstate = error.code; throw error; }
      return result;
    },options);
  };
  try { response = await acceptClaim(a); }
  finally { f.db.transaction = transaction; }
  check(2,inside?.pid !== readerPid && sqlstate === '22012','PID ghi/đọc ' + inside?.pid + '/' + readerPid + ', SQLSTATE ' + sqlstate);
  check(3,inside?.status === 'RESOLVED' && inside.accepted === 1 && inside.rejected === 1 && outside === 'ACTIVE/PENDING/PENDING',
    'Trước COMMIT ở kết nối ghi ' + inside?.status + ', nhận/từ chối ' + inside?.accepted + '/' + inside?.rejected + '. Kết nối đọc ' + outside);
  const safeError = r => r.status === 500 && r.body.error?.code === 'INTERNAL_ERROR' && r.body.error.message === 'INTERNAL_ERROR' &&
    !/stack|SELECT|contact|0901234567|division by zero|@/i.test(r.text);
  check(4,safeError(response),code(response) + ', kiểm tra nội dung lỗi đã ẩn chi tiết.');
  check(5,(await getPost(id)).status === 'ACTIVE',await stateFor(data));
  const after = await snapshot(id);
  check(6,before === after && !(await decisions(id)).length,'Băm sau rollback ' + after.slice(0,12) + ', quyết định ' + (await decisions(id)).length);
  const contact = await http('get','/posts/'+id+'/contact','claimant');
  check(7,contact.status === 403,code(contact));
  const retry = await acceptClaim(a);
  report.routeChecks['POST /claims/:id/accept'] = code(retry);
  check(8,retry.status === 200 && await stateFor(data) === 'RESOLVED/ACCEPTED/REJECTED' && await correctNotices(id),
    'Thử lại ' + code(retry) + ' ' + await stateFor(data));
  const other = await pair();
  const baseline = await snapshot(other.id);
  await f.exec(`CREATE SEQUENCE app.tc13_seen;
    CREATE FUNCTION app.tc13_notify() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
    BEGIN PERFORM nextval('app.tc13_seen'); RAISE EXCEPTION 'Test-only delivery failure' USING ERRCODE='22012'; END $$;
    CREATE TRIGGER tc13_notify BEFORE INSERT ON app.notifications FOR EACH ROW
    WHEN (NEW.event_type='CLAIM_DECIDED') EXECUTE FUNCTION app.tc13_notify()`);
  try {
    const fault = await acceptClaim(other.a);
    const hit = (await one('SELECT is_called FROM app.tc13_seen')).is_called;
    check(9,hit && safeError(fault) && baseline === await snapshot(other.id) && !(await decisions(other.id)).length,
      'Lỗi ở thông báo ' + code(fault) + ', ' + await stateFor(other) + ', quyết định ' + (await decisions(other.id)).length);
  } finally {
    await f.exec('DROP TRIGGER tc13_notify ON app.notifications; DROP FUNCTION app.tc13_notify(); DROP SEQUENCE app.tc13_seen');
  }
  const final = await acceptClaim(other.a);
  check(9,final.status === 200 && await stateFor(other) === 'RESOLVED/ACCEPTED/REJECTED' && await correctNotices(other.id),
    'Thử lại ' + code(final) + ', quyết định ' + (await decisions(other.id)).length);
  check(10,f.db.transaction === transaction && !(await one("SELECT 1 FROM pg_trigger WHERE tgname='tc13_notify'")),'Đã gỡ cả hai điểm chèn lỗi.');
});

scenario(14, 'Hai lệnh Accept cùng lúc', async () => {
  const data = await pair();
  const { id,a,b } = data;
  check(1,await stateFor(data) === 'ACTIVE/PENDING/PENDING' && !(await decisions(id)).length,await stateFor(data) + ', 0 thông báo quyết định.');
  const { responses,pids,overlap,restored } = await simultaneous([acceptClaim(a),acceptClaim(b)]);
  check(2,pids.length === 2,'Hai lượt vào transaction trước khi lấy khóa.');
  check(3,overlap === 2 && new Set(pids).size === 2,'PID ' + pids.join('/') + ', số transaction cùng mở ' + overlap);
  check(4,responses.map(r=>r.status).sort().join() === '200,409','A/B → ' + responses.map(code).join('/'));
  const wonA = responses[0].status === 200;
  const state = await stateFor(data);
  check(5,state === (wonA ? 'RESOLVED/ACCEPTED/REJECTED' : 'RESOLVED/REJECTED/ACCEPTED') && (await claims(id)).length === 2,state);
  check(6,await correctNotices(id),'Số quyết định ' + (await decisions(id)).length + ', kiểm tra người nhận và trạng thái.');
  const saved = await snapshot(id);
  const retry = await acceptClaim(wonA ? b : a);
  check(7,retry.status === 409 && await snapshot(id) === saved,'Thử lại lượt thua → ' + code(retry) + ', dữ liệu ' + unchanged(saved,await snapshot(id)));
  check(8,restored,'Đã gỡ điểm đồng bộ. Tách dữ liệu cho ca sau.');
});

scenario(15, 'Ngưỡng báo cáo và hàng đợi quản trị', async () => {
  const input = lost('TC15 vật phẩm thử');
  const id = await create(input);
  const count = async () => one(`SELECT count(*)::int n,count(distinct reporter_id)::int people FROM app.reports
    WHERE post_id=$1 AND status='PENDING'`,[id]);
  const reporters = ['reporter1','reporter2','reporter3','second'];
  const distinct = await one("SELECT count(*)::int n FROM app.users WHERE user_id=ANY($1) AND role='STUDENT' AND app.user_can_interact(user_id)",[reporters.map(r=>f.ids[r])]);
  check(1,distinct.n === 4 && (await count()).n === 0 && !(await notices(id)).length && (await getPost(id)).status === 'ACTIVE','4 người báo cáo, 0 lượt, 0 thông báo.');
  async function report(step,user,n) {
    const res = await flag(id,user);
    const counts = await count();
    const post = await getPost(id);
    const expectedStatus = n>=3 ? 'REPORTED' : 'ACTIVE';
    check(step,res.status === (step===4 ? 409 : 201) && counts.n === n && counts.people === n &&
      post.status === expectedStatus && post.previous_status === (n>=3 ? 'ACTIVE' : null),
      code(res) + ', PENDING/người ' + counts.n + '/' + counts.people + ', ' + post.status + ', trước đó ' + (post.previous_status||'—'));
  }
  await report(2,reporters[0],1);
  await report(3,reporters[1],2);
  await report(4,reporters[0],2);
  check(4,(await search(input.title)).body.data.some(p=>p.post_id===id),'Còn tìm thấy bài.');
  await report(5,reporters[2],3);
  const alerts = async () => (await notices(id)).filter(r=>r.message_code==='POST_REPORTED' && r.recipient_id === f.ids.owner).length;
  check(6,await alerts() === 1,'POST_REPORTED cho chủ ' + await alerts());
  const filtered = await search(input.title);
  check(7,filtered.status === 200 && !filtered.body.data.some(p=>p.post_id===id),'Kết quả công khai ' + filtered.body.data.length);
  async function queue(step,expected) {
    for (const path of ['/admin/queue','/admin/moderation']) {
      const res = await http('get',path,'admin');
      const entries = res.body.data?.filter(r=>r.post_id===id) || [];
      check(step,res.status === 200 && entries.length === 1 && entries[0].pending_reporters === expected,
        path + ' → ' + code(res) + ', số mục ' + entries.length + ', người báo cáo ' + (entries[0]?.pending_reporters ?? '—'));
    }
  }
  await queue(8,3);
  await report(9,reporters[3],4);
  await queue(10,4);
  check(10,await alerts() === 1,'POST_REPORTED cho chủ sau R4 ' + await alerts());
  check(11,(await count()).people === 4,'Đã ghi từng mốc. Mỗi lượt chạy khởi tạo mẫu mới.');
});

scenario(16, 'Chặn sửa và gửi Claim khi bài không ACTIVE', async () => {
  const ids = [await create(),await create(),await create()];
  await http('post','/posts/'+ids[0]+'/resolve');
  for (const actor of ['reporter1','reporter2','reporter3']) await flag(ids[1],actor);
  await http('delete','/posts/'+ids[2]);
  const states = [];
  for (const id of ids) states.push((await getPost(id)).status);
  check(1,states.join() === 'RESOLVED,REPORTED,CLOSED', states.join('/'));
  for (const [i,id] of ids.entries()) {
    const initial = await snapshot(id);
    const edit = await sendPost(lost('Thử sửa'),[],'owner',id);
    check(2+2*i,edit.status === 409 && initial === await snapshot(id),states[i] + ' PUT → ' + code(edit));
    const claim = await submit(id);
    check(3+2*i,[404,409].includes(claim.status),states[i] + ' Claim → ' + code(claim));
    check(8,initial === await snapshot(id) && !(await claims(id)).length,states[i] + ' ' + unchanged(initial,await snapshot(id)));
  }
});

scenario(17, 'Khóa câu hỏi khi có Claim', async () => {
  const input = found('Câu hỏi xác minh');
  const id = await create(input);
  const edit = { ...input,verification_question:'Dấu hiệu trên hộp là gì?' };
  const allowed = await sendPost(edit,[jpg],'owner',id);
  check(1,allowed.status === 200 && (await getPost(id)).verification_question === edit.verification_question,code(allowed));
  const cid = await pending(id);
  const list = await claims(id);
  check(2,list[0].claim_id === cid && list[0].status === 'PENDING','201 PENDING');
  const before = await snapshot(id);
  const denied = await sendPost(input,[jpg],'owner',id);
  check(3,[409,422].includes(denied.status),code(denied));
  check(4,before === await snapshot(id),'Bài, ảnh, liên hệ và Claim ' + unchanged(before,await snapshot(id)));
  const newTitle = 'Tiêu đề đã sửa';
  const title = await sendPost({...edit,title:newTitle},[jpg],'owner',id);
  const current = await getPost(id);
  check(5,title.status === 200 && current.title === newTitle && current.verification_question === edit.verification_question &&
    hash(await claims(id)) === hash(list),code(title) + ', giữ câu hỏi và dữ liệu Claim.');
});

scenario(18, 'Khóa sinh viên đang có phiên', async () => {
  const id = f.ids.claimant, token = f.token('claimant');
  const expires = JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString()).exp;
  const mine = [await pending(await create()),await pending(await create())];
  const other = await create();
  await pending(other,'second');
  const untouched = await snapshot(other);
  const all = () => rows('SELECT claim_id,status FROM app.claims WHERE claimant_id=$1',[id]);
  check(1,expires*1000>Date.now() && (await all()).length===2 && (await all()).every(c=>c.status==='PENDING'),'Phiên còn hạn, 2 PENDING.');
  const before = await http('get','/auth/me','claimant');
  check(2,before.status===200,code(before));
  const ban = await http('post','/admin/users/'+id+'/ban','admin').send({reason:'Dữ liệu thử TC18'});
  check(3,ban.status===200 && (await one('SELECT status FROM app.users WHERE user_id=$1',[id])).status==='BANNED',code(ban));
  const after = await http('get','/auth/me','claimant');
  check(4,after.status===403 && after.body.error.code==='ACCOUNT_BANNED' && token===f.token('claimant') && expires*1000>Date.now(), code(after) + ', cùng phiên còn hạn.');
  const denied = await submit(other);
  check(5,denied.status===403 && (await all()).length===2,code(denied));
  const cancelled = await all();
  check(6,cancelled.length===2 && cancelled.every(c=>mine.includes(c.claim_id) && c.status==='CANCELLED'),cancelled.map(c=>c.status).join('/'));
  check(7,untouched===await snapshot(other),'Bài và Claim độc lập ' + unchanged(untouched,await snapshot(other)));
  const activeSessions = await one('SELECT count(*)::int n FROM app.sessions WHERE user_id=$1 AND revoked_at IS NULL',[id]);
  await reader.query("UPDATE app.users SET status='ACTIVE',ban_reason=NULL WHERE user_id=$1",[id]);
  const restored = await http('get','/auth/me','claimant');
  check(8,activeSessions.n===0 && restored.status===401,'Khôi phục hồ sơ thử, phiên hoạt động ' + activeSessions.n + ', token cũ → ' + code(restored));
});
