export const observeFitViewport = (
  stage: HTMLElement,
  onResize: () => void
): (() => void) => {
  const viewport = stage.parentElement ?? stage;
  const observer = new ResizeObserver(onResize);
  observer.observe(viewport);
  return () => observer.disconnect();
};
