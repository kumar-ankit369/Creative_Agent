import type { AspectRatioOption, StarterRecipe } from "./types";

export const STARTER_RECIPES: StarterRecipe[] = [
  {
    id: "product-hero",
    title: "Product Hero Shot",
    subtitle: "Studio lighting & editorial backdrop",
    category: "Image",
    aspectRatio: "4:3",
    prompt:
      "Create a minimalist studio product photograph of a matte cobalt ceramic coffee mug on travertine stone, warm late-afternoon window shadows, crisp commercial lighting, subtle steam rising.",
  },
  {
    id: "cinematic-reel",
    title: "Cinematic Video Reel",
    subtitle: "5-second dolly motion & moody color grade",
    category: "Video",
    aspectRatio: "16:9",
    reviewBeforeGenerating: true,
    prompt:
      "Generate a 5-second cinematic video of a sleek electric café racer parked in a rain-slicked neon alley at dusk, slow dolly push-in, shallow depth of field, reflections shimmering on wet asphalt.",
  },
  {
    id: "image-restyle",
    title: "Restyle & Edit Photo",
    subtitle: "Attach a photo and swap lighting or style",
    category: "Edit",
    aspectRatio: "auto",
    prompt:
      "Take the attached image, keep the main subject identical, and restyle the scene as a sunlit Mediterranean courtyard editorial shot with film grain and soft lens flare.",
  },
  {
    id: "social-ad-set",
    title: "Launch Ad Concept",
    subtitle: "Plan → approve → generate visual direction",
    category: "Campaign",
    aspectRatio: "9:16",
    reviewBeforeGenerating: true,
    prompt:
      "I'm launching a botanical iced matcha can for young creatives in Bengaluru. Ask me any clarifying questions about mood or audience, propose a visual plan, and generate a scroll-stopping vertical hero ad.",
  },
];

export const ASPECT_RATIO_OPTIONS: { value: AspectRatioOption; label: string; hint: string }[] = [
  { value: "auto", label: "Auto", hint: "Let agent decide" },
  { value: "1:1", label: "1:1", hint: "Square feed" },
  { value: "16:9", label: "16:9", hint: "Widescreen / YouTube" },
  { value: "9:16", label: "9:16", hint: "Reels / Stories" },
  { value: "4:3", label: "4:3", hint: "Editorial" },
  { value: "3:4", label: "3:4", hint: "Portrait" },
];

export const SUGGESTED_IMAGE_MODELS = [
  { value: "", label: "Auto (Agent selects best)" },
  { value: "fal-ai/flux-pro/v1.1", label: "FLUX.1.1 Pro" },
  { value: "fal-ai/flux/dev", label: "FLUX.1 Dev" },
  { value: "fal-ai/nano-banana-pro", label: "Nano Banana Pro" },
  { value: "fal-ai/recraft-v3", label: "Recraft V3" },
];

export const SUGGESTED_VIDEO_MODELS = [
  { value: "", label: "Auto (Agent selects best)" },
  { value: "fal-ai/veo3", label: "Veo 3" },
  { value: "fal-ai/kling-video/v2.1/master/image-to-video", label: "Kling 2.1 Master" },
  { value: "fal-ai/minimax/video-01-live", label: "MiniMax Video" },
];
