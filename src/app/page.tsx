import { SiteHeader } from "@/components/site-header";
import { SkipLink } from "@/components/skip-link";
import { CursorTrail } from "@/components/cursor-trail";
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
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <ProductStory />
        <Gallery />
        <About />
        <Partners />
        <ColorTransition />
        <Contact />
      </main>
    </>
  );
}
