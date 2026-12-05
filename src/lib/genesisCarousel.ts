import { v1SceneSummaries, type SceneSummary } from "@/lib/continueProgress";
import { V1_SCENE_IDS } from "@/lib/v1Scope";

export interface CarouselSlide {
  id: string;
  href: string;
  title: string;
  passage: string;
  image: string;
}

export function bookCarouselSlides(scenes: SceneSummary[]): CarouselSlide[] {
  return scenes.map((scene) => ({
    id: scene.id,
    href: `/scene/${scene.id}`,
    title: scene.title,
    passage: scene.passage,
    image: scene.image,
  }));
}

/** In-scope Genesis scenes, in story order, for the home/hub carousel. */
export function genesisCarouselSlides(scenes: SceneSummary[] = v1SceneSummaries()): CarouselSlide[] {
  const byId = new Map(scenes.map((scene) => [scene.id, scene]));
  return bookCarouselSlides(
    V1_SCENE_IDS.map((id) => {
      const scene = byId.get(id);
      return {
        id,
        title: scene?.title ?? id,
        passage: scene?.passage ?? "",
        image: scene?.image ?? "",
      };
    }),
  );
}

/**
 * Start on the reader's last v1 scene when it is one of the seven slides.
 * Otherwise start at Genesis 1 / Day One (index 0).
 */
export function initialCarouselIndex(lastSceneId: string | null | undefined, slides: readonly CarouselSlide[] = genesisCarouselSlides()): number {
  if (!lastSceneId) return 0;
  const index = slides.findIndex((slide) => slide.id === lastSceneId);
  return index >= 0 ? index : 0;
}
