/**
 * Split SMS text on word boundaries at a UTF-8 byte limit.
 * Mirrors app/util.py split_sms_parts so the dashboard hint matches the modem.
 * @param {string} text
 * @param {number} max
 * @returns {string[]}
 */
export function splitSmsParts(text, max = 64) {
  const raw = String(text || "");
  if (!raw) return [""];
  const bytes = (s) => new TextEncoder().encode(s).length;
  const parts = [];
  let current = "";
  for (const word of raw.split(/\s+/).filter(Boolean)) {
    const candidate = current ? `${current} ${word}` : word;
    if (bytes(candidate) <= max) {
      current = candidate;
      continue;
    }
    if (current) {
      parts.push(current);
      current = "";
    }
    let rest = word;
    while (bytes(rest) > max) {
      const chars = [...rest];
      let cut = chars.length;
      while (cut > 0 && bytes(chars.slice(0, cut).join("")) > max) cut -= 1;
      if (cut === 0) break;
      parts.push(chars.slice(0, cut).join(""));
      rest = chars.slice(cut).join("");
    }
    current = rest;
  }
  if (current) parts.push(current);
  return parts.length ? parts : [""];
}
