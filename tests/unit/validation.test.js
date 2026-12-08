import { describe, test, expect } from '@jest/globals';
import { validatePost, validateClaim, dateRange, searchInput, actorRequired, registerInput, domain,
  reportInput, reviewInput, schoolInput, schoolDecision, contactInput } from '../../src/backend/services/validation.js';
import { actor, lostInput } from '../helpers/unit.js';

describe('PA4 partitions and boundaries', () => {
  test.each([0, 1, 5])('LOST accepts %i images', count => expect(validatePost(lostInput(), Array(count))).toBeDefined());
  test.each([1, 5])('FOUND accepts %i images', count => expect(validatePost({ ...lostInput(), post_type: 'FOUND', verification_question: 'Describe it' }, Array(count))).toBeDefined());
  test.each([0, 6])('FOUND rejects %i images', count => expect(() => validatePost({ ...lostInput(), post_type: 'FOUND', verification_question: 'Describe it' }, Array(count))).toThrow());
  test('LOST rejects six images', () => expect(() => validatePost(lostInput(), Array(6))).toThrow());
  test.each([
    { title: '' }, { title: 'x'.repeat(201) }, { owner_id: actor.user_id }, { status: 'RESOLVED' },
    { incident_at: '2099-01-01T00:00:00Z' }, { reward_amount: -1 }, { verification_question: 'Not LOST' },
    { storage_location: 'Private found location' }, { campus_id: 'invalid' },
  ])('rejects invalid post input %j', extra => expect(() => validatePost({ ...lostInput(), ...extra })).toThrow());
  test.each([{ verification_question: null }, { verification_question: 'Question', reward_amount: 1 },
    { verification_question: 'Question', private_identifier: 'Wrong subtype' }])('rejects invalid FOUND fields %j', extra =>
    expect(() => validatePost({ ...lostInput(), post_type: 'FOUND', ...extra }, [{}])).toThrow());
  test.each(['090123456', '09012345678', '+84901234567', 'abcdefghij'])('rejects phone %s', value =>
    expect(() => contactInput.parse({ kind: 'PHONE', value })).toThrow());
  test('accepts normalized email contact', () => expect(contactInput.parse({ kind: 'EMAIL', value: 'Name@Example.com' }).value).toBe('name@example.com'));
  test.each(['student.hcmus.edu.vn', 'clc.fitus.edu.vn'])('valid school domain syntax %s', value => expect(domain.parse(value)).toBe(value));
  test.each(['evil.edu.vn.com', '.edu.vn', 'x..edu.vn', '-x.edu.vn', '@hcmus.edu.vn'])('rejects malformed school domain %s', value => expect(() => domain.parse(value)).toThrow());
  test('registration password confirmation required', () => expect(() => registerInput.parse({ email: 's@x.edu.vn', full_name: 'S', password: '12345678', confirm_password: '87654321' })).toThrow());
  test('registration rejects role injection', () => expect(() => registerInput.parse({ email: 's@x.edu.vn', full_name: 'S', password: '12345678', confirm_password: '12345678', role: 'ADMIN' })).toThrow());
  test('FOUND requires answer', () => expect(() => validateClaim('FOUND', {})).toThrow());
  test('FOUND accepts answer', () => expect(validateClaim('FOUND', { security_answer: 'Blue lining' })).toBeDefined());
  test('LOST requires message or proof', () => expect(() => validateClaim('LOST', {})).toThrow());
  test('LOST accepts description', () => expect(validateClaim('LOST', { claim_message: 'Library' })).toBeDefined());
  test('LOST accepts proof only', () => expect(validateClaim('LOST', {}, [{}])).toBeDefined());
  test('claim rejects two proofs', () => expect(() => validateClaim('LOST', {}, [{}, {}])).toThrow());
  test('TC-DEV-07 inclusive ICT calendar dates become a half-open UTC interval', () =>
    expect(dateRange('2026-11-10', '2026-11-10')).toEqual({ from: '2026-11-09T17:00:00.000Z', until: '2026-11-10T17:00:00.000Z' }));
  test.each([['2026-11-11', '2026-11-10'], ['2026-02-30', '2026-03-01'], ['garbage', null]])('rejects invalid date range %s %s', (a, b) => expect(() => dateRange(a, b)).toThrow());
  test('open date range', () => expect(dateRange()).toEqual({ from: null, until: null }));
  test('search defaults', () => expect(searchInput({})).toMatchObject({ page: 1, limit: 20 }));
  test.each([{ limit: '21' }, { page: '0' }, { created_at: '2026-11-10' }, { post_type: 'OTHER' }])('rejects unsupported search %j', value => expect(() => searchInput(value)).toThrow());
  test.each([null, { ...actor, status: 'BANNED' }, { ...actor, is_verified: false }])('requires eligible actor %j', value => expect(() => actorRequired(value)).toThrow());
  test('admin guard rejects student', () => expect(() => actorRequired(actor, true)).toThrow());
  test('admin guard accepts admin', () => expect(actorRequired({ ...actor, role: 'ADMIN' }, true)).toBeDefined());
  test('OTHER requires detail', () => expect(() => reportInput.parse({ reason: 'OTHER' })).toThrow());
  test('REMOVE requires reason', () => expect(() => reviewInput.parse({ action: 'REMOVE' })).toThrow());
  test('school decisions require code/reason', () => {
    expect(() => schoolDecision.parse({ action: 'APPROVE' })).toThrow();
    expect(() => schoolDecision.parse({ action: 'REJECT' })).toThrow();
  });
  test('duplicate campus names rejected', () => expect(() => schoolInput.parse({ university_name: 'Example', email_domain: 'x.edu.vn',
    contact_name: 'Rep', contact_email: 'rep@example.com', campuses: [{ name: 'Main', address: 'A' }, { name: 'main', address: 'B' }] })).toThrow());
});
