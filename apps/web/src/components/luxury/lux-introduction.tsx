import { Reveal } from "./reveal";

// Slide 03. Left: the line and one WhatsApp button (the site's WhatsApp gate asks for name and
// mobile first, so every tap becomes a lead). Right: the promotion space, now the Fano Properties
// app: what it does, a link to open it, the one install link, a QR code on computers and a
// looping 20s promo video of the app (public/fano-app-promo.mp4, muted, 9:16).
const WA_URL =
  "https://wa.me/97145644635?text=" +
  encodeURIComponent("Hello Fano Properties, I'm looking for a property in Dubai. This is what I need: ");

// fanoproperties.com/listings is the public Fano Properties app; /get has install steps for every phone
const APP_URL = "/listings";
const INSTALL_URL = "https://app.fanoproperties.workers.dev/get";

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"
      />
    </svg>
  );
}

export function LuxIntroduction() {
  return (
    <section className="border-y border-lx-line bg-lx-page" data-hide-wa-float>
      <div className="container-site grid gap-14 py-24 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-16 lg:py-32">
        <Reveal className="max-w-xl">
          <p className="lx-numeral">01</p>
          <h2 className="mt-5 font-display text-[clamp(26px,3vw,40px)] font-normal leading-[1.1] tracking-[-0.01em] text-lx-text">
            Some of the finest homes in Dubai are never advertised.
            <span className="italic text-lx-pale"> Tell us what you are looking for.</span>
          </h2>
          <div className="mt-10">
            <a href={WA_URL} target="_blank" rel="noopener noreferrer" className="btn-gold">
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              Tell us on WhatsApp
            </a>
            <p className="mt-4 text-[12px] text-lx-text/55">No commitment. We typically respond within 2 hours.</p>
          </div>
        </Reveal>

        <Reveal delay={0.12}>
          <div className="lx-app-promo relative isolate overflow-hidden rounded-[6px] border border-[#E2A862]/30 px-6 py-9 sm:px-10 sm:py-11">
            <div className="grid items-center gap-10 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="relative z-10">
                <p className="lx-app-eyebrow">New · Fano Properties app</p>
                <h3 className="mt-4 font-display text-[clamp(26px,2.6vw,36px)] font-normal leading-[1.08] text-[#F4EFEA]">
                  Every Fano listing,
                  <span className="block italic text-[#E2A862]">in your pocket.</span>
                </h3>
                <p className="mt-5 max-w-sm text-[14px] leading-[1.75] text-[#F4EFEA]/70">
                  Browse offices, shops, homes and off-plan projects for sale and rent in Dubai. Enquire in one tap.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <a href={APP_URL} className="btn-gold">Open the app</a>
                  <a href={INSTALL_URL} target="_blank" rel="noopener noreferrer" className="lx-app-outline">
                    Install on your phone
                  </a>
                </div>
                <div className="mt-8 hidden items-center gap-4 lg:flex">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/fano-app-qr.svg" alt="QR code to install the Fano Properties app" width={76} height={76} className="rounded-[6px]" />
                  <p className="font-label text-[10px] font-semibold uppercase leading-[1.8] tracking-[0.2em] text-[#F4EFEA]/55">
                    Scan to install
                    <span className="block text-[#F4EFEA]/40">iPhone · Android · Computer</span>
                  </p>
                </div>
              </div>

              <div className="relative mx-auto w-[220px] sm:w-[230px] lg:w-[250px]">
                <span className="lx-app-glow" aria-hidden="true" />
                <div className="relative z-[1] aspect-[9/16] overflow-hidden rounded-[22px] bg-[#1A1512] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)] outline outline-1 outline-offset-4 outline-[#E2A862]/45 motion-safe:animate-[lx-app-float_7s_ease-in-out_infinite]">
                  <video
                    src="/fano-app-promo.mp4"
                    poster="/fano-app-promo-poster.jpg"
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    className="block h-full w-full object-cover"
                    aria-label="Short video of the Fano Properties app: search Dubai listings to buy, rent or off-plan, then enquire on WhatsApp in one tap"
                  />
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
