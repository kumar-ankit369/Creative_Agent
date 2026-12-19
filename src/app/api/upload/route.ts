import { NextResponse } from "next/server";
import { getFalClient, isFalConfigured } from "@/lib/fal-client";
import { inferMediaKind } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB server-side cap for V1

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const mode = String(formData.get("mode") ?? "live");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 50 MB limit. Try a smaller image or video clip." },
        { status: 413 }
      );
    }

    const kind = inferMediaKind({ mimeType: file.type, name: file.name });

    // In Demo mode (or before FAL_KEY is configured), return a local data URL for images
    if (mode === "demo" || !isFalConfigured()) {
      if (mode !== "demo" && !isFalConfigured()) {
        return NextResponse.json(
          {
            error:
              "FAL_KEY is not configured yet. Add it to .env.local to upload files to fal CDN, or switch to Demo mode.",
          },
          { status: 400 }
        );
      }

      if (file.size > 4 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Demo mode supports inline previews up to 4 MB. Use a public URL or Live fal mode for larger files." },
          { status: 413 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const dataUrl = `data:${file.type || "application/octet-stream"};base64,${buffer.toString("base64")}`;

      return NextResponse.json({
        url: dataUrl,
        name: file.name,
        mimeType: file.type,
        size: file.size,
        kind,
      });
    }

    const fal = getFalClient();
    const uploadedUrl = await fal.storage.upload(file);

    return NextResponse.json({
      url: uploadedUrl,
      name: file.name,
      mimeType: file.type,
      size: file.size,
      kind,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
