import { SiteHeader } from "@/components/site-header";
import { SkipLink } from "@/components/skip-link";
import { CursorTrail } from "@/components/cursor-trail";
import { LiquidGlass } from "@/components/liquid-glass";
import { InkTransition } from "@/components/sections/ink-transition";
import { ProductStory } from "@/components/sections/product-story";
import { Gallery } from "@/components/sections/gallery";
import { About } from "@/components/sections/about";
import { Partners } from "@/components/sections/partners";
import { ColorTransition } from "@/components/sections/color-transition";
import { Contact } from "@/components/sections/contact";

export default function Home() {
  return (
    <>
      <SkipLink />
      <CursorTrail />
      <LiquidGlass />
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <ProductStory />
        <Gallery />
        <InkTransition />
        <About />
        <Partners />
        <ColorTransition />
        <Contact />
      </main>
    </>
  );
}
