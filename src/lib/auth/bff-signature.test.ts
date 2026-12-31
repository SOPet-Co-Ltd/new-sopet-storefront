import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  BFF_NONCE_HEADER,
  BFF_SIG_HEADER,
  BFF_TS_HEADER,
  buildBffSignatureHeaders,
} from './bff-signature';

describe('buildBffSignatureHeaders', () => {
  it('returns empty object when secret is unset or blank', () => {
    expect(buildBffSignatureHeaders('POST', 'https://api.sopet.org/graphql', null)).toEqual({});
    expect(buildBffSignatureHeaders('POST', '/graphql', '   ')).toEqual({});
  });

  it('produces deterministic HMAC-SHA256 headers over ts.nonce.METHOD.pathname', () => {
    const secret = 'test-signing-secret';
    const nowSec = 1_767_160_000;
    const nonce = '11111111-2222-4333-8444-555555555555';
    const expected = createHmac('sha256', secret)
      .update(`${nowSec}.${nonce}.POST./graphql`, 'utf8')
      .digest('hex');

    const headers = buildBffSignatureHeaders(
      'post',
      'https://api.sopet.org/graphql?foo=bar',
      secret,
      {
        nowSec,
        nonce,
      },
    );

    expect(headers).toEqual({
      [BFF_TS_HEADER]: String(nowSec),
      [BFF_NONCE_HEADER]: nonce,
      [BFF_SIG_HEADER]: expected,
    });
  });
});
