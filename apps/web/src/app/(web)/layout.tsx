import { headers } from "next/headers";
import { LuxNavbar } from "@/components/luxury/lux-navbar";
import { LuxFooter } from "@/components/luxury/lux-footer";
import { GoogleTag } from "@/components/analytics/google-tag";
import { getAgents } from "@/lib/queries/agents";
import { CONSENT_COUNTRIES } from "@/lib/analytics";
import { googleTagIds } from "@/lib/google-tag-html";
import { defaultTheme, themeScript } from "@/lib/site-theme";
import { WhatsAppFloat } from "@/components/shared/whatsapp-float";
import { WaFloatWatch } from "@/components/shared/wa-float-watch";
import { WaterRipple } from "@/components/shared/water-ripple";
import { whatsAppGateJs } from "@/lib/whatsapp-gate";
import { SiteTicker } from "@/components/market/market-board";
import { getDubaiPropertyNews } from "@/lib/dubai-news";
import { getDubaiMarket } from "@/lib/dubai-market";


export default async function WebLayout({ children }: { children: React.ReactNode }) {
  // The Agents page stays out of the menus until agents are added
  const showAgents = (await getAgents(1).catch(() => [])).length > 0;
  // Cloudflare tells us the visitor's country; unknown counts as needing consent
  const country = (await headers()).get("cf-ipcountry")?.toUpperCase();
  const askConsent = !country || country === "XX" || CONSENT_COUNTRIES.includes(country);
  // The live ticker on every page (both lists are kept in memory for an hour, so this is quick)
  const [news, market] = await Promise.all([
    getDubaiPropertyNews(6).catch(() => []),
    getDubaiMarket().catch(() => []),
  ]);
  const hasTicker = news.length > 0 || market.length > 0;

  return (
    <div className={hasTicker ? "lx-root lx-has-ticker" : "lx-root"}>
      {/* Sand (team app look) or navy: the visitor's saved choice, else SITE_THEME */}
      <script dangerouslySetInnerHTML={{ __html: themeScript(defaultTheme()) }} />
      <SiteTicker items={news} market={market} />
      <LuxNavbar showAgents={showAgents} />
      <main className="fano-web">{children}</main>
      <LuxFooter showAgents={showAgents} />
      <WhatsAppFloat />
      <WaFloatWatch />
      <WaterRipple />
      {/* Asks for name and mobile before any WhatsApp link opens, so taps become leads */}
      <script dangerouslySetInnerHTML={{ __html: whatsAppGateJs() }} />
      {/* Tag IDs are read when the page is served, so they can be set on Railway without a rebuild */}
      <GoogleTag {...googleTagIds()} askConsent={askConsent} />
    </div>
  );
}
