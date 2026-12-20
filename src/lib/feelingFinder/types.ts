export interface SceneBridge {
  sceneId: string;
  title: string;
  passage: string;
  bookSlug: string;
  image?: string;
  /** Opens the scene and starts its narration (the scene page honors ?play=1). */
  href: string;
}
