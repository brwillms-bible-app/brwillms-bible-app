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

/** In-scope Genesis scenes, in story order (the scene list for the home book focus). */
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
