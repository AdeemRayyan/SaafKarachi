// Runs on Vercel's server, so the Gemini key stays hidden from visitors.
const MODELS = ["gemini-3.8-flash", "gemini-3.8-flash", "gemini-3.5-flash-lite"];

export async function POST(request) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
        return Response.json({ error: "GEMINI_API_KEY is not set in Vercel." }, { status: 500 });
    }

    try {
        const image = (await request.formData()).get("image");
        const allowed = ["image/jpeg", "image/png", "image/webp"];

        if (!image || typeof image === "string" || !allowed.includes(image.type)) {
            return Response.json({ error: "Please upload a JPG, PNG or WEBP image." }, { status: 400 });
        }
        if (image.size > 4 * 1024 * 1024) {
            return Response.json({ error: "Image must be smaller than 4 MB." }, { status: 400 });
        }

        const data = Buffer.from(await image.arrayBuffer()).toString("base64");
        const prompt = "You are a recycling assistant for people in Karachi. Look at this photo. " +
            "In simple English, say what waste you see, which items can be recycled, and how to " +
            "dispose of each safely. Use short plain-text lines without Markdown symbols. " +
            "If there is no waste in the photo, say so.";

        const body = JSON.stringify({
            contents: [{ parts: [{ inline_data: { mime_type: image.type, data } }, { text: prompt }] }]
        });

        let reply, result;
        for (const model of MODELS) {
            reply = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
                    body
                }
            );
            result = await reply.json();

            // Stop on success, or on errors that retrying won't fix
            if (reply.ok || ![429, 500, 503].includes(reply.status)) break;

            console.warn(`${model} failed with ${reply.status}`);
            await new Promise(resolve => setTimeout(resolve, 1500));
        }

        if (!reply.ok) {
            console.error(result);
            return Response.json({ error: `Gemini error: ${result.error?.message || reply.status}` }, { status: 502 });
        }

        const analysis = (result.candidates?.[0]?.content?.parts || [])
            .map(part => part.text || "")
            .join("")
            .trim();

        if (!analysis) {
            return Response.json({ error: "No result. Try a clearer photo." }, { status: 502 });
        }
        return Response.json({ analysis });
    } catch (error) {
        console.error(error);
        return Response.json({ error: "Image analysis failed. Please try again." }, { status: 500 });
    }
}