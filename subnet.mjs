const IPV4_OCTET_COUNT = 4;
const IPV4_BITS = 32;
const MAX_IPV4 = (1n << BigInt(IPV4_BITS)) - 1n;
const MAX_PREFIX = IPV4_BITS;

/**
 * Parse a dotted-decimal IPv4 address without accepting ambiguous octal forms.
 * The returned integer is deliberately a BigInt to avoid signed bitwise traps.
 */
export function parseIPv4(address) {
  if (typeof address !== 'string') {
    throw new TypeError('L’adresse IPv4 doit être du texte.');
  }

  const parts = address.trim().split('.');
  if (parts.length !== IPV4_OCTET_COUNT) {
    throw new RangeError('Une adresse IPv4 doit contenir quatre octets.');
  }

  const octets = parts.map((part) => {
    if (!/^(0|[1-9]\d{0,2})$/.test(part)) {
      throw new RangeError('Chaque octet doit être un nombre décimal de 0 à 255.');
    }

    const value = Number(part);
    if (value > 255) {
      throw new RangeError('Chaque octet doit être compris entre 0 et 255.');
    }

    return value;
  });

  const value = octets.reduce((result, octet) => (result << 8n) | BigInt(octet), 0n);
  return { value, octets };
}

/**
 * Format a validated unsigned 32-bit integer as dotted-decimal IPv4.
 */
export function formatIPv4(value) {
  if (typeof value !== 'bigint' || value < 0n || value > MAX_IPV4) {
    throw new RangeError('La valeur doit être un entier IPv4 non signé.');
  }

  return [
    Number((value >> 24n) & 255n),
    Number((value >> 16n) & 255n),
    Number((value >> 8n) & 255n),
    Number(value & 255n)
  ].join('.');
}

function assertPrefix(prefix) {
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > MAX_PREFIX) {
    throw new RangeError('Le préfixe CIDR doit être compris entre 0 et 32.');
  }
}

function isRfc1918(octets) {
  const [first, second] = octets;
  return first === 10
    || (first === 172 && second >= 16 && second <= 31)
    || (first === 192 && second === 168);
}

/**
 * Calculate the IPv4 network boundaries for learning and lab planning.
 * This function performs no network requests and makes no assumptions about
 * whether a host address is assigned or reachable.
 */
export function calculateSubnet(address, prefix) {
  assertPrefix(prefix);
  const parsed = parseIPv4(address);
  const shift = BigInt(MAX_PREFIX - prefix);
  const mask = prefix === 0 ? 0n : (MAX_IPV4 << shift) & MAX_IPV4;
  const wildcard = MAX_IPV4 ^ mask;
  const network = parsed.value & mask;
  const broadcast = network | wildcard;
  const addressCount = 1n << shift;

  let usableHostCount;
  let firstHost;
  let lastHost;

  if (prefix === 32) {
    usableHostCount = 1n;
    firstHost = network;
    lastHost = network;
  } else if (prefix === 31) {
    usableHostCount = 2n;
    firstHost = network;
    lastHost = broadcast;
  } else {
    usableHostCount = addressCount - 2n;
    firstHost = network + 1n;
    lastHost = broadcast - 1n;
  }

  return {
    inputAddress: address.trim(),
    prefix,
    network: formatIPv4(network),
    mask: formatIPv4(mask),
    wildcard: formatIPv4(wildcard),
    broadcast: formatIPv4(broadcast),
    firstHost: formatIPv4(firstHost),
    lastHost: formatIPv4(lastHost),
    addressCount: addressCount.toString(),
    usableHostCount: usableHostCount.toString(),
    isRfc1918: isRfc1918(parsed.octets)
  };
}
