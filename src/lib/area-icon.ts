/**
 * An icon for a life area, chosen from its name. Areas are the user's own
 * words — "Fatherhood/Family", "Inner Life" — so there is no fixed list to
 * map; a handful of keyword families covers what people actually name, and
 * anything else gets the flag. Colour already tells areas apart; the icon is
 * the second cue, so identity never rests on colour alone.
 */
const FAMILIES: { match: RegExp; path: string }[] = [
  {
    match:
      /famil|father|mother|parent|kid|child|dad|mom|marriage|wife|husband|relation|love|friend/i,
    path: "M9 11a3 3 0 100-6 3 3 0 000 6zM3.5 19a5.5 5.5 0 0111 0M16 11a2.5 2.5 0 100-5M17 14.5a4.5 4.5 0 013.5 4.5",
  },
  {
    match: /physical|health|fitness|body|strength|train|sport|run/i,
    path: "M6.5 8v8M3.5 10v4M17.5 8v8M20.5 10v4M6.5 12h11",
  },
  {
    match: /inner|spirit|faith|soul|mind|pray|god|peace|calm|mental/i,
    path: "M5 19c0-8 5-13 14-14 0 9-5 14-14 14zM5 19l7-7",
  },
  {
    match: /adventure|travel|outdoor|explor|trip|nature/i,
    path: "M3 19l6-10 4 6 2.5-3.5L21 19z",
  },
  {
    match: /financ|money|wealth|invest|income|saving/i,
    path: "M12 3v18M16.5 7.5c-.8-1.5-2.5-2-4.5-2-2.500 0-4 1.200-4 3s1.500 2.700 4 3.200 4.500 1.300 4.500 3.300-1.800 3-4.500 3c-2.200 0-4-.8-4.800-2.500",
  },
  {
    match: /house|home|garden|yard/i,
    path: "M4 11l8-7 8 7M6 10v9h12v-9M10 19v-5h4v5",
  },
  {
    match: /work|business|career|job|craft|company|client/i,
    path: "M4 8h16v11H4zM9 8V5.5h6V8M4 13h16",
  },
  {
    match: /learn|read|study|book|school|skill/i,
    path: "M5 4.5h9a3 3 0 013 3V20H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h9",
  },
  {
    match: /fun|play|music|creat|art|hobby|guitar/i,
    path: "M9 18V6l10-2v12M9 18a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM19 16a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z",
  },
];

const FLAG = "M6 21V4M6 4h11l-2.5 4L17 12H6";

/** The SVG path (24×24, stroked) for a life area's icon. */
export function areaIcon(name: string | null | undefined): string {
  if (!name) return FLAG;
  return FAMILIES.find((family) => family.match.test(name))?.path ?? FLAG;
}
