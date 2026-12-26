import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSubnet, formatIPv4, parseIPv4 } from './subnet.mjs';

test('parseIPv4 converts dotted decimal into an unsigned integer', () => {
  const parsed = parseIPv4('192.168.10.25');

  assert.deepEqual(parsed.octets, [192, 168, 10, 25]);
  assert.equal(formatIPv4(parsed.value), '192.168.10.25');
});

test('parseIPv4 rejects incomplete, out-of-range and ambiguous octets', () => {
  for (const address of ['192.168.1', '192.168.1.256', '192.168.01.4', 'a.1.2.3']) {
    assert.throws(() => parseIPv4(address), RangeError, address);
  }
});

test('formatIPv4 refuses values that are not unsigned IPv4 integers', () => {
  assert.throws(() => formatIPv4(-1n), RangeError);
  assert.throws(() => formatIPv4(1n << 32n), RangeError);
  assert.throws(() => formatIPv4(12), RangeError);
});

test('calculates the common /24 network and host range', () => {
  const result = calculateSubnet('192.168.10.25', 24);

  assert.equal(result.network, '192.168.10.0');
  assert.equal(result.mask, '255.255.255.0');
  assert.equal(result.broadcast, '192.168.10.255');
  assert.equal(result.firstHost, '192.168.10.1');
  assert.equal(result.lastHost, '192.168.10.254');
  assert.equal(result.usableHostCount, '254');
  assert.equal(result.isRfc1918, true);
});

test('calculates the /31 point-to-point edge case', () => {
  const result = calculateSubnet('203.0.113.8', 31);

  assert.equal(result.network, '203.0.113.8');
  assert.equal(result.broadcast, '203.0.113.9');
  assert.equal(result.firstHost, '203.0.113.8');
  assert.equal(result.lastHost, '203.0.113.9');
  assert.equal(result.usableHostCount, '2');
});

test('calculates a /32 as exactly one address', () => {
  const result = calculateSubnet('198.51.100.42', 32);

  assert.equal(result.network, '198.51.100.42');
  assert.equal(result.broadcast, '198.51.100.42');
  assert.equal(result.usableHostCount, '1');
});

test('calculates a /0 without signed integer overflow', () => {
  const result = calculateSubnet('10.20.30.40', 0);

  assert.equal(result.network, '0.0.0.0');
  assert.equal(result.mask, '0.0.0.0');
  assert.equal(result.broadcast, '255.255.255.255');
  assert.equal(result.usableHostCount, '4294967294');
});

test('recognizes the three RFC 1918 ranges only', () => {
  assert.equal(calculateSubnet('10.0.0.1', 8).isRfc1918, true);
  assert.equal(calculateSubnet('172.16.0.1', 12).isRfc1918, true);
  assert.equal(calculateSubnet('172.31.255.254', 16).isRfc1918, true);
  assert.equal(calculateSubnet('192.168.1.1', 24).isRfc1918, true);
  assert.equal(calculateSubnet('172.32.0.1', 16).isRfc1918, false);
  assert.equal(calculateSubnet('198.51.100.1', 24).isRfc1918, false);
});

test('rejects invalid CIDR prefixes', () => {
  for (const prefix of [-1, 33, 1.5, Number.NaN]) {
    assert.throws(() => calculateSubnet('192.168.1.1', prefix), RangeError);
  }
});
