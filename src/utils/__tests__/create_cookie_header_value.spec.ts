import { CookieJar } from 'tough-cookie';
import { describe, expect, test } from 'vitest';

import { createCookieHeaderValue } from '../create_cookie_header_value';

describe('jar cookies', () => {
  test('should return an empty string when no cookie matches the request', async () => {
    const jar = new CookieJar();
    await jar.setCookie('key=value; Path=/dir', 'http://example.com/dir');

    const actual = createCookieHeaderValue({
      cookieOptions: { jar },
      passedValues: [],
      requestUrl: 'http://example.com/',
    });
    expect(actual).toBe('');
  });

  test('should send all jar cookies sharing a name, most specific path first', async () => {
    const jar = new CookieJar();
    await jar.setCookie('key=root; Path=/', 'http://example.com/');
    await jar.setCookie('key=dir; Path=/dir', 'http://example.com/dir');
    await jar.setCookie('key=subdir; Path=/dir/subdir', 'http://example.com/dir/subdir');

    const actual = createCookieHeaderValue({
      cookieOptions: { jar },
      passedValues: [],
      requestUrl: 'http://example.com/dir/subdir',
    });
    expect(actual).toBe('key=subdir; key=dir; key=root');
  });

  test('should keep the RFC 6265 §5.4 order across different names', async () => {
    const jar = new CookieJar();
    await jar.setCookie('key=subdir; Path=/dir/subdir', 'http://example.com/dir/subdir');
    await jar.setCookie('another-key=dir; Path=/dir', 'http://example.com/dir');
    await jar.setCookie('key=dir; Path=/dir', 'http://example.com/dir');
    await jar.setCookie('yet-another-key=root; Path=/', 'http://example.com/');

    const actual = createCookieHeaderValue({
      cookieOptions: { jar },
      passedValues: [],
      requestUrl: 'http://example.com/dir/subdir',
    });
    expect(actual).toBe('key=subdir; another-key=dir; key=dir; yet-another-key=root');
  });

  test('should sort cookies with an equal-length path by creation time', async () => {
    const jar = new CookieJar();
    await jar.setCookie('first-key=value', 'http://example.com/');
    await jar.setCookie('second-key=value', 'http://example.com/');

    const actual = createCookieHeaderValue({
      cookieOptions: { jar },
      passedValues: [],
      requestUrl: 'http://example.com/',
    });
    expect(actual).toBe('first-key=value; second-key=value');
  });
});

describe('passed values', () => {
  test('should let a passed cookie replace every jar cookie with the same name', async () => {
    const jar = new CookieJar();
    await jar.setCookie('key=root; Path=/', 'http://example.com/');
    await jar.setCookie('key=scoped; Path=/dir', 'http://example.com/dir');
    await jar.setCookie('another-key=jar', 'http://example.com/');

    const actual = createCookieHeaderValue({
      cookieOptions: { jar },
      passedValues: ['key=manual'],
      requestUrl: 'http://example.com/login/step',
    });
    expect(actual).toBe('another-key=jar; key=manual');
  });

  test('should append passed cookies after the remaining jar cookies', async () => {
    const jar = new CookieJar();
    await jar.setCookie('key=value', 'http://example.com/');

    const actual = createCookieHeaderValue({
      cookieOptions: { jar },
      passedValues: ['another-key=value'],
      requestUrl: 'http://example.com/',
    });
    expect(actual).toBe('key=value; another-key=value');
  });

  test('should parse multiple cookies from a single passed value', () => {
    const jar = new CookieJar();

    const actual = createCookieHeaderValue({
      cookieOptions: { jar },
      passedValues: ['key=value; another-key=value'],
      requestUrl: 'http://example.com/',
    });
    expect(actual).toBe('key=value; another-key=value');
  });

  test('should parse cookies from multiple passed values', () => {
    const jar = new CookieJar();

    const actual = createCookieHeaderValue({
      cookieOptions: { jar },
      passedValues: ['key=value', 'another-key=value'],
      requestUrl: 'http://example.com/',
    });
    expect(actual).toBe('key=value; another-key=value');
  });
});
