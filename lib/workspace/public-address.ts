type IPv4Range = readonly [base: string, prefixLength: number];
type IPv6Range = readonly [base: string, prefixLength: number];

const blockedIPv4Ranges: readonly IPv4Range[] = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.31.196.0", 24],
  ["192.52.193.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["192.175.48.0", 24],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4]
];

const blockedIPv6Ranges: readonly IPv6Range[] = [
  ["::", 128],
  ["::1", 128],
  ["::ffff:0:0", 96],
  ["64:ff9b::", 96],
  ["64:ff9b:1::", 48],
  ["100::", 64],
  ["2001::", 23],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["3fff::", 20],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8]
];

function parseIPv4(value: string) {
  const parts = value.split(".");

  if (parts.length !== 4 || parts.some((part) => !/^(?:0|[1-9]\d{0,2})$/.test(part))) {
    return null;
  }

  const octets = parts.map(Number);

  if (octets.some((part) => part < 0 || part > 255)) {
    return null;
  }

  return octets.reduce((result, octet) => (result << 8) + octet, 0) >>> 0;
}

function parseIPv6(value: string) {
  let normalized = value.toLowerCase();

  if (normalized.startsWith("[") && normalized.endsWith("]")) {
    normalized = normalized.slice(1, -1);
  }

  if (!normalized || normalized.includes("%")) {
    return null;
  }

  if (normalized.includes(".")) {
    const separator = normalized.lastIndexOf(":");
    const ipv4 = parseIPv4(normalized.slice(separator + 1));

    if (separator < 0 || ipv4 === null) {
      return null;
    }

    normalized = `${normalized.slice(0, separator)}:${(ipv4 >>> 16).toString(16)}:${(
      ipv4 & 0xffff
    ).toString(16)}`;
  }

  const compressedParts = normalized.split("::");

  if (compressedParts.length > 2) {
    return null;
  }

  const left = compressedParts[0] ? compressedParts[0].split(":") : [];
  const right = compressedParts.length === 2 && compressedParts[1]
    ? compressedParts[1].split(":")
    : [];
  const missingGroups = 8 - left.length - right.length;

  if (
    left.some((part) => !/^[0-9a-f]{1,4}$/.test(part)) ||
    right.some((part) => !/^[0-9a-f]{1,4}$/.test(part)) ||
    (compressedParts.length === 1 && missingGroups !== 0) ||
    (compressedParts.length === 2 && missingGroups < 1)
  ) {
    return null;
  }

  const groups = [
    ...left,
    ...Array.from({ length: missingGroups }, () => "0"),
    ...right
  ];

  if (groups.length !== 8) {
    return null;
  }

  return groups.reduce((result, group) => (result << 16n) | BigInt(`0x${group}`), 0n);
}

function ipv4InRange(value: number, base: string, prefixLength: number) {
  const baseValue = parseIPv4(base);

  if (baseValue === null) {
    return false;
  }

  const mask = prefixLength === 0 ? 0 : (0xffffffff << (32 - prefixLength)) >>> 0;
  return (value & mask) === (baseValue & mask);
}

function ipv6InRange(value: bigint, base: string, prefixLength: number) {
  const baseValue = parseIPv6(base);

  if (baseValue === null) {
    return false;
  }

  const mask = prefixLength === 0
    ? 0n
    : ((1n << BigInt(prefixLength)) - 1n) << BigInt(128 - prefixLength);
  return (value & mask) === (baseValue & mask);
}

export function getIpAddressFamily(value: string): 0 | 4 | 6 {
  if (parseIPv4(value) !== null) {
    return 4;
  }

  return parseIPv6(value) !== null ? 6 : 0;
}

function formatIPv6(value: bigint) {
  return Array.from({ length: 8 }, (_, index) => {
    const shift = BigInt((7 - index) * 16);
    return ((value >> shift) & 0xffffn).toString(16).padStart(4, "0");
  }).join(":");
}

export function getIpRateLimitIdentity(value: string) {
  const ipv4 = parseIPv4(value);

  if (ipv4 !== null) {
    return [24, 16, 8, 0]
      .map((shift) => String((ipv4 >>> shift) & 0xff))
      .join(".");
  }

  const ipv6 = parseIPv6(value);

  if (ipv6 === null) {
    return null;
  }

  const networkMask = ((1n << 64n) - 1n) << 64n;
  return `${formatIPv6(ipv6 & networkMask)}/64`;
}

export function isPublicIpAddress(value: string) {
  const ipv4 = parseIPv4(value);

  if (ipv4 !== null) {
    return !blockedIPv4Ranges.some(([base, prefix]) => ipv4InRange(ipv4, base, prefix));
  }

  const ipv6 = parseIPv6(value);

  if (ipv6 === null) {
    return false;
  }

  if (!ipv6InRange(ipv6, "2000::", 3)) {
    return false;
  }

  return !blockedIPv6Ranges.some(([base, prefix]) => ipv6InRange(ipv6, base, prefix));
}
