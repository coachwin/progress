// Contact numbers, and the country flag that goes with each one.
// Country, then its calling code. Countries that share a code are picked from the list (US and Canada, for example).
const CODES = 'MY60 SG65 ID62 AU61 GB44 IN91 BN673 TH66 PH63 VN84 KH855 LA856 MM95 HK852 MO853 TW886 CN86 JP81 KR82 LK94 BD880 PK92 NP977 MV960 BT975 NZ64 US1 CA1 AE971 SA966 QA974 KW965 BH973 OM968 JO962 LB961 EG20 TR90 IE353 FR33 DE49 NL31 BE32 LU352 CH41 AT43 IT39 ES34 PT351 SE46 NO47 DK45 FI358 IS354 PL48 CZ420 SK421 HU36 RO40 BG359 GR30 HR385 SI386 RS381 UA380 RU7 KZ7 EE372 LV371 LT370 CY357 MT356 IL972 IR98 IQ964 AF93 UZ998 MN976 ZA27 NG234 KE254 GH233 ET251 TZ255 UG256 ZW263 ZM260 MU230 SC248 MA212 DZ213 TN216 SN221 CM237 BR55 AR54 CL56 CO57 PE51 MX52 VE58 EC593 UY598 PY595 BO591 CR506 PA507 GT502 CU53 FJ679 PG675 TL670 NC687'
  .split(' ').map(x => [x.slice(0, 2), x.slice(2)]);
const names = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch { return null; } })();
export const countryName = c => names?.of(c) || c;
const emoji = c => String.fromCodePoint(...[...c].map(x => 127397 + x.charCodeAt(0)));
export const flagHtml = c => (/^[A-Z]{2}$/.test(c || '') ? `<span class="flag" role="img" aria-label="${countryName(c)}">${emoji(c)}</span>` : '');
export const codeOptions = pick => CODES.map(([c, n]) => `<option value="${c}" ${c === pick ? 'selected' : ''}>${emoji(c)} +${n} ${countryName(c)}</option>`).join('');
// The part after the country code, for showing in the box
export const localPart = (phone, c) => { const n = CODES.find(x => x[0] === c)?.[1]; return phone && n && phone.startsWith(`+${n}`) ? phone.slice(n.length + 1) : phone || ''; };
// "012-345 6789" with MY, or "+65 9123 4567" with anything → { phone: '+60123456789', flag: 'MY' }, or null
export function readPhone(text, c) {
  let t = String(text).trim(), d = t.replace(/\D/g, ''), code = CODES.find(x => x[0] === c)?.[1];
  if (/^(\+|00)/.test(t)) {
    if (!t.startsWith('+')) d = d.slice(2);
    const hit = code && d.startsWith(code) ? [c, code] : [...CODES].sort((a, b) => b[1].length - a[1].length).find(x => d.startsWith(x[1]));
    if (!hit) return null;
    [c, code] = hit; d = d.slice(code.length);
  } else if (code && d.startsWith(code) && d.length >= code.length + 8 && !t.startsWith('0')) d = d.slice(code.length); // "60123456789"
  if (c !== 'IT') d = d.replace(/^0+/, '');
  return code && d.length >= 6 && code.length + d.length <= 15 ? { phone: `+${code}${d}`, flag: c } : null;
}
