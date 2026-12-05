import { StoryStepNav } from "@/components/StoryStepNav";

export function ScenePinNav({
  prev,
  next,
}: {
  prev?: { id: string; title: string };
  next?: { id: string; title: string };
  hubHref?: string;
  hubName?: string;
}) {
  return (
    <StoryStepNav
      className="scene-pin-nav"
      testId="scene-pin-nav"
      ariaLabel="Scene navigation"
      prev={prev ? { href: `/scene/${prev.id}`, label: prev.title, testId: "scene-prev" } : undefined}
      next={next ? { href: `/scene/${next.id}`, label: next.title, testId: "scene-next" } : undefined}
    />
  );
}
