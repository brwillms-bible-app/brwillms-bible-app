import { StoryStepNav } from "@/components/StoryStepNav";

export function ScenePinNav({
  prev,
  next,
  back,
}: {
  prev?: { id: string; title: string; href?: string };
  next?: { id: string; title: string; href?: string };
  hubHref?: string;
  hubName?: string;
  /** D3 (Dec 21, 2026): on phones the floating Back pill covered Scripture above the fixed bottom bar,
   *  so the scene's way back is repeated inside that fixed bar instead (phone only, CSS-shown). */
  back?: { href: string; label: string };
}) {
  return (
    <StoryStepNav
      className="scene-pin-nav"
      testId="scene-pin-nav"
      ariaLabel="Scene navigation"
      prev={prev ? { href: prev.href ?? `/scene/${prev.id}`, label: prev.title, testId: "scene-prev" } : undefined}
      next={next ? { href: next.href ?? `/scene/${next.id}`, label: next.title, testId: "scene-next" } : undefined}
      phoneBack={back}
    />
  );
}
