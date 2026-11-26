// Theme colours and line icons for generated covers. All artwork is original:
// simple symbols chosen per franchise, never character likenesses or logos.
import type { Title } from "./catalog";
import { category } from "./catalog";

/** [match, colour 1, colour 2] for the two-tone cover background. */
const COLORS: [RegExp, string, string][] = [[/agents of s\.h\.i\.e\.l\.d|consultant|item 47/i,'#1c2b4a','#8b98ad'],[/agent carter/i,'#9e1b2a','#1c2b4a'],[/inhumans/i,'#24408f','#6b3fa0'],[/runaways/i,'#147a7a','#d9622b'],[/cloak/i,'#151515','#cfcfcf'],[/helstrom|dark phoenix/i,'#7a0e0e','#e07b1a'],[/blade/i,'#141414','#8a0f14'],[/wolverine|logan/i,'#d9a514','#1a1a1a'],[/venom|kraven|morbius|madame web/i,'#141414','#5a2a7a'],[/new mutants/i,'#2b3a2b','#9aa36b'],[/all hail the king/i,'#7a5a0e','#1a1a1a'],[/elektra/i,'#8a0f14','#1a1a1a'],[/iron man|ironheart/i,'#b3121b','#e0a526'],[/thor|loki/i,'#1f4fa0','#7fa6c9'],[/captain america|falcon/i,'#1b2d6b','#b3121b'],[/hulk|she-hulk/i,'#2f7d32','#6a2c91'],[/spider/i,'#c8102e','#1d3f9a'],[/guardians|groot/i,'#d9622b','#4b2a7b'],[/ant-man/i,'#a3121b','#3d3d3d'],[/panther|wakanda/i,'#3b1f5e','#111111'],[/strange/i,'#0f6d70','#d27b2a'],[/avengers/i,'#2b2b33','#8a1c1c'],[/x-men|^x2$/i,'#d9a514','#1d3f9a'],[/daredevil|punisher|defenders|jessica|luke cage|iron fist/i,'#5c0f12','#1a1a1a'],[/black widow|thunderbolts/i,'#1a1a1a','#a3121b'],[/captain marvel|the marvels|ms\. marvel/i,'#c8102e','#1b2d6b'],[/wanda|agatha|vision/i,'#9b1238','#3d1a5c'],[/fantastic/i,'#1d6fd1','#9cc3ef'],[/deadpool/i,'#8f0d0d','#d9a514'],[/what if|zombies/i,'#3a3a46','#2f7d32'],[/moon knight|werewolf/i,'#3d3d47','#8d8d99'],[/eternals|shang-chi/i,'#c29323','#8a1c1c'],[/wonder man|echo|hawkeye|secret invasion/i,'#4d2a7a','#c2581c']];

/** Small glyph per category, drawn in a 16x16 box. */
export const GLYPHS: Record<string, string> = {f:'<path d="M2 4h12v8H2zM5 4v8M11 4v8"/>',s:'<path d="M2 4h12v7H2zM6 14h4"/>',a:'<path d="M8 2l1.8 4 4.2.4-3.2 2.8 1 4.2L8 11.2 4.2 13.4l1-4.2L2 6.4l4.2-.4z"/>',sp:'<circle cx="8" cy="8" r="5.5"/><path d="M8 5v3l2 2"/>',o:'<path d="M3 13l10-10M9 3h4v4"/>',tv:'<path d="M2 5h12v8H2zM5 2l3 3 3-3"/>',x:'<path d="M2 4h12v8H2z"/><path d="M5 6l6 4M11 6l-6 4"/>'};

/** Large theme icon per title, drawn in a 24x24 box. First match wins. */
const ICONS: [RegExp, string][] = [[/all hail the king/i,'<path d="M3 18h18M4 18L3 7l5 4 4-6 4 6 5-4-1 11"/>'],[/consultant/i,'<circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/>'],[/item 47/i,'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.5"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>'],[/agents of s\.h\.i\.e\.l\.d/i,'<circle cx="12" cy="12" r="9"/><path d="M12 12L18 6M12 3v2M12 19v2M3 12h2M19 12h2"/><circle cx="12" cy="12" r="4.5"/>'],[/agent carter/i,'<path d="M2 17c3 1.5 17 1.5 20 0M6 16.5l1-7c.3-2 2-3 5-3s4.7 1 5 3l1 7M7 12.5h10"/>'],[/inhumans/i,'<path d="M6 3h12l4 6-10 12L2 9zM2 9h20M9 3l3 6 3-6M12 9v12"/>'],[/runaways/i,'<path d="M3 12h13M12 7l5 5-5 5M20 4v16"/>'],[/cloak/i,'<path d="M15 3a9 9 0 100 18 7 7 0 010-18z"/><path d="M12 6l1 5v6h-2v-6z"/>'],[/helstrom|dark phoenix/i,'<path d="M12 22c4 0 7-3 7-7 0-5-4-6-5-12-3 3-4 5-3 8-2-1-3-2-3-4-2 2-3 5-3 8 0 4 3 7 7 7z"/>'],[/blade|elektra/i,'<path d="M12 2l2 4v9h-4V6zM7 15h10M12 15v7"/>'],[/wolverine|logan/i,'<path d="M6 21L10 3M11 21l3-18M16 21l3-18"/>'],[/venom/i,'<path d="M3 8c3 9 15 9 18 0M6 9.5l1.5 4M10 11l.5 4M14 11l-.5 4M18 9.5l-1.5 4"/>'],[/morbius/i,'<path d="M12 8c-2-3-6-4-10-2 2 1 3 3 3 5 2-1 4-1 5 1 1-1 1-2 2-2s1 1 2 2c1-2 3-2 5-1 0-2 1-4 3-5-4-2-8-1-10 2z"/>'],[/kraven/i,'<path d="M4 4c0 8 3 14 8 16 5-2 8-8 8-16M8 6v6M16 6v6"/>'],[/madame web/i,'<path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19"/><circle cx="12" cy="12" r="5"/>'],[/new mutants/i,'<path d="M7 2c0 6 10 8 10 14 0 3-1 4.5-2 6M17 2c0 6-10 8-10 14 0 3 1 4.5 2 6M8.5 6h7M7.5 12h9M8.5 18h7"/>'],
[/ironheart/i,'<path d="M12 20s-8-5-8-11a4 4 0 018-1 4 4 0 018 1c0 6-8 11-8 11z"/><circle cx="12" cy="11" r="2"/>'],
[/iron man/i,'<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="6.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'],
[/loki/i,'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>'],
[/thor/i,'<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>'],
[/falcon|brave new world/i,'<path d="M2 17c7 1 14-3 20-13-2 7-5 10-8 12M6 18c5 0 9-2 12-6M10 19c3 0 6-1 8-3"/>'],
[/captain america/i,'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'],
[/she-hulk/i,'<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 6a3 3 0 006 0zM19 7l-3 6a3 3 0 006 0z"/>'],
[/hulk/i,'<path d="M7 11V7a1.5 1.5 0 013 0v3M10 10V6a1.5 1.5 0 013 0v4M13 10V7a1.5 1.5 0 013 0v4M16 11V9a1.5 1.5 0 013 0v5c0 4-3 7-7 7s-6-2-7-5l-1.5-3.5A1.5 1.5 0 017 11z"/>'],
[/spider/i,'<path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19"/><path d="M12 6.5l3.9 1.6 1.6 3.9-1.6 3.9-3.9 1.6-3.9-1.6L6.5 12l1.6-3.9z"/>'],
[/groot/i,'<path d="M12 21v-9M12 12c0-4 3-7 8-7 0 5-3 7-8 7zM12 15c0-3-2-5-6-5 0 4 2 5 6 5z"/>'],
[/guardians/i,'<circle cx="12" cy="12" r="5.5"/><path d="M4 16c-3 3 3 3.5 9 .5s9-6.5 7-8.5c-.8-.8-2.4-.7-4.2 0"/>'],
[/ant-man/i,'<ellipse cx="12" cy="6" rx="2.2" ry="2"/><ellipse cx="12" cy="11.5" rx="2.3" ry="2.5"/><ellipse cx="12" cy="18" rx="3" ry="3.5"/><path d="M10.5 4.5L8 2M13.5 4.5L16 2M9.8 11l-4-2M14.2 11l4-2M9.8 12.5l-4 3M14.2 12.5l4 3M9.4 17l-3.4 3M14.6 17l3.4 3"/>'],
[/eyes of wakanda/i,'<path d="M12 2l2.5 5-2.5 2-2.5-2zM12 9v13M8 22h8"/>'],
[/panther|wakanda/i,'<circle cx="12" cy="15.5" r="4.2"/><circle cx="5.5" cy="9.5" r="1.9"/><circle cx="9.5" cy="6" r="1.9"/><circle cx="14.5" cy="6" r="1.9"/><circle cx="18.5" cy="9.5" r="1.9"/>'],
[/strange/i,'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 3v4.5M12 16.5V21M3 12h4.5M16.5 12H21M5.6 5.6l3.2 3.2M15.2 15.2l3.2 3.2M5.6 18.4l3.2-3.2M15.2 8.8l3.2-3.2"/>'],
[/avengers/i,'<path d="M12 2.5l4 4-4 4-4-4zM6 10.5l3.5 3.5L6 17.5 2.5 14zM18 10.5l3.5 3.5-3.5 3.5-3.5-3.5zM12 14.5l3.5 3.5-3.5 3.5L8.5 18z"/>'],
[/x-men|^x2$/i,'<path d="M7 2c0 6 10 8 10 14 0 3-1 4.5-2 6M17 2c0 6-10 8-10 14 0 3 1 4.5 2 6M8.5 6h7M7.5 12h9M8.5 18h7"/>'],
[/jessica/i,'<circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/>'],[/luke cage/i,'<path d="M9 7L7.5 5.5a3.5 3.5 0 00-5 5L4 12M15 17l1.5 1.5a3.5 3.5 0 005-5L20 12M8 13l2-2M14 13l2-2M10 2v3M14 22v-3M2 16h3M22 8h-3"/>'],[/iron fist/i,'<path d="M12 22c4 0 7-3 7-7 0-5-4-6-5-12-3 3-4 5-3 8-2-1-3-2-3-4-2 2-3 5-3 8 0 4 3 7 7 7z"/>'],[/defenders/i,'<path d="M2 21h20M4 21V11h4v10M8 21V5h5v16M13 21V9h4v12M17 21v-7h3v7"/>'],[/punisher/i,'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.5"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>'],
[/daredevil/i,'<circle cx="12" cy="12" r="2"/><path d="M8.5 8a5.5 5.5 0 000 8M15.5 8a5.5 5.5 0 010 8M5.5 5a10 10 0 000 14M18.5 5a10 10 0 010 14"/>'],
[/black widow/i,'<path d="M12 2l2 4v9h-4V6zM7 15h10M12 15v7"/>'],
[/thunderbolts/i,'<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>'],
[/zombies/i,'<path d="M4 22h16M8 22v-6l-2-5 2-1 2 3V7a1.2 1.2 0 012.4 0v6V5a1.2 1.2 0 012.4 0v8V7a1.2 1.2 0 012.4 0v9l-1 6"/>'],
[/marvel/i,'<circle cx="16" cy="8" r="4"/><path d="M13 11L3 21M12.3 8.5L5 15.8M15.5 12L9 18.5"/>'],
[/agatha/i,'<path d="M2 19c4 2 16 2 20 0M6 18.5L11 4l7 5-3 1 1 8.5"/>'],
[/wanda/i,'<path d="M12 12a2 2 0 102-2 4 4 0 10-4 4 6 6 0 106-6 8 8 0 10-8 8"/>'],
[/vision/i,'<path d="M6 3h12l4 6-10 12L2 9zM2 9h20M9 3l3 6 3-6M12 9v12"/>'],
[/fantastic/i,'<path d="M12 2c4 3 5 8 3 13H9C7 10 8 5 12 2zM9 15l-3 4h4M15 15l3 4h-4M12 15v6"/><circle cx="12" cy="9" r="1.8"/>'],
[/deadpool/i,'<path d="M4 4l12 12M20 4L8 16M14 18l2-2 2 2-2 2zM10 18l-2-2-2 2 2 2z"/>'],
[/what if/i,'<path d="M8.5 8.5a3.5 3.5 0 117 0c0 2.5-3.5 3-3.5 6"/><circle cx="12" cy="19" r="1"/>'],
[/moon knight/i,'<path d="M15 3a9 9 0 100 18 7 7 0 010-18z"/>'],
[/werewolf/i,'<circle cx="14" cy="7.5" r="4.5"/><path d="M2 21l5-6 3 2.5 3-4 3 3 6-3.5M2 21h20"/>'],
[/eternals/i,'<circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'],
[/shang-chi/i,'<path d="M2 15c3-4 6-4 8 0s5 4 8 0 3-2 4-1M2 20c3-3 6-3 8 0s5 3 8 0M8 9a4 4 0 118 0"/>'],
[/wonder man/i,'<path d="M3 9h18v12H3zM3 9l1.5-5L21 6l-.8 3M8.5 4.6L7.5 8.8M13.5 5.2l-1 3.8M18 5.8l-.8 3.2"/>'],
[/echo/i,'<path d="M7 12V5a1.5 1.5 0 013 0v6M10 11V3.5a1.5 1.5 0 013 0V11M13 11V5a1.5 1.5 0 013 0v7M16 12V8a1.5 1.5 0 013 0v6c0 5-3 8-7 8-3 0-5-2-6-4l-2.5-4a1.5 1.5 0 012.5-1.6L7 15"/>'],
[/hawkeye/i,'<path d="M4 20L20 4M20 4h-6M20 4v6M7 17H3.5M7 17v3.5"/>'],
[/secret invasion/i,'<path d="M2 12c3-5 7-7 10-7s7 2 10 7c-3 5-7 7-10 7s-7-2-10-7z"/><path d="M12 8c1 2 1 6 0 8-1-2-1-6 0-8z"/>']
];

const DEFAULT_ICON = '<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>';

export const coverColors = (t: Title): [string, string] => {
  const m = COLORS.find((r) => r[0].test(t.title));
  return m ? [m[1], m[2]] : ["#444b57", "#8a1c1c"];
};
export const coverIcon = (t: Title) => (ICONS.find((r) => r[0].test(t.title)) ?? [null, DEFAULT_ICON])[1];
export const coverGlyph = (t: Title) => GLYPHS[category(t)] ?? GLYPHS.f;
