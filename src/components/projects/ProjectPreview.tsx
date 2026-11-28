import { MOCKUPS } from "@/components/projects/Mockups";
import CloudMedia from "@/components/ui/CloudMedia";

type PreviewProject = {
  title: string;
  previewKey: string | null;
  accentColor: string | null;
  media: { altText: string | null; asset: { secureUrl: string; resourceType: "IMAGE" | "VIDEO" | "RAW"; width: number | null; height: number | null; altText: string | null } }[];
};

/**
 * Project visual, in order of preference:
 *  1. a real uploaded thumbnail/hero from Cloudinary;
 *  2. the built-in illustrative mockup, clearly labelled as such;
 *  3. a neutral typographic placeholder — never a fake screenshot.
 */
export default function ProjectPreview({ project, caption = true, sizes }: { project: PreviewProject; caption?: boolean; sizes?: string }) {
  const media = project.media[0];
  if (media && media.asset.resourceType !== "RAW") {
    return (
      <figure>
        <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-border bg-elevated">
          <CloudMedia asset={media.asset} alt={media.altText ?? media.asset.altText ?? `${project.title} preview`} fill sizes={sizes} />
        </div>
      </figure>
    );
  }

  const Mockup = project.previewKey ? MOCKUPS[project.previewKey] : undefined;
  if (Mockup) {
    return (
      <figure>
        <div role="img" aria-label={`Illustrative interface mockup of ${project.title}`}>
          <div aria-hidden="true">
            <Mockup />
          </div>
        </div>
        {caption ? (
          <figcaption className="mt-3 font-mono text-[10px] tracking-[0.08em] text-subtle">Illustrative mockup — not a product screenshot</figcaption>
        ) : null}
      </figure>
    );
  }

  const tone = project.accentColor ?? "#4F7DFF";
  return (
    <div
      aria-hidden="true"
      className="relative grid aspect-[16/10] place-items-center overflow-hidden rounded-xl border border-border bg-elevated"
      style={{ backgroundImage: `radial-gradient(circle at 70% 20%, ${tone}22, transparent 60%)` }}
    >
      <span className="font-mono text-5xl font-medium tracking-tight" style={{ color: `${tone}99` }}>
        {project.title
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0])
          .join("")}
      </span>
    </div>
  );
}
